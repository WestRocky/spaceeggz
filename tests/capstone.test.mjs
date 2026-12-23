import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryD1, insertSession, insertUser } from './helpers/d1.mjs';
import { validateCapstone } from '../functions/_lib/capstone.js';

const capstoneApi = await import('../functions/api/capstone.js');

function jsonRequest(url, { method = 'GET', body, cookie } = {}) {
  const headers = {
    Origin: new URL(url).origin
  };
  if (cookie) headers.Cookie = `spaceeggz_session=${cookie}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

const sample = {
  starterId: 'inbox-triage',
  charter: {
    title: 'Inbox & Support Triage Helper',
    domain: 'Everyday Ops',
    problem: 'Urgent tickets wait too long.',
    targetUser: 'Ops lead',
    successCriteria: 'Drafts wait for approval.',
    safetyRule: 'Never send without approval.'
  },
  milestones: {
    toolsHarness: { inputs: 'Inbox', tools: 'Draft only', approval: 'Human send' },
    guardrails: { testCases: 'Urgent leak', edgeCases: 'Empty inbox', measurement: 'Zero auto-sends' },
    postmortem: { whatBroke: 'Missed sarcasm', howFixed: 'Needs Review label' },
    caseStudy: {
      demoUrl: 'https://github.com/octocat/portfolio',
      architecture: 'Inbox to draft to approval',
      lessons: 'Keep a human in the loop'
    }
  }
};

test('GET and PUT /api/capstone require a signed-in session', async () => {
  const env = { DB: createMemoryD1() };
  const getRes = await capstoneApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/capstone'),
    env
  });
  assert.equal(getRes.status, 401);

  const putRes = await capstoneApi.onRequestPut({
    request: jsonRequest('https://spaceeggz.com/api/capstone', { method: 'PUT', body: { capstone: sample } }),
    env
  });
  assert.equal(putRes.status, 401);
});

test('PUT /api/capstone validates payloads and round-trips a saved draft', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  const token = await insertSession(d1, 'user-1');
  const env = { DB: d1 };

  const invalid = await capstoneApi.onRequestPut({
    request: jsonRequest('https://spaceeggz.com/api/capstone', {
      method: 'PUT',
      cookie: token,
      body: { capstone: ['nope'] }
    }),
    env
  });
  assert.equal(invalid.status, 400);

  const badUrl = await capstoneApi.onRequestPut({
    request: jsonRequest('https://spaceeggz.com/api/capstone', {
      method: 'PUT',
      cookie: token,
      body: {
        capstone: {
          ...sample,
          milestones: {
            ...sample.milestones,
            caseStudy: { ...sample.milestones.caseStudy, demoUrl: 'javascript:alert(1)' }
          }
        }
      }
    }),
    env
  });
  const badUrlBody = await badUrl.json();
  assert.equal(badUrl.status, 400);
  assert.match(badUrlBody.error, /Demo URL/);

  const saved = await capstoneApi.onRequestPut({
    request: jsonRequest('https://spaceeggz.com/api/capstone', {
      method: 'PUT',
      cookie: token,
      body: { capstone: sample }
    }),
    env
  });
  const savedBody = await saved.json();
  assert.equal(saved.status, 200);
  assert.equal(savedBody.capstone.charter.title, 'Inbox & Support Triage Helper');
  assert.ok(savedBody.updatedAt);

  const loaded = await capstoneApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/capstone', { cookie: token }),
    env
  });
  const loadedBody = await loaded.json();
  assert.equal(loaded.status, 200);
  assert.equal(loadedBody.capstone.charter.safetyRule, 'Never send without approval.');
  assert.equal(loadedBody.capstone.milestones.caseStudy.demoUrl, 'https://github.com/octocat/portfolio');
  assert.equal(loadedBody.updatedAt, savedBody.updatedAt);

  const row = d1.sqlite.prepare('SELECT title, domain, updated_at FROM capstones WHERE user_id = ?').get('user-1');
  assert.equal(row.title, 'Inbox & Support Triage Helper');
  assert.equal(row.domain, 'Everyday Ops');
});

test('validateCapstone accepts empty drafts and rejects non-objects', () => {
  assert.equal(validateCapstone(null).ok, true);
  assert.equal(validateCapstone('nope').ok, false);
  assert.equal(validateCapstone({ charter: { title: 'My project' } }).value.charter.title, 'My project');
});
