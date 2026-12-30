import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createMemoryD1, insertGithubConnection, insertUser } from './helpers/d1.mjs';
import {
  GRADER_WORKFLOW_REF,
  GRADER_WORKFLOW_REF_FULL,
  computeBundleSha256,
  rekorLogIndexFromBundle,
  validateTier2AttestationShape,
  verifyTier2Attestation
} from '../functions/_lib/attestation.js';

const externalApi = await import('../functions/api/attestation/external.js');

const VERIFY_URL = 'https://cosign-verifier.spaceeggz.com/verify';
const FULL_REF = 'WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main';

// Exact Run #9 signed attestation (canonical JSON) and its Sigstore bundle, when present on the box.
const RUN9_DIR = '/tmp/tier2-smoke3/';
const haveRun9 = existsSync(RUN9_DIR + 'tier2-attestation.json') && existsSync(RUN9_DIR + 'tier2-attestation.sigstore.json');

function signedAttestation(overrides = {}) {
  return {
    artifacts: {
      bundle_sha256: '9ef47e5578548b3621c31033d88252654a58fdca660a105fae3d272e330bc031',
      eval_report_sha256: '99edda22b71b466d180d0485f0ee330226a467d532cb7a383039a34d4f47ae4e'
    },
    attestation_tier: 'tier2_oidc_cosign',
    candidate_commit_sha: 'f3d8abf099776ea4262b5b4564a2dd8e60e03ca0',
    candidate_repo: 'WestRocky/agentbox-capstone-template',
    grader_repo: 'WestRocky/spaceeggz-grader',
    grader_run_id: '51971907413',
    grader_run_url: 'https://github.com/WestRocky/spaceeggz-grader/actions/runs/51971907413',
    grader_workflow_ref: FULL_REF,
    issued_at: '2026-12-26T16:00:30Z',
    metrics: {
      anti_cheat_passed: true,
      duration_ms: 473,
      fnr: 0,
      fpr: 0,
      pass_rate: 1,
      tests_passed: 70,
      tests_total: 70
    },
    oidc: {
      issuer: 'https://token.actions.githubusercontent.com',
      subject: 'repo:WestRocky@128057853/spaceeggz-grader@1512142920:ref:refs/heads/main'
    },
    room_id: 'room-01',
    schema_version: '2.0.0',
    ...overrides
  };
}

const BUNDLE = {
  base64Signature: 'MEUCIQDmock',
  cert: 'LS0tLS1CRUdJTi',
  rekorBundle: { SignedEntryTimestamp: 'MEUC', Payload: { logIndex: 4594276782, integratedTime: 1798300832 } }
};

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, sortKeys(value[k])]));
  }
  return value;
}

function capturingFetch({ verified = true, status = 200 } = {}) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ verified }), { status });
  };
  return { calls, impl };
}

async function withFetch(fetchImpl, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

function postRequest(body) {
  return new Request('https://spaceeggz.com/api/attestation/external', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://spaceeggz.com', 'CF-Connecting-IP': '203.0.113.81' },
    body: JSON.stringify(body)
  });
}

test('grader_workflow_ref accepts the pinned full ref and the legacy short path only', async () => {
  assert.equal(GRADER_WORKFLOW_REF_FULL, FULL_REF);
  const bundleSha = await computeBundleSha256(BUNDLE);
  const base = { ...signedAttestation(), cosign_bundle: BUNDLE, bundle_sha256: bundleSha };

  const full = validateTier2AttestationShape({ ...base, grader_workflow_ref: FULL_REF });
  assert.equal(full.ok, true);
  assert.equal(full.attestation.grader_workflow_ref, FULL_REF);

  const short = validateTier2AttestationShape({ ...base, grader_workflow_ref: GRADER_WORKFLOW_REF });
  assert.equal(short.ok, true);

  for (const bad of [
    'attacker/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main',
    'WestRocky/other-grader/.github/workflows/tier2-attest.yml@refs/heads/main',
    'WestRocky/spaceeggz-grader/.github/workflows/other.yml@refs/heads/main',
    'WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/evil',
    'WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/pull/1/merge',
    'WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml',
    ''
  ]) {
    const rejected = validateTier2AttestationShape({ ...base, grader_workflow_ref: bad });
    assert.equal(rejected.ok, false, bad);
    assert.equal(rejected.status, 422, bad);
    assert.match(rejected.error, /grader_workflow_ref/, bad);
  }
});

