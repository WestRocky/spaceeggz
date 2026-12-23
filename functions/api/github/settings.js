import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';
import { getGithubConnection } from '../../_lib/githubApp.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const connection = await getGithubConnection(env.DB, user.id);
    if (!connection) return error('Link GitHub before changing sync settings.', 400);

    const body = await readJson(request);
    if (typeof body.auto_sync !== 'boolean' && typeof body.autoSync !== 'boolean') {
      return error('auto_sync must be true or false.', 400);
    }
    const autoSync = typeof body.auto_sync === 'boolean' ? body.auto_sync : body.autoSync;
    const now = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE github_connections SET auto_sync = ?, updated_at = ? WHERE user_id = ?`
    )
      .bind(autoSync ? 1 : 0, now, user.id)
      .run();

    return json({ ok: true, auto_sync: autoSync });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to update GitHub settings.' : err.message, status);
  }
}
