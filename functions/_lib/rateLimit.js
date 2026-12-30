const WINDOW_MS = 15 * 60 * 1000;

export async function checkRateLimit(db, request, action, max, explicitKey) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const key = explicitKey || `${action}:${ip}`;
  const now = Date.now();

  await db.prepare('DELETE FROM auth_attempts WHERE created_at < ?').bind(now - WINDOW_MS).run();
  const row = await db.prepare('SELECT COUNT(*) AS count FROM auth_attempts WHERE key = ?').bind(key).first();

  if (Number(row?.count || 0) >= max) {
    throw Object.assign(new Error('Too many attempts. Try again in 15 minutes.'), { status: 429 });
  }

  await db.prepare('INSERT INTO auth_attempts (key, created_at) VALUES (?, ?)').bind(key, now).run();
}
