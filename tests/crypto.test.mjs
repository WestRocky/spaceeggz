import test from 'node:test';
import assert from 'node:assert/strict';

const cryptoLib = await import('../functions/_lib/crypto.js');

test('PBKDF2 hashes verify and reject wrong passwords', async () => {
  const record = await cryptoLib.createPasswordRecord('correct horse battery');
  assert.equal(record.passwordIterations, 210000);
  assert.equal(record.passwordSalt.length, 32);
  assert.equal(record.passwordHash.length, 64);

  const ok = await cryptoLib.verifyPassword(
    'correct horse battery',
    record.passwordSalt,
    record.passwordHash,
    record.passwordIterations
  );
  const bad = await cryptoLib.verifyPassword(
    'wrong password!!',
    record.passwordSalt,
    record.passwordHash,
    record.passwordIterations
  );
  assert.equal(ok, true);
  assert.equal(bad, false);
});

test('password salts are unique per hash', async () => {
  const a = await cryptoLib.createPasswordRecord('same-password');
  const b = await cryptoLib.createPasswordRecord('same-password');
  assert.notEqual(a.passwordSalt, b.passwordSalt);
  assert.notEqual(a.passwordHash, b.passwordHash);
});

test('session tokens hash stably with SHA-256', async () => {
  const token = cryptoLib.createSessionToken();
  assert.equal(token.length, 64);
  const h1 = await cryptoLib.sha256Hex(token);
  const h2 = await cryptoLib.sha256Hex(token);
  assert.equal(h1, h2);
  assert.notEqual(h1, token);
});
