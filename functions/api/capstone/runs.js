import { error, json } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';
import {
  TIER2_V2_FIXTURE_PACK_CASES,
  TIER2_V2_FIXTURE_PACK_SHA256,
  buildCosignVerifyCommand,
  formatRunForClient,
  getDailyQuotaStatus,
  getGithubConnectionForUser,
  resolveFixturePackLock,
  resolveGraderTag
} from '../../_lib/tier2Runs.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env?.DB) return error('Database is not configured.', 503);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in to view Tier 2 grading runs.', 401);

    const gh = await getGithubConnectionForUser(env.DB, user.id);
    const rows = await env.DB
      .prepare(
        `SELECT dispatch_id, user_id, github_login, candidate_repo, candidate_sha, grader_tag,
                status, github_run_id, fixture_pack_sha256, verdict_sha256, verdict_json,
                sigstore_bundle, error_code, created_at, updated_at
         FROM tier2_grading_runs
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`
      )
      .bind(user.id)
      .all();

    const quota = await getDailyQuotaStatus(env.DB, user.id);
    const activeTag = resolveGraderTag(env);
    const activeLock = resolveFixturePackLock(activeTag);
    const runs = (rows?.results || []).map((row) => formatRunForClient(row));
    return json({
      ok: true,
      github_linked: Boolean(gh?.github_login),
      github_login: gh?.github_login || null,
      grader_tag: activeTag,
      fixture_pack_sha256: activeLock?.sha256 || TIER2_V2_FIXTURE_PACK_SHA256,
      fixture_pack_cases: activeLock?.total_cases ?? TIER2_V2_FIXTURE_PACK_CASES,
      cosign_verify_command: buildCosignVerifyCommand(activeTag),
      quota,
      runs
    });
  } catch {
    return error('Unable to load Tier 2 grading runs.', 500);
  }
}
