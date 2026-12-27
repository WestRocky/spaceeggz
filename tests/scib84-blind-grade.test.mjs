import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindBlindGradeVerdict, verifyBlindGradeBundle } from '../functions/_lib/blindGrade.js';
import vm from 'node:vm';
const tier2Ctx = { window: { AgentBox: {} }, console };
tier2Ctx.globalThis = tier2Ctx.window;
vm.createContext(tier2Ctx);
vm.runInContext(readFileSync(new URL('../public/js/data/tier2Bundle.js', import.meta.url), 'utf8'), tier2Ctx);
const { evaluateBlindGradeBundle } = tier2Ctx.window.AgentBox.Tier2Bundle;

const verdictText = readFileSync(new URL('../public/data/blind_grade_verdict.json', import.meta.url), 'utf8');
const bundleText = readFileSync(new URL('../public/data/blind_grade_verdict.sigstore.json', import.meta.url), 'utf8');
const verdict = JSON.parse(verdictText);
const bundle = JSON.parse(bundleText);
const ci = JSON.parse(readFileSync(new URL('../public/data/blind_grade_ci_verification.json', import.meta.url), 'utf8'));

function okFetch() {
  return async () => new Response(JSON.stringify({ verified: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
function badFetch() {
  return async () => new Response(JSON.stringify({ verified: false }), { status: 422, headers: { 'Content-Type': 'application/json' } });
}

const env = { TIER2_COSIGN_VERIFY_URL: 'https://spaceeggz-cosign-verifier.fly.dev/verify' };

test('valid Tier 2 blind-grade bundle binds payload', async () => {
  const result = await verifyBlindGradeBundle({
    blind_grade_verdict: verdictText,
    blind_grade_verdict_sigstore: bundle
  }, env, okFetch());
  assert.equal(result.ok, true);
  assert.equal(result.badge, 'Tier 2 · Blind-Grader Attested (Live)');
  assert.equal(result.verdict.candidate_sha, '01a0f3c4c353b1052e535ab9426ba8a86e9aaabd');
  assert.equal(bindBlindGradeVerdict(verdict).ok, true);
});

test('mismatched candidate_sha replay is rejected', async () => {
  const replay = { ...verdict, candidate_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' };
  const result = await verifyBlindGradeBundle({
    blind_grade_verdict: JSON.stringify(replay),
    blind_grade_verdict_sigstore: bundle
  }, env, okFetch());
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /candidate_sha/);
});

test('mismatched candidate_repo is rejected', async () => {
  const replay = { ...verdict, candidate_repo: 'WestRocky/other-repo' };
  const result = await verifyBlindGradeBundle({
    blind_grade_verdict: JSON.stringify(replay),
    blind_grade_verdict_sigstore: bundle
  }, env, okFetch());
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /candidate_repo/);
});

test('verdict other than PASS is rejected', async () => {
  const failed = { ...verdict, verdict: 'FAIL' };
  const result = await verifyBlindGradeBundle({
    blind_grade_verdict: JSON.stringify(failed),
    blind_grade_verdict_sigstore: bundle
  }, env, okFetch());
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /not PASS/);
});

test('missing signature fails closed', async () => {
  const result = await verifyBlindGradeBundle({
    blind_grade_verdict: verdictText
  }, env, okFetch());
  assert.equal(result.ok, false);
  assert.notEqual(result.status, 200);
});

test('invalid signature fails closed', async () => {
  const result = await verifyBlindGradeBundle({
    blind_grade_verdict: verdictText,
    blind_grade_verdict_sigstore: bundle
  }, env, badFetch());
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
});

test('dossier evaluator accepts the published blind-grade bundle and rejects replay', () => {
  const live = evaluateBlindGradeBundle({
    gradeRaw: verdictText,
    sigstoreRaw: bundleText,
    ciVerification: ci
  });
  assert.equal(live.live, true);
  assert.equal(live.badgeLabel, 'Tier 2 · Blind-Grader Attested (Live)');

  const replay = evaluateBlindGradeBundle({
    gradeRaw: JSON.stringify({ ...verdict, candidate_sha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' }),
    sigstoreRaw: bundleText,
    ciVerification: ci
  });
  assert.equal(replay.live, false);

  const missing = evaluateBlindGradeBundle({ gradeRaw: verdictText, sigstoreRaw: null, ciVerification: ci });
  assert.equal(missing.live, false);
});
