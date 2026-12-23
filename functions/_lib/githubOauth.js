import { createPasswordRecord, randomBytes, bytesToHex } from './crypto.js';
import { isLocalHttp } from './http.js';
import { parseCookies } from './session.js';
import {
  GITHUB_API,
  GITHUB_OAUTH_AUTHORIZE,
  GITHUB_OAUTH_TOKEN,
  githubAppConfig,
  githubCallbackUrl,
  githubFetch,
  githubHeaders,
  getGithubConnectionByGithubId
} from './githubApp.js';

export const OAUTH_STATE_COOKIE = 'spaceeggz_github_oauth';
export const OAUTH_STATE_TTL_SECONDS = 600;

export function oauthStateCookieHeader(value, request, maxAge = OAUTH_STATE_TTL_SECONDS) {
  const parts = [
    `${OAUTH_STATE_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (!isLocalHttp(request)) parts.push('Secure');
  return parts.join('; ');
}

export function clearOauthStateCookieHeader(request) {
  return oauthStateCookieHeader('', request, 0);
}

export function createOauthState(intent = 'login') {
  const nonce = bytesToHex(randomBytes(16));
  const safeIntent = intent === 'link' ? 'link' : 'login';
  return { nonce, intent: safeIntent, cookieValue: `${nonce}.${safeIntent}` };
}

export function readOauthState(request) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const raw = cookies[OAUTH_STATE_COOKIE] || '';
  const [nonce, intent] = raw.split('.');
  return { nonce: nonce || '', intent: intent === 'link' ? 'link' : 'login', raw };
}

export function buildAuthorizeUrl(request, env, state) {
  const cfg = githubAppConfig(env);
  const url = new URL(GITHUB_OAUTH_AUTHORIZE);
  url.searchParams.set('client_id', cfg.clientId);
  url.searchParams.set('redirect_uri', githubCallbackUrl(request));
  url.searchParams.set('state', state);
  url.searchParams.set('allow_signup', 'true');
  return url.toString();
}

export async function exchangeOauthCode(request, env, code) {
  const cfg = githubAppConfig(env);
  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code,
    redirect_uri: githubCallbackUrl(request)
  });
  const { ok, data } = await githubFetch(GITHUB_OAUTH_TOKEN, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'SpaceEggz-AgentBox'
    },
    body
  });
  if (!ok || !data || !data.access_token) {
    throw Object.assign(new Error((data && (data.error_description || data.error)) || 'GitHub token exchange failed.'), {
      status: 401
    });
  }
  return data.access_token;
}

export async function fetchGithubIdentity(accessToken) {
  const userRes = await githubFetch(`${GITHUB_API}/user`, {
    headers: githubHeaders(accessToken)
  });
  if (!userRes.ok || !userRes.data || !userRes.data.id) {
    throw Object.assign(new Error('Unable to load GitHub profile.'), { status: 401 });
  }

  let email = userRes.data.email || null;
  let emailVerified = Boolean(email);
  const emailsRes = await githubFetch(`${GITHUB_API}/user/emails`, {
    headers: githubHeaders(accessToken)
  });
  if (emailsRes.ok && Array.isArray(emailsRes.data)) {
    const primary = emailsRes.data.find((item) => item.primary && item.verified)
      || emailsRes.data.find((item) => item.verified)
      || emailsRes.data[0];
    if (primary && primary.email) {
      email = primary.email;
      emailVerified = !!primary.verified;
    }
  }

  if (!email) {
    email = `${userRes.data.id}+${userRes.data.login}@users.noreply.github.com`;
    emailVerified = true;
  }

  return {
    githubUserId: String(userRes.data.id),
    githubLogin: userRes.data.login,
    githubAvatarUrl: userRes.data.avatar_url || null,
    displayName: (userRes.data.name || userRes.data.login || 'Operator').slice(0, 40),
    email: String(email).trim().toLowerCase(),
    emailVerified
  };
}

async function insertOauthUser(db, identity) {
  const record = await createPasswordRecord(bytesToHex(randomBytes(24)));
  const now = new Date().toISOString();
  const userId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      userId,
      identity.email,
      identity.displayName,
      record.passwordHash,
      record.passwordSalt,
      record.passwordIterations,
      now,
      now
    )
    .run();
  return {
    id: userId,
    email: identity.email,
    displayName: identity.displayName
  };
}

export async function upsertGithubConnection(db, userId, identity) {
  const now = new Date().toISOString();
  const existing = await db.prepare('SELECT user_id FROM github_connections WHERE user_id = ?').bind(userId).first();
  if (existing) {
    await db
      .prepare(
        `UPDATE github_connections
         SET github_user_id = ?, github_login = ?, github_avatar_url = ?, updated_at = ?
         WHERE user_id = ?`
      )
      .bind(identity.githubUserId, identity.githubLogin, identity.githubAvatarUrl, now, userId)
      .run();
    return;
  }
  await db
    .prepare(
      `INSERT INTO github_connections (
         user_id, github_user_id, github_login, github_avatar_url,
         installation_id, repo_full_name, auto_sync, last_synced_at, last_commit_sha, last_commit_url,
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, NULL, NULL, 0, NULL, NULL, NULL, ?, ?)`
    )
    .bind(userId, identity.githubUserId, identity.githubLogin, identity.githubAvatarUrl, now, now)
    .run();
}

export async function resolveGithubLogin(db, identity, currentUser, intent) {
  const linked = await getGithubConnectionByGithubId(db, identity.githubUserId);

  if (intent === 'link') {
    if (!currentUser) {
      throw Object.assign(new Error('Sign in before linking GitHub.'), { status: 401 });
    }
    if (linked && linked.user_id !== currentUser.id) {
      throw Object.assign(new Error('That GitHub account is already linked to another operator.'), { status: 409 });
    }
    await upsertGithubConnection(db, currentUser.id, identity);
    return currentUser;
  }

  if (linked) {
    const user = await db
      .prepare('SELECT id, email, display_name FROM users WHERE id = ?')
      .bind(linked.user_id)
      .first();
    if (!user) {
      throw Object.assign(new Error('Linked account is missing.'), { status: 500 });
    }
    await upsertGithubConnection(db, user.id, identity);
    return { id: user.id, email: user.email, displayName: user.display_name };
  }

  if (currentUser) {
    const currentLink = await db
      .prepare('SELECT github_user_id FROM github_connections WHERE user_id = ?')
      .bind(currentUser.id)
      .first();
    if (currentLink && currentLink.github_user_id !== identity.githubUserId) {
      throw Object.assign(new Error('This operator account is already linked to a different GitHub user.'), { status: 409 });
    }
    await upsertGithubConnection(db, currentUser.id, identity);
    return currentUser;
  }

  if (identity.emailVerified) {
    const byEmail = await db
      .prepare('SELECT id, email, display_name FROM users WHERE email = ?')
      .bind(identity.email)
      .first();
    if (byEmail) {
      const existingLink = await db
        .prepare('SELECT github_user_id FROM github_connections WHERE user_id = ?')
        .bind(byEmail.id)
        .first();
      if (existingLink && existingLink.github_user_id !== identity.githubUserId) {
        throw Object.assign(new Error('That email is already linked to a different GitHub account.'), { status: 409 });
      }
      await upsertGithubConnection(db, byEmail.id, identity);
      return { id: byEmail.id, email: byEmail.email, displayName: byEmail.display_name };
    }
  }

  let email = identity.email;
  const taken = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (taken) {
    email = `${identity.githubUserId}+${identity.githubLogin}@users.noreply.github.com`;
  }
  const created = await insertOauthUser(db, { ...identity, email });
  await upsertGithubConnection(db, created.id, identity);
  return created;
}
