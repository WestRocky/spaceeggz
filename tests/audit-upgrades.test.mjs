import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import {
  rooms,
  publicRoutes,
  workflowSnippet,
  glossaryTerms,
  capstoneGate
} from '../public/js/data/rooms.config.js';
import { createMemoryD1, insertUser, insertSession } from './helpers/d1.mjs';
import { createPasswordRecord } from '../functions/_lib/crypto.js';
import { hashResetToken } from '../functions/_lib/passwordReset.js';
import {
  CAPSTONE_GATES,
  ROOM_01_GATES,
  enforceCapstoneGates,
  enforceTier2MetricGates
} from '../functions/_lib/attestation.js';
import { DIGEST_KEYS } from '../functions/_lib/gateKeys.js';

const requestReset = await import('../functions/api/auth/password-reset/request.js');
const confirmReset = await import('../functions/api/auth/password-reset/confirm.js');
const me = await import('../functions/api/auth/me.js');

function jsonRequest(path, body, ip = '203.0.113.40') {
  return new Request(`https://spaceeggz.com${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://spaceeggz.com',
      'CF-Connecting-IP': ip
    },
    body: JSON.stringify(body)
  });
}

function loadPlaybook() {
  const sandbox = { window: { AgentBox: { ROOM_REGISTRY: { rooms, workflowSnippet } } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('ROOM-06 workflow snippet is generated from the registry and pinned', () => {
  const room = rooms.find((item) => item.id === 'room-06');
  const yaml = workflowSnippet(room);
  assert.equal(room.ci.workflow, '.github/workflows/room06-gate.yml');
  assert.equal(room.ci.testFile, 'tests/test_observability_gate.py');
  assert.match(yaml, /name: room06-gate/);
  assert.match(yaml, /tests\/test_observability_gate\.py/);
  assert.match(yaml, /permissions:\n  contents: read/);
  assert.doesNotMatch(yaml, /actions\/checkout@v4/);
  assert.doesNotMatch(yaml, /scripts\/enforce_eval_gate\.py/);
  assert.doesNotMatch(yaml, /tests\/test_eval_harness\.py/);
  for (const match of yaml.matchAll(/uses: (\S+)/g)) {
    assert.match(match[1], /@[0-9a-f]{40}$/);
  }
});

test('ROOM-09 keeps eval-verify.yml and the live test file tests/test_reliability.py', () => {
  const room = rooms.find((item) => item.id === 'room-09');
  assert.equal(room.ci.workflow, '.github/workflows/eval-verify.yml');
  assert.equal(room.ci.testFile, 'tests/test_reliability.py');
  assert.equal(room.ci.historicalCi.jobId, '161301325005');
  assert.equal(room.ci.historicalCi.testFile, 'tests/test_reliability_hardening.py');
  const yaml = workflowSnippet(room);
  assert.match(yaml, /name: eval-verify/);
  assert.match(yaml, /tests\/test_reliability\.py/);
});

test('ROOM-06 and ROOM-09 now use the 3-task crucible question ids', () => {
  const AgentBox = loadPlaybook();
  const room06 = AgentBox.DATA.rooms.find((room) => room.id === 'room-06');
  const room09 = AgentBox.DATA.rooms.find((room) => room.id === 'room-09');
  assert.equal(room06.tasks.length, 3);
  assert.equal(room09.tasks.length, 3);
  assert.equal(room06.tasks[1].questions[0].id, 'r06-t2-digest');
  assert.equal(room09.tasks[1].questions[0].id, 'r09-t2-digest');
  assert.equal(room06.tasks[1].questions[0].answer, undefined);
  assert.equal(room09.tasks[1].questions[0].answer, undefined);
  assert.equal(DIGEST_KEYS['r06-t2-digest'].answer, 'ROOM06-VERIFIED:aff2a96d2ec1');
  assert.equal(DIGEST_KEYS['r09-t2-digest'].answer, 'ROOM09-VERIFIED:3e97a231b0ee');
  assert.doesNotMatch(JSON.stringify(room06.tasks), /Architecture Readiness Gate/);
  assert.doesNotMatch(JSON.stringify(room09.tasks), /Architecture Readiness Gate/);
});

test('beginner rooms no longer ship resume-bullet templates', () => {
  const AgentBox = loadPlaybook();
  for (const id of ['beginner-01', 'beginner-02', 'beginner-03']) {
    const room = AgentBox.DATA.rooms.find((item) => item.id === id);
    assert.equal(room.careerCard.resumeBullet, undefined);
  }
});

test('public routes include about, faq, glossary, and placement', () => {
  for (const route of ['/about', '/faq', '/glossary', '/placement']) {
    assert.equal(publicRoutes().includes(route), true, route);
  }
  assert.ok(glossaryTerms().some((item) => item.term.includes('ROOM-06')));
  assert.equal(capstoneGate.minimumTests, 50);
  assert.equal(capstoneGate.securityPassRate, 1);
  assert.equal(capstoneGate.maxSkips, 0);
});

test('store defaultState survives missing DATA.milestones', () => {
  const storage = new Map();
  const sandbox = {
    window: { AgentBox: {} },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v))
    },
    console
  };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  assert.equal(typeof sandbox.window.AgentBox.Store.getState, 'function');
  assert.equal(typeof sandbox.window.AgentBox.Store.getState().milestones, 'object');
});

test('password reset fails closed when EMAIL is unbound and never claims a send', async () => {
  const d1 = createMemoryD1();
  const res = await requestReset.onRequestPost({
    request: jsonRequest('/api/auth/password-reset/request', { email: 'operator@example.com' }),
    env: { DB: d1 }
  });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.match(body.error, /not configured/);
  assert.equal(body.fallback, 'security@spaceeggz.com');
  assert.equal(JSON.stringify(body).includes('sent'), false);
});

test('password reset request is generic, confirm is single-use, and sessions are revoked', async () => {
  const d1 = createMemoryD1();
  const record = await createPasswordRecord('old-password-1');
  await insertUser(d1, {
    passwordHash: record.passwordHash,
    passwordSalt: record.passwordSalt,
    passwordIterations: record.passwordIterations
  });
  await insertSession(d1, 'user-1', 'live-session');
  const sent = [];
  const env = {
    DB: d1,
    EMAIL: {
      send: async (message) => {
        sent.push(message);
        return { messageId: 'msg-1' };
      }
    }
  };

  const missing = await requestReset.onRequestPost({
    request: jsonRequest('/api/auth/password-reset/request', { email: 'nobody@example.com' }),
    env
  });
  const present = await requestReset.onRequestPost({
    request: jsonRequest('/api/auth/password-reset/request', { email: 'operator@example.com' }, '203.0.113.41'),
    env
  });
  assert.equal(missing.status, 200);
  assert.equal(present.status, 200);
  assert.deepEqual(await missing.json(), await present.json());
  assert.equal(sent.length, 1);
  const token = decodeURIComponent(String(sent[0].text).match(/reset=([^\s]+)/)[1]);

  const confirm = await confirmReset.onRequestPost({
    request: jsonRequest('/api/auth/password-reset/confirm', { token, password: 'new-password-9' }),
    env
  });
  assert.equal(confirm.status, 200);

  const reuse = await confirmReset.onRequestPost({
    request: jsonRequest('/api/auth/password-reset/confirm', { token, password: 'another-password' }),
    env
  });
  assert.equal(reuse.status, 400);

  const session = await me.onRequestGet({
    request: new Request('https://spaceeggz.com/api/auth/me', {
      headers: { Cookie: 'spaceeggz_session=live-session' }
    }),
    env
  });
  assert.deepEqual(await session.json(), { user: null });
});

test('password reset confirm consumes the token atomically so a second concurrent confirm fails', async () => {
  const d1 = createMemoryD1();
  const record = await createPasswordRecord('old-password-1');
  await insertUser(d1, {
    passwordHash: record.passwordHash,
    passwordSalt: record.passwordSalt,
    passwordIterations: record.passwordIterations
  });
  const token = 'concurrent-reset-token';
  const tokenHash = await hashResetToken(token);
  const now = new Date();
  d1.sqlite.prepare(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, created_at, expires_at, used_at)
     VALUES (?, ?, ?, ?, ?, NULL)`
  ).run(
    'reset-1',
    'user-1',
    tokenHash,
    now.toISOString(),
    new Date(now.getTime() + 30 * 60 * 1000).toISOString()
  );

  const env = { DB: d1 };
  const [first, second] = await Promise.all([
    confirmReset.onRequestPost({
      request: jsonRequest('/api/auth/password-reset/confirm', { token, password: 'new-password-a' }, '203.0.113.50'),
      env
    }),
    confirmReset.onRequestPost({
      request: jsonRequest('/api/auth/password-reset/confirm', { token, password: 'new-password-b' }, '203.0.113.51'),
      env
    })
  ]);
  const statuses = [first.status, second.status].sort((a, b) => a - b);
  assert.deepEqual(statuses, [200, 400]);
  const winner = first.status === 200 ? first : second;
  const loser = first.status === 200 ? second : first;
  assert.equal((await winner.json()).ok, true);
  assert.match((await loser.json()).error, /invalid or expired/);

  const row = d1.sqlite.prepare('SELECT used_at FROM password_reset_tokens WHERE id = ?').get('reset-1');
  assert.ok(row.used_at);
  const confirmSrc = readFileSync('functions/api/auth/password-reset/confirm.js', 'utf8');
  assert.match(confirmSrc, /UPDATE password_reset_tokens[\s\S]*used_at IS NULL AND expires_at > \?/);
  assert.match(confirmSrc, /meta\?\.changes/);
  assert.doesNotMatch(confirmSrc, /UPDATE password_reset_tokens SET used_at = \? WHERE id = \?/);
});

