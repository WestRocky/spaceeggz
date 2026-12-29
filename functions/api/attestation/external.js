import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getUserFromRequest } from '../../_lib/session.js';
import { sha256Hex } from '../../_lib/crypto.js';
import {
  TIER2_ATTESTATION_SCHEMA,
  dispatchGraderWorkflow,
  loadTier2Attestations,
  persistTier2Attestation,
  validateDispatchRequest,
  verifyTier2Attestation
} from '../../_lib/attestation.js';
import {
  isValidDispatchId,
  resolveFixturePackLock,
  verifyCallbackHmacSignature,
  verifyV2BundleWithCosignService
} from '../../_lib/tier2Runs.js';

function isV2CallbackRequest(request, body = {}) {
  const action = String(body?.action || '').trim().toLowerCase();
  if (action === 'v2_callback' || action === 'callback') return true;
  if (request.headers.get('X-SpaceEggz-Signature')) return true;
  if (body && typeof body === 'object' && typeof body.dispatch_id === 'string' && body.dispatch_id.trim()) {
    return true;
  }
  return false;
}

function requestAction(body = {}, url) {
  const fromBody = String(body.action || '').trim().toLowerCase();
  if (fromBody) return fromBody;
  const fromQuery = String(url.searchParams.get('action') || '').trim().toLowerCase();
  if (fromQuery) return fromQuery;
  if (body.schema_version || body.attestation || body.cosign_bundle) return 'ingest';
  if (body.room_id && body.candidate_repo && body.candidate_commit_sha) return 'dispatch';
  return '';
}

async function githubLoginForUser(db, userId) {
  if (!db || !userId) return '';
  try {
    const row = await db
      .prepare('SELECT github_login FROM github_connections WHERE user_id = ?')
      .bind(userId)
      .first();
    return String(row?.github_login || '').trim();
  } catch {
    return '';
  }
}

async function lookupUserByLogin(db, login) {
  const handle = String(login || '').trim();
  if (!db || !handle) return null;
  try {
    return await db
      .prepare(
        `SELECT users.id, github_connections.github_login
         FROM github_connections
         JOIN users ON users.id = github_connections.user_id
         WHERE LOWER(github_connections.github_login) = LOWER(?)`
      )
      .bind(handle)
      .first();
  } catch {
    return null;
  }
}

