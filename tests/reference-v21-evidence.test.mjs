import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';

const VERDICT_PATH = 'public/data/v2.1.0/blind_grade_verdict.final.json';
const BUNDLE_PATH = 'public/data/v2.1.0/blind_grade_verdict.sigstore.json';
const EXPECTED_VERDICT_SHA = '5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2';
const EXPECTED_BUNDLE_SHA = '76b9afb90fea69665dc63b9576ef88f01c8f7bcb70bacb7f5f26d046074c7f8a';

function sha256File(path) {
  return crypto.createHash('sha256').update(readFileSync(path)).digest('hex');
}

function renderReference() {
  const ctx = {
    window: { AgentBox: {}, location: { hash: '#/operator/reference', origin: 'https://spaceeggz.com' } },
    document: { querySelectorAll: () => [] },
    URL,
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
  const op = ctx.window.AgentBox.OperatorProfile;
  return op.render(op.referenceDossier());
}

test('Committed v2.1.0 reference artifacts match verified SHA-256 digests', () => {
  assert.equal(existsSync(VERDICT_PATH), true);
  assert.equal(existsSync(BUNDLE_PATH), true);
  assert.equal(sha256File(VERDICT_PATH), EXPECTED_VERDICT_SHA);
  assert.equal(sha256File(BUNDLE_PATH), EXPECTED_BUNDLE_SHA);
  const verdict = JSON.parse(readFileSync(VERDICT_PATH, 'utf8'));
  assert.equal(verdict.github_run_id, '52435837058');
  assert.equal(verdict.candidate_sha, '335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6');
  assert.equal(verdict.grader_sha, 'af7d8ca75d9740701dda438c96f758cd380c18c3');
  assert.equal(verdict.passed, true);
});

test('#/operator/reference promotes live v2.1.0 Run #52435837058 and preserves archived v1.0.0 baseline', () => {
  const html = renderReference();
  assert.doesNotMatch(html, /Awaiting first live/i);
  // v1.0.0 baseline archived intact
  assert.ok(html.includes('bbbd77db858dcebb6cf9fbb956cd35a5af28b709203569a21ef22890e07d71b3'));
  assert.ok(html.includes('52185962686'));
  // v2.1.0 live evidence
  assert.ok(html.includes('52435837058'));
  assert.ok(html.includes('4617564067'));
  assert.ok(html.includes('335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6'));
  assert.ok(html.includes('af7d8ca75d9740701dda438c96f758cd380c18c3'));
  assert.ok(html.includes(EXPECTED_VERDICT_SHA));
  assert.ok(html.includes(EXPECTED_BUNDLE_SHA));
  assert.ok(html.includes('b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b'));
  assert.ok(html.includes('54/54'));
  assert.ok(html.includes('50/50'));
  assert.ok(html.includes('129/129'));
  assert.ok(html.includes('391.527 ms'));
  assert.ok(html.includes('isolation_runtime: runc'));
  assert.ok(html.includes('/data/v2.1.0/blind_grade_verdict.final.json'));
  assert.ok(html.includes('/data/v2.1.0/blind_grade_verdict.sigstore.json'));
  assert.ok(html.includes('@refs/tags/v2.1.0'));
  assert.ok(html.includes('Room 08'));
});
