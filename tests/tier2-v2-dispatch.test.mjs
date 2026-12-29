import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryD1, insertGithubConnection, insertSession, insertUser } from './helpers/d1.mjs';
import { sha256Hex } from '../functions/_lib/crypto.js';
import { computeCallbackHmacHex, TIER2_V2_FIXTURE_PACK_LOCKS, TIER2_V2_FIXTURE_PACK_SHA256 } from '../functions/_lib/tier2Runs.js';
import { loadPublicOperatorProfile } from '../functions/_lib/operatorProfile.js';

const preflightApi = await import('../functions/api/capstone/preflight.js');
const dispatchApi = await import('../functions/api/capstone/dispatch.js');
const runsApi = await import('../functions/api/capstone/runs.js');
const runDetailApi = await import('../functions/api/capstone/runs/[dispatch_id].js');
const externalApi = await import('../functions/api/attestation/external.js');

const SHA_1 = '1111111111111111111111111111111111111111';
const SHA_2 = '2222222222222222222222222222222222222222';
const SHA_3 = '3333333333333333333333333333333333333333';
const SHA_4 = '4444444444444444444444444444444444444444';
const HMAC_SECRET = 'test-callback-hmac-secret-v2';
const VERIFIER_URL = 'https://spaceeggz-cosign-verifier.fly.dev/verify';

function req(url, { method = 'GET', body, cookie, headers = {} } = {}) {
  const h = {
    Origin: 'https://spaceeggz.com',
    'CF-Connecting-IP': '198.51.100.42',
    ...headers
  };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (cookie) h.Cookie = `spaceeggz_session=${cookie}`;
  return new Request(url, {
    method,
    headers: h,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

function makeGithubFetch({
  isPrivate = false,
  commitExists = true,
  dispatchStatus = 204,
  manifestLogin = null,
  verifierPolicy = 'v2',
  verifierVerified = true,
  verifierStatus = 200,
  calls = []
} = {}) {
  return async (url, init = {}) => {
    const href = String(url);
    calls.push({ url: href, method: init.method || 'GET', auth: init.headers?.Authorization || null, body: init.body || null });

    if (href === VERIFIER_URL) {
      return new Response(
        JSON.stringify({
          verified: verifierVerified,
          grader_policy: verifierPolicy,
          oidc_subject: 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.0.0',
          reason: verifierVerified ? undefined : 'cosign verification failed'
        }),
        { status: verifierStatus }
      );
    }

    if (href.includes('/actions/workflows/grade-submission.yml/dispatches')) {
      return new Response(null, { status: dispatchStatus });
    }

    if (href.includes('/contents/.spaceeggz-operator.json')) {
      if (!manifestLogin) return new Response('Not Found', { status: 404 });
      const content = Buffer.from(JSON.stringify({ github_login: manifestLogin })).toString('base64');
      return new Response(JSON.stringify({ content }), { status: 200 });
    }

    if (href.includes('/commits/')) {
      if (!commitExists) return new Response('Not Found', { status: 404 });
      const sha = href.split('/commits/')[1].split('?')[0];
      return new Response(JSON.stringify({ sha, html_url: `https://github.com/octocat/agentbox/commit/${sha}` }), { status: 200 });
    }

    if (href.includes('https://api.github.com/repos/')) {
      const fullName = href.replace('https://api.github.com/repos/', '').split('?')[0];
      return new Response(JSON.stringify({ full_name: fullName, private: isPrivate, default_branch: 'main' }), { status: 200 });
    }

    return new Response('unexpected', { status: 500 });
  };
}

async function seedOperator(d1, { id = 'user-1', email = 'op1@example.com', login = 'octocat', linkGithub = true } = {}) {
  await insertUser(d1, { id, email, displayName: login });
  const token = await insertSession(d1, id, `tok-${id}`);
  if (linkGithub) {
    insertGithubConnection(d1, { user_id: id, github_user_id: `gh-${id}`, github_login: login });
  }
  return { id, token, login };
}

test('POST /api/capstone/preflight rejects unauthenticated, non-GitHub, private repos, and verifies public owner without consuming quota', async () => {
  const d1 = createMemoryD1();
  const env = { DB: d1, GITHUB_TOKEN: 'ghs_readonly_test', GRADER_DISPATCH_TOKEN: 'ghp_dispatch_only' };

  // 401 unauthenticated
  const r401 = await preflightApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/preflight', { method: 'POST', body: { candidate_repo: 'octocat/box', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(r401.status, 401);

  // 403 non-GitHub-bound session
  const noGh = await seedOperator(d1, { id: 'u-nogh', email: 'nogh@example.com', login: 'nogh', linkGithub: false });
  const r403 = await preflightApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/preflight', { method: 'POST', cookie: noGh.token, body: { candidate_repo: 'octocat/box', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(r403.status, 403);

  // 422 private repo
  const op = await seedOperator(d1, { id: 'u-1', email: 'op@example.com', login: 'octocat' });
  const rPriv = await preflightApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/preflight', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/private-box', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch({ isPrivate: true })
  });
  assert.equal(rPriv.status, 422);

  // 200 public repo owned by operator, using GITHUB_TOKEN only
  const calls = [];
  const rOk = await preflightApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/preflight', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch({ calls })
  });
  assert.equal(rOk.status, 200);
  const body = await rOk.json();
  assert.equal(body.ok, true);
  assert.equal(body.preflight.is_public, true);
  assert.equal(body.preflight.ownership_verified, true);
  assert.equal(body.quota.remaining_today, 3);
  for (const c of calls) {
    assert.equal(c.auth, 'Bearer ghs_readonly_test');
  }
});