test('ingest forwards the exact raw signed attestation to the Cosign verifier', async () => {
  const signed = haveRun9
    ? JSON.parse(readFileSync(RUN9_DIR + 'tier2-attestation.json', 'utf8'))
    : signedAttestation();
  const bundle = haveRun9
    ? readFileSync(RUN9_DIR + 'tier2-attestation.sigstore.json', 'utf8')
    : BUNDLE;
  const signedSnapshot = JSON.stringify(signed);

  const cap = capturingFetch();
  const result = await verifyTier2Attestation(
    { action: 'ingest', attestation: signed, cosign_bundle: bundle },
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL },
    cap.impl
  );
  assert.equal(result.ok, true);
  assert.equal(cap.calls.length, 1);
  const sent = cap.calls[0].body;
  assert.deepEqual(sent.attestation, signed);
  assert.equal(JSON.stringify(signed), signedSnapshot);
  assert.equal(
    JSON.stringify(sortKeys(sent.attestation), null, 2) + '\n',
    JSON.stringify(sortKeys(signed), null, 2) + '\n'
  );
  for (const added of ['bundle_sha256', 'cosign_bundle', 'oidc_issuer', 'oidc_subject', 'verification_status']) {
    assert.equal(Object.prototype.hasOwnProperty.call(sent.attestation, added), false, added);
  }
  assert.equal(sent.bundle_sha256, await computeBundleSha256(bundle));
  assert.equal(result.attestation.grader_workflow_ref, signed.grader_workflow_ref);
  assert.equal(result.attestation.rekor_log_index, rekorLogIndexFromBundle(bundle));
});

test('tampered detached bundle fails closed and is not persisted', async () => {
  const d1 = createMemoryD1();
  const signed = signedAttestation();
  const cap = capturingFetch({ verified: false, status: 422 });
  const res = await withFetch(cap.impl, () => externalApi.onRequestPost({
    request: postRequest({ action: 'ingest', attestation: signed, cosign_bundle: { ...BUNDLE, base64Signature: 'tampered' } }),
    env: { DB: d1, TIER2_COSIGN_VERIFY_URL: VERIFY_URL }
  }));
  assert.notEqual(res.status, 200);
  assert.notEqual(res.status, 201);
  assert.equal(d1.sqlite.prepare('SELECT COUNT(*) AS n FROM tier2_attestations').get().n, 0);

  const mismatch = await externalApi.onRequestPost({
    request: postRequest({
      action: 'ingest',
      attestation: signed,
      cosign_bundle: BUNDLE,
      bundle_sha256: 'ab'.repeat(32)
    }),
    env: { DB: d1, TIER2_COSIGN_VERIFY_URL: VERIFY_URL }
  });
  assert.equal(mismatch.status, 422);
  assert.equal(d1.sqlite.prepare('SELECT COUNT(*) AS n FROM tier2_attestations').get().n, 0);
});

test('verified detached ingest persists and GET returns the Rekor log index', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'West' });
  insertGithubConnection(d1, { user_id: 'user-1', github_user_id: '1', github_login: 'WestRocky' });
  const bundle = haveRun9 ? readFileSync(RUN9_DIR + 'tier2-attestation.sigstore.json', 'utf8') : BUNDLE;
  const signed = haveRun9
    ? JSON.parse(readFileSync(RUN9_DIR + 'tier2-attestation.json', 'utf8'))
    : signedAttestation();
  const expectedIndex = rekorLogIndexFromBundle(bundle);
  assert.equal(expectedIndex, 4594276782);

  const cap = capturingFetch();
  const res = await withFetch(cap.impl, () => externalApi.onRequestPost({
    request: postRequest({ action: 'ingest', attestation: signed, cosign_bundle: bundle }),
    env: { DB: d1, TIER2_COSIGN_VERIFY_URL: VERIFY_URL }
  }));
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.ok, true);
  assert.equal(body.attestation.rekor_log_index, 4594276782);
  assert.equal(body.attestation.github_login, 'WestRocky');
  assert.deepEqual(cap.calls[0].body.attestation, signed);

  const row = d1.sqlite.prepare('SELECT grader_workflow_ref, bundle_sha256 FROM tier2_attestations').get();
  assert.equal(row.grader_workflow_ref, FULL_REF);
  assert.equal(row.bundle_sha256, await computeBundleSha256(bundle));

  const get = await externalApi.onRequestGet({
    request: new Request('https://spaceeggz.com/api/attestation/external?handle=WestRocky'),
    env: { DB: d1 }
  });
  const listed = await get.json();
  assert.equal(get.status, 200);
  assert.equal(listed.attestations.length, 1);
  assert.equal(listed.attestations[0].rekor_log_index, 4594276782);
  assert.equal(listed.attestations[0].candidate_commit_sha, 'f3d8abf099776ea4262b5b4564a2dd8e60e03ca0');
});

