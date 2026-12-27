import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createMemoryD1, insertGithubConnection, insertSession, insertUser } from './helpers/d1.mjs';
import {
  CREDENTIAL_STANDING,
  GRADER_REPO,
  GRADER_WORKFLOW_IDENTITY,
  GRADER_WORKFLOW_REF,
  OIDC_ISSUER,
  computeBundleSha256,
  credentialStanding,
  validateTier2AttestationShape,
  verifyCosignBundle,
  verifyExternalAttestation,
  verifyTier2Attestation
} from '../functions/_lib/attestation.js';
import { loadPublicOperatorProfile } from '../functions/_lib/operatorProfile.js';

const externalApi = await import('../functions/api/attestation/external.js');
const operatorApi = await import('../functions/api/operator/[handle].js');

const VERIFY_URL = 'https://cosign-verifier.spaceeggz.com/verify';
const CANDIDATE_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const BUNDLE = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true, nonce: 'tier2-test' };

function loadProfile() {
  const sandbox = { window: { AgentBox: { generateCapstoneBriefMarkdown: () => 'brief' } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/copyGuard.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

async function validAttestation(overrides = {}) {
  const bundle = overrides.cosign_bundle === undefined ? BUNDLE : overrides.cosign_bundle;
  const bundleSha = overrides.bundle_sha256 || await computeBundleSha256(bundle);
  return {
    schema_version: '2.0.0',
    attestation_tier: 'tier2_oidc_cosign',
    room_id: 'room-01',
    candidate_repo: 'octocat/Hello-World',
    candidate_commit_sha: CANDIDATE_SHA,
    grader_repo: GRADER_REPO,
    grader_workflow_ref: GRADER_WORKFLOW_REF,
    grader_run_id: '424242',
    grader_run_url: 'https://github.com/WestRocky/spaceeggz-grader/actions/runs/424242',
    issued_at: '2026-12-26T04:00:00.000Z',
    metrics: {
      tests_total: 40,
      tests_passed: 40,
      pass_rate: 1,
      fnr: 0.01,
      fpr: 0.02,
      anti_cheat_passed: true
    },
    bundle_sha256: bundleSha,
    cosign_bundle: bundle,
    oidc_issuer: OIDC_ISSUER,
    oidc_subject: GRADER_WORKFLOW_IDENTITY,
    ...overrides,
    metrics: {
      tests_total: 40,
      tests_passed: 40,
      pass_rate: 1,
      fnr: 0.01,
      fpr: 0.02,
      anti_cheat_passed: true,
      ...(overrides.metrics || {})
    }
  };
}

function jsonRequest(url, { method = 'GET', body, cookie, origin = 'https://spaceeggz.com' } = {}) {
  const headers = { Origin: origin, 'CF-Connecting-IP': '203.0.113.80' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = `spaceeggz_session=${cookie}`;
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

function mockFetch({ verifyStatus = 200, verified = true, dispatchStatus = 204 } = {}) {
  return async (url) => {
    const href = String(url);
    if (href === VERIFY_URL) {
      return new Response(JSON.stringify({ verified }), { status: verifyStatus });
    }
    if (href.includes('/actions/workflows/tier2-attest.yml/dispatches')) {
      return new Response(null, { status: dispatchStatus });
    }
    return new Response('unexpected', { status: 500 });
  };
}

async function withFetch(fetchImpl, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

test('schema validation rejects forged grader_repo and oidc_issuer', async () => {
  const forgedRepo = validateTier2AttestationShape(await validAttestation({
    grader_repo: 'octocat/not-the-grader'
  }));
  assert.equal(forgedRepo.ok, false);
  assert.equal(forgedRepo.status, 422);
  assert.match(forgedRepo.error, /grader_repo/);

  const forgedIssuer = validateTier2AttestationShape(await validAttestation({
    oidc_issuer: 'https://evil.example.net'
  }));
  assert.equal(forgedIssuer.ok, false);
  assert.equal(forgedIssuer.status, 422);
  assert.match(forgedIssuer.error, /oidc_issuer/);
});

test('metric gates reject anti_cheat_passed false and fnr above 0.02', async () => {
  const antiCheat = await verifyTier2Attestation(await validAttestation({
    metrics: { anti_cheat_passed: false }
  }), { TIER2_COSIGN_VERIFY_URL: VERIFY_URL }, mockFetch());
  assert.equal(antiCheat.ok, false);
  assert.equal(antiCheat.status, 422);
  assert.match(antiCheat.error, /anti_cheat_passed/);

  const fnr = await verifyTier2Attestation(await validAttestation({
    metrics: { fnr: 0.021 }
  }), { TIER2_COSIGN_VERIFY_URL: VERIFY_URL }, mockFetch());
  assert.equal(fnr.ok, false);
  assert.equal(fnr.status, 422);
  assert.match(fnr.error, /fnr/);
});

test('Cosign verification fail-closes when the verifier URL is missing or failing', async () => {
  const attestation = await validAttestation();
  const missing = await verifyCosignBundle(attestation, {});
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 503);

  const failedHttp = await verifyCosignBundle(
    attestation,
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL },
    mockFetch({ verifyStatus: 500, verified: true })
  );
  assert.equal(failedHttp.ok, false);
  assert.equal(failedHttp.status, 503);

  const unverified = await verifyCosignBundle(
    attestation,
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL },
    mockFetch({ verifyStatus: 200, verified: false })
  );
  assert.equal(unverified.ok, false);
  assert.equal(unverified.status, 422);

  const empty = await verifyExternalAttestation({}, {});
  assert.equal(empty.ok, false);
  assert.equal(empty.live, false);
});

test('valid mocked Cosign verification persists Tier 2 and flips the dossier badge', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'Lab Operator' });
  insertGithubConnection(d1, {
    user_id: 'user-1',
    github_user_id: '99',
    github_login: 'octocat'
  });
  const token = await insertSession(d1, 'user-1');
  const attestation = await validAttestation();

  const ingest = await withFetch(mockFetch(), () => externalApi.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      cookie: token,
      body: { action: 'ingest', attestation }
    }),
    env: { DB: d1, TIER2_COSIGN_VERIFY_URL: VERIFY_URL }
  }));
  const ingestBody = await ingest.json();
  assert.equal(ingest.status, 201);
  assert.equal(ingestBody.ok, true);
  assert.equal(ingestBody.verification_status, 'external_oidc_attested');
  assert.equal(ingestBody.attestation.candidate_commit_sha, CANDIDATE_SHA);
  assert.equal(ingestBody.attestation.bundle_sha256, attestation.bundle_sha256);

  const listed = await externalApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/attestation/external?handle=octocat'),
    env: { DB: d1 }
  });
  const listedBody = await listed.json();
  assert.equal(listed.status, 200);
  assert.equal(listedBody.attestations.length, 1);
  assert.equal(listedBody.attestations[0].verification_status, 'external_oidc_attested');

  const profile = await loadPublicOperatorProfile(d1, {
    id: 'user-1',
    display_name: 'Lab Operator',
    github_login: 'octocat'
  });
  assert.equal(profile.tier2Attestations.length, 1);
  assert.equal(profile.credentialStanding, CREDENTIAL_STANDING.TIER2);
  assert.equal(profile.attestation.verification_status, 'external_oidc_attested');

  const operator = await operatorApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/operator/octocat'),
    env: { DB: d1 },
    params: { handle: 'octocat' }
  });
  const operatorBody = await operator.json();
  assert.equal(operator.status, 200);
  assert.equal(operatorBody.operator.tier2Attestations.length, 1);

  const AgentBox = loadProfile();
  const html = AgentBox.OperatorProfile.render(operatorBody.operator);
  assert.match(html, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  assert.match(html, /data-tier2-attestation/);
  assert.match(html, /https:\/\/github.com\/WestRocky\/spaceeggz-grader\/actions\/runs\/424242/);
  assert.match(html, new RegExp(CANDIDATE_SHA));
  assert.match(html, new RegExp(attestation.bundle_sha256));
  assert.match(html, /token\.actions\.githubusercontent\.com/);
  assert.match(html, /Verified Credential \/ 1% OPS/);
  assert.equal(AgentBox.CopyGuard.prestigeCopy(operatorBody.operator), 'Verified Credential / 1% OPS');
});

