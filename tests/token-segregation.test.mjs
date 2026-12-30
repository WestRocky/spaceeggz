import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fetchEvalMetricsFromRun } from '../functions/_lib/evalArtifact.js';
import {
  dispatchGraderWorkflow,
  verifyCosignBundle,
  verifyExternalAttestation
} from '../functions/_lib/attestation.js';
import { verifyArtifactRequest } from '../functions/_lib/verifyArtifact.js';

const VERIFY_URL = 'https://cosign-verifier.spaceeggz.com/verify';
const FUNCTIONS_ROOT = path.resolve('functions');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith('.js')) out.push(full);
  }
  return out;
}

function tokenHits(token) {
  const hits = [];
  for (const file of walk(FUNCTIONS_ROOT)) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (line.includes(token)) hits.push(`${path.relative('.', file)}:${index + 1}`);
    });
  }
  return hits;
}

test('functions/ never combines or falls back between GITHUB_TOKEN and GRADER_DISPATCH_TOKEN', () => {
  const githubHits = tokenHits('GITHUB_TOKEN');
  const dispatchHits = tokenHits('GRADER_DISPATCH_TOKEN');
  assert.ok(githubHits.length > 0);
  assert.ok(dispatchHits.length > 0);
  for (const hit of githubHits) {
    assert.match(hit, /^functions\/_lib\/(evalArtifact|verifyArtifact|builder03Verify|builderCiVerify)\.js:\d+$/);
  }
  for (const hit of dispatchHits) {
    assert.match(hit, /^functions\/_lib\/attestation\.js:\d+$/);
  }

  const sources = walk(FUNCTIONS_ROOT).map((file) => readFileSync(file, 'utf8')).join('\n');
  assert.doesNotMatch(sources, /GITHUB_TOKEN\s*\|\|\s*.*GRADER_DISPATCH_TOKEN/);
  assert.doesNotMatch(sources, /GRADER_DISPATCH_TOKEN\s*\|\|\s*.*GITHUB_TOKEN/);
  assert.doesNotMatch(sources, /env\.GITHUB_TOKEN\s*\|\|\s*env\.GRADER_DISPATCH_TOKEN/);
  assert.doesNotMatch(sources, /env\.GRADER_DISPATCH_TOKEN\s*\|\|\s*env\.GITHUB_TOKEN/);
});

test('missing GITHUB_TOKEN fail-closes eval artifact download even when GRADER_DISPATCH_TOKEN is set', async () => {
  let called = 0;
  const result = await fetchEvalMetricsFromRun(
    { owner: 'octocat', repo: 'Hello-World', runId: '99' },
    { GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    async () => {
      called += 1;
      return new Response('{}', { status: 200 });
    }
  );
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.match(result.error, /GitHub token is required/);
  assert.equal(called, 0);
});

test('invalid GITHUB_TOKEN 401/403 fail-closes eval artifact download with 503', async () => {
  for (const status of [401, 403]) {
    const result = await fetchEvalMetricsFromRun(
      { owner: 'octocat', repo: 'Hello-World', runId: '99' },
      { GITHUB_TOKEN: 'ghs_invalid', GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
      async (_url, init) => {
        assert.equal(init.headers.Authorization, 'Bearer ghs_invalid');
        return new Response(JSON.stringify({ message: 'Bad credentials' }), { status });
      }
    );
    assert.equal(result.ok, false);
    assert.equal(result.status, 503);
    assert.notEqual(result.status, 200);
  }
});

test('verify-artifact GitHub 401/403 fail-closes with 503 and never uses GRADER_DISPATCH_TOKEN', async () => {
  const seen = [];
  const result = await verifyArtifactRequest(
    {
      room_id: 'ROOM-06',
      github_run_url: 'https://github.com/octocat/Hello-World/actions/runs/99',
      claimed_github_username: 'octocat'
    },
    {
      VERIFICATION_SIGNING_SECRET: 'secret',
      EXPECTED_WORKFLOW_SHA256: 'aa',
      EXPECTED_GATE_SCRIPT_SHA256: 'bb',
      GITHUB_TOKEN: 'ghs_invalid',
      GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used'
    },
    {
      fetchImpl: async (_url, init) => {
        seen.push(init.headers.Authorization);
        return new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 });
      }
    }
  );
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.match(result.error, /GITHUB_TOKEN/);
  assert.deepEqual(seen, ['Bearer ghs_invalid']);
});

