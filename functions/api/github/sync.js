import { loadCapstone } from '../../_lib/capstone.js';
import { assertSameOrigin, error, json } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';
import { getGithubConnection, githubAppConfig } from '../../_lib/githubApp.js';
import { syncProofOfWork } from '../../_lib/githubSync.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    if (!githubAppConfig(env).configured) return error('GitHub App is not configured.', 503);

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const connection = await getGithubConnection(env.DB, user.id);
    if (!connection) return error('Link GitHub before syncing proof of work.', 400);

    const row = await env.DB.prepare('SELECT state_json, updated_at FROM progress WHERE user_id = ?')
      .bind(user.id)
      .first();
    let state = {};
    if (row && row.state_json) {
      try {
        state = JSON.parse(row.state_json);
      } catch {
        state = {};
      }
    }

    let capstone = null;
    try {
      capstone = (await loadCapstone(env.DB, user.id)).capstone;
    } catch {
      capstone = null;
    }

    const result = await syncProofOfWork({
      env,
      db: env.DB,
      user,
      connection,
      state,
      progressUpdatedAt: row ? row.updated_at : null,
      capstone
    });
    return json(result);
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('github sync failed', err);
    return error(status === 500 ? 'Unable to sync proof of work.' : err.message, status);
  }
}
