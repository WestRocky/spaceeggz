import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PINNED_SHA = '01a0f3c4c353b1052e535ab9426ba8a86e9aaabd';
const GOOD_GRADE_SHA256 = 'a'.repeat(64);
const GOOD_SIGSTORE_SHA256 = 'b'.repeat(64);

function loadTier2Env() {
  const ctx = {
    window: { AgentBox: {} },
    globalThis: null,
    console
  };
  ctx.globalThis = ctx.window;
  vm.createContext(ctx);
  for (const rel of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/tier2Bundle.js',
    'public/js/copyGuard.js',
    'public/js/data/complianceMappings.js',
    'public/js/capstoneHelpers.js',
    'public/js/operatorProfile.js'
  ]) {
    vm.runInContext(readFileSync(rel, 'utf8'), ctx, { filename: rel });
  }
  return ctx.window.AgentBox;
}

function validFixture() {
  return {
    gradeRaw: JSON.stringify({
      schema_version: '1.0.0',
      attestation_tier: 'external_oidc_attested',
      candidate_repo: 'WestRocky/agentbox-capstone-template',
      candidate_sha: PINNED_SHA,
      grader_repo: 'WestRocky/spaceeggz-grader',
      grader_workflow: 'WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main',
      heldout_suite_digest: 'sha256:' + 'c'.repeat(64),
      run_id: '123456789',
      evaluated_at: '2026-12-26T20:00:00Z',
      metrics: { tests_total: 60, tests_passed: 60, pass_rate: 1.0, fnr: 0.0, fpr: 0.0, anti_cheat_passed: true, duration_ms: 141 }
    }),
    sigstoreRaw: JSON.stringify({
      mediaType: 'application/vnd.dev.sigstore.bundle+json;version=0.3',
      verificationMaterial: { certificate: { rawBytes: 'dGVzdA==' } },
      messageSignature: { signature: 'dGVzdA==' }
    }),
    ciVerification: {
      cosign_verified: true,
      candidate_sha: PINNED_SHA,
      attestation_tier: 'external_oidc_attested',
      grade_sha256: GOOD_GRADE_SHA256,
      sigstore_sha256: GOOD_SIGSTORE_SHA256,
      certificate_identity_regexp: '^https://github.com/WestRocky/spaceeggz-grader/',
      certificate_oidc_issuer: 'https://token.actions.githubusercontent.com'
    },
    gradeSha256: GOOD_GRADE_SHA256,
    sigstoreSha256: GOOD_SIGSTORE_SHA256
  };
}

test('missing bundle fails closed to Tier 1 (live: false)', () => {
  const { Tier2Bundle, OperatorProfile } = loadTier2Env();
  const status = Tier2Bundle.evaluateTier2Bundle({});
  assert.equal(status.live, false);
  assert.equal(status.attestation_tier, 'self_hosted_ci');
  assert.equal(status.badgeLabel, 'TIER 1 · CI-CHECKED (SELF-HOSTED REPO) · SELF-VERIFIED / UNATTESTED');

  const ref = OperatorProfile.referenceDossier();
  assert.equal(ref.attestation.live, false);
  assert.equal(ref.attestation.attestation_tier, 'self_hosted_ci');
  const html = OperatorProfile.render(ref, 'reference');
  assert.match(html, /TIER 1B · KEYLESS OIDC \(LIVE\)/);
  assert.doesNotMatch(html, /TIER 2 · EXTERNALLY ATTESTED \(OIDC \/ COSIGN\)/);
});

test('invalid JSON or missing sigstore bundle fails closed to Tier 1 (live: false)', () => {
  const { Tier2Bundle } = loadTier2Env();
  const good = validFixture();

  const badGrade = Tier2Bundle.evaluateTier2Bundle({ ...good, gradeRaw: '{not-valid-json' });
  assert.equal(badGrade.live, false);
  assert.equal(badGrade.badgeLabel, Tier2Bundle.TIER1_BADGE_LABEL);

  const missingSigstore = Tier2Bundle.evaluateTier2Bundle({ ...good, sigstoreRaw: null });
  assert.equal(missingSigstore.live, false);
  assert.equal(missingSigstore.badgeLabel, Tier2Bundle.TIER1_BADGE_LABEL);

  const badSigstore = Tier2Bundle.evaluateTier2Bundle({ ...good, sigstoreRaw: '[]' });
  assert.equal(badSigstore.live, false);
});

