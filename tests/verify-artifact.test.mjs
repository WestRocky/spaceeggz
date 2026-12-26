import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createMemoryD1, insertGithubConnection, insertSession, insertUser } from './helpers/d1.mjs';
import { verifySignedReceipt, signVerificationReceipt } from '../functions/_lib/verifyArtifact.js';

const verifyApi = await import('../functions/api/verify-artifact.js');

const WORKFLOW = 'name: Agent Evals\n';
const GATE = 'print("gate")\n';
const WORKFLOW_HASH = createHash('sha256').update(WORKFLOW).digest('hex');
const GATE_HASH = createHash('sha256').update(GATE).digest('hex');
const SECRET = 'test-signing-secret';

function jsonRequest(body, { cookie, ip = '203.0.113.40' } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    Origin: 'https://spaceeggz.com',
    'CF-Connecting-IP': ip
  };
  if (cookie) headers.Cookie = `spaceeggz_session=${cookie}`;
  return new Request('https://spaceeggz.com/api/verify-artifact', {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
}

function envFor(d1, overrides = {}) {
  return {
    DB: d1,
    VERIFICATION_SIGNING_SECRET: SECRET,
    EXPECTED_WORKFLOW_SHA256: WORKFLOW_HASH,
    EXPECTED_GATE_SCRIPT_SHA256: GATE_HASH,
    ...overrides
  };
}

function passingRun(overrides = {}) {
  return {
    status: 'completed',
    conclusion: 'success',
    event: 'push',
    path: '.github/workflows/agent-evals.yml',
    head_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    repository: { full_name: 'octocat/Hello-World' },
    head_repository: { full_name: 'octocat/Hello-World' },
    ...overrides
  };
}

function mockGithub({ run = passingRun(), workflow = WORKFLOW, gate = GATE, runStatus = 200, fileStatus = {} } = {}) {
  return async (url) => {
    const href = String(url);
    if (href.includes('/actions/runs/')) {
      if (runStatus === 'timeout') {
        const err = new Error('aborted');
        err.name = 'AbortError';
        throw err;
      }
      return new Response(JSON.stringify(runStatus === 200 ? run : { message: 'nope' }), { status: runStatus });
    }
    if (href.includes('/contents/.github/workflows/')) {
      const status = fileStatus.workflow || 200;
      if (status !== 200) return new Response('missing', { status });
      return new Response(workflow, { status: 200 });
    }
    if (href.includes('/contents/scripts/enforce_eval_gate.py')) {
      const status = fileStatus.gate || 200;
      if (status !== 200) return new Response('missing', { status });
      return new Response(gate, { status: 200 });
    }
    return new Response('unexpected', { status: 500 });
  };
}

async function post(body, { d1 = createMemoryD1(), env, fetchImpl, cookie } = {}) {
  const original = globalThis.fetch;
  globalThis.fetch = fetchImpl || mockGithub();
  try {
    return await verifyApi.onRequestPost({
      request: jsonRequest(body, { cookie }),
      env: env || envFor(d1)
    });
  } finally {
    globalThis.fetch = original;
  }
}

const validBody = {
  room_id: 'ROOM-06',
  github_run_url: 'https://github.com/octocat/Hello-World/actions/runs/99',
  claimed_github_username: 'octocat'
};

test('invalid run URL is rejected with 400', async () => {
  const res = await post({ room_id: 'ROOM-06', github_run_url: 'https://github.com/octocat/Hello-World', claimed_github_username: 'octocat' });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.match(body.error, /Invalid URL format/);
});

test('omitted, null, empty, or whitespace claimed_github_username is 400 before GitHub', async () => {
  let githubCalls = 0;
  const fetchImpl = async () => {
    githubCalls += 1;
    return new Response('{}', { status: 200 });
  };
  for (const claimed of [undefined, null, '', '   ']) {
    const body = { room_id: 'ROOM-06', github_run_url: validBody.github_run_url };
    if (claimed !== undefined) body.claimed_github_username = claimed;
    const res = await post(body, { fetchImpl });
    const payload = await res.json();
    assert.equal(res.status, 400);
    assert.match(payload.error, /claimed_github_username is required/);
  }
  assert.equal(githubCalls, 0);
});

test('ownership mismatch against claimed username is 403', async () => {
  const res = await post({ ...validBody, claimed_github_username: 'someone-else' });
  const body = await res.json();
  assert.equal(res.status, 403);
  assert.match(body.error, /ownership mismatch/i);
});

test('GitHub OAuth session username satisfies the mandatory claimed username check', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'Lab Operator' });
  insertGithubConnection(d1, { user_id: 'user-1', github_user_id: '99', github_login: 'octocat' });
  const token = await insertSession(d1, 'user-1');
  const res = await post({
    room_id: 'ROOM-06',
    github_run_url: validBody.github_run_url
  }, { d1, cookie: token });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
});

