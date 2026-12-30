/**
 * HMAC-signed short-lived lab challenges. Fail closed without GRADE_RECEIPT_SECRET.
 * Never import this file from public/.
 */

import { receiptSecret } from './gradeReceipt.js';
import { buildLabCases, LAB_EXPORTS } from './labChecks.js';

const encoder = new TextEncoder();
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  const len = Math.max(left.byteLength, right.byteLength);
  let diff = left.byteLength === right.byteLength ? 0 : 1;
  for (let i = 0; i < len; i += 1) {
    diff |= (left[i] || 0) ^ (right[i] || 0);
  }
  return diff === 0;
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

function canonicalPayload(payload) {
  return JSON.stringify({
    v: 1,
    questionId: String(payload.questionId || ''),
    nonce: String(payload.nonce || ''),
    seed: String(payload.seed || ''),
    exp: String(payload.exp || ''),
    bundle: payload.bundle || null
  });
}

export function isLabQuestion(questionId) {
  return Boolean(LAB_EXPORTS[questionId]);
}

export async function mintChallenge(env, questionId) {
  const secret = receiptSecret(env);
  if (!secret) return { ok: false, status: 503, error: 'Lab challenges are unavailable.' };
  if (!isLabQuestion(questionId)) return { ok: false, status: 400, error: 'Unknown question.' };
  const nonce = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const seed = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const bundle = buildLabCases(questionId, seed);
  if (!bundle) return { ok: false, status: 400, error: 'Unknown question.' };
  const payload = {
    v: 1,
    questionId,
    nonce,
    seed,
    exp: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
    bundle
  };
  const signature = await hmacHex(secret, canonicalPayload(payload));
  if (env.DB) {
    await env.DB.prepare(
      'INSERT INTO grade_challenges (nonce, question_id, expires_at, used_at) VALUES (?, ?, ?, NULL)'
    )
      .bind(nonce, questionId, payload.exp)
      .run();
  } else {
    return { ok: false, status: 503, error: 'Lab challenges are unavailable.' };
  }
  return { ok: true, challenge: { payload, signature } };
}

export async function consumeChallenge(env, questionId, challenge) {
  const secret = receiptSecret(env);
  if (!secret) return { ok: false, status: 503, error: 'Lab challenges are unavailable.' };
  if (!env.DB) return { ok: false, status: 503, error: 'Lab challenges are unavailable.' };
  if (!challenge || typeof challenge !== 'object' || Array.isArray(challenge)) {
    return { ok: false, status: 400, error: 'Challenge is missing.' };
  }
  const payload = challenge.payload;
  const signature = String(challenge.signature || '');
  if (!payload || typeof payload !== 'object' || !signature) {
    return { ok: false, status: 400, error: 'Challenge is missing.' };
  }
  if (payload.v !== 1 || String(payload.questionId || '') !== questionId) {
    return { ok: false, status: 400, error: 'Challenge does not match this question.' };
  }
  const expected = await hmacHex(secret, canonicalPayload(payload));
  if (!timingSafeEqualHex(expected, signature)) {
    return { ok: false, status: 400, error: 'Challenge signature is invalid.' };
  }
  const exp = Date.parse(payload.exp);
  if (!Number.isFinite(exp) || exp < Date.now()) {
    return { ok: false, status: 400, error: 'Challenge has expired.' };
  }
  const rebuilt = buildLabCases(questionId, payload.seed);
  if (JSON.stringify(rebuilt) !== JSON.stringify(payload.bundle)) {
    return { ok: false, status: 400, error: 'Challenge inputs were tampered with.' };
  }
  const row = await env.DB.prepare(
    'SELECT nonce, used_at, expires_at FROM grade_challenges WHERE nonce = ?'
  )
    .bind(payload.nonce)
    .first();
  if (!row) return { ok: false, status: 400, error: 'Challenge is unknown.' };
  if (row.used_at) return { ok: false, status: 400, error: 'Challenge was already used.' };
  await env.DB.prepare(
    'UPDATE grade_challenges SET used_at = ? WHERE nonce = ? AND used_at IS NULL'
  )
    .bind(new Date().toISOString(), payload.nonce)
    .run();
  return { ok: true, bundle: rebuilt };
}