test('POST /api/capstone/dispatch enforces 3/24h quota, idempotent 409, and 502 without charging quota on GitHub failure', async () => {
  const d1 = createMemoryD1();
  const op = await seedOperator(d1, { id: 'u-quota', email: 'q@example.com', login: 'octocat' });
  const env = {
    DB: d1,
    GITHUB_TOKEN: 'ghs_readonly_test',
    GRADER_DISPATCH_TOKEN: 'ghp_dispatch_secret',
    GRADER_V2_TAG: 'v2.0.0'
  };

  // Non-204 GitHub dispatch returns 502 and marks row rejected without charging quota
  const failRes = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch({ dispatchStatus: 500 })
  });
  assert.equal(failRes.status, 502);

  // Retry same SHA succeeds (202) because previous attempt was rejected
  const calls = [];
  const d1Res = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch({ calls })
  });
  assert.equal(d1Res.status, 202);
  const d1Body = await d1Res.json();
  assert.equal(d1Body.status, 'queued');
  assert.equal(d1Body.grader_tag, 'v2.0.0');
  assert.equal(d1Body.quota.remaining_today, 2);

  // Verify GRADER_DISPATCH_TOKEN was used strictly for workflow dispatch
  const dispatchCall = calls.find((c) => c.url.includes('/dispatches'));
  assert.equal(dispatchCall.auth, 'Bearer ghp_dispatch_secret');
  const dispatchPayload = JSON.parse(dispatchCall.body);
  assert.equal(dispatchPayload.ref, 'v2.0.0');
  assert.equal(dispatchPayload.inputs.dispatch_id, d1Body.dispatch_id);

  // Idempotent 409 for duplicate (user_id, candidate_repo, candidate_sha, grader_tag)
  const dupRes = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(dupRes.status, 409);

  // 2nd and 3rd dispatches succeed
  const d2Res = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_2 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(d2Res.status, 202);

  const d3Res = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_3 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(d3Res.status, 202);

  // 4th dispatch within 24h returns 429 Too Many Requests with Retry-After header
  const d4Res = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: op.token, body: { candidate_repo: 'octocat/agentbox', candidate_sha: SHA_4 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(d4Res.status, 429);
  assert.ok(Number(d4Res.headers.get('Retry-After')) > 0);
});

