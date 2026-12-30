import { assertSameOrigin, error, json, readJson } from '../_lib/http.js';
import { normalizeDisplayName, normalizeHandle } from '../_lib/publicProfile.js';
import { getUserFromRequest } from '../_lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in to manage a public portfolio.', 401);
    const row = await env.DB.prepare(
      'SELECT handle, display_name, published, allow_index FROM public_profiles WHERE user_id = ?'
    ).bind(user.id).first();
    return json({
      ok: true,
      published: Boolean(row && row.published === 1),
      handle: row ? row.handle : '',
      displayName: row && row.display_name ? row.display_name : '',
      allowIndex: Boolean(row && row.allow_index === 1)
    });
  } catch {
    return error('Unable to load portfolio settings.', 500);
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in to manage a public portfolio.', 401);
    const body = await readJson(request, 4_096);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return error('Request body must be a JSON object.', 400);
    }
    const published = body.published === true;
    const handle = normalizeHandle(body.handle);
    if (published && !handle) return error('Choose a handle with lowercase letters, numbers, and hyphens.', 400);
    const displayName = normalizeDisplayName(body.displayName);
    const allowIndex = published && body.allowIndex === true;
    const now = new Date().toISOString();
    if (!handle) {
      await env.DB.prepare('DELETE FROM public_profiles WHERE user_id = ?').bind(user.id).run();
      return json({ ok: true, published: false });
    }
    await env.DB.prepare(
      `INSERT INTO public_profiles (user_id, handle, display_name, published, allow_index, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         handle = excluded.handle,
         display_name = excluded.display_name,
         published = excluded.published,
         allow_index = excluded.allow_index,
         updated_at = excluded.updated_at`
    ).bind(user.id, handle, displayName || null, published ? 1 : 0, allowIndex ? 1 : 0, now).run();
    return json({ ok: true, published, handle, displayName, allowIndex });
  } catch (err) {
    if (String(err && err.message || '').includes('UNIQUE')) {
      return error('That handle is already taken.', 409);
    }
    return error('Unable to save portfolio settings.', 500);
  }
}
