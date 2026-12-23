import { error, json } from '../../_lib/http.js';
import { getUserFromRequest, publicUser } from '../../_lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return json({ user: null });
    return json({ user: publicUser(user) });
  } catch {
    return error('Unable to load session.', 500);
  }
}
