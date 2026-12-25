import { createPasswordRecord } from '../../_lib/crypto.js';
import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { createSession, publicUser, sessionCookieHeader } from '../../_lib/session.js';
import { validateDisplayName, validateEmail, validatePassword } from '../../_lib/validate.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    await checkRateLimit(env.DB, request, 'register', 20);

    const body = await readJson(request);
    const email = validateEmail(body.email);
    const password = validatePassword(body.password);
    const displayName = validateDisplayName(body.displayName);
    if (!email.ok) return error(email.error, 400);
    if (!password.ok) return error(password.error, 400);
    if (!displayName.ok) return error(displayName.error, 400);

    const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email.value).first();
    if (existing) return error('An account with that email already exists.', 409);

    const record = await createPasswordRecord(password.value);
    const now = new Date().toISOString();
    const userId = crypto.randomUUID();

    await env.DB.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        userId,
        email.value,
        displayName.value,
        record.passwordHash,
        record.passwordSalt,
        record.passwordIterations,
        now,
        now
      )
      .run();

    const session = await createSession(env.DB, userId);
    return json(
      {
        user: publicUser({ id: userId, email: email.value, displayName: displayName.value })
      },
      201,
      { 'Set-Cookie': sessionCookieHeader(session.token, request) }
    );
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('register failed', err);
    return error(status === 500 ? 'Unable to create account.' : err.message, status);
  }
}