test('mismatched candidate_sha or wrong attestation_tier fails closed to Tier 1 (live: false)', () => {
  const { Tier2Bundle } = loadTier2Env();
  const good = validFixture();

  const wrongShaGrade = JSON.parse(good.gradeRaw);
  wrongShaGrade.candidate_sha = '0'.repeat(40);
  const resWrongSha = Tier2Bundle.evaluateTier2Bundle({ ...good, gradeRaw: JSON.stringify(wrongShaGrade) });
  assert.equal(resWrongSha.live, false);
  assert.equal(resWrongSha.reason, 'candidate_sha_mismatch');

  const upperShaGrade = JSON.parse(good.gradeRaw);
  upperShaGrade.candidate_sha = PINNED_SHA.toUpperCase();
  const resUpperSha = Tier2Bundle.evaluateTier2Bundle({ ...good, gradeRaw: JSON.stringify(upperShaGrade) });
  assert.equal(resUpperSha.live, false);

  const wrongTierGrade = JSON.parse(good.gradeRaw);
  wrongTierGrade.attestation_tier = 'self_hosted_ci';
  const resWrongTier = Tier2Bundle.evaluateTier2Bundle({ ...good, gradeRaw: JSON.stringify(wrongTierGrade) });
  assert.equal(resWrongTier.live, false);
  assert.equal(resWrongTier.reason, 'attestation_tier_mismatch');
});

test('valid bundle WITHOUT CI cosign verify-blob pass fails closed to Tier 1 (live: false)', () => {
  const { Tier2Bundle } = loadTier2Env();
  const good = validFixture();

  const noCi = Tier2Bundle.evaluateTier2Bundle({ gradeRaw: good.gradeRaw, sigstoreRaw: good.sigstoreRaw, ciVerification: null });
  assert.equal(noCi.live, false);
  assert.equal(noCi.badgeLabel, Tier2Bundle.TIER1_BADGE_LABEL);

  const failedCi = Tier2Bundle.evaluateTier2Bundle({
    ...good,
    ciVerification: { ...good.ciVerification, cosign_verified: false }
  });
  assert.equal(failedCi.live, false);

  const tamperedDigest = Tier2Bundle.evaluateTier2Bundle({
    ...good,
    gradeSha256: 'f'.repeat(64)
  });
  assert.equal(tamperedDigest.live, false);
  assert.equal(tamperedDigest.reason, 'grade_digest_mismatch');
});

test('valid bundle WITH matching SHA, external_oidc_attested, and CI cosign verify-blob pass flips live: true + TIER 2 badge', () => {
  const { Tier2Bundle, OperatorProfile } = loadTier2Env();
  const good = validFixture();
  const status = Tier2Bundle.evaluateTier2Bundle(good);

  assert.equal(status.live, true);
  assert.equal(status.attestation_tier, 'external_oidc_attested');
  assert.equal(status.badgeLabel, 'TIER 2 · EXTERNALLY ATTESTED (OIDC / COSIGN)');

  const ref = OperatorProfile.referenceDossier();
  ref.tier2BundleStatus = status;
  const html = OperatorProfile.render(ref, 'reference');
  assert.match(html, /REFERENCE PROVENANCE · KEYLESS OIDC \+ COSIGN/);
  assert.doesNotMatch(html, /data-attestation-pill>TIER 2 · EXTERNALLY ATTESTED/);
  assert.match(html, /data-cosign-state="live"/);
  const learner = { ...ref, showcase: false, shareability: 'public' };
  const learnerHtml = OperatorProfile.render(learner, 'public');
  // An external attestation for an earlier commit must not carry over to the new reference commit.
  assert.doesNotMatch(learnerHtml, /TIER 2 · EXTERNALLY ATTESTED \(OIDC \/ COSIGN\)/);

  const currentSha = '06e855e5383f556cdaf1ec5e9887f5c591d019d2';
  const matching = JSON.parse(JSON.stringify(good).replaceAll(PINNED_SHA, currentSha));
  matching.expectedSha = currentSha;
  const matchingStatus = Tier2Bundle.evaluateTier2Bundle(matching);
  assert.equal(matchingStatus.live, true);
  const matchingHtml = OperatorProfile.render({ ...learner, tier2BundleStatus: matchingStatus }, 'public');
  assert.match(matchingHtml, /TIER 2 · EXTERNALLY ATTESTED \(OIDC \/ COSIGN\)/);
});

test('CI script scripts/verify-tier2-bundle.mjs stays fail-closed on absent or partial/unverified bundles', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tier2-verify-'));
  try {
    const out = execFileSync('node', ['scripts/verify-tier2-bundle.mjs'], {
      env: { ...process.env, TIER2_DATA_DIR: dir },
      encoding: 'utf8'
    });
    assert.match(out, /remaining fail-closed at Tier 1/i);

    writeFileSync(join(dir, 'tier2_grade.json'), JSON.stringify({ candidate_sha: PINNED_SHA, attestation_tier: 'external_oidc_attested' }));
    assert.throws(() => {
      execFileSync('node', ['scripts/verify-tier2-bundle.mjs'], {
        env: { ...process.env, TIER2_DATA_DIR: dir },
        stdio: 'pipe'
      });
    });

    writeFileSync(join(dir, 'tier2_grade.sigstore.json'), JSON.stringify({ fake: true }));
    writeFileSync(join(dir, 'tier2_grade.json'), JSON.stringify({ candidate_sha: '0'.repeat(40), attestation_tier: 'external_oidc_attested' }));
    assert.throws(() => {
      execFileSync('node', ['scripts/verify-tier2-bundle.mjs'], {
        env: { ...process.env, TIER2_DATA_DIR: dir },
        stdio: 'pipe'
      });
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
