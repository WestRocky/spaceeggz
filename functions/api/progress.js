import { maybeAutoSync } from '../_lib/githubSync.js';
import { assertSameOrigin, error, json, readJson } from '../_lib/http.js';
import { getUserFromRequest } from '../_lib/session.js';
import { validateProgressState } from '../_lib/validate.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const row = await env.DB.prepare('SELECT state_json, updated_at FROM progress WHERE user_id = ?')
      .bind(user.id)
      .first();

    if (!row) {
      const verifiedRows = await env.DB.prepare(
        'SELECT question_id FROM gate_results WHERE user_id = ?'
      )
        .bind(user.id)
        .all();
      const verifiedSolves = {};
      for (const item of verifiedRows.results || []) {
        if (item && item.question_id) verifiedSolves[item.question_id] = true;
      }
      return json({ progress: null, updatedAt: null, verifiedSolves });
    }

    let progress = null;
    try {
      progress = JSON.parse(row.state_json);
    } catch {
      progress = null;
    }
    const verifiedRows = await env.DB.prepare(
      'SELECT question_id FROM gate_results WHERE user_id = ?'
    )
      .bind(user.id)
      .all();
    const verifiedSolves = {};
    for (const item of verifiedRows.results || []) {
      if (item && item.question_id) verifiedSolves[item.question_id] = true;
    }
    return json({ progress, updatedAt: row.updated_at, verifiedSolves });
  } catch {
    return error('Unable to load progress.', 500);
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const body = await readJson(request, 220_000);
    const checked = validateProgressState(body.progress ?? body.state ?? body);
    if (!checked.ok) return error(checked.error, 400);

    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO progress (user_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    )
      .bind(user.id, checked.encoded, now)
      .run();

    await maybeAutoSync(env, env.DB, user);

    return json({ ok: true, updatedAt: now });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to save progress.' : err.message, status);
  }
}
