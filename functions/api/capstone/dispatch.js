import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getUserFromRequest } from '../../_lib/session.js';
import { preflightCandidateRepo } from '../../_lib/verifyArtifact.js';
import { dispatchGraderV2Workflow } from '../../_lib/attestation.js';
import {
  buildCosignVerifyCommand,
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
    await checkRateLimit(env.DB, request, 'capstone-dispatch', 20);

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in with GitHub to dispatch a Tier 2 blind grade run.', 401);

    const gh = await getGithubConnectionForUser(env.DB, user.id);
    if (!gh?.github_login) {
      return error('GitHub OAuth connection is required to dispatch Tier 2 runs.', 403, {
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

    const graderTag = resolveGraderTag(env);
    const candidateRepo = checked.candidate_repo;
    const candidateSha = checked.candidate_sha;

    const existing = await env.DB
      .prepare(
        `SELECT dispatch_id, status
         FROM tier2_grading_runs
         WHERE user_id = ? AND candidate_repo = ? AND candidate_sha = ? AND grader_tag = ?`
      )
      .bind(user.id, candidateRepo, candidateSha, graderTag)
      .first();

    if (existing && (existing.status === 'queued' || existing.status === 'attested')) {
      return error(
        `A Tier 2 run for ${candidateRepo}@${candidateSha.slice(0, 12)} (${graderTag}) is already ${existing.status}.`,
        409,
        {
          code: 'duplicate_dispatch',
          existing_dispatch_id: existing.dispatch_id,
          status: existing.status
        }
      );
    }

    const quota = await getDailyQuotaStatus(env.DB, user.id);
    if (quota.remaining_today <= 0) {
      return json(
        {
          error: `Daily Tier 2 blind-grading quota reached (${quota.daily_limit} dispatches per rolling 24 hours).`,
          code: 'daily_quota_exceeded',
          quota
        },
        429,
        { 'Retry-After': String(quota.retry_after_seconds || 3600) }
      );
    }

    if (existing && existing.status === 'rejected') {
      await env.DB
        .prepare("DELETE FROM tier2_grading_runs WHERE dispatch_id = ? AND status = 'rejected'")
        .bind(existing.dispatch_id)
        .run();
    }

    const dispatchId = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    try {
      await env.DB
        .prepare(
          `INSERT INTO tier2_grading_runs (
             dispatch_id, user_id, github_login, candidate_repo, candidate_sha,
             grader_tag, status, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?)`
        )
        .bind(dispatchId, user.id, gh.github_login, candidateRepo, candidateSha, graderTag, nowIso, nowIso)
        .run();
    } catch {
      return error('A Tier 2 run for this repository, commit SHA, and grader tag already exists.', 409, {
        code: 'duplicate_dispatch'
      });
    }

    const dispatched = await dispatchGraderV2Workflow(
      {
        dispatch_id: dispatchId,
        candidate_repo: candidateRepo,
        candidate_sha: candidateSha,
        grader_tag: graderTag
      },
      env,
      fetchImpl
    );

    if (!dispatched.ok) {
      await env.DB
        .prepare(
          `UPDATE tier2_grading_runs
           SET status = 'rejected', error_code = ?, updated_at = ?
           WHERE dispatch_id = ?`
        )
        .bind(dispatched.error_code || 'dispatch_failed', new Date().toISOString(), dispatchId)
        .run();
      return error(dispatched.error || 'GitHub Actions dispatch failed.', dispatched.status === 503 ? 503 : 502, {
        dispatch_id: dispatchId,
        error_code: dispatched.error_code || 'dispatch_failed'
      });
    }

    const updatedQuota = await getDailyQuotaStatus(env.DB, user.id);
    return json(
      {
        ok: true,
        dispatch_id: dispatchId,
        status: 'queued',
        grader_tag: graderTag,
        candidate_repo: candidateRepo,
        candidate_sha: candidateSha,
        cosign_verify_command: buildCosignVerifyCommand(graderTag),
        quota: updatedQuota
      },
      202
    );
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to dispatch Tier 2 blind grade run.' : err.message, status);
  }
}
