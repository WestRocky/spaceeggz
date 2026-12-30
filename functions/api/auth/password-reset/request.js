import { assertSameOrigin, error, json, readJson } from '../../../_lib/http.js';
import { checkRateLimit } from '../../../_lib/rateLimit.js';
import {
  RESET_GENERIC_MESSAGE,
  RESET_TTL_MS,
  RESET_UNBOUND_MESSAGE,
  createResetToken,
  emailBindingReady,
  hashResetToken,
  sendResetEmail
} from '../../../_lib/passwordReset.js';
import { validateEmail } from '../../../_lib/validate.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    if (!emailBindingReady(env)) {
      return error(RESET_UNBOUND_MESSAGE, 503, { fallback: 'security@spaceeggz.com' });
    }

    await checkRateLimit(env.DB, request, 'password-reset-ip', 8);
    const body = await readJson(request);
    const email = validateEmail(body.email);
    if (!email.ok) return json({ ok: true, message: RESET_GENERIC_MESSAGE });

    await checkRateLimit(env.DB, request, 'password-reset-account', 5, `password-reset-account:${email.value}`);

    const user = await env.DB.prepare('SELECT id, email FROM users WHERE email = ?').bind(email.value).first();
    if (user) {
      const token = createResetToken();
      const tokenHash = await hashResetToken(token);
      const now = new Date();
      const expires = new Date(now.getTime() + RESET_TTL_MS);
      await env.DB.prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, created_at, expires_at, used_at)
         VALUES (?, ?, ?, ?, ?, NULL)`
      )
        .bind(crypto.randomUUID(), user.id, tokenHash, now.toISOString(), expires.toISOString())
        .run();
      const origin = new URL(request.url).origin;
      await sendResetEmail(env, { to: user.email, token, origin });
    }

    return json({ ok: true, message: RESET_GENERIC_MESSAGE });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('password reset request failed', err);
    return error(status === 500 ? 'Unable to start password reset.' : err.message, status);
  }
}