test('ownership mismatch against bound OAuth login is 403', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'Lab Operator' });
  insertGithubConnection(d1, { user_id: 'user-1', github_user_id: '99', github_login: 'bound-user' });
  const token = await insertSession(d1, 'user-1');
  const res = await post(validBody, { d1, cookie: token });
  assert.equal(res.status, 403);
});

test('forked runs are rejected with 403', async () => {
  const res = await post(validBody, {
    fetchImpl: mockGithub({
      run: passingRun({ head_repository: { full_name: 'attacker/Hello-World' } })
    })
  });
  const body = await res.json();
  assert.equal(res.status, 403);
  assert.match(body.error, /Forked/);
});

test('non-success conclusion is 422', async () => {
  const res = await post(validBody, {
    fetchImpl: mockGithub({ run: passingRun({ conclusion: 'failure' }) })
  });
  const body = await res.json();
  assert.equal(res.status, 422);
  assert.match(body.error, /did not succeed/);
});

test('workflow_dispatch is rejected with 422', async () => {
  const res = await post(validBody, {
    fetchImpl: mockGithub({ run: passingRun({ event: 'workflow_dispatch' }) })
  });
  const body = await res.json();
  assert.equal(res.status, 422);
  assert.match(body.error, /push or pull_request/);
});

test('tampered workflow hash is 422', async () => {
  const res = await post(validBody, {
    fetchImpl: mockGithub({ workflow: 'name: Tampered\n' })
  });
  const body = await res.json();
  assert.equal(res.status, 422);
  assert.equal(body.error, 'Tampered workflow file detected');
});

test('tampered gate script hash is 422', async () => {
  const res = await post(validBody, {
    fetchImpl: mockGithub({ gate: 'print("evil")\n' })
  });
  const body = await res.json();
  assert.equal(res.status, 422);
  assert.equal(body.error, 'Tampered gate script detected');
});

test('missing gate script is 422', async () => {
  const res = await post(validBody, {
    fetchImpl: mockGithub({ fileStatus: { gate: 404 } })
  });
  const body = await res.json();
  assert.equal(res.status, 422);
  assert.equal(body.error, 'Missing scripts/enforce_eval_gate.py at commit');
});

test('GitHub 404, 429, and timeout fail closed', async () => {
  const missing = await post(validBody, { fetchImpl: mockGithub({ runStatus: 404 }) });
  assert.equal(missing.status, 404);
  const limited = await post(validBody, { fetchImpl: mockGithub({ runStatus: 429 }) });
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).error, 'GitHub API rate limit hit; wait and retry');
  const timeout = await post(validBody, { fetchImpl: mockGithub({ runStatus: 'timeout' }) });
  assert.equal(timeout.status, 504);
});

test('passing run returns a verifiable HMAC receipt and tampered receipts fail', async () => {
  const res = await post(validBody);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.receipt.payload.room_id, 'ROOM-06');
  assert.equal(body.receipt.payload.workflow_hash, WORKFLOW_HASH);
  assert.equal(body.receipt.payload.gate_script_hash, GATE_HASH);
  const ok = await verifySignedReceipt(body.receipt, SECRET);
  assert.equal(ok.ok, true);

  const tampered = {
    ...body.receipt,
    payload: { ...body.receipt.payload, head_sha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' }
  };
  const bad = await verifySignedReceipt(tampered, SECRET);
  assert.equal(bad.ok, false);

  const resigned = await signVerificationReceipt(body.receipt.payload, SECRET);
  assert.equal(resigned.ok, true);
});

test('missing signing secret or allowlist hashes fail closed with 503', async () => {
  const d1 = createMemoryD1();
  const noSecret = await post(validBody, { d1, env: envFor(d1, { VERIFICATION_SIGNING_SECRET: '' }) });
  assert.equal(noSecret.status, 503);
  const noHash = await post(validBody, { d1, env: envFor(d1, { EXPECTED_WORKFLOW_SHA256: '' }) });
  assert.equal(noHash.status, 503);
});

test('per-IP rate limit returns 429 after 20 requests', async () => {
  const d1 = createMemoryD1();
  const env = envFor(d1);
  for (let i = 0; i < 20; i += 1) {
    const res = await post({ room_id: 'ROOM-06', github_run_url: 'https://example.com/bad', claimed_github_username: 'octocat' }, { d1, env });
    assert.equal(res.status, 400);
  }
  const blocked = await post(validBody, { d1, env });
  assert.equal(blocked.status, 429);
});
