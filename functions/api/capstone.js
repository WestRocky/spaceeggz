import { maybeAutoSync } from '../_lib/githubSync.js';
import { loadCapstone, saveCapstone, validateCapstone } from '../_lib/capstone.js';
import { assertSameOrigin, error, json, readJson } from '../_lib/http.js';
import { getUserFromRequest } from '../_lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const loaded = await loadCapstone(env.DB, user.id);
    return json({
      capstone: loaded.capstone,
      updatedAt: loaded.updatedAt,
      startedAt: loaded.startedAt
    });
  } catch {
    return error('Unable to load capstone.', 500);
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const body = await readJson(request, 100_000);
    const checked = validateCapstone(body.capstone ?? body);
    if (!checked.ok) return error(checked.error, 400);

    const saved = await saveCapstone(env.DB, user.id, checked.value);
    await maybeAutoSync(env, env.DB, user);
    return json({ ok: true, capstone: saved.capstone, updatedAt: saved.updatedAt, startedAt: saved.startedAt });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('capstone save failed', err);
    return error(status === 500 ? 'Unable to save capstone.' : err.message, status);
  }
}