test('raw payload string with 0.0 and 1.0 is forwarded byte-for-byte to the Cosign verifier', async () => {
  const raw = haveRun9
    ? readFileSync(RUN9_DIR + 'tier2-attestation.json', 'utf8')
    : JSON.stringify(signedAttestation(), null, 2).replace('"pass_rate": 1', '"pass_rate": 1.0').replace('"fpr": 0', '"fpr": 0.0') + '\n';
  const bundle = haveRun9
    ? readFileSync(RUN9_DIR + 'tier2-attestation.sigstore.json', 'utf8')
    : JSON.stringify(BUNDLE);
  assert.match(raw, /0\.0/);
  assert.match(raw, /1\.0/);

  const cap = capturingFetch();
  const result = await verifyTier2Attestation(
    { action: 'ingest', payload: raw, cosign_bundle: bundle },
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL },
    cap.impl
  );
  assert.equal(result.ok, true, result.error);
  assert.equal(cap.calls.length, 1);
  const sent = cap.calls[0].body;
  assert.equal(typeof sent.payload, 'string');
  assert.equal(sent.payload, raw);
  assert.equal(sent.payload.includes('0.0'), true);
  assert.equal(sent.payload.includes('1.0'), true);
  assert.equal(Object.prototype.hasOwnProperty.call(sent, 'attestation'), false);
  assert.equal(sent.bundle, bundle);

  const viaAttestation = capturingFetch();
  const second = await verifyTier2Attestation(
    { action: 'ingest', attestation: raw, cosign_bundle: bundle },
    { TIER2_COSIGN_VERIFY_URL: VERIFY_URL },
    viaAttestation.impl
  );
  assert.equal(second.ok, true, second.error);
  assert.equal(viaAttestation.calls[0].body.payload, raw);
});

test('raw payload ingest through the external endpoint persists and keeps the signed bytes', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'West' });
  insertGithubConnection(d1, { user_id: 'user-1', github_user_id: '1', github_login: 'WestRocky' });
  const raw = haveRun9
    ? readFileSync(RUN9_DIR + 'tier2-attestation.json', 'utf8')
    : JSON.stringify(signedAttestation(), null, 2) + '\n';
  const bundle = haveRun9
    ? readFileSync(RUN9_DIR + 'tier2-attestation.sigstore.json', 'utf8')
    : JSON.stringify(BUNDLE);
  const cap = capturingFetch();
  const res = await withFetch(cap.impl, () => externalApi.onRequestPost({
    request: postRequest({ action: 'ingest', payload: raw, cosign_bundle: bundle }),
    env: { DB: d1, TIER2_COSIGN_VERIFY_URL: VERIFY_URL }
  }));
  const body = await res.json();
  assert.equal(res.status, 201, JSON.stringify(body));
  assert.equal(cap.calls[0].body.payload, raw);
  assert.equal(d1.sqlite.prepare('SELECT COUNT(*) AS n FROM tier2_attestations').get().n, 1);
  assert.equal(body.attestation.rekor_log_index, 4594276782);
});

test('GET /api/attestation/external schema documents the pinned full grader_workflow_ref and rekor_log_index', async () => {
  const get = await externalApi.onRequestGet({
    request: new Request('https://spaceeggz.com/api/attestation/external?handle=WestRocky'),
    env: {}
  });
  const body = await get.json();
  assert.equal(get.status, 200);
  assert.equal(body.schema.grader_workflow_ref, FULL_REF);
  assert.equal(body.schema.grader_workflow_ref, GRADER_WORKFLOW_REF_FULL);
  assert.equal(typeof body.schema.rekor_log_index, 'string');
});
