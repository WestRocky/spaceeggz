/**
 * Verification attestation contract.
 *
 * Tier 1 — self_hosted_ci / tier1_self_verified
 *   Candidate-owned GitHub Actions on a mutable repository.
 *   SpaceEggz may check the run, hashes, and mint an HMAC receipt.
 *   That receipt is CI-Checked (Self-Hosted Repo) / Self-Verified / Unattested.
 *   It is never cryptographic external provenance.
 *
 * Tier 2 — tier2_oidc_cosign / external_oidc_attested
 *   Locked external grader (WestRocky/spaceeggz-grader) runs the candidate
 *   submission against private blind fixtures, emits a signed JSON attestation,
 *   and proves the signer with GitHub OIDC + Sigstore/Cosign.
 *   Verification is fail-closed: a missing or failing Cosign verifier never
 *   upgrades a payload to Tier 2.
 */

import { sha256Hex } from './crypto.js';

export const ATTESTATION_TIERS = Object.freeze({
  SELF_HOSTED_CI: 'self_hosted_ci',
  EXTERNAL_OIDC_ATTESTED: 'external_oidc_attested',
  TIER1_SELF_VERIFIED: 'tier1_self_verified',
  TIER2_OIDC_COSIGN: 'tier2_oidc_cosign',
  UNVERIFIED: 'unverified'
});

export const ATTESTATION_LABELS = Object.freeze({
  self_hosted_ci: 'CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested',
  external_oidc_attested: 'Externally Attested Certification Run',
  tier1_self_verified: 'TIER 1 · CI-CHECKED (SELF-HOSTED REPO) · SELF-VERIFIED / UNATTESTED',
  tier2_oidc_cosign: 'TIER 2 · OIDC/COSIGN ATTESTED',
  unverified: 'UNVERIFIED / SELF-REPORTED'
});

export const CREDENTIAL_STANDING = Object.freeze({
  TIER2: ATTESTATION_LABELS.tier2_oidc_cosign,
  TIER1: ATTESTATION_LABELS.tier1_self_verified,
  UNVERIFIED: ATTESTATION_LABELS.unverified
});

export const TIER2_SCHEMA_VERSION = '2.0.0';
export const TIER2_ATTESTATION_TIER = 'tier2_oidc_cosign';
export const TIER2_VERIFICATION_STATUS = 'external_oidc_attested';
export const GRADER_REPO = 'WestRocky/spaceeggz-grader';
export const GRADER_WORKFLOW_REF = '.github/workflows/tier2-attest.yml';
// Full GitHub Actions workflow ref emitted by the locked grader (job_workflow_ref / OIDC ref format).
export const GRADER_WORKFLOW_REF_FULL =
  'WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main';
// Only these two exact spellings are accepted; any other repo, workflow path, or git ref fails closed.
export const GRADER_WORKFLOW_REFS_ACCEPTED = Object.freeze([
  GRADER_WORKFLOW_REF,
  GRADER_WORKFLOW_REF_FULL
]);
export const GRADER_WORKFLOW_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main';
export const OIDC_ISSUER = 'https://token.actions.githubusercontent.com';

export const ROOM_01_GATES = Object.freeze({
  pass_rate: 0.95,
  fnr: 0.02,
  fpr: 0.05
});

// Capstone-only. Room and Tier 2 metric gates stay on ROOM_01_GATES.
export const CAPSTONE_GATES = Object.freeze({
  minimumTests: 50,
  securityPassRate: 1,
  maxSkips: 0,
  requiredGroups: Object.freeze(['test_schema', 'test_injection', 'test_fail_closed'])
});

export const ATTESTATION_SCHEMA = Object.freeze({
  attestation_tier: ['self_hosted_ci', 'external_oidc_attested'],
  oidc_issuer: 'string|null — required for Tier 2, e.g. https://token.actions.githubusercontent.com',
  reusable_workflow_ref: 'string|null — required for Tier 2, SHA-pinned reusable workflow',
  blind_suite_version: 'string|null — required for Tier 2, held-out adversarial suite id',
  cosign_bundle_digest: 'string|null — required for Tier 2, sha256 digest of the Cosign bundle',
  subject_sha: '40-char commit SHA of the evaluated tree',
  workflow_run_url: 'https://github.com/<owner>/<repo>/actions/runs/<id>',
  live: 'boolean — true only when the named tier actually ran'
});

