import { createSessionToken, sha256Hex } from './crypto.js';

export const RESET_TTL_MS = 30 * 60 * 1000;
export const RESET_FROM = 'security@spaceeggz.com';
export const RESET_GENERIC_MESSAGE = 'If an account exists for that email, a reset link was sent.';
export const RESET_UNBOUND_MESSAGE = 'Password-reset email is not configured on this deployment. Email security@spaceeggz.com from the registered address.';

export function emailBindingReady(env) {
  return Boolean(env && env.EMAIL && typeof env.EMAIL.send === 'function');
}

export async function hashResetToken(token) {
  return sha256Hex(token);
}

export function createResetToken() {
  return createSessionToken();
}

export async function sendResetEmail(env, { to, token, origin }) {
  if (!emailBindingReady(env)) {
    const err = new Error(RESET_UNBOUND_MESSAGE);
    err.status = 503;
    throw err;
  }
  const resetUrl = `${origin}/?reset=${encodeURIComponent(token)}`;
  await env.EMAIL.send({
    to,
    from: RESET_FROM,
    subject: 'SpaceEggz password reset',
    text: `Use this single-use link within 30 minutes to reset your SpaceEggz password:\n\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: `<p>Use this single-use link within 30 minutes to reset your SpaceEggz password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, ignore this email.</p>`
  });
}
