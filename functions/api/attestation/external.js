import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getUserFromRequest } from '../../_lib/session.js';
import {
  TIER2_ATTESTATION_SCHEMA,
  dispatchGraderWorkflow,
  loadTier2Attestations,
  persistTier2Attestation,
  validateDispatchRequest,
  verifyTier2Attestation
} from '../../_lib/attestation.js';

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

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env?.DB) return error('Database is not configured.', 503);
    await checkRateLimit(env.DB, request, 'attestation-external', 20);

    const body = await readJson(request, 262_144);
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

    return error('action must be "dispatch" or "ingest".', 400);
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