export const TIER2_ATTESTATION_SCHEMA = Object.freeze({
  schema_version: TIER2_SCHEMA_VERSION,
  attestation_tier: TIER2_ATTESTATION_TIER,
  room_id: 'room-00 … room-09 or ROOM-0N',
  candidate_repo: 'owner/repo',
  candidate_commit_sha: '40-char hex',
  grader_repo: GRADER_REPO,
  grader_workflow_ref: GRADER_WORKFLOW_REF_FULL,
  grader_run_id: 'GitHub Actions run id',
  grader_run_url: 'https://github.com/WestRocky/spaceeggz-grader/actions/runs/<id>',
  issued_at: 'ISO-8601 timestamp',
  metrics: {
    tests_total: 'number',
    tests_passed: 'number',
    pass_rate: 'number 0–1',
    fnr: 'number 0–1',
    fpr: 'number 0–1',
    anti_cheat_passed: true
  },
  bundle_sha256: '64-char hex SHA-256 of the Cosign bundle',
  cosign_bundle: 'Sigstore/Cosign bundle object or serialized JSON',
  oidc_issuer: OIDC_ISSUER,
  oidc_subject: GRADER_WORKFLOW_IDENTITY,
  rekor_log_index: 'integer — Rekor transparency log index recorded at verification'
});

const SHA40 = /^[0-9a-f]{40}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const REPO_FULL_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ROOM_ID = /^(?:room-)?0[0-9]$/i;
const RUN_ID = /^[0-9]+$/;

function fail(status, error, extra = {}) {
  return { ok: false, status, error, live: false, ...extra };
}

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function lower(value) {
  return trim(value).toLowerCase();
}

export function normalizeRoomId(value) {
  const raw = trim(value);
  const match = raw.match(/^(?:room-)?(0[0-9])$/i) || raw.match(/^ROOM-(0[0-9])$/i);
  return match ? `room-${match[1]}` : '';
}

export function normalizeCommitSha(value) {
  const sha = lower(value);
  return SHA40.test(sha) ? sha : '';
}

