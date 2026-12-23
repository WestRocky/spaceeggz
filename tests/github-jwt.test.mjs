import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';

const jwtLib = await import('../functions/_lib/githubJwt.js');

function makeKeys() {
  return generateKeyPairSync('rsa', { modulusLength: 2048 });
}

test('imports GitHub PKCS#1 and PKCS#8 PEMs and signs RS256 JWTs', async () => {
  const { privateKey, publicKey } = makeKeys();
  const pkcs1 = privateKey.export({ type: 'pkcs1', format: 'pem' });
  const pkcs8 = privateKey.export({ type: 'pkcs8', format: 'pem' });

  const tokenPkcs1 = await jwtLib.signGithubAppJwt('12345', pkcs1, 1_700_000_000);
  const tokenPkcs8 = await jwtLib.signGithubAppJwt('12345', pkcs8, 1_700_000_000);
  assert.equal(tokenPkcs1.split('.').length, 3);
  assert.equal(tokenPkcs8.split('.').length, 3);

  for (const token of [tokenPkcs1, tokenPkcs8]) {
    const [header, payload, signature] = token.split('.');
    const decodedHeader = jwtLib.decodeJwtPart(header);
    const decodedPayload = jwtLib.decodeJwtPart(payload);
    assert.equal(decodedHeader.alg, 'RS256');
    assert.equal(decodedPayload.iss, '12345');
    assert.equal(decodedPayload.iat, 1_700_000_000 - 60);
    assert.equal(decodedPayload.exp, 1_700_000_000 + 9 * 60);

    const ok = verify(
      'RSA-SHA256',
      Buffer.from(`${header}.${payload}`),
      publicKey,
      Buffer.from(signature.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    );
    assert.equal(ok, true);
  }
});

test('PKCS#1 wrap produces a key Web Crypto can import as PKCS#8', async () => {
  const { privateKey } = makeKeys();
  const pkcs1Pem = privateKey.export({ type: 'pkcs1', format: 'pem' });
  const key = await jwtLib.importGithubAppPrivateKey(pkcs1Pem);
  assert.equal(key.type, 'private');
  assert.equal(key.algorithm.name, 'RSASSA-PKCS1-v1_5');
});

test('escaped newlines in Cloudflare secrets still import', async () => {
  const { privateKey } = makeKeys();
  const pem = privateKey.export({ type: 'pkcs1', format: 'pem' }).replace(/\n/g, '\\n');
  const token = await jwtLib.signGithubAppJwt('99', pem);
  assert.equal(token.split('.').length, 3);
});

test('rejects unknown PEM types', async () => {
  await assert.rejects(() => jwtLib.importGithubAppPrivateKey('not-a-key'), /PEM|Unsupported|empty/i);
});

test('public key verifies a signed GitHub App JWT', async () => {
  const { privateKey, publicKey } = makeKeys();
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const token = await jwtLib.signGithubAppJwt('42', pem, 1_800_000_000);
  const [header, payload, signature] = token.split('.');
  const padded = signature.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((signature.length + 3) % 4);
  const ok = verify(
    'RSA-SHA256',
    Buffer.from(`${header}.${payload}`),
    publicKey,
    Buffer.from(padded, 'base64')
  );
  assert.equal(ok, true);
});