test('missing GRADER_DISPATCH_TOKEN fail-closes dispatch even when GITHUB_TOKEN is set', async () => {
  let called = 0;
  const result = await dispatchGraderWorkflow(
    {
      room_id: 'room-01',
      candidate_repo: 'octocat/Hello-World',
      candidate_commit_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
    },
    { GITHUB_TOKEN: 'ghs_readonly_should_never_dispatch' },
    async () => {
      called += 1;
      return new Response(null, { status: 204 });
    }
  );
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.match(result.error, /GRADER_DISPATCH_TOKEN/);
  assert.equal(called, 0);
});

test('rejected GRADER_DISPATCH_TOKEN 401/403 fail-closes dispatch with 503', async () => {
  for (const status of [401, 403]) {
    const result = await dispatchGraderWorkflow(
      {
        room_id: 'room-01',
        candidate_repo: 'octocat/Hello-World',
        candidate_commit_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
      },
      { GRADER_DISPATCH_TOKEN: 'dispatch-invalid', GITHUB_TOKEN: 'ghs_readonly' },
      async (_url, init) => {
        assert.equal(init.headers.Authorization, 'Bearer dispatch-invalid');
        return new Response(JSON.stringify({ message: 'Bad credentials' }), { status });
      }
    );
    assert.equal(result.ok, false);
    assert.equal(result.status, 503);
    assert.equal(result.live, false);
  }
});

test('missing TIER2_COSIGN_VERIFY_URL keeps Tier 2 disabled', async () => {
  const missing = await verifyCosignBundle({ cosign_bundle: { mock: true }, bundle_sha256: 'ab' }, {});
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 503);
  assert.equal(missing.live, false);

  const empty = await verifyExternalAttestation({}, {});
  assert.equal(empty.ok, false);
  assert.equal(empty.status, 503);
  assert.equal(empty.live, false);
});

test('verifyCosignBundle sends Authorization Bearer when COSIGN_VERIFIER_API_KEY is set', async () => {
  let captured = null;
  const result = await verifyCosignBundle(
    {
      schema_version: '2.0.0',
      attestation_tier: 'tier2_oidc_cosign',
      room_id: 'room-01',
      candidate_repo: 'octocat/Hello-World',
      candidate_commit_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      grader_repo: 'WestRocky/spaceeggz-grader',
      grader_workflow_ref: '.github/workflows/tier2-attest.yml',
      grader_run_id: '1',
      issued_at: '2026-12-26T04:00:00.000Z',
      bundle_sha256: 'ab'.repeat(32),
      cosign_bundle: { mock: true }
    },
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL, COSIGN_VERIFIER_API_KEY: 'verifier-secret' },
    async (_url, init) => {
      captured = init;
      return new Response(JSON.stringify({ verified: true }), { status: 200 });
    }
  );
  assert.equal(result.ok, true);
  assert.equal(captured.headers.Authorization, 'Bearer verifier-secret');
});

test('verifyCosignBundle omits Authorization when COSIGN_VERIFIER_API_KEY is unset', async () => {
  let captured = null;
  await verifyCosignBundle(
    {
      bundle_sha256: 'ab'.repeat(32),
      cosign_bundle: { mock: true }
    },
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL },
    async (_url, init) => {
      captured = init;
      return new Response(JSON.stringify({ verified: true }), { status: 200 });
    }
  );
  assert.equal(captured.headers.Authorization, undefined);
});