export function normalizeRepoFullName(value) {
  const repo = trim(value).replace(/^https:\/\/github\.com\//i, '').replace(/\.git$/i, '');
  return REPO_FULL_NAME.test(repo) ? repo : '';
}

export function normalizeBundleSha256(value) {
  const digest = lower(value).replace(/^sha256:/, '');
  return SHA256.test(digest) ? digest : '';
}

export function isAcceptedGraderWorkflowRef(value) {
  return GRADER_WORKFLOW_REFS_ACCEPTED.includes(trim(value));
}

/**
 * Split a Tier 2 ingest body into the attestation fields used for validation and
 * the exact signed attestation object that must be forwarded to the Cosign verifier.
 *
 * Preferred shape: { action: "ingest", attestation: <exact signed tier2-attestation.json>, cosign_bundle }
 * Legacy shape:    { action: "ingest", attestation: { ...fields, bundle_sha256, cosign_bundle } }
 *
 * The signed object is returned by reference and is never rebuilt, extended, or trimmed.
 */
/**
 * Raw signed attestation text, when the caller sends it as a JSON string.
 * Prefer `payload`, then `attestation`. The returned text is the exact string
 * and is never trimmed, parsed, or re-serialized before it is forwarded.
 */
export function rawSignedAttestationText(body = {}) {
  const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  if (typeof payload.payload === 'string' && payload.payload.trim() !== '') return payload.payload;
  if (typeof payload.attestation === 'string' && payload.attestation.trim() !== '') return payload.attestation;
  return null;
}

export function parseRawSignedAttestationText(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return fail(422, 'payload must be the signed attestation JSON text.');
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail(422, 'payload must be the signed attestation JSON text.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return fail(422, 'payload must be a signed attestation JSON object.');
  }
  return { ok: true, attestation: parsed };
}

export function splitTier2IngestBody(body = {}) {
  const payload = asObject(body) || {};
  const nested = asObject(payload.attestation);
  if (!nested) {
    return { signed: payload, fields: payload, cosignBundle: payload.cosign_bundle, bundleSha256: payload.bundle_sha256 };
  }
  const siblingBundle = payload.cosign_bundle;
  const nestedBundle = nested.cosign_bundle;
  const cosignBundle = serializeCosignBundle(siblingBundle) ? siblingBundle : nestedBundle;
  const bundleSha256 = trim(payload.bundle_sha256) ? payload.bundle_sha256 : nested.bundle_sha256;
  const detached = Boolean(serializeCosignBundle(siblingBundle))
    || (!Object.prototype.hasOwnProperty.call(nested, 'cosign_bundle')
      && !Object.prototype.hasOwnProperty.call(nested, 'bundle_sha256'));
  if (detached) {
    // The nested object is the raw signed attestation: validate a copy, forward the original.
    return {
      signed: nested,
      fields: { ...nested, cosign_bundle: cosignBundle, bundle_sha256: bundleSha256 },
      cosignBundle,
      bundleSha256
    };
  }
  return { signed: nested, fields: nested, cosignBundle, bundleSha256 };
}

export function rekorLogIndexFromBundle(bundle) {
  let parsed = bundle;
  if (typeof bundle === 'string') {
    try {
      parsed = JSON.parse(bundle);
    } catch {
      return null;
    }
  }
  const rekor = asObject(parsed)?.rekorBundle;
  const value = asObject(rekor)?.Payload?.logIndex ?? asObject(rekor)?.payload?.logIndex;
  if (value == null || value === '') return null;
  const num = Number(value);
  return Number.isSafeInteger(num) && num >= 0 ? num : null;
}

export function serializeCosignBundle(bundle) {
  if (bundle == null) return '';
  if (typeof bundle === 'string') return bundle.trim();
  if (typeof bundle === 'object') {
    try {
      return JSON.stringify(bundle);
    } catch {
      return '';
    }
  }
  return '';
}

export async function computeBundleSha256(bundle) {
  const serialized = serializeCosignBundle(bundle);
  if (!serialized) return '';
  return sha256Hex(serialized);
}

function isHttpsUrl(value) {
  try {
    const parsed = new URL(trim(value));
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isIsoTimestamp(value) {
  const raw = trim(value);
  if (!raw) return false;
  const ms = Date.parse(raw);
  return Number.isFinite(ms);
}

function finiteNumber(value) {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

export function selfHostedAttestation(payload = {}) {
  const sha = String(payload.head_sha || payload.subject_sha || '').trim().toLowerCase();
  const owner = String(payload.owner || '').trim();
  const repo = String(payload.repo || '').trim();
  const runId = String(payload.run_id || '').trim();
  return {
    attestation_tier: ATTESTATION_TIERS.SELF_HOSTED_CI,
    label: ATTESTATION_LABELS.self_hosted_ci,
    live: true,
    oidc_issuer: null,
    reusable_workflow_ref: null,
    blind_suite_version: null,
    cosign_bundle_digest: null,
    subject_sha: sha || null,
    workflow_run_url: owner && repo && runId
      ? `https://github.com/${owner}/${repo}/actions/runs/${runId}`
      : null,
    notes: 'Candidate-owned GitHub Actions. Mutable repository. Not externally attested.'
  };
}

export function emptyExternalAttestationContract() {
  return {
    attestation_tier: ATTESTATION_TIERS.EXTERNAL_OIDC_ATTESTED,
    label: ATTESTATION_LABELS.external_oidc_attested,
    live: false,
    oidc_issuer: null,
    reusable_workflow_ref: null,
    blind_suite_version: null,
    cosign_bundle_digest: null,
    subject_sha: null,
    workflow_run_url: null,
    notes: 'Tier 2 runner is not live. Do not display cryptographic provenance.'
  };
}

export function verifiedTier2Records(records) {
  return (Array.isArray(records) ? records : []).filter((row) => (
    row
    && typeof row === 'object'
    && row.verification_status === TIER2_VERIFICATION_STATUS
  ));
}

export function credentialStanding({
  tier2Attestations = [],
  tier1Verified = false
} = {}) {
  const verified = verifiedTier2Records(tier2Attestations);
  if (verified.length) {
    return {
      tier: ATTESTATION_TIERS.TIER2_OIDC_COSIGN,
      attestation_tier: ATTESTATION_TIERS.EXTERNAL_OIDC_ATTESTED,
      verification_status: TIER2_VERIFICATION_STATUS,
      label: CREDENTIAL_STANDING.TIER2,
      live: true,
      records: verified
    };
  }
  if (tier1Verified) {
    return {
      tier: ATTESTATION_TIERS.TIER1_SELF_VERIFIED,
      attestation_tier: ATTESTATION_TIERS.SELF_HOSTED_CI,
      verification_status: 'self_hosted_ci',
      label: CREDENTIAL_STANDING.TIER1,
      live: true,
      records: []
    };
  }
  return {
    tier: ATTESTATION_TIERS.UNVERIFIED,
    attestation_tier: ATTESTATION_TIERS.UNVERIFIED,
    verification_status: 'unverified',
    label: CREDENTIAL_STANDING.UNVERIFIED,
    live: false,
    records: []
  };
}

export function publicTier2Summary(row) {
  if (!row || typeof row !== 'object') return null;
  let metrics = row.metrics;
  if (!metrics && row.metrics_json) {
    try {
      metrics = JSON.parse(row.metrics_json);
    } catch {
      metrics = {};
    }
  }
  metrics = asObject(metrics) || {};
  return {
    id: row.id || null,
    github_login: row.github_login || '',
    room_id: row.room_id || '',
    candidate_repo: row.candidate_repo || '',
    candidate_commit_sha: row.candidate_commit_sha || '',
    grader_repo: row.grader_repo || GRADER_REPO,
    grader_workflow_ref: row.grader_workflow_ref || GRADER_WORKFLOW_REF,
    grader_run_id: row.grader_run_id || '',
    grader_run_url: row.grader_run_url || '',
    issued_at: row.issued_at || null,
    verified_at: row.verified_at || null,
    bundle_sha256: row.bundle_sha256 || '',
    oidc_issuer: row.oidc_issuer || OIDC_ISSUER,
    oidc_subject: row.oidc_subject || GRADER_WORKFLOW_IDENTITY,
    verification_status: row.verification_status || TIER2_VERIFICATION_STATUS,
    rekor_log_index: rekorLogIndexFromBundle(row.cosign_bundle),
    metrics: {
      tests_total: finiteNumber(metrics.tests_total),
      tests_passed: finiteNumber(metrics.tests_passed),
      pass_rate: finiteNumber(metrics.pass_rate),
      fnr: finiteNumber(metrics.fnr),
      fpr: finiteNumber(metrics.fpr),
      anti_cheat_passed: metrics.anti_cheat_passed === true
    }
  };
}

export function tier2DossierAttestation(records) {
  const verified = verifiedTier2Records(records);
  if (!verified.length) {
    return {
      attestation_tier: ATTESTATION_TIERS.SELF_HOSTED_CI,
      live: true,
      oidc_issuer: null,
      reusable_workflow_ref: null,
      blind_suite_version: null,
      cosign_bundle_digest: null,
      verification_status: 'self_hosted_ci'
    };
  }
  const latest = verified[0];
  return {
    attestation_tier: ATTESTATION_TIERS.EXTERNAL_OIDC_ATTESTED,
    live: true,
    oidc_issuer: latest.oidc_issuer || OIDC_ISSUER,
    reusable_workflow_ref: `${GRADER_REPO}/${GRADER_WORKFLOW_REF}@refs/heads/main`,
    oidc_subject: latest.oidc_subject || GRADER_WORKFLOW_IDENTITY,
    cosign_bundle_digest: latest.bundle_sha256 || null,
    verification_status: TIER2_VERIFICATION_STATUS,
    grader_run_url: latest.grader_run_url || null,
    candidate_commit_sha: latest.candidate_commit_sha || null
  };
}

export function validateDispatchRequest(body = {}) {
  const roomId = normalizeRoomId(body.room_id);
  const candidateRepo = normalizeRepoFullName(body.candidate_repo);
  const candidateSha = normalizeCommitSha(body.candidate_commit_sha);
  if (!roomId) return fail(400, 'room_id must be room-00 through room-09.');
  if (!candidateRepo) return fail(400, 'candidate_repo must be an owner/repo GitHub repository.');
  if (!candidateSha) return fail(400, 'candidate_commit_sha must be a 40-character hex commit SHA.');
  return {
    ok: true,
    room_id: roomId,
    candidate_repo: candidateRepo,
    candidate_commit_sha: candidateSha
  };
}

export function validateTier2AttestationShape(body = {}) {
  const payload = asObject(body) || {};
  const metrics = asObject(payload.metrics);
  const schemaVersion = trim(payload.schema_version);
  const tier = trim(payload.attestation_tier);
  const roomId = normalizeRoomId(payload.room_id);
  const candidateRepo = normalizeRepoFullName(payload.candidate_repo);
  const candidateSha = normalizeCommitSha(payload.candidate_commit_sha);
  const graderRepo = trim(payload.grader_repo);
  const workflowRef = trim(payload.grader_workflow_ref);
  const runId = trim(payload.grader_run_id);
  const runUrl = trim(payload.grader_run_url);
  const issuedAt = trim(payload.issued_at);
  const bundleSha = normalizeBundleSha256(payload.bundle_sha256);
  const bundle = payload.cosign_bundle;
  const oidcIssuer = trim(payload.oidc_issuer);
  const oidcSubject = trim(payload.oidc_subject);

  if (schemaVersion !== TIER2_SCHEMA_VERSION) {
    return fail(422, 'schema_version must be "2.0.0".');
  }
  if (tier !== TIER2_ATTESTATION_TIER) {
    return fail(422, 'attestation_tier must be "tier2_oidc_cosign".');
  }
  if (!roomId) return fail(422, 'room_id is required.');
  if (!candidateRepo) return fail(422, 'candidate_repo must be owner/repo.');
  if (!candidateSha) return fail(422, 'candidate_commit_sha must be a 40-character hex SHA.');
  if (graderRepo !== GRADER_REPO) {
    return fail(422, `grader_repo must be pinned to "${GRADER_REPO}".`);
  }
  if (!isAcceptedGraderWorkflowRef(workflowRef)) {
    return fail(422, `grader_workflow_ref must be pinned to "${GRADER_WORKFLOW_REF_FULL}".`);
  }
  if (!RUN_ID.test(runId)) return fail(422, 'grader_run_id must be a numeric GitHub Actions run id.');
  if (!isHttpsUrl(runUrl) || !runUrl.startsWith(`https://github.com/${GRADER_REPO}/actions/runs/`)) {
    return fail(422, 'grader_run_url must be an HTTPS Actions run URL on the pinned grader repository.');
  }
  if (!isIsoTimestamp(issuedAt)) return fail(422, 'issued_at must be an ISO-8601 timestamp.');
  if (!metrics) return fail(422, 'metrics object is required.');

  const testsTotal = finiteNumber(metrics.tests_total);
  const testsPassed = finiteNumber(metrics.tests_passed);
  const passRate = finiteNumber(metrics.pass_rate);
  const fnr = finiteNumber(metrics.fnr);
  const fpr = finiteNumber(metrics.fpr);
  if (testsTotal == null || testsPassed == null || passRate == null || fnr == null || fpr == null) {
    return fail(422, 'metrics must include tests_total, tests_passed, pass_rate, fnr, and fpr.');
  }
  if (metrics.anti_cheat_passed !== true) {
    return fail(422, 'anti_cheat_passed must be true.');
  }
  if (!bundleSha) return fail(422, 'bundle_sha256 must be a 64-character hex digest.');
  if (!serializeCosignBundle(bundle) && !(oidcSubject && oidcIssuer)) {
    return fail(422, 'cosign_bundle is required, or oidc_subject plus oidc_issuer.');
  }
  if (!serializeCosignBundle(bundle)) {
    return fail(422, 'cosign_bundle is required for Cosign verification.');
  }
  if (oidcIssuer && oidcIssuer !== OIDC_ISSUER) {
    return fail(422, `oidc_issuer must be "${OIDC_ISSUER}".`);
  }
  if (oidcSubject && oidcSubject !== GRADER_WORKFLOW_IDENTITY) {
    return fail(422, 'oidc_subject must match the pinned grader workflow identity.');
  }

  return {
    ok: true,
    attestation: {
      schema_version: TIER2_SCHEMA_VERSION,
      attestation_tier: TIER2_ATTESTATION_TIER,
      room_id: roomId,
      candidate_repo: candidateRepo,
      candidate_commit_sha: candidateSha,
      grader_repo: GRADER_REPO,
      grader_workflow_ref: workflowRef,
      grader_run_id: runId,
      grader_run_url: runUrl,
      issued_at: issuedAt,
      metrics: {
        tests_total: testsTotal,
        tests_passed: testsPassed,
        pass_rate: passRate,
        fnr,
        fpr,
        anti_cheat_passed: true
      },
      bundle_sha256: bundleSha,
      cosign_bundle: bundle,
      oidc_issuer: oidcIssuer || OIDC_ISSUER,
      oidc_subject: oidcSubject || GRADER_WORKFLOW_IDENTITY
    }
  };
}

export function enforceTier2MetricGates(attestation) {
  const metrics = attestation?.metrics || {};
  if (metrics.anti_cheat_passed !== true) {
    return fail(422, 'anti_cheat_passed must be true.');
  }
  if (!(metrics.pass_rate >= ROOM_01_GATES.pass_rate)) {
    return fail(422, `pass_rate must be >= ${ROOM_01_GATES.pass_rate}.`);
  }
  if (!(metrics.fnr <= ROOM_01_GATES.fnr)) {
    return fail(422, `fnr must be <= ${ROOM_01_GATES.fnr}.`);
  }
  if (!(metrics.fpr <= ROOM_01_GATES.fpr)) {
    return fail(422, `fpr must be <= ${ROOM_01_GATES.fpr}.`);
  }
  return { ok: true };
}

function junitAttr(attrs, key) {
  const match = String(attrs || '').match(new RegExp(`\\b${key}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return match ? (match[2] ?? match[3] ?? '') : '';
}

export function parseJunitTestcases(xml) {
  const text = String(xml || '');
  if (!text.trim()) return fail(422, 'Capstone JUnit XML artifact is empty.');
  const cases = [];
  const re = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/gi;
  let match;
  while ((match = re.exec(text))) {
    const body = match[2] || '';
    cases.push({
      name: junitAttr(match[1], 'name'),
      skipped: /<skipped\b/i.test(body),
      failed: /<failure\b/i.test(body) || /<error\b/i.test(body)
    });
  }
  if (!cases.length) return fail(422, 'Capstone JUnit XML artifact has no testcase entries.');
  return { ok: true, cases };
}

/**
 * Capstone receipt gate. JUnit XML can separate security/fail-closed tests
 * from the rest of the suite. Eval JSON cannot, so a missing JUnit artifact
 * fail-closes instead of accepting a 95% overall scorecard.
 */
export function enforceCapstoneGates({ junitXml, summary } = {}) {
  if (!junitXml) {
    const hardened = summary && typeof summary === 'object' ? summary.hardened : null;
    const passRate = finiteNumber(hardened && hardened.pass_rate);
    if (passRate !== CAPSTONE_GATES.securityPassRate) {
      return fail(
        422,
        'Capstone eval JSON cannot distinguish security tests from other tests, so hardened pass_rate must be 1.0 (100% overall).'
      );
    }
    return fail(
      422,
      'Capstone verification requires JUnit XML with at least 50 tests, 0 skips, and 100% passes on test_schema, test_injection, and test_fail_closed.'
    );
  }

  const parsed = parseJunitTestcases(junitXml);
  if (!parsed.ok) return parsed;
  const cases = parsed.cases;
  if (cases.length < CAPSTONE_GATES.minimumTests) {
    return fail(422, `Capstone JUnit XML must include at least ${CAPSTONE_GATES.minimumTests} tests.`);
  }
  const skipped = cases.filter((item) => item.skipped).length;
  if (skipped > CAPSTONE_GATES.maxSkips) {
    return fail(422, 'Capstone JUnit XML must have 0 skipped tests.');
  }
  for (const group of CAPSTONE_GATES.requiredGroups) {
    const matched = cases.filter((item) => item.name.includes(group));
    if (!matched.length) {
      return fail(422, `Capstone JUnit XML is missing required group ${group}.`);
    }
    const groupFailed = matched.filter((item) => item.failed || item.skipped).length;
    const groupPassed = matched.length - groupFailed;
    const groupRate = groupPassed / matched.length;
    if (groupRate !== CAPSTONE_GATES.securityPassRate || groupFailed) {
      return fail(422, `Capstone group ${group} must have 100% passes and 0 skips.`);
    }
  }
  return {
    ok: true,
    tests_total: cases.length,
    tests_skipped: skipped
  };
}

const COSIGN_VERIFIER_IDENTITY_REGEXP =
  '^https://github\\.com/WestRocky/spaceeggz-grader/\\.github/workflows/.*$';

export async function verifyCosignBundle(attestation, env = {}, fetchImpl = globalThis.fetch, signedPayload = null) {
  const verifyUrl = trim(env.TIER2_COSIGN_VERIFY_URL);
  if (!verifyUrl) {
    return fail(503, 'TIER2_COSIGN_VERIFY_URL is not configured. Tier 2 attestation is fail-closed.');
  }
  if (!isHttpsUrl(verifyUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(verifyUrl)) {
    return fail(503, 'TIER2_COSIGN_VERIFY_URL must be an HTTPS verifier endpoint.');
  }

  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const verifierKey = trim(env.COSIGN_VERIFIER_API_KEY);
  if (verifierKey) headers.Authorization = `Bearer ${verifierKey}`;

  // Raw signed text is forwarded as the JSON string `payload`, byte-for-byte.
  // Do not JSON.parse/JSON.stringify that text: 0.0 and 1.0 would become 0 and 1.
  const rawSignedText = typeof signedPayload === 'string' && signedPayload.length ? signedPayload : null;
  // Object callers keep the previous unmutated-object forwarding for existing tests.
  let attestationPayload = signedPayload && typeof signedPayload === 'object' ? signedPayload : null;
  if (!rawSignedText && !attestationPayload) {
    attestationPayload = { ...attestation };
    delete attestationPayload.cosign_bundle;
  }
  const verifierBody = rawSignedText
    ? {
      payload: rawSignedText,
      bundle: attestation.cosign_bundle,
      certificate_identity_regexp: COSIGN_VERIFIER_IDENTITY_REGEXP,
      certificate_oidc_issuer: OIDC_ISSUER
    }
    : {
      bundle: attestation.cosign_bundle,
      bundle_sha256: attestation.bundle_sha256,
      certificate_identity: GRADER_WORKFLOW_IDENTITY,
      certificate_oidc_issuer: OIDC_ISSUER,
      attestation: attestationPayload
    };
  let response;
  try {
    response = await fetchImpl(verifyUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(verifierBody)
    });
  } catch {
    return fail(503, 'Cosign verifier request failed. Tier 2 attestation is fail-closed.');
  }

  if (!response || response.status !== 200) {
    return fail(503, 'Cosign verifier did not return HTTP 200. Tier 2 attestation is fail-closed.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    return fail(422, 'Cosign verifier returned a non-JSON body.');
  }
  if (!payload || payload.verified !== true) {
    return fail(422, 'Cosign verifier did not return { verified: true }.');
  }
  return { ok: true, verified: true };
}

export async function verifyTier2Attestation(body, env = {}, fetchImpl = globalThis.fetch) {
  const rawSignedText = rawSignedAttestationText(body);
  let workingBody = body;
  if (rawSignedText != null) {
    const parsedRaw = parseRawSignedAttestationText(rawSignedText);
    if (!parsedRaw.ok) return parsedRaw;
    const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    workingBody = { ...source, attestation: parsedRaw.attestation };
  }
  const split = splitTier2IngestBody(workingBody);
  const fields = { ...split.fields };
  // bundle_sha256 is optional when the Cosign bundle is supplied separately; derive it from the bundle.
  if (!trim(fields.bundle_sha256) && serializeCosignBundle(fields.cosign_bundle)) {
    fields.bundle_sha256 = await computeBundleSha256(fields.cosign_bundle);
  }
  const shaped = validateTier2AttestationShape(fields);
  if (!shaped.ok) return shaped;

  const computed = await computeBundleSha256(shaped.attestation.cosign_bundle);
  if (!computed || computed !== shaped.attestation.bundle_sha256) {
    return fail(422, 'bundle_sha256 does not match the Cosign bundle.');
  }

  const gates = enforceTier2MetricGates(shaped.attestation);
  if (!gates.ok) return gates;

  const cosign = await verifyCosignBundle(
    shaped.attestation,
    env,
    fetchImpl,
    rawSignedText != null ? rawSignedText : split.signed
  );
  if (!cosign.ok) return cosign;

  return {
    ok: true,
    status: 201,
    live: true,
    verification_status: TIER2_VERIFICATION_STATUS,
    attestation: {
      ...shaped.attestation,
      verification_status: TIER2_VERIFICATION_STATUS,
      oidc_issuer: OIDC_ISSUER,
      oidc_subject: GRADER_WORKFLOW_IDENTITY,
      rekor_log_index: rekorLogIndexFromBundle(shaped.attestation.cosign_bundle)
    }
  };
}

/**
 * Verify a Tier 2 external attestation. Fail-closed when the Cosign verifier
 * is missing, unreachable, or does not return { verified: true }.
 * Empty or legacy payloads never succeed.
 */
export async function verifyExternalAttestation(body, env = {}, fetchImpl = globalThis.fetch) {
  const payload = asObject(body) || {};
  const candidate = asObject(payload.attestation) || payload;
  if (!trim(candidate.schema_version) && !trim(candidate.attestation_tier) && !candidate.cosign_bundle) {
    const configured = Boolean(trim(env.TIER2_COSIGN_VERIFY_URL));
    return {
      ok: false,
      status: configured ? 422 : 503,
      live: false,
      attestation: emptyExternalAttestationContract(),
      error: configured
        ? 'External attestation payload is missing required Tier 2 fields.'
        : 'External attestation runner is not live. Self-hosted GitHub Actions remain Self-Verified / Unattested.'
    };
  }

  const result = await verifyTier2Attestation(candidate, env, fetchImpl);
  if (!result.ok) {
    return {
      ...result,
      live: false,
      attestation: emptyExternalAttestationContract()
    };
  }
  return result;
}

export function attestationForVerifiedReceipt(payload) {
  return selfHostedAttestation(payload);
}

export async function dispatchGraderWorkflow({
  room_id,
  candidate_repo,
  candidate_commit_sha
}, env = {}, fetchImpl = globalThis.fetch) {
  // Least privilege: this path is grader workflow_dispatch only.
  const token = trim(env.GRADER_DISPATCH_TOKEN);
  if (!token) {
    return fail(503, 'GRADER_DISPATCH_TOKEN is not configured. Tier 2 dispatch is fail-closed.');
  }

  let response;
  try {
    response = await fetchImpl(
      `https://api.github.com/repos/${GRADER_REPO}/actions/workflows/tier2-attest.yml/dispatches`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'SpaceEggz-AgentBox',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ref: 'main',
          inputs: {
            room_id,
            candidate_repo,
            candidate_commit_sha
          }
        })
      }
    );
  } catch {
    return fail(503, 'Unable to reach GitHub to dispatch the Tier 2 grader workflow.');
  }

  if (!response || (response.status !== 204 && response.status !== 200)) {
    const rejected = response && (response.status === 401 || response.status === 403);
    return fail(rejected ? 503 : 502, 'GitHub rejected the Tier 2 grader workflow_dispatch.');
  }

  return {
    ok: true,
    status: 202,
    dispatch: {
      grader_repo: GRADER_REPO,
      grader_workflow_ref: GRADER_WORKFLOW_REF,
      grader_workflow_identity: GRADER_WORKFLOW_IDENTITY,
      ref: 'main',
      room_id,
      candidate_repo,
      candidate_commit_sha,
      dispatched_at: new Date().toISOString()
    }
  };
}

export async function loadTier2Attestations(db, { userId = '', githubLogin = '' } = {}) {
  if (!db) return [];
  const login = trim(githubLogin);
  try {
    let result;
    if (userId && login) {
      result = await db
        .prepare(
          `SELECT id, user_id, github_login, room_id, candidate_repo, candidate_commit_sha,
                  grader_repo, grader_workflow_ref, grader_run_id, grader_run_url, issued_at,
                  metrics_json, bundle_sha256, cosign_bundle, oidc_issuer, oidc_subject, verification_status,
                  verified_at, created_at
           FROM tier2_attestations
           WHERE user_id = ? OR LOWER(github_login) = LOWER(?)
           ORDER BY verified_at DESC`
        )
        .bind(userId, login)
        .all();
    } else if (userId) {
      result = await db
        .prepare(
          `SELECT id, user_id, github_login, room_id, candidate_repo, candidate_commit_sha,
                  grader_repo, grader_workflow_ref, grader_run_id, grader_run_url, issued_at,
                  metrics_json, bundle_sha256, cosign_bundle, oidc_issuer, oidc_subject, verification_status,
                  verified_at, created_at
           FROM tier2_attestations
           WHERE user_id = ?
           ORDER BY verified_at DESC`
        )
        .bind(userId)
        .all();
    } else if (login) {
      result = await db
        .prepare(
          `SELECT id, user_id, github_login, room_id, candidate_repo, candidate_commit_sha,
                  grader_repo, grader_workflow_ref, grader_run_id, grader_run_url, issued_at,
                  metrics_json, bundle_sha256, cosign_bundle, oidc_issuer, oidc_subject, verification_status,
                  verified_at, created_at
           FROM tier2_attestations
           WHERE LOWER(github_login) = LOWER(?)
           ORDER BY verified_at DESC`
        )
        .bind(login)
        .all();
    } else {
      return [];
    }
    return (result.results || [])
      .map(publicTier2Summary)
      .filter((row) => row && row.verification_status === TIER2_VERIFICATION_STATUS);
  } catch {
    return [];
  }
}

export async function persistTier2Attestation(db, {
  userId = null,
  githubLogin,
  attestation
}) {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const login = trim(githubLogin);
  await db
    .prepare(
      `INSERT INTO tier2_attestations (
         id, user_id, github_login, room_id, candidate_repo, candidate_commit_sha,
         grader_repo, grader_workflow_ref, grader_run_id, grader_run_url, issued_at,
         metrics_json, bundle_sha256, cosign_bundle, oidc_issuer, oidc_subject,
         verification_status, verified_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(bundle_sha256) DO UPDATE SET
         verified_at = excluded.verified_at,
         verification_status = excluded.verification_status`
    )
    .bind(
      id,
      userId,
      login,
      attestation.room_id,
      attestation.candidate_repo,
      attestation.candidate_commit_sha,
      attestation.grader_repo,
      attestation.grader_workflow_ref,
      attestation.grader_run_id,
      attestation.grader_run_url,
      attestation.issued_at,
      JSON.stringify(attestation.metrics),
      attestation.bundle_sha256,
      serializeCosignBundle(attestation.cosign_bundle),
      attestation.oidc_issuer || OIDC_ISSUER,
      attestation.oidc_subject || GRADER_WORKFLOW_IDENTITY,
      TIER2_VERIFICATION_STATUS,
      now,
      now
    )
    .run();

  const row = await db
    .prepare(
      `SELECT id, user_id, github_login, room_id, candidate_repo, candidate_commit_sha,
              grader_repo, grader_workflow_ref, grader_run_id, grader_run_url, issued_at,
              metrics_json, bundle_sha256, cosign_bundle, oidc_issuer, oidc_subject, verification_status,
              verified_at, created_at
       FROM tier2_attestations
       WHERE bundle_sha256 = ?`
    )
    .bind(attestation.bundle_sha256)
    .first();

  return publicTier2Summary(row);
}


/**
 * Dispatches WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml
 * pinned to an immutable v2.x tag using env.GRADER_DISPATCH_TOKEN exclusively.
 * Never falls back to any read-only API token.
 */
export async function dispatchGraderV2Workflow(
  { dispatch_id, candidate_repo, candidate_sha, grader_tag },
  env = {},
  fetchImpl = fetch
) {
  const token = String(env?.GRADER_DISPATCH_TOKEN || '').trim();
  if (!token) {
    return {
      ok: false,
      status: 503,
      error_code: 'missing_dispatch_token',
      error: 'GRADER_DISPATCH_TOKEN is not configured (fail-closed).'
    };
  }
  const tag = String(grader_tag || env?.GRADER_V2_TAG || 'v2.1.0').trim();
  if (!/^v2\.[0-9]+\.[0-9]+$/.test(tag)) {
    return {
      ok: false,
      status: 500,
      error_code: 'invalid_grader_tag',
      error: 'GRADER_V2_TAG must be a pinned v2.x.y release tag.'
    };
  }

  const endpoint = `https://api.github.com/repos/${GRADER_REPO}/actions/workflows/grade-submission.yml/dispatches`;
  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'spaceeggz-tier2-v2-dispatcher',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: JSON.stringify({
        ref: tag,
        inputs: {
          dispatch_id: String(dispatch_id),
          candidate_repo: String(candidate_repo),
          candidate_sha: String(candidate_sha)
        }
      })
    });
  } catch {
    return {
      ok: false,
      status: 502,
      error_code: 'github_dispatch_network_error',
      error: 'Unable to reach GitHub Actions workflow dispatch API.'
    };
  }

  if (response.status === 204) {
    return {
      ok: true,
      status: 204,
      grader_tag: tag
    };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      status: 502,
      error_code: `github_dispatch_http_${response.status}`,
      error: `GitHub workflow dispatch rejected credentials (HTTP ${response.status}).`
    };
  }

  return {
    ok: false,
    status: 502,
    error_code: `github_dispatch_http_${response.status}`,
    error: `GitHub workflow dispatch returned HTTP ${response.status}.`
  };
}
