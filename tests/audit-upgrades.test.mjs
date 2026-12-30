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
  assert.equal(room06.tasks[1].questions[0].answer, 'ROOM06-VERIFIED:aff2a96d2ec1');
  assert.equal(room09.tasks[1].questions[0].answer, 'ROOM09-VERIFIED:3e97a231b0ee');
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
});
