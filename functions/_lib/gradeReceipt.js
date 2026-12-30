/**
 * HMAC-signed guest solve receipts. Fail closed when GRADE_RECEIPT_SECRET is missing.
 * Never import this file from public/.
 *
 * Receipts carry a key version (`kid`) and an expiry (`exp`) so
 * GRADE_RECEIPT_SECRET can be rotated. During rotation, keep the previous
 * secret in GRADE_RECEIPT_SECRET_PREVIOUS until outstanding receipts expire.
 */

const encoder = new TextEncoder();
export const RECEIPT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
export const RECEIPT_KEY_ID_DEFAULT = "v1";

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  const len = Math.max(left.byteLength, right.byteLength);
  let diff = left.byteLength === right.byteLength ? 0 : 1;
  for (let i = 0; i < len; i += 1) {
    diff |= (left[i] || 0) ^ (right[i] || 0);
  }
  return diff === 0;
}

function trimSecret(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function receiptSecret(env) {
  return trimSecret(env && env.GRADE_RECEIPT_SECRET);
}

export function receiptKeyId(env) {
  const kid = trimSecret(env && env.GRADE_RECEIPT_KEY_ID);
  return kid || RECEIPT_KEY_ID_DEFAULT;
}

function previousReceiptSecret(env) {
  return trimSecret(env && env.GRADE_RECEIPT_SECRET_PREVIOUS);
}

function previousReceiptKeyId(env) {
  const kid = trimSecret(env && env.GRADE_RECEIPT_PREVIOUS_KEY_ID);
  return kid || "";
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

function canonicalPayload(payload) {
  return JSON.stringify({
    v: 2,
    kid: String(payload.kid || ""),
    questionId: String(payload.questionId || ""),
    correct: payload.correct === true,
    iat: String(payload.iat || ""),
    exp: String(payload.exp || "")
  });
}

function canonicalPayloadV1(payload) {
  return JSON.stringify({
    v: 1,
    questionId: String(payload.questionId || ""),
    correct: payload.correct === true,
    iat: String(payload.iat || "")
  });
}

export async function mintReceipt(env, questionId) {
  const secret = receiptSecret(env);
  if (!secret) return null;
  const issued = Date.now();
  const payload = {
    v: 2,
    kid: receiptKeyId(env),
    questionId: String(questionId || "").trim(),
    correct: true,
    iat: new Date(issued).toISOString(),
    exp: new Date(issued + RECEIPT_MAX_AGE_MS).toISOString()
  };
  if (!payload.questionId) return null;
  const signature = await hmacHex(secret, canonicalPayload(payload));
  return { payload, signature };
}

function receiptExpired(payload) {
  const issuedAt = Date.parse(payload.iat);
  if (!Number.isFinite(issuedAt)) return "Receipt timestamp is invalid.";
  if (issuedAt > Date.now() + 60_000) return "Receipt timestamp is in the future.";
  if (payload.exp) {
    const expiresAt = Date.parse(payload.exp);
    if (!Number.isFinite(expiresAt)) return "Receipt expiry is invalid.";
    if (expiresAt < Date.now()) return "Receipt has expired.";
  } else if (issuedAt + RECEIPT_MAX_AGE_MS < Date.now()) {
    return "Receipt has expired.";
  }
  return "";
}

async function signatureMatches(secret, payload, signature) {
  if (!secret) return false;
  const message = payload.v === 1 ? canonicalPayloadV1(payload) : canonicalPayload(payload);
  const expected = await hmacHex(secret, message);
  return timingSafeEqualHex(expected, signature);
}

export async function verifyReceipt(env, receipt) {
  const secret = receiptSecret(env);
  if (!secret) return { ok: false, error: "Receipt verification is unavailable." };
  if (!receipt || typeof receipt !== "object" || Array.isArray(receipt)) {
    return { ok: false, error: "Receipt is missing." };
  }
  const payload = receipt.payload;
  const signature = String(receipt.signature || "");
  if (!payload || typeof payload !== "object" || !signature) {
    return { ok: false, error: "Receipt is missing." };
  }
  if (payload.correct !== true || (payload.v !== 1 && payload.v !== 2)) {
    return { ok: false, error: "Receipt is not a verified solve." };
  }
  const questionId = String(payload.questionId || "").trim();
  if (!questionId) return { ok: false, error: "Receipt is missing a question id." };
  const expired = receiptExpired(payload);
  if (expired) return { ok: false, error: expired };

  const currentKid = receiptKeyId(env);
  const previousSecret = previousReceiptSecret(env);
  const previousKid = previousReceiptKeyId(env);
  const kid = String(payload.kid || "");

  if (payload.v === 2 && kid && kid !== currentKid && !(previousSecret && previousKid && kid === previousKid) && !(previousSecret && !previousKid)) {
    return { ok: false, error: "Receipt key version is not accepted." };
  }

  if (await signatureMatches(secret, payload, signature)) {
    return { ok: true, questionId };
  }
  if (previousSecret && (await signatureMatches(previousSecret, payload, signature))) {
    return { ok: true, questionId };
  }
  return { ok: false, error: "Receipt signature is invalid." };
}

export async function verifyReceiptList(env, receipts) {
  const secret = receiptSecret(env);
  if (!secret) {
    return { ok: false, error: "Receipt verification is unavailable.", verifiedSolves: {} };
  }
  const list = Array.isArray(receipts) ? receipts : [];
  const verifiedSolves = {};
  for (const receipt of list) {
    const checked = await verifyReceipt(env, receipt);
    if (checked.ok && checked.questionId) verifiedSolves[checked.questionId] = true;
  }
  return { ok: true, verifiedSolves };
}