test('missing Cosign verifier never persists or upgrades a payload to Tier 2', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  insertGithubConnection(d1, {
    user_id: 'user-1',
    github_user_id: '99',
    github_login: 'octocat'
  });
  const attestation = await validAttestation();
  const ingest = await externalApi.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      body: { action: 'ingest', attestation }
    }),
    env: { DB: d1 }
  });
  assert.equal(ingest.status, 503);
  const count = d1.sqlite.prepare('SELECT COUNT(*) AS count FROM tier2_attestations').get();
  assert.equal(count.count, 0);
});

test('dispatch fail-closes without GRADER_DISPATCH_TOKEN and returns 202 when configured', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  insertGithubConnection(d1, {
    user_id: 'user-1',
    github_user_id: '99',
    github_login: 'octocat'
  });
  const token = await insertSession(d1, 'user-1');
  const body = {
    action: 'dispatch',
    room_id: 'room-01',
    candidate_repo: 'octocat/Hello-World',
    candidate_commit_sha: CANDIDATE_SHA
  };

  const missing = await externalApi.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      cookie: token,
      body
    }),
    env: { DB: d1 }
  });
  assert.equal(missing.status, 503);

  const dispatched = await withFetch(mockFetch(), () => externalApi.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      cookie: token,
      body
    }),
    env: { DB: d1, GRADER_DISPATCH_TOKEN: 'dispatch-token' }
  }));
  const dispatchedBody = await dispatched.json();
  assert.equal(dispatched.status, 202);
  assert.equal(dispatchedBody.dispatch.grader_repo, GRADER_REPO);
  assert.equal(dispatchedBody.dispatch.candidate_commit_sha, CANDIDATE_SHA);
});

