import { error, json } from '../../_lib/http.js';
import { loadPublicProfile } from '../../_lib/publicProfile.js';

export async function onRequestGet(context) {
  const { env, params } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const profile = await loadPublicProfile(env.DB, params && params.handle, env);
    if (!profile) return error('Profile not found.', 404);
    return json({ ok: true, profile });
  } catch {
    return error('Unable to load profile.', 500);
  }
}
