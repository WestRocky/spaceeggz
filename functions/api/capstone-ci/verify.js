import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { verifyBuilderCiRun } from '../../_lib/builderCiVerify.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (env.DB) await checkRateLimit(env.DB, request, 'capstone-ci-verify', 20);
    const body = await readJson(request, 4_096);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return error('Request body must be a JSON object.', 400);
    }
    const result = await verifyBuilderCiRun({ ...body, lessonId: 'capstone' }, env, request);
    if (!result.ok) return error(result.error, result.status || 400);
    return json({
      ok: true,
      verified: true,
      tests: result.tests,
      workflow: result.workflow,
      lessonId: result.lessonId,
      receipt: result.receipt,
      prerequisiteCheck: result.prerequisiteCheck,
      recommendedIncomplete: result.recommendedIncomplete,
      prerequisiteNote: result.prerequisiteNote,
      changedFilesRecorded: result.changedFilesRecorded,
      changedFiles: result.changedFiles,
      changedFilesNote: result.changedFilesNote
    });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to verify the capstone run.' : err.message, status);
  }
}