test('Tier 1 honesty is preserved when no Tier 2 record exists', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'Lab Operator' });
  insertGithubConnection(d1, {
    user_id: 'user-1',
    github_user_id: '99',
    github_login: 'octocat'
  });

  const profile = await loadPublicOperatorProfile(d1, {
    id: 'user-1',
    display_name: 'Lab Operator',
    github_login: 'octocat'
  });
  assert.deepEqual(profile.tier2Attestations, []);
  assert.equal(profile.credentialStanding, CREDENTIAL_STANDING.UNVERIFIED);

  const AgentBox = loadProfile();
  const html = AgentBox.OperatorProfile.render({
    ...AgentBox.OperatorProfile.referenceDossier(),
    ...profile,
    showcase: false,
    shareability: 'public'
  });
  assert.match(html, /TIER 1 · CI-CHECKED \(SELF-HOSTED REPO\) · SELF-VERIFIED \/ UNATTESTED/);
  assert.doesNotMatch(html, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  assert.doesNotMatch(html, /Verified Credential \/ 1% OPS/);
  assert.equal(AgentBox.CopyGuard.prestigeCopy(profile), '');

  const standing = credentialStanding({ tier2Attestations: [], tier1Verified: true });
  assert.equal(standing.label, CREDENTIAL_STANDING.TIER1);

  const reference = AgentBox.OperatorProfile.render(AgentBox.OperatorProfile.referenceDossier());
  assert.match(reference, /TIER 1B · KEYLESS OIDC \(LIVE\)/);
  assert.doesNotMatch(reference, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  assert.doesNotMatch(reference, /Verified Credential \/ 1% OPS/);
});

test('operator standing API returns an empty Tier 2 list when the table is missing', async () => {
  const d1 = createMemoryD1();
  d1.sqlite.exec('DROP TABLE tier2_attestations');
  await insertUser(d1, { displayName: 'Lab Operator' });
  insertGithubConnection(d1, {
    user_id: 'user-1',
    github_user_id: '99',
    github_login: 'octocat'
  });
  const profile = await loadPublicOperatorProfile(d1, {
    id: 'user-1',
    display_name: 'Lab Operator',
    github_login: 'octocat'
  });
  assert.deepEqual(profile.tier2Attestations, []);
});
