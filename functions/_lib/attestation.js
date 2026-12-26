/**
 * Verification attestation contract.
 *
 * Tier 1 — self_hosted_ci
 *   Candidate-owned GitHub Actions on a mutable repository.
 *   SpaceEggz may check the run, hashes, and mint an HMAC receipt.
 *   That receipt is CI-Checked (Self-Hosted Repo) / Self-Verified / Unattested.
 *   It is never cryptographic external provenance.
 *
 * Tier 2 — external_oidc_attested
 *   Platform-owned runner or reusable workflow with OIDC + Cosign + SHA-pinned
 *   attestation over a blind, held-out adversarial suite.
 *   The live runner is not deployed. This module exposes the schema and a
 *   fail-closed stub so callers cannot claim Tier 2 by accident.
 */

export const ATTESTATION_TIERS = Object.freeze({
  SELF_HOSTED_CI: 'self_hosted_ci',
  EXTERNAL_OIDC_ATTESTED: 'external_oidc_attested'
});

export const ATTESTATION_LABELS = Object.freeze({
  self_hosted_ci: 'CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested',
  external_oidc_attested: 'Externally Attested Certification Run'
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

/**
 * Backend integration stub for the future platform-owned blind runner.
 * Always fail-closed until OIDC issuer, reusable workflow pin, blind suite,
 * and Cosign bundle verification are implemented and configured.
 */
export async function verifyExternalAttestation(_body, env = {}) {
  const configured = Boolean(
    env.EXTERNAL_ATTESTATION_OIDC_ISSUER
    && env.EXTERNAL_ATTESTATION_WORKFLOW_REF
    && env.EXTERNAL_ATTESTATION_BLIND_SUITE
  );
  return {
    ok: false,
    status: configured ? 501 : 503,
    live: false,
    attestation: emptyExternalAttestationContract(),
    error: configured
      ? 'External OIDC/Cosign attestation is configured but the verifier is not implemented.'
      : 'External attestation runner is not live. Self-hosted GitHub Actions remain Self-Verified / Unattested.'
  };
}

export function attestationForVerifiedReceipt(payload) {
  return selfHostedAttestation(payload);
}
