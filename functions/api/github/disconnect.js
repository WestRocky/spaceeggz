import { assertSameOrigin, error, json } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    await env.DB.prepare('DELETE FROM github_connections WHERE user_id = ?').bind(user.id).run();
    return json({ ok: true });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to disconnect GitHub.' : err.message, status);
  }
}
