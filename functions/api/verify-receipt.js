import { assertSameOrigin, error, json, readJson } from '../_lib/http.js';
import { verifySignedReceipt } from '../_lib/verifyArtifact.js';
import { attestationForVerifiedReceipt } from '../_lib/attestation.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    const body = await readJson(request, 8_000);
    const result = await verifySignedReceipt(body.receipt || body, env?.VERIFICATION_SIGNING_SECRET);
    if (!result.ok) return error(result.error, result.status);
    return json({
      ok: true,
      payload: result.payload,
      attestation: attestationForVerifiedReceipt(result.payload)
    });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to verify receipt.' : err.message, status);
  }
}
