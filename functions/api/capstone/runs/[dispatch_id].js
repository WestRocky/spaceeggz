import { error, json } from '../../../_lib/http.js';
import { getUserFromRequest } from '../../../_lib/session.js';
import {
  formatRunForClient,
  getDailyQuotaStatus,
  isValidDispatchId
} from '../../../_lib/tier2Runs.js';

export async function onRequestGet(context) {
  const { request, env, params } = context;
  try {
    if (!env?.DB) return error('Database is not configured.', 503);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in to view Tier 2 grading run details.', 401);

    const dispatchId = String(params?.dispatch_id || '').trim();
    if (!isValidDispatchId(dispatchId)) {
      return error('Invalid dispatch_id.', 400);
    }

    const row = await env.DB
      .prepare(
        `SELECT dispatch_id, user_id, github_login, candidate_repo, candidate_sha, grader_tag,
                status, github_run_id, fixture_pack_sha256, verdict_sha256, verdict_json,
                sigstore_bundle, error_code, created_at, updated_at
         FROM tier2_grading_runs
         WHERE dispatch_id = ? AND user_id = ?`
      )
      .bind(dispatchId, user.id)
      .first();

    if (!row) {
      return error('Tier 2 grading run not found.', 404);
    }

    const quota = await getDailyQuotaStatus(env.DB, user.id);
    return json({
      ok: true,
      run: formatRunForClient(row),
      quota
    });
  } catch {
    return error('Unable to load Tier 2 grading run.', 500);
  }
}
