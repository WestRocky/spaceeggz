import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getUserFromRequest } from '../../_lib/session.js';
import { preflightCandidateRepo } from '../../_lib/verifyArtifact.js';
import {
  getDailyQuotaStatus,
  getGithubConnectionForUser,
  resolveGraderTag,
  validateCandidateInputs
} from '../../_lib/tier2Runs.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const fetchImpl = context.fetchImpl || fetch;
  try {
    assertSameOrigin(request);
    if (!env?.DB) return error('Database is not configured.', 503);
    await checkRateLimit(env.DB, request, 'capstone-preflight', 30);

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in with GitHub to run a Tier 2 pre-flight check.', 401);

    const gh = await getGithubConnectionForUser(env.DB, user.id);
    if (!gh?.github_login) {
      return error('Link your GitHub account via GitHub OAuth before dispatching a Tier 2 run.', 403, {
        code: 'github_oauth_required',
        connect_url: '/api/auth/github/start'
      });
    }

    const body = await readJson(request, 16_384);
    const validated = validateCandidateInputs(body);
    if (!validated.ok) return error(validated.error, validated.status);

    const checked = await preflightCandidateRepo(
      {
        candidate_repo: validated.candidate_repo,
        candidate_sha: validated.candidate_sha,
        github_login: gh.github_login
      },
      env,
      fetchImpl
    );
    if (!checked.ok) return error(checked.error, checked.status);

    const quota = await getDailyQuotaStatus(env.DB, user.id);
    return json({
      ok: true,
      preflight: checked,
      grader_tag: resolveGraderTag(env),
      quota
    });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to complete pre-flight check.' : err.message, status);
  }
}
