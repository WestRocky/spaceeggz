import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { verifyExternalAttestation } from '../../_lib/attestation.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    const body = await readJson(request, 8_000);
    const result = await verifyExternalAttestation(body, env);
    return json({
      ok: false,
      live: false,
      attestation: result.attestation,
      error: result.error
    }, result.status);
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to evaluate external attestation.' : err.message, status);
  }
}

export async function onRequestGet() {
  const result = await verifyExternalAttestation({}, {});
  return json({
    ok: false,
    live: false,
    attestation: result.attestation,
    schema: {
      attestation_tier: 'self_hosted_ci | external_oidc_attested',
      oidc_issuer: 'string|null',
      reusable_workflow_ref: 'string|null',
      blind_suite_version: 'string|null',
      cosign_bundle_digest: 'string|null'
    },
    error: result.error
  }, 200);
}
