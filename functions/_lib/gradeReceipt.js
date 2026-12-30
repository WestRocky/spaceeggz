/**
 * HMAC-signed guest solve receipts. Fail closed when GRADE_RECEIPT_SECRET is missing.
 * Never import this file from public/.
 */

const encoder = new TextEncoder();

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

export function receiptSecret(env) {
  const secret = env && typeof env.GRADE_RECEIPT_SECRET === 'string'
    ? env.GRADE_RECEIPT_SECRET.trim()
    : '';
  return secret || '';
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
    correct: payload.correct === true,
    iat: String(payload.iat || '')
  });
}

export async function mintReceipt(env, questionId) {
  const secret = receiptSecret(env);
  if (!secret) return null;
  const payload = {
    v: 1,
    questionId: String(questionId || '').trim(),
    correct: true,
    iat: new Date().toISOString()
  };
  if (!payload.questionId) return null;
  const signature = await hmacHex(secret, canonicalPayload(payload));
  return { payload, signature };
}

export async function verifyReceipt(env, receipt) {
  const secret = receiptSecret(env);
  if (!secret) return { ok: false, error: 'Receipt verification is unavailable.' };
  if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) {
    return { ok: false, error: 'Receipt is missing.' };
  }
  const payload = receipt.payload;
  const signature = String(receipt.signature || '');
  if (!payload || typeof payload !== 'object' || !signature) {
    return { ok: false, error: 'Receipt is missing.' };
  }
  if (payload.correct !== true || payload.v !== 1) {
    return { ok: false, error: 'Receipt is not a verified solve.' };
  }
  const questionId = String(payload.questionId || '').trim();
  if (!questionId) return { ok: false, error: 'Receipt is missing a question id.' };
  const issuedAt = Date.parse(payload.iat);
  if (!Number.isFinite(issuedAt)) {
    return { ok: false, error: 'Receipt timestamp is invalid.' };
  }
  if (issuedAt > Date.now() + 60_000) {
    return { ok: false, error: 'Receipt timestamp is in the future.' };
  }
  const expected = await hmacHex(secret, canonicalPayload(payload));
  if (!timingSafeEqualHex(expected, signature)) {
    return { ok: false, error: 'Receipt signature is invalid.' };
  }
  return { ok: true, questionId };
}

export async function verifyReceiptList(env, receipts) {
  const secret = receiptSecret(env);
  if (!secret) {
    return { ok: false, error: 'Receipt verification is unavailable.', verifiedSolves: {} };
  }
  const list = Array.isArray(receipts) ? receipts : [];
  const verifiedSolves = {};
  for (const receipt of list) {
    const checked = await verifyReceipt(env, receipt);
    if (checked.ok && checked.questionId) verifiedSolves[checked.questionId] = true;
  }
  return { ok: true, verifiedSolves };
}
