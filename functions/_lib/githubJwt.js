const encoder = new TextEncoder();

function pemToDer(pem) {
  const normalized = String(pem || '')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
  const body = normalized
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, '')
    .replace(/-----END [A-Z0-9 ]+-----/g, '')
    .replace(/\s+/g, '');
  if (!body) throw new Error('Private key PEM is empty');
  let binary;
  try {
    binary = atob(body);
  } catch {
    throw new Error('Private key PEM is invalid');
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { pem: normalized, der: bytes };
}

function encodeLength(length) {
  if (length < 128) return Uint8Array.of(length);
  const bytes = [];
  let remaining = length;
  while (remaining > 0) {
    bytes.unshift(remaining & 0xff);
    remaining >>= 8;
  }
  return Uint8Array.of(0x80 | bytes.length, ...bytes);
}

function encodeAsn1(tag, contents) {
  const lengthBytes = encodeLength(contents.length);
  const out = new Uint8Array(1 + lengthBytes.length + contents.length);
  out[0] = tag;
  out.set(lengthBytes, 1);
  out.set(contents, 1 + lengthBytes.length);
  return out;
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

// Wrap PKCS#1 RSAPrivateKey DER in a PKCS#8 PrivateKeyInfo header so
// Web Crypto importKey('pkcs8') can accept GitHub's downloaded App keys.
export function wrapPkcs1InPkcs8(pkcs1Der) {
  const version = Uint8Array.of(0x02, 0x01, 0x00);
  const algorithm = Uint8Array.of(
    0x30, 0x0d,
    0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01,
    0x05, 0x00
  );
  const privateKey = encodeAsn1(0x04, pkcs1Der);
  return encodeAsn1(0x30, concatBytes([version, algorithm, privateKey]));
}

export function pkcs8FromPem(pem) {
  const { pem: normalized, der } = pemToDer(pem);
  if (normalized.includes('BEGIN RSA PRIVATE KEY')) {
    return wrapPkcs1InPkcs8(der);
  }
  if (normalized.includes('BEGIN PRIVATE KEY')) {
    return der;
  }
  throw new Error('Unsupported private key PEM. Use PKCS#1 or PKCS#8.');
}

export async function importGithubAppPrivateKey(pem) {
  const pkcs8 = pkcs8FromPem(pem);
  return crypto.subtle.importKey(
    'pkcs8',
    pkcs8,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
}

export function base64UrlEncode(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (const b of view) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlEncodeJson(value) {
  return base64UrlEncode(encoder.encode(JSON.stringify(value)));
}

export async function signGithubAppJwt(appId, privateKeyPem, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!appId) throw new Error('GitHub App ID is required');
  const key = await importGithubAppPrivateKey(privateKeyPem);
  const header = base64UrlEncodeJson({ alg: 'RS256', typ: 'JWT' });
  const payload = base64UrlEncodeJson({
    iat: nowSeconds - 60,
    exp: nowSeconds + 9 * 60,
    iss: String(appId)
  });
  const signingInput = `${header}.${payload}`;
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    encoder.encode(signingInput)
  );
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

export function decodeJwtPart(part) {
  const padded = part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4);
  return JSON.parse(atob(padded));
}
