import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  BLIND_GRADE_IDENTITY,
  CERTIFICATE_IDENTITY_REGEXP,
  LEGACY_TIER2_ATTEST_IDENTITY,
  OIDC_ISSUER,
  V2_IDENTITY_REGEXP,
  canonicalAttestationPayload,
  classifyCertificateIdentity,
  createVerifierServer
} from '../services/cosign-verifier/server.mjs';

const V2_TAG_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.0.0';
const V2_PATCH_TAG_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.4.12';
const FORGED_BRANCH_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/heads/main';
const FORGED_FORK_IDENTITY =
  'https://github.com/EvilOrg/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.0.0';
const FORGED_WORKFLOW_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/evil-grader.yml@refs/tags/v2.0.0';
const FORGED_V1_TAG_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v1.0.0';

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
const regexpOk = regexpIdx >= 0 && argv[regexpIdx + 1] === ${JSON.stringify(V2_IDENTITY_REGEXP)};
const exactOk = exactIdx >= 0 && typeof argv[exactIdx + 1] === 'string' && argv[exactIdx + 1].startsWith('https://github.com/WestRocky/spaceeggz-grader/');
if (!regexpOk && !exactOk) process.exit(4);
if (!argv.includes('--bundle')) process.exit(5);
process.exit(${exitCode});
`);
  chmodSync(bin, 0o755);
  return { dir, bin };
}

test('GET /healthz reports the verifier service and supported policies', async () => {
  await withServer({}, async (base) => {
    const res = await fetch(`${base}/healthz`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.deepEqual(body, { ok: true, service: 'spaceeggz-cosign-verifier', policies: ['v1', 'v2'] });
  });
});

test('classifyCertificateIdentity enforces strict dual-generation policy', () => {
  assert.equal(V2_IDENTITY_REGEXP, CERTIFICATE_IDENTITY_REGEXP);
  assert.deepEqual(classifyCertificateIdentity(V2_TAG_IDENTITY), {
    ok: true,
    grader_policy: 'v2',
    exactIdentity: V2_TAG_IDENTITY
  });
  assert.deepEqual(classifyCertificateIdentity(V2_PATCH_TAG_IDENTITY), {
    ok: true,
    grader_policy: 'v2',
    exactIdentity: V2_PATCH_TAG_IDENTITY
  });
  assert.deepEqual(classifyCertificateIdentity(BLIND_GRADE_IDENTITY), {
    ok: true,
    grader_policy: 'v1',
    exactIdentity: BLIND_GRADE_IDENTITY
  });
  assert.deepEqual(classifyCertificateIdentity(LEGACY_TIER2_ATTEST_IDENTITY), {
    ok: true,
    grader_policy: 'v1',
    exactIdentity: LEGACY_TIER2_ATTEST_IDENTITY
  });
  for (const bad of [
    FORGED_BRANCH_IDENTITY,
    FORGED_FORK_IDENTITY,
    FORGED_WORKFLOW_IDENTITY,
    FORGED_V1_TAG_IDENTITY,
    'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.0.0-evil'
  ]) {
    assert.equal(classifyCertificateIdentity(bad).ok, false, `expected rejection for ${bad}`);
  }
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

test('forged branch ref, fork repo, wrong workflow, and wrong OIDC issuer are rejected with HTTP 403 without invoking cosign', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-403-${Date.now()}.json`);
  const stub = writeStubCosign({ exitCode: 0, argvFile });
  try {
    await withServer({ cosignBin: stub.bin }, async (base) => {
      const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
      const cases = [
        { label: 'branch ref', certificate_identity: FORGED_BRANCH_IDENTITY, certificate_oidc_issuer: OIDC_ISSUER },
        { label: 'fork repo', certificate_identity: FORGED_FORK_IDENTITY, certificate_oidc_issuer: OIDC_ISSUER },
        { label: 'wrong workflow', certificate_identity: FORGED_WORKFLOW_IDENTITY, certificate_oidc_issuer: OIDC_ISSUER },
        { label: 'wrong issuer', certificate_identity: V2_TAG_IDENTITY, certificate_oidc_issuer: 'https://evil.example.com' }
      ];
      for (const c of cases) {
        const res = await fetch(`${base}/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bundle,
            bundle_sha256: sha256Hex(serializeBundle(bundle)),
            certificate_identity: c.certificate_identity,
            certificate_oidc_issuer: c.certificate_oidc_issuer,
            attestation: { schema_version: '2.0.0', dispatch_id: 'test' }
          })
        });
        const body = await res.json();
        assert.equal(res.status, 403, `expected 403 for ${c.label}`);
        assert.equal(body.verified, false);
        assert.ok(body.reason);
      }
      assert.throws(() => readFileSync(argvFile, 'utf8'));
    });
  } finally {
    rmSync(stub.dir, { recursive: true, force: true });
    rmSync(argvFile, { force: true });
  }
});

test('valid v2.0.0 tag identity passes and returns grader_policy "v2", oidc_subject, and verified_sha256', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-v2-${Date.now()}.json`);
  const stub = writeStubCosign({ exitCode: 0, argvFile });
  try {
    await withServer({ cosignBin: stub.bin, apiKey: 'expected-key' }, async (base) => {
      const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
      const payload = JSON.stringify({ schema_version: '2.0.0', passed: true }) + '\n';
      const res = await fetch(`${base}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer expected-key'
        },
        body: JSON.stringify({
          bundle,
          bundle_sha256: sha256Hex(serializeBundle(bundle)),
          certificate_identity: V2_TAG_IDENTITY,
          certificate_oidc_issuer: OIDC_ISSUER,
          payload
        })
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.deepEqual(body, {
        verified: true,
        grader_policy: 'v2',
        oidc_subject: V2_TAG_IDENTITY,
        certificate_identity: V2_TAG_IDENTITY,
        certificate_oidc_issuer: OIDC_ISSUER,
        verified_sha256: sha256Hex(payload)
      });
      const argv = JSON.parse(readFileSync(argvFile, 'utf8'));
      assert.equal(argv[0], 'verify-blob');
      assert.equal(argv[3], '--certificate-oidc-issuer');
      assert.equal(argv[4], OIDC_ISSUER);
      assert.equal(argv[5], '--certificate-identity');
      assert.equal(argv[6], V2_TAG_IDENTITY);
    });
  } finally {
    rmSync(stub.dir, { recursive: true, force: true });
    rmSync(argvFile, { force: true });
  }
});

test('valid archived v1.0.0 identity still passes and returns grader_policy "v1"', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-v1-${Date.now()}.json`);
  const stub = writeStubCosign({ exitCode: 0, argvFile });
  try {
    await withServer({ cosignBin: stub.bin, apiKey: 'expected-key' }, async (base) => {
      const bundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };
      const attestation = { schema_version: '2.0.0', room_id: 'room-01' };
      const expectedSha = sha256Hex(canonicalAttestationPayload(attestation));
      const res = await fetch(`${base}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer expected-key'
        },
        body: JSON.stringify({
          bundle,
          bundle_sha256: sha256Hex(serializeBundle(bundle)),
          certificate_identity: BLIND_GRADE_IDENTITY,
          certificate_oidc_issuer: OIDC_ISSUER,
          attestation
        })
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.deepEqual(body, {
        verified: true,
        grader_policy: 'v1',
        oidc_subject: BLIND_GRADE_IDENTITY,
        certificate_identity: BLIND_GRADE_IDENTITY,
        certificate_oidc_issuer: OIDC_ISSUER,
        verified_sha256: expectedSha
      });
    });
  } finally {
    rmSync(stub.dir, { recursive: true, force: true });
    rmSync(argvFile, { force: true });
  }
});

test('omitting certificate_identity defaults to strict v2 tag regexp and rejects v1 when required_policy is v2', async () => {
  const argvFile = path.join(os.tmpdir(), `cosign-argv-default-v2-${Date.now()}.json`);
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
          certificate_oidc_issuer: OIDC_ISSUER,
          payload: '{"ok":true}\n'
        })
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.verified, true);
      assert.equal(body.grader_policy, 'v2');
      const argv = JSON.parse(readFileSync(argvFile, 'utf8'));
      assert.equal(argv[5], '--certificate-identity-regexp');
      assert.equal(argv[6], V2_IDENTITY_REGEXP);

      // v1 identity rejected with 403 when required_policy is v2
      const mismatch = await fetch(`${base}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bundle,
          bundle_sha256: sha256Hex(serializeBundle(bundle)),
          certificate_identity: BLIND_GRADE_IDENTITY,
          certificate_oidc_issuer: OIDC_ISSUER,
          required_policy: 'v2',
          payload: '{"ok":true}\n'
        })
      });
      assert.equal(mismatch.status, 403);
      assert.equal((await mismatch.json()).verified, false);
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
        certificate_identity: V2_TAG_IDENTITY,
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
          certificate_identity: V2_TAG_IDENTITY,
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
