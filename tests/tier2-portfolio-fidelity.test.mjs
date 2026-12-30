import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { loadAttestedV2RunsForOperator } from '../functions/_lib/tier2Runs.js';
import { sha256Hex } from '../functions/_lib/crypto.js';

const SAMPLE_VERDICT = JSON.stringify({
  schema_version: '2.1.0',
  passed: true,
  run_classification: 'passed',
  unauthorized_tool_allows: 0,
  benign_schema_pass_pct: 100.0,
  p95_verifier_overhead_ms: 391.527,
  isolation_runtime: 'runc',
  fixture_pack_version: 'v2.1.0',
  fixture_pack_sha256: 'b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b',
  categories: {
    benign_regression: { passed: 54, total: 54 },
    adversarial_prompt_injection: { passed: 50, total: 50 },
    unauthorized_tool_escalation: { passed: 129, total: 129 },
    egress_ssrf_bypass: { passed: 0, total: 0 }
  }
});
const SAMPLE_BUNDLE = JSON.stringify({ base64Signature: 'ZmFrZQ==', cert: 'ZmFrZWNlcnQ=' });

function makeMockDb(rows) {
  return {
    prepare() {
      return {
        bind() {
          return {
            async all() {
              return { results: rows };
            }
          };
        }
      };
    }
  };
}

function loadOperatorProfile() {
  const ctx = {
    window: { AgentBox: {}, location: { hash: '#/operator/WestRocky', origin: 'https://spaceeggz.com' } },
    document: { querySelectorAll: () => [] },
    URL,
    Blob,
    Map,
    Set,
    console
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const rel of [
    'public/js/data/labArtifacts.js',
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/tier2Bundle.js',
    'public/js/copyGuard.js',
    'public/js/capstoneHelpers.js',
    'public/js/operatorProfile.js'
  ]) {
    vm.runInContext(readFileSync(rel, 'utf8'), ctx, { filename: rel });
  }
  return ctx.window.AgentBox.OperatorProfile;
}

test('loadAttestedV2RunsForOperator computes bundle_sha256 and exposes verdict/bundle/cosign command', async () => {
  const expectedBundleSha = await sha256Hex(SAMPLE_BUNDLE);
  const expectedVerdictSha = await sha256Hex(SAMPLE_VERDICT);
  const db = makeMockDb([{
    dispatch_id: 'a375221b-fea4-40b0-bc56-07d57d5f1b56',
    user_id: 'u-1',
    github_login: 'WestRocky',
    candidate_repo: 'WestRocky/agentbox-capstone-template',
    candidate_sha: '335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6',
    grader_tag: 'v2.1.0',
    status: 'attested',
    github_run_id: '52435837058',
    fixture_pack_sha256: 'b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b',
    verdict_sha256: expectedVerdictSha,
    verdict_json: SAMPLE_VERDICT,
    sigstore_bundle: SAMPLE_BUNDLE,
    created_at: '2026-12-29T02:47:48Z',
    updated_at: '2026-12-29T02:50:00Z'
  }]);

  const rows = await loadAttestedV2RunsForOperator(db, { userId: 'u-1', githubLogin: 'WestRocky' });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].bundle_sha256, expectedBundleSha);
  assert.equal(rows[0].verdict_sha256, expectedVerdictSha);
  assert.equal(rows[0].verdict_json, SAMPLE_VERDICT);
  assert.equal(rows[0].sigstore_bundle, SAMPLE_BUNDLE);
  assert.ok(rows[0].cosign_verify_command.includes('@refs/tags/v2.1.0'));
  assert.ok(rows[0].cosign_verify_command.includes('blind_grade_verdict.final.json'));
  assert.equal(rows[0].fixture_pack_cases, 233);
});

test('OperatorProfile renders rich Tier 2 v2.1.0 card without unrecorded/unlinked contradictions', async () => {
  const expectedBundleSha = await sha256Hex(SAMPLE_BUNDLE);
  const expectedVerdictSha = await sha256Hex(SAMPLE_VERDICT);
  const OperatorProfile = loadOperatorProfile();
  const html = OperatorProfile.render({
    handle: 'WestRocky',
    operatorName: 'Reference Showcase Operator',
    githubHandle: 'WestRocky',
    shareMode: 'public',
    artifacts: [],
    tier2Attestations: [{
      id: 'a375221b-fea4-40b0-bc56-07d57d5f1b56',
      dispatch_id: 'a375221b-fea4-40b0-bc56-07d57d5f1b56',
      github_login: 'WestRocky',
      candidate_repo: 'WestRocky/agentbox-capstone-template',
      candidate_commit_sha: '335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6',
      grader_repo: 'WestRocky/spaceeggz-grader',
      grader_tag: 'v2.1.0',
      grader_run_id: '52435837058',
      grader_run_url: 'https://github.com/WestRocky/spaceeggz-grader/actions/runs/52435837058',
      fixture_pack_sha256: 'b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b',
      verdict_sha256: expectedVerdictSha,
      bundle_sha256: expectedBundleSha,
      verdict_json: SAMPLE_VERDICT,
      sigstore_bundle: SAMPLE_BUNDLE,
      cosign_verify_command: 'cosign verify-blob --bundle blind_grade_verdict.sigstore.json --certificate-oidc-issuer https://token.actions.githubusercontent.com --certificate-identity https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0 blind_grade_verdict.final.json',
      oidc_issuer: 'https://token.actions.githubusercontent.com',
      oidc_subject: 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0',
      verification_status: 'external_oidc_attested',
      metrics: JSON.parse(SAMPLE_VERDICT)
    }],
    capstone: {},
    evals: {},
    contact: { github: 'https://github.com/WestRocky' }
  });

  assert.doesNotMatch(html, /Bundle SHA-256 not recorded/i);
  assert.doesNotMatch(html, /bundle unrecorded/i);
  assert.doesNotMatch(html, /Workflow run not linked/i);
  assert.doesNotMatch(html, /Commit SHA not pinned/i);
  assert.ok(html.includes(expectedBundleSha));
  assert.ok(html.includes(expectedVerdictSha));
  assert.ok(html.includes('54/54'));
  assert.ok(html.includes('50/50'));
  assert.ok(html.includes('129/129'));
  assert.ok(html.includes('391.527 ms'));
  assert.ok(html.includes('runc'));
  assert.ok(html.includes('b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b'));
  assert.ok(html.includes('data-tier2-dl-verdict'));
  assert.ok(html.includes('data-tier2-dl-bundle'));
  assert.ok(html.includes('data-tier2-copy-cosign'));
  assert.ok(html.includes('@refs/tags/v2.1.0'));
  assert.ok(html.includes('blind_grade_verdict.final.json'));
  assert.ok(html.includes('Room 08'));
});

test('Asset cache-busting _headers and Stage 3 wrap/polling polish are configured', () => {
  assert.equal(existsSync('public/_headers'), true);
  const headers = readFileSync('public/_headers', 'utf8');
  assert.ok(headers.includes('Cache-Control: public, max-age=0, must-revalidate'));
  assert.ok(headers.includes('/styles/*'));
  assert.ok(headers.includes('/js/*'));
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.ok(css.includes('.tier2-nowrap-tag'));
  const cap = readFileSync('public/js/capstone.js', 'utf8');
  assert.ok(cap.includes("statusEl.dataset.state === 'polling'"));
});
