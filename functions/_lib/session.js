import { createSessionToken, sha256Hex } from './crypto.js';
import { isLocalHttp } from './http.js';

export const SESSION_COOKIE = 'spaceeggz_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  });
  return out;
}

export function sessionCookieHeader(token, request, maxAge = SESSION_TTL_SECONDS) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (!isLocalHttp(request)) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookieHeader(request) {
  return sessionCookieHeader('', request, 0);
}

export async function createSession(db, userId) {
  const token = createSessionToken();
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(id, userId, tokenHash, now.toISOString(), expires.toISOString())
    .run();
  return { token, expiresAt: expires.toISOString() };
}

export async function deleteSessionByToken(db, token) {
  if (!token) return;
  const tokenHash = await sha256Hex(token);
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}

export async function getUserFromRequest(db, request) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const nowIso = new Date().toISOString();

  const row = await db
    .prepare(
      `SELECT users.id, users.email, users.display_name, sessions.id AS session_id, sessions.expires_at
       FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ?`
    )
    .bind(tokenHash)
    .first();

  if (!row) return null;
  if (row.expires_at <= nowIso) {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(row.session_id).run();
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    sessionId: row.session_id,
    token
  };
}

export function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName
  };
}