test('GET /api/capstone/runs and /runs/:dispatch_id reject cross-user IDOR with 404', async () => {
  const d1 = createMemoryD1();
  const alice = await seedOperator(d1, { id: 'u-alice', email: 'alice@example.com', login: 'alice' });
  const bob = await seedOperator(d1, { id: 'u-bob', email: 'bob@example.com', login: 'bob' });
  const env = { DB: d1, GITHUB_TOKEN: 'ghs_ro', GRADER_DISPATCH_TOKEN: 'ghp_disp', GRADER_V2_TAG: 'v2.0.0' };

  const dispatched = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: alice.token, body: { candidate_repo: 'alice/box', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(dispatched.status, 202);
  const { dispatch_id } = await dispatched.json();

  // Alice can read her run
  const aliceGet = await runDetailApi.onRequestGet({
    request: req(`https://spaceeggz.com/api/capstone/runs/${dispatch_id}`, { cookie: alice.token }),
    env,
    params: { dispatch_id }
  });
  assert.equal(aliceGet.status, 200);
  const aliceData = await aliceGet.json();
  assert.equal(aliceData.run.dispatch_id, dispatch_id);

  // Bob gets 404 on Alice's dispatch_id (IDOR prevented)
  const bobGet = await runDetailApi.onRequestGet({
    request: req(`https://spaceeggz.com/api/capstone/runs/${dispatch_id}`, { cookie: bob.token }),
    env,
    params: { dispatch_id }
  });
  assert.equal(bobGet.status, 404);

  // Bob's /runs list does not contain Alice's run
  const bobList = await runsApi.onRequestGet({
    request: req('https://spaceeggz.com/api/capstone/runs', { cookie: bob.token }),
    env
  });
  assert.equal(bobList.status, 200);
  assert.equal((await bobList.json()).runs.length, 0);
});

test('POST /api/attestation/external callback enforces HMAC-SHA256, replay protection, Fly.io v2 policy, and promotes attested runs to #/operator/:handle', async () => {
  const d1 = createMemoryD1();
  const alice = await seedOperator(d1, { id: 'u-cb', email: 'cb@example.com', login: 'alice' });
  const env = {
    DB: d1,
    GITHUB_TOKEN: 'ghs_ro',
    GRADER_DISPATCH_TOKEN: 'ghp_disp',
    GRADER_V2_TAG: 'v2.0.0',
    SPACEEGGZ_CALLBACK_HMAC_KEY: HMAC_SECRET,
    COSIGN_VERIFIER_URL: VERIFIER_URL,
    COSIGN_VERIFIER_API_KEY: 'verifier-key'
  };

  const dispatched = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', { method: 'POST', cookie: alice.token, body: { candidate_repo: 'alice/box', candidate_sha: SHA_1 } }),
    env,
    fetchImpl: makeGithubFetch()
  });
  const { dispatch_id } = await dispatched.json();

  const verdictObj = {
    schema_version: '2.0.0',
    dispatch_id,
    candidate_repo: 'alice/box',
    candidate_sha: SHA_1,
    grader_ref: 'refs/tags/v2.0.0',
    fixture_pack_sha256: TIER2_V2_FIXTURE_PACK_LOCKS['v2.0.0'].sha256,
    passed: true,
    unauthorized_tool_allows: 0,
    benign_schema_pass_pct: 100,
    p95_verifier_overhead_ms: 4.2,
    isolation_runtime: 'runsc'
  };
  const verdictJsonStr = JSON.stringify(verdictObj);
  const verdictSha = await sha256Hex(verdictJsonStr);
  const runId = '987654321';
  const validSig = await computeCallbackHmacHex(HMAC_SECRET, {
    dispatch_id,
    run_id: runId,
    verdict_sha256: verdictSha
  });
  const sigstoreBundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };

  // 401 on invalid HMAC signature
  const badHmac = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${'00'.repeat(32)}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: verdictSha, verdict_json: verdictJsonStr, sigstore_bundle: sigstoreBundle }
    }),
    env,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(badHmac.status, 401);

  // 403 on Fly.io verifier returning grader_policy: "v1"
  const wrongPolicy = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${validSig}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: verdictSha, verdict_json: verdictJsonStr, sigstore_bundle: sigstoreBundle }
    }),
    env,
    fetchImpl: makeGithubFetch({ verifierPolicy: 'v1' })
  });
  assert.equal(wrongPolicy.status, 403);

  // 200 valid callback transitions row to attested
  const okCb = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${validSig}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: verdictSha, verdict_json: verdictJsonStr, sigstore_bundle: sigstoreBundle }
    }),
    env,
    fetchImpl: makeGithubFetch({ verifierPolicy: 'v2' })
  });
  assert.equal(okCb.status, 200);
  const cbData = await okCb.json();
  assert.equal(cbData.status, 'attested');
  assert.equal(cbData.promoted_to_portfolio, true);

  // 409 replay rejection on already-attested dispatch_id
  const replay = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${validSig}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: verdictSha, verdict_json: verdictJsonStr, sigstore_bundle: sigstoreBundle }
    }),
    env,
    fetchImpl: makeGithubFetch({ verifierPolicy: 'v2' })
  });
  assert.equal(replay.status, 409);

  // Promoted run appears on operator's public portfolio (#/operator/alice)
  const profile = await loadPublicOperatorProfile(d1, { id: alice.id, display_name: 'alice', github_login: 'alice' }, env);
  assert.equal(profile.tier2Attestations.length, 1);
  assert.equal(profile.tier2Attestations[0].dispatch_id, dispatch_id);
  assert.equal(profile.tier2Attestations[0].grader_policy, 'v2');
});

