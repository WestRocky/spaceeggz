import { assertSameOrigin, error, json } from '../_lib/http.js';
import { clearSessionCookieHeader, getUserFromRequest } from '../_lib/session.js';

export async function onRequestDelete(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      return error('Invalid origin', 403);
    }
    if (!env.DB) return error('Database is not configured.', 500);

    let user;
    try {
      user = await getUserFromRequest(env.DB, request);
    } catch (err) {
      if (err instanceof URIError) return error('Authentication required.', 401);
      throw err;
    }
    if (!user) return error('Authentication required.', 401);

    const db = env.DB;
    const active = 'EXISTS (SELECT 1 FROM sessions WHERE id = ? AND user_id = ? AND expires_at > ?)';
    const now = new Date().toISOString();
    const guard = [user.sessionId, user.id, now];
    const statements = [];

    statements.push(db.prepare(
      'DELETE FROM tier2_attestations WHERE (user_id = ? OR (user_id IS NULL AND EXISTS (' +
      'SELECT 1 FROM github_connections WHERE github_connections.user_id = ? ' +
      'AND LOWER(github_connections.github_login) = LOWER(tier2_attestations.github_login)))) AND ' + active
    ).bind(user.id, user.id, ...guard));

    for (const table of ['github_connections', 'progress', 'tutor_usage', 'capstones', 'public_profiles']) {
      statements.push(db.prepare('DELETE FROM ' + table + ' WHERE user_id = ? AND ' + active).bind(user.id, ...guard));
    }
    statements.push(db.prepare('DELETE FROM users WHERE id = ? AND ' + active).bind(user.id, ...guard));
    statements.push(db.prepare(
      'DELETE FROM sessions WHERE user_id = ? AND NOT EXISTS (SELECT 1 FROM users WHERE id = ?)'
    ).bind(user.id, user.id));

    await db.batch(statements);

    const expires = new Date(0).toUTCString();
    return json({ ok: true, deleted: true }, 200, {
      'Set-Cookie': clearSessionCookieHeader(request) + '; Expires=' + expires
    });
  } catch (err) {
    const status = err && err.status ? err.status : 500;
    return error(status === 500 ? 'Unable to delete account. Please try again.' : err.message, status);
  }
}
