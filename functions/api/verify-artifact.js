import { checkRateLimit } from '../_lib/rateLimit.js';
import { assertSameOrigin, error, json, readJson } from '../_lib/http.js';
import { getUserFromRequest } from '../_lib/session.js';
import { boundGithubLogin, verifyArtifactRequest } from '../_lib/verifyArtifact.js';
import { attestationForVerifiedReceipt } from '../_lib/attestation.js';
import { isBlindGradeRequest, verifyBlindGradeBundle } from '../_lib/blindGrade.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env?.DB) return error('Database is not configured.', 503);
    await checkRateLimit(env.DB, request, 'verify-artifact', 20);

    const body = await readJson(request, 200_000);
    if (isBlindGradeRequest(body)) {
      const blind = await verifyBlindGradeBundle(body, env);
      if (!blind.ok) return error(blind.error, blind.status);
      return json({
        ok: true,
        tier2: true,
        badge: blind.badge,
        verdict: {
          candidate_repo: blind.verdict.candidate_repo,
          candidate_sha: blind.verdict.candidate_sha,
          grader_workflow_sha: blind.verdict.grader_workflow_sha,
          blind_suite_version: blind.verdict.blind_suite_version,
          pass_rate: blind.verdict.pass_rate,
          total_cases: blind.verdict.total_cases,
          verdict: blind.verdict.verdict
        }
      });
    }
    const user = await getUserFromRequest(env.DB, request);
    const boundLogin = user ? await boundGithubLogin(env.DB, user.id) : '';
    const result = await verifyArtifactRequest(body, env, { boundLogin });
    if (!result.ok) return error(result.error, result.status);

    return json({
      ok: true,
      receipt: result.receipt,
      attestation: attestationForVerifiedReceipt(result.receipt && result.receipt.payload),
      metrics: result.metrics || null,
      evalJsonUrl: result.evalJsonUrl || '',
      summary: result.summary || null
    });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to verify artifact.' : err.message, status);
  }
}
