import { error, json } from '../../_lib/http.js';
import { findUserByHandle, loadPublicOperatorProfile } from '../../_lib/operatorProfile.js';
import { getUserFromRequest } from '../../_lib/session.js';

export async function onRequestGet(context) {
  const { request, env, params } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const handle = decodeURIComponent(String(params?.handle || '')).trim();
    if (!handle) return error('Operator handle is required.', 400);

    if (handle.toLowerCase() === 'me') {
      const user = await getUserFromRequest(env.DB, request);
      if (!user) return error('Sign in to preview your operator profile, or open #/operator/me locally.', 401);
      const connection = await env.DB
        .prepare('SELECT github_login FROM github_connections WHERE user_id = ?')
        .bind(user.id)
        .first();
      const profile = await loadPublicOperatorProfile(env.DB, {
        id: user.id,
        display_name: user.displayName,
        github_login: connection?.github_login || null
      }, env);
      return json({ operator: profile });
    }

    const row = await findUserByHandle(env.DB, handle);
    if (!row) return error('Operator profile not found.', 404);
    const profile = await loadPublicOperatorProfile(env.DB, row, env);
    return json({ operator: profile });
  } catch (err) {
    console.error('operator profile lookup failed', err);
    return error('Unable to load operator profile.', 500);
  }
}