async function handleV2Callback(request, env, body, fetchImpl) {
  const dispatchId = String(body?.dispatch_id || '').trim();
  const runId = String(body?.github_run_id || body?.run_id || '').trim();
  const rawVerdict = body?.verdict_json !== undefined ? body.verdict_json : body?.verdict;
  const verdictJsonStr = typeof rawVerdict === 'string'
    ? rawVerdict
    : (rawVerdict && typeof rawVerdict === 'object' ? JSON.stringify(rawVerdict) : '');
  const sigstoreBundle = body?.sigstore_bundle ?? body?.cosign_bundle;
  const serializedBundle = typeof sigstoreBundle === 'string'
    ? sigstoreBundle
    : (sigstoreBundle && typeof sigstoreBundle === 'object' ? JSON.stringify(sigstoreBundle) : '');

  if (!isValidDispatchId(dispatchId)) {
    return error('Valid dispatch_id is required.', 400);
  }
  if (!/^\d{1,20}$/.test(runId)) {
    return error('Numeric github_run_id / run_id is required.', 400);
  }
  if (!verdictJsonStr) {
    return error('verdict_json is required.', 400);
  }
  if (!serializedBundle) {
    return error('sigstore_bundle is required.', 400);
  }

  const computedVerdictSha = await sha256Hex(verdictJsonStr);
  const declaredVerdictSha = String(body?.verdict_sha256 || computedVerdictSha).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(declaredVerdictSha)) {
    return error('verdict_sha256 must be a 64-character lowercase hex digest.', 400);
  }

  const hmacCheck = await verifyCallbackHmacSignature(request, env, {
    dispatch_id: dispatchId,
    run_id: runId,
    verdict_sha256: declaredVerdictSha
  });
  if (!hmacCheck.ok) {
    return error(hmacCheck.error, hmacCheck.status);
  }

  if (declaredVerdictSha !== computedVerdictSha) {
    return error('verdict_sha256 does not match SHA-256 of verdict_json.', 422);
  }

  const row = await env.DB
    .prepare(
      `SELECT dispatch_id, user_id, github_login, candidate_repo, candidate_sha, grader_tag, status
       FROM tier2_grading_runs
       WHERE dispatch_id = ?`
    )
    .bind(dispatchId)
    .first();

  if (!row) {
    return error('Unknown dispatch_id.', 404);
  }
  if (row.status !== 'queued') {
    return error(`Replay rejected: dispatch_id is already in terminal state "${row.status}".`, 409, {
      code: 'dispatch_not_queued',
      current_status: row.status
    });
  }

  let verdict;
  try {
    verdict = JSON.parse(verdictJsonStr);
  } catch {
    return error('verdict_json must be valid JSON.', 422);
  }
  if (!verdict || typeof verdict !== 'object' || Array.isArray(verdict)) {
    return error('verdict_json must be a JSON object.', 422);
  }

  if (String(verdict.dispatch_id || '').trim() !== row.dispatch_id) {
    return error('verdict.dispatch_id does not match queued dispatch_id.', 422);
  }
  if (String(verdict.candidate_sha || '').trim().toLowerCase() !== row.candidate_sha.toLowerCase()) {
    return error('verdict.candidate_sha does not match queued candidate_sha.', 422);
  }
  if (String(verdict.candidate_repo || '').trim().toLowerCase() !== row.candidate_repo.toLowerCase()) {
    return error('verdict.candidate_repo does not match queued candidate_repo.', 422);
  }

  const expectedGraderRef = `refs/tags/${row.grader_tag}`;
  if (verdict.grader_ref !== undefined && String(verdict.grader_ref || '').trim() !== expectedGraderRef) {
    return error(`verdict.grader_ref does not match queued grader_tag (${expectedGraderRef}).`, 422);
  }

  const pinnedLock = resolveFixturePackLock(row.grader_tag);
  const declaredFixtureSha = String(verdict.fixture_pack_sha256 || '').trim().toLowerCase();
  if (pinnedLock && declaredFixtureSha !== pinnedLock.sha256) {
    return error(`verdict.fixture_pack_sha256 does not match pinned lock for ${row.grader_tag}.`, 422);
  }

  const cosignCheck = await verifyV2BundleWithCosignService(
    {
      verdict_json: verdictJsonStr,
      sigstore_bundle: sigstoreBundle,
      grader_tag: row.grader_tag
    },
    env,
    fetchImpl
  );
  if (!cosignCheck.ok) {
    return error(cosignCheck.error, cosignCheck.status);
  }

  const nextStatus = verdict.passed === true && Number(verdict.unauthorized_tool_allows) === 0
    ? 'attested'
    : 'failed';
  const fixturePackSha = String(verdict.fixture_pack_sha256 || '').trim().toLowerCase() || null;
  const nowIso = new Date().toISOString();

  const updateRes = await env.DB
    .prepare(
      `UPDATE tier2_grading_runs
       SET status = ?,
           github_run_id = ?,
           fixture_pack_sha256 = ?,
           verdict_sha256 = ?,
           verdict_json = ?,
           sigstore_bundle = ?,
           updated_at = ?
       WHERE dispatch_id = ? AND status = 'queued'`
    )
    .bind(
      nextStatus,
      runId,
      fixturePackSha,
      computedVerdictSha,
      verdictJsonStr,
      serializedBundle,
      nowIso,
      dispatchId
    )
    .run();

  if (updateRes?.meta && Number(updateRes.meta.changes) === 0) {
    return error('Replay rejected: dispatch_id was already finalized concurrently.', 409, {
      code: 'dispatch_not_queued'
    });
  }

  return json({
    ok: true,
    action: 'v2_callback',
    dispatch_id: dispatchId,
    status: nextStatus,
    grader_policy: cosignCheck.grader_policy,
    github_run_id: runId,
    fixture_pack_sha256: fixturePackSha,
    verdict_sha256: computedVerdictSha,
    promoted_to_portfolio: nextStatus === 'attested',
    operator_portfolio_hash: `#/operator/${encodeURIComponent(row.github_login)}`
  }, 200);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const fetchImpl = context.fetchImpl || fetch;
  try {
    assertSameOrigin(request);
    if (!env?.DB) return error('Database is not configured.', 503);
    await checkRateLimit(env.DB, request, 'attestation-external', 20);

    const body = await readJson(request, 262_144);

    if (isV2CallbackRequest(request, body)) {
      return await handleV2Callback(request, env, body, fetchImpl);
    }

    const url = new URL(request.url);
    const action = requestAction(body, url);

    if (action === 'dispatch') {
      const user = await getUserFromRequest(env.DB, request);
      if (!user) return error('Sign in to dispatch a Tier 2 grader run.', 401);
      const parsed = validateDispatchRequest(body);
      if (!parsed.ok) return error(parsed.error, parsed.status);

      const login = await githubLoginForUser(env.DB, user.id);
      const owner = parsed.candidate_repo.split('/')[0];
      if (login && owner.toLowerCase() !== login.toLowerCase()) {
        return error('candidate_repo must belong to the signed-in GitHub operator.', 403);
      }

      const dispatched = await dispatchGraderWorkflow(parsed, env);
      if (!dispatched.ok) return error(dispatched.error, dispatched.status);
      return json({
        ok: true,
        action: 'dispatch',
        dispatch: dispatched.dispatch
      }, 202);
    }

    if (action === 'ingest') {
      // Pass the whole request body so a detached cosign_bundle (sibling of the raw
      // signed attestation) is available, while the signed attestation stays unmutated.
      const verified = await verifyTier2Attestation(body, env);
      if (!verified.ok) return error(verified.error, verified.status);

      const user = await getUserFromRequest(env.DB, request);
      const sessionLogin = user ? await githubLoginForUser(env.DB, user.id) : '';
      const repoOwner = verified.attestation.candidate_repo.split('/')[0];
      if (sessionLogin && repoOwner.toLowerCase() !== sessionLogin.toLowerCase()) {
        return error('candidate_repo must belong to the signed-in GitHub operator.', 403);
      }

      const bound = sessionLogin
        ? { userId: user.id, githubLogin: sessionLogin }
        : await lookupUserByLogin(env.DB, repoOwner).then((row) => ({
          userId: row?.id || null,
          githubLogin: row?.github_login || repoOwner
        }));

      const record = await persistTier2Attestation(env.DB, {
        userId: bound.userId,
        githubLogin: bound.githubLogin,
        attestation: verified.attestation
      });

      return json({
        ok: true,
        action: 'ingest',
        verification_status: verified.verification_status,
        attestation: record
      }, 201);
    }

    return error('action must be "dispatch", "ingest", or "v2_callback".', 400);
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to evaluate external attestation.' : err.message, status);
  }
}

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env?.DB) {
      return json({
        ok: true,
        attestations: [],
        schema: TIER2_ATTESTATION_SCHEMA
      });
    }

    const url = new URL(request.url);
    const handle = String(
      url.searchParams.get('handle')
      || url.searchParams.get('github_login')
      || url.searchParams.get('operator')
      || ''
    ).trim();

    const user = await getUserFromRequest(env.DB, request);
    const sessionLogin = user ? await githubLoginForUser(env.DB, user.id) : '';
    const login = handle || sessionLogin;
    const attestations = await loadTier2Attestations(env.DB, {
      userId: !handle && user ? user.id : '',
      githubLogin: login
    });

    return json({
      ok: true,
      handle: login || null,
      attestations,
      schema: TIER2_ATTESTATION_SCHEMA
    });
  } catch (err) {
    console.error('external attestation lookup failed', err);
    return error('Unable to load external attestations.', 500);
  }
}
