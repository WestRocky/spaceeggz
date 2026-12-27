import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CERTIFICATE_IDENTITY_REGEXP,
  OIDC_ISSUER,
  createVerifierServer
} from '../services/cosign-verifier/server.mjs';

const TRUSTED_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main';
const UNTRUSTED_IDENTITY =
  'https://github.com/evil/repo/.github/workflows/fake.yml@refs/heads/main';

function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

function serializeBundle(bundle) {
  return typeof bundle === 'string' ? bundle.trim() : JSON.stringify(bundle);
}

async function withServer(options, fn) {
  const server = createVerifierServer(options);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

function writeStubCosign({ exitCode = 0, argvFile }) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'cosign-stub-'));
  const bin = path.join(dir, 'cosign-stub.mjs');
  writeFileSync(bin, `#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
const argv = process.argv.slice(2);
writeFileSync(${JSON.stringify(argvFile)}, JSON.stringify(argv));
const issuerIdx = argv.indexOf('--certificate-oidc-issuer');
const regexpIdx = argv.indexOf('--certificate-identity-regexp');
if (argv[0] !== 'verify-blob') process.exit(2);
if (argv[issuerIdx + 1] !== ${JSON.stringify(OIDC_ISSUER)}) process.exit(3);
const exactIdx = argv.indexOf('--certificate-identity');
const regexpOk = regexpIdx >= 0 && argv[regexpIdx + 1] === ${JSON.stringify(CERTIFICATE_IDENTITY_REGEXP)};
const exactOk = exactIdx >= 0 && typeof argv[exactIdx + 1] === 'string' && argv[exactIdx + 1].startsWith('https://github.com/WestRocky/spaceeggz-grader/');
if (!regexpOk && !exactOk) process.exit(4);
if (!argv.includes('--bundle')) process.exit(5);
process.exit(${exitCode});
`);
  chmodSync(bin, 0o755);
  return { dir, bin };
}

test('GET /healthz reports the verifier service', async () => {
  await withServer({}, async (base) => {
    const res = await fetch(`${base}/healthz`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.deepEqual(body, { ok: true, service: 'spaceeggz-cosign-verifier' });
  });
});

test('rejects unauthorized requests when COSIGN_VERIFIER_API_KEY is configured', async () => {
  await withServer({ apiKey: 'expected-key' }, async (base) => {
    const missing = await fetch(`${base}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bundle: { mock: true } })
    });
    assert.equal(missing.status, 401);
    assert.deepEqual(await missing.json(), { verified: false, reason: 'unauthorized' });

    const wrong = await fetch(`${base}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer wrong-key'
      },
      body: JSON.stringify({ bundle: { mock: true } })
    });
    assert.equal(wrong.status, 401);
    assert.equal((await wrong.json()).verified, false);
  });
});

test('untrusted workflow identity returns verified false without invoking cosign', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-untrusted-${Date.now()}.json`);
  const stub = writeStubCosign({ exitCode: 0, argvFile });
  try {
    await withServer({ cosignBin: stub.bin }, async (base) => {
      const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
      const res = await fetch(`${base}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bundle,
          bundle_sha256: sha256Hex(serializeBundle(bundle)),
          certificate_identity: UNTRUSTED_IDENTITY,
          certificate_oidc_issuer: OIDC_ISSUER,
          attestation: { schema_version: '2.0.0', room_id: 'room-01' }
        })
      });
      const body = await res.json();
      assert.equal(res.status, 422);
      assert.equal(body.verified, false);
      assert.match(body.reason, /certificate_identity/);
      assert.throws(() => readFileSync(argvFile, 'utf8'));
    });
  } finally {
    rmSync(stub.dir, { recursive: true, force: true });
    rmSync(argvFile, { force: true });
  }
});

test('tampered bundle_sha256 returns verified false', async () => {
  await withServer({ cosignBin: '/nonexistent/cosign' }, async (base) => {
    const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
    const res = await fetch(`${base}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bundle,
        bundle_sha256: '00'.repeat(32),
        certificate_identity: TRUSTED_IDENTITY,
        certificate_oidc_issuer: OIDC_ISSUER,
        attestation: { schema_version: '2.0.0' }
      })
    });
    const body = await res.json();
    assert.equal(res.status, 422);
    assert.equal(body.verified, false);
    assert.match(body.reason, /bundle_sha256/);
  });
});

test('non-zero cosign verify-blob exit returns verified false', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-fail-${Date.now()}.json`);
  const stub = writeStubCosign({ exitCode: 1, argvFile });
  try {
    await withServer({ cosignBin: stub.bin }, async (base) => {
      const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
      const res = await fetch(`${base}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bundle,
          bundle_sha256: sha256Hex(serializeBundle(bundle)),
          certificate_identity: TRUSTED_IDENTITY,
          certificate_oidc_issuer: OIDC_ISSUER,
          attestation: { schema_version: '2.0.0', room_id: 'room-01' }
        })
      });
      const body = await res.json();
      assert.equal(res.status, 422);
      assert.equal(body.verified, false);
      assert.ok(body.reason);
    });
  } finally {
    rmSync(stub.dir, { recursive: true, force: true });
    rmSync(argvFile, { force: true });
  }
});

test('stubbed cosign verify-blob success requires the pinned issuer and identity regexp', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-ok-${Date.now()}.json`);
  const stub = writeStubCosign({ exitCode: 0, argvFile });
  try {
    await withServer({
      cosignBin: stub.bin,
      apiKey: 'expected-key'
    }, async (base) => {
      const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
      const res = await fetch(`${base}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer expected-key'
        },
        body: JSON.stringify({
          bundle,
          bundle_sha256: sha256Hex(serializeBundle(bundle)),
          certificate_identity: TRUSTED_IDENTITY,
          certificate_oidc_issuer: OIDC_ISSUER,
          attestation: { schema_version: '2.0.0', room_id: 'room-01' }
        })
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.deepEqual(body, { verified: true });
      const argv = JSON.parse(readFileSync(argvFile, 'utf8'));
      assert.equal(argv[0], 'verify-blob');
      assert.equal(argv[1], '--bundle');
      assert.equal(argv[3], '--certificate-oidc-issuer');
      assert.equal(argv[4], 'https://token.actions.githubusercontent.com');
      assert.equal(argv[5], '--certificate-identity');
      assert.equal(argv[6], TRUSTED_IDENTITY);
    });
  } finally {
    rmSync(stub.dir, { recursive: true, force: true });
    rmSync(argvFile, { force: true });
  }
});