function passingCapstoneJunit({ tests = 50, skip = false, failGroup = '' } = {}) {
  const names = [];
  for (let i = 0; i < tests; i += 1) {
    const group = i % 3 === 0 ? 'test_schema' : i % 3 === 1 ? 'test_injection' : 'test_fail_closed';
    names.push(`${group}_case_${i}`);
  }
  const body = names.map((name, index) => {
    if (skip && index === 0) {
      return `<testcase name="${name}"><skipped/></testcase>`;
    }
    if (failGroup && name.startsWith(failGroup) && index < 3) {
      return `<testcase name="${name}"><failure message="boom"/></testcase>`;
    }
    return `<testcase name="${name}"/>`;
  }).join('');
  return `<testsuite tests="${tests}" failures="0" skipped="${skip ? 1 : 0}">${body}</testsuite>`;
}

test('capstone server gate requires 50 JUnit tests, 100% security groups, and 0 skips', () => {
  assert.equal(CAPSTONE_GATES.minimumTests, 50);
  assert.equal(CAPSTONE_GATES.securityPassRate, 1);
  assert.equal(CAPSTONE_GATES.maxSkips, 0);
  assert.equal(ROOM_01_GATES.pass_rate, 0.95);

  const passing = enforceCapstoneGates({ junitXml: passingCapstoneJunit() });
  assert.equal(passing.ok, true);
  assert.equal(passing.tests_total, 50);

  const tooFew = enforceCapstoneGates({ junitXml: passingCapstoneJunit({ tests: 49 }) });
  assert.equal(tooFew.ok, false);
  assert.match(tooFew.error, /at least 50 tests/);

  const skipped = enforceCapstoneGates({ junitXml: passingCapstoneJunit({ skip: true }) });
  assert.equal(skipped.ok, false);
  assert.match(skipped.error, /0 skipped/);

  const failed = enforceCapstoneGates({ junitXml: passingCapstoneJunit({ failGroup: 'test_fail_closed' }) });
  assert.equal(failed.ok, false);
  assert.match(failed.error, /test_fail_closed/);

  const jsonOnly = enforceCapstoneGates({
    summary: { hardened: { pass_rate: 0.95 } }
  });
  assert.equal(jsonOnly.ok, false);
  assert.match(jsonOnly.error, /100% overall/);

  const jsonPerfect = enforceCapstoneGates({
    summary: { hardened: { pass_rate: 1 } }
  });
  assert.equal(jsonPerfect.ok, false);
  assert.match(jsonPerfect.error, /JUnit XML/);

  const roomGate = enforceTier2MetricGates({
    metrics: { pass_rate: 0.95, fnr: 0.02, fpr: 0.05, anti_cheat_passed: true }
  });
  assert.equal(roomGate.ok, true);
});

test('frontend sources no longer ship empty hrefs, nested dossier headers, or unbound reset copy', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  const operator = readFileSync('public/js/operatorProfile.js', 'utf8');
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  assert.equal(html.includes('href=""'), false);
  assert.equal(html.includes('not yet bound'), false);
  assert.match(html, /auth-reset-request-form/);
  assert.match(html, /href="\/about"/);
  assert.match(css, /padding: 24px 24px 8rem/);
  assert.doesNotMatch(operator, /<header class="panel-header live-benchmark-header">/);
  assert.match(bot, /data-study-bot-guest-notice/);
  assert.equal(existsSync('public/js/room06Lab.js'), true);
  assert.equal(existsSync('public/js/room09Lab.js'), true);
  const pkg = readFileSync('package.json', 'utf8');
  const readme = readFileSync('README.md', 'utf8');
  const wrangler = readFileSync('wrangler.toml', 'utf8');
  assert.match(pkg, /wrangler pages dev --binding AI=local/);
  assert.match(readme, /wrangler pages dev --binding AI=local/);
  assert.match(wrangler, /\[ai\]\nbinding = "AI"/);
});
