import { validateVerificationSpec, verifyGithubActionsEvidence } from '../../_lib/artifacts.js';
import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';

export async function onRequestPost(context) {
  const { request } = context;
  try {
    assertSameOrigin(request);
    const body = await readJson(request, 8_000);
    const spec = validateVerificationSpec(body);
    if (!spec.ok) return error(spec.error, 400);

    const live = await verifyGithubActionsEvidence(spec);
    if (!live.ok) return error(live.error, live.status === 404 ? 404 : live.status);

    return json({
      ok: true,
      status: 'verified',
      type: 'workflow',
      url: spec.workflowRunUrl,
      repoUrl: spec.repoUrl,
      workflowRunUrl: spec.workflowRunUrl,
      commitSha: spec.commitSha,
      headSha: live.headSha,
      workflowName: live.workflowName,
      verifiedAt: new Date().toISOString()
    });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to verify artifact.' : err.message, status);
  }
}
