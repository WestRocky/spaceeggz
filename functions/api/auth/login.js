import { verifyPassword } from '../../_lib/crypto.js';
import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { createSession, publicUser, sessionCookieHeader } from '../../_lib/session.js';
import { validateEmail, validatePassword } from '../../_lib/validate.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    await checkRateLimit(env.DB, request, 'login', 10);

    const body = await readJson(request);
    const email = validateEmail(body.email);
    const password = validatePassword(body.password);
    if (!email.ok) return error('Invalid email or password.', 401);
    if (!password.ok) return error('Invalid email or password.', 401);

    const user = await env.DB.prepare(
      `SELECT id, email, display_name, password_hash, password_salt, password_iterations
       FROM users WHERE email = ?`
    )
      .bind(email.value)
      .first();

    if (!user) return error('Invalid email or password.', 401);

    const ok = await verifyPassword(
      password.value,
      user.password_salt,
      user.password_hash,
      user.password_iterations
    );
    if (!ok) return error('Invalid email or password.', 401);

    const session = await createSession(env.DB, user.id);
    return json(
      {
        user: publicUser({
          id: user.id,
          email: user.email,
          displayName: user.display_name
        })
      },
      200,
      { 'Set-Cookie': sessionCookieHeader(session.token, request) }
    );
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('login failed', err);
    return error(status === 500 ? 'Unable to sign in.' : err.message, status);
  }
}
