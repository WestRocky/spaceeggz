const encoder = new TextEncoder();

// Hosted Cloudflare Workers/Pages reject PBKDF2 above 100,000 iterations with
// NotSupportedError. wrangler pages dev does not enforce that cap, so keep this
// at the production ceiling.
export const WORKERS_PBKDF2_MAX_ITERATIONS = 100000;
export const PBKDF2_ITERATIONS = 100000;
export const PBKDF2_HASH = 'SHA-256';
export const PBKDF2_BITS = 256;
export const SALT_BYTES = 16;
export const SESSION_TOKEN_BYTES = 32;

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0) {
    throw new Error('Invalid hex');
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export async function sha256Hex(value) {
  const data = typeof value === 'string' ? encoder.encode(value) : value;
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export async function hashPassword(password, saltHex, iterations = PBKDF2_ITERATIONS) {
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > WORKERS_PBKDF2_MAX_ITERATIONS) {
    throw new Error(`PBKDF2 iterations must be between 1 and ${WORKERS_PBKDF2_MAX_ITERATIONS}`);
  }
  const salt = hexToBytes(saltHex);
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: PBKDF2_HASH,
      salt,
      iterations
    },
    key,
    PBKDF2_BITS
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function createPasswordRecord(password) {
  const saltHex = bytesToHex(randomBytes(SALT_BYTES));
  const hashHex = await hashPassword(password, saltHex, PBKDF2_ITERATIONS);
  return {
    passwordHash: hashHex,
    passwordSalt: saltHex,
    passwordIterations: PBKDF2_ITERATIONS
  };
}

export async function verifyPassword(password, saltHex, expectedHashHex, iterations) {
  const actual = await hashPassword(password, saltHex, iterations);
  return timingSafeEqualHex(actual, expectedHashHex);
}

export function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = encoder.encode(a);
  const right = encoder.encode(b);

  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    if (left.byteLength !== right.byteLength) {
      crypto.subtle.timingSafeEqual(left, left);
      return false;
    }
    return crypto.subtle.timingSafeEqual(left, right);
  }

  const len = Math.max(left.byteLength, right.byteLength);
  let diff = left.byteLength === right.byteLength ? 0 : 1;
  for (let i = 0; i < len; i++) {
    diff |= (left[i] || 0) ^ (right[i] || 0);
  }
  return diff === 0;
}

export function createSessionToken() {
  return bytesToHex(randomBytes(SESSION_TOKEN_BYTES));
}
