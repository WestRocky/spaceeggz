import { createPasswordRecord } from '../../../_lib/crypto.js';
import { assertSameOrigin, error, json, readJson } from '../../../_lib/http.js';
import { checkRateLimit } from '../../../_lib/rateLimit.js';
import { hashResetToken } from '../../../_lib/passwordReset.js';
import { validatePassword } from '../../../_lib/validate.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    await checkRateLimit(env.DB, request, 'password-reset-confirm', 10);

    const body = await readJson(request);
    const token = String(body.token || '').trim();
    const password = validatePassword(body.password);
    if (!token) return error('Reset token is required.', 400);
    if (!password.ok) return error(password.error, 400);

    const tokenHash = await hashResetToken(token);
    const nowIso = new Date().toISOString();
    // Consume first. A concurrent confirm with the same token must lose this UPDATE.
    const consumed = await env.DB.prepare(
      `UPDATE password_reset_tokens
       SET used_at = ?
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`
    )
      .bind(nowIso, tokenHash, nowIso)
      .run();
    if (Number(consumed?.meta?.changes) !== 1) {
      return error('Reset token is invalid or expired.', 400);
    }

    const row = await env.DB.prepare(
      `SELECT user_id FROM password_reset_tokens WHERE token_hash = ?`
    )
      .bind(tokenHash)
      .first();
    if (!row || !row.user_id) {
      return error('Reset token is invalid or expired.', 400);
    }

    const record = await createPasswordRecord(password.value);
    await env.DB.prepare(
      `UPDATE users SET password_hash = ?, password_salt = ?, password_iterations = ?, updated_at = ? WHERE id = ?`
    )
      .bind(record.passwordHash, record.passwordSalt, record.passwordIterations, nowIso, row.user_id)
      .run();
    await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(row.user_id).run();

    return json({ ok: true, message: 'Password updated. Sign in with the new password.' });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('password reset confirm failed', err);
    return error(status === 500 ? 'Unable to reset password.' : err.message, status);
  }
}