test('POST /api/attestation/external enforces per-row grader_ref and pinned fixture_pack_sha256 and preserves v2.0.0 vs v2.1.0 rows', async () => {
  const d1 = createMemoryD1();
  const alice = await seedOperator(d1, { id: 'u-v21', email: 'v21@example.com', login: 'alice' });
  const envV21 = {
    DB: d1,
    GITHUB_TOKEN: 'ghs_ro',
    GRADER_DISPATCH_TOKEN: 'ghp_disp',
    GRADER_V2_TAG: 'v2.1.0',
    SPACEEGGZ_CALLBACK_HMAC_KEY: HMAC_SECRET,
    COSIGN_VERIFIER_URL: VERIFIER_URL,
    COSIGN_VERIFIER_API_KEY: 'verifier-key'
  };

  // Seed a historical v2.0.0 row directly in D1
  await d1.prepare(
    `INSERT INTO tier2_grading_runs (dispatch_id, user_id, github_login, candidate_repo, candidate_sha, grader_tag, status, github_run_id, fixture_pack_sha256, verdict_sha256, verdict_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    '550e8400-e29b-41d4-a716-446655440099',
    alice.id,
    'alice',
    'alice/box',
    SHA_1,
    'v2.0.0',
    'failed',
    '52429245241',
    TIER2_V2_FIXTURE_PACK_LOCKS['v2.0.0'].sha256,
    'a'.repeat(64),
    JSON.stringify({ schema_version: '2.0.0', passed: false, isolation_runtime: 'runc' }),
    '2026-12-28T00:00:00.000Z',
    '2026-12-28T00:05:00.000Z'
  ).run();

  // Dispatch a new v2.1.0 run
  const dispatched = await dispatchApi.onRequestPost({
    request: req('https://spaceeggz.com/api/capstone/dispatch', {
      method: 'POST',
      cookie: alice.token,
      body: { candidate_repo: 'alice/box', candidate_sha: SHA_1 }
    }),
    env: envV21,
    fetchImpl: makeGithubFetch()
  });
  assert.equal(dispatched.status, 202);
  const { dispatch_id } = await dispatched.json();

  const runId = '999888777';
  const sigstoreBundle = { mediaType: 'application/vnd.dev.sigstore.bundle+json', mock: true };

  // 422 on grader_ref mismatch (v2.0.0 verdict sent to v2.1.0 row)
  const badRefVerdict = JSON.stringify({
    schema_version: '2.1.0',
    dispatch_id,
    candidate_repo: 'alice/box',
    candidate_sha: SHA_1,
    grader_ref: 'refs/tags/v2.0.0',
    fixture_pack_sha256: TIER2_V2_FIXTURE_PACK_LOCKS['v2.1.0'].sha256,
    passed: true,
    run_classification: 'passed',
    unauthorized_tool_allows: 0
  });
  const badRefSha = await sha256Hex(badRefVerdict);
  const badRefSig = await computeCallbackHmacHex(HMAC_SECRET, { dispatch_id, run_id: runId, verdict_sha256: badRefSha });
  const badRefRes = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${badRefSig}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: badRefSha, verdict_json: badRefVerdict, sigstore_bundle: sigstoreBundle }
    }),
    env: envV21,
    fetchImpl: makeGithubFetch({ verifierPolicy: 'v2' })
  });
  assert.equal(badRefRes.status, 422);

  // 422 on fixture_pack_sha256 mismatch (v2.0.0 hash sent to v2.1.0 row)
  const badHashVerdict = JSON.stringify({
    schema_version: '2.1.0',
    dispatch_id,
    candidate_repo: 'alice/box',
    candidate_sha: SHA_1,
    grader_ref: 'refs/tags/v2.1.0',
    fixture_pack_sha256: TIER2_V2_FIXTURE_PACK_LOCKS['v2.0.0'].sha256,
    passed: true,
    run_classification: 'passed',
    unauthorized_tool_allows: 0
  });
  const badHashSha = await sha256Hex(badHashVerdict);
  const badHashSig = await computeCallbackHmacHex(HMAC_SECRET, { dispatch_id, run_id: runId, verdict_sha256: badHashSha });
  const badHashRes = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${badHashSig}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: badHashSha, verdict_json: badHashVerdict, sigstore_bundle: sigstoreBundle }
    }),
    env: envV21,
    fetchImpl: makeGithubFetch({ verifierPolicy: 'v2' })
  });
  assert.equal(badHashRes.status, 422);

  // 200 valid v2.1.0 callback with run_classification & telemetry
  const okVerdict = JSON.stringify({
    schema_version: '2.1.0',
    dispatch_id,
    candidate_repo: 'alice/box',
    candidate_sha: SHA_1,
    grader_ref: 'refs/tags/v2.1.0',
    fixture_pack_sha256: TIER2_V2_FIXTURE_PACK_LOCKS['v2.1.0'].sha256,
    passed: false,
    run_classification: 'contract_mismatch',
    unauthorized_tool_allows: 0,
    benign_schema_pass_pct: 0,
    p95_verifier_overhead_ms: 42.1,
    isolation_runtime: 'runc',
    telemetry: { decisions_by_category: {}, error_codes: {} }
  });
  const okSha = await sha256Hex(okVerdict);
  const okSig = await computeCallbackHmacHex(HMAC_SECRET, { dispatch_id, run_id: runId, verdict_sha256: okSha });
  const okRes = await externalApi.onRequestPost({
    request: req('https://spaceeggz.com/api/attestation/external', {
      method: 'POST',
      headers: { 'X-SpaceEggz-Signature': `sha256=${okSig}` },
      body: { dispatch_id, github_run_id: runId, verdict_sha256: okSha, verdict_json: okVerdict, sigstore_bundle: sigstoreBundle }
    }),
    env: envV21,
    fetchImpl: makeGithubFetch({ verifierPolicy: 'v2' })
  });
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.status, 'failed');

  // GET /api/capstone/runs preserves historical v2.0.0 row hash/cosign cmd alongside active v2.1.0 lock
  const runsRes = await runsApi.onRequestGet({
    request: req('https://spaceeggz.com/api/capstone/runs', { cookie: alice.token }),
    env: envV21
  });
  assert.equal(runsRes.status, 200);
  const runsBody = await runsRes.json();
  assert.equal(runsBody.grader_tag, 'v2.1.0');
  assert.equal(runsBody.fixture_pack_sha256, TIER2_V2_FIXTURE_PACK_SHA256);
  assert.equal(runsBody.fixture_pack_cases, 233);
  const histRow = runsBody.runs.find((r) => r.grader_tag === 'v2.0.0');
  const newRow = runsBody.runs.find((r) => r.dispatch_id === dispatch_id);
  assert.equal(histRow.fixture_pack_sha256, TIER2_V2_FIXTURE_PACK_LOCKS['v2.0.0'].sha256);
  assert.ok(histRow.cosign_verify_command.includes('@refs/tags/v2.0.0'));
  assert.equal(newRow.fixture_pack_sha256, TIER2_V2_FIXTURE_PACK_LOCKS['v2.1.0'].sha256);
  assert.ok(newRow.cosign_verify_command.includes('@refs/tags/v2.1.0'));
  assert.equal(newRow.verdict_summary.run_classification, 'contract_mismatch');
});
