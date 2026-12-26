#!/usr/bin/env node
/**
 * Fail-closed CI verification gate for published Tier 2 OIDC/Cosign bundles.
 *
 * - If neither public/data/tier2_grade.json nor public/data/tier2_grade.sigstore.json
 *   is present, exits 0 cleanly (honest Tier 1 fail-closed state) and removes any
 *   stale public/data/tier2_ci_verification.json.
 * - If only one file is present, exits non-zero (fail closed).
 * - If both files are present, validates JSON schema/fields + pinned candidate_sha
 *   and runs official `cosign verify-blob`. Writes public/data/tier2_ci_verification.json
 *   ONLY when `cosign verify-blob` succeeds (exit 0); otherwise exits non-zero.
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PINNED_CANDIDATE_SHA = '39f456e6c614fb4a2287f0a61c864392b0a4064c';
const IDENTITY_REGEXP = '^https://github.com/WestRocky/spaceeggz-grader/';
const OIDC_ISSUER = 'https://token.actions.githubusercontent.com';

const dataDir = resolve(process.env.TIER2_DATA_DIR || 'public/data');
const gradePath = resolve(dataDir, 'tier2_grade.json');
const sigstorePath = resolve(dataDir, 'tier2_grade.sigstore.json');
const manifestPath = resolve(dataDir, 'tier2_ci_verification.json');

const hasGrade = existsSync(gradePath);
const hasSigstore = existsSync(sigstorePath);

function removeStaleManifest() {
  if (existsSync(manifestPath)) {
    unlinkSync(manifestPath);
  }
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

if (!hasGrade && !hasSigstore) {
  removeStaleManifest();
  console.log('[verify-tier2-bundle] No published Tier 2 bundle found; remaining fail-closed at Tier 1.');
  process.exit(0);
}

if (!hasGrade || !hasSigstore) {
  removeStaleManifest();
  console.error('[verify-tier2-bundle] FAIL-CLOSED: incomplete Tier 2 bundle (both tier2_grade.json and tier2_grade.sigstore.json are required).');
  process.exit(1);
}

let grade;
let sigstore;
try {
  grade = JSON.parse(readFileSync(gradePath, 'utf8'));
  sigstore = JSON.parse(readFileSync(sigstorePath, 'utf8'));
} catch (err) {
  removeStaleManifest();
  console.error('[verify-tier2-bundle] FAIL-CLOSED: invalid JSON in Tier 2 bundle:', err.message);
  process.exit(1);
}

if (!grade || typeof grade !== 'object' || Array.isArray(grade) || !sigstore || typeof sigstore !== 'object' || Array.isArray(sigstore)) {
  removeStaleManifest();
  console.error('[verify-tier2-bundle] FAIL-CLOSED: Tier 2 bundle files must be JSON objects.');
  process.exit(1);
}

if (grade.candidate_sha !== PINNED_CANDIDATE_SHA) {
  removeStaleManifest();
  console.error(`[verify-tier2-bundle] FAIL-CLOSED: candidate_sha mismatch (got ${grade.candidate_sha}, expected ${PINNED_CANDIDATE_SHA}).`);
  process.exit(1);
}

if (grade.attestation_tier !== 'external_oidc_attested') {
  removeStaleManifest();
  console.error(`[verify-tier2-bundle] FAIL-CLOSED: attestation_tier must be "external_oidc_attested" (got ${grade.attestation_tier}).`);
  process.exit(1);
}

try {
  execFileSync(
    'cosign',
    [
      'verify-blob',
      '--bundle',
      sigstorePath,
      '--certificate-identity-regexp',
      IDENTITY_REGEXP,
      '--certificate-oidc-issuer',
      OIDC_ISSUER,
      gradePath
    ],
    { stdio: 'inherit' }
  );
} catch (err) {
  removeStaleManifest();
  console.error('[verify-tier2-bundle] FAIL-CLOSED: cosign verify-blob failed.');
  process.exit(1);
}

const manifest = {
  cosign_verified: true,
  candidate_sha: grade.candidate_sha,
  attestation_tier: grade.attestation_tier,
  grade_sha256: sha256File(gradePath),
  sigstore_sha256: sha256File(sigstorePath),
  certificate_identity_regexp: IDENTITY_REGEXP,
  certificate_oidc_issuer: OIDC_ISSUER,
  verified_at_utc: new Date().toISOString()
};

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('[verify-tier2-bundle] Verified Tier 2 bundle via cosign verify-blob.');
