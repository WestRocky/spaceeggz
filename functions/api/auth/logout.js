import { assertSameOrigin, error, json } from '../../_lib/http.js';
import {
  SESSION_COOKIE,
  clearSessionCookieHeader,
  deleteSessionByToken,
  parseCookies
} from '../../_lib/session.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);

    const cookies = parseCookies(request.headers.get('Cookie'));
    await deleteSessionByToken(env.DB, cookies[SESSION_COOKIE]);
    return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookieHeader(request) });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to sign out.' : err.message, status);
  }
}
