import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeSubmission, MCQ_KEYS, DIGEST_KEYS } from '../functions/_lib/gateKeys.js';
import { createMemoryD1, insertUser, insertSession } from './helpers/d1.mjs';

const grade = await import('../functions/api/grade.js');
const status = await import('../functions/api/auth/status.js');

function jsonRequest(path, body, cookie) {
  return new Request(`https://spaceeggz.com${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://spaceeggz.com',
      'CF-Connecting-IP': '203.0.113.80',
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
}

test('grading returns only correct/incorrect plus an explanation', async () => {
  const db = createMemoryD1();
  const wrong = await grade.onRequestPost({
    request: jsonRequest('/api/grade', { questionId: 'b01-q1', kind: 'mcq', selectedIndex: 0 }),
    env: { DB: db }
  });
  assert.equal(wrong.status, 200);
  const wrongBody = await wrong.json();
  assert.equal(wrongBody.correct, false);
  assert.equal(typeof wrongBody.explanation, 'string');
  assert.equal('answerIndex' in wrongBody, false);

  const right = await grade.onRequestPost({
    request: jsonRequest('/api/grade', { questionId: 'b01-q1', kind: 'mcq', selectedIndex: MCQ_KEYS['b01-q1'].answerIndex }),
    env: { DB: db }
  });
  const rightBody = await right.json();
  assert.equal(rightBody.correct, true);
  assert.match(rightBody.explanation, /agent/i);
});

test('grading fail-closes on unknown questions and records signed-in solves', async () => {
  const db = createMemoryD1();
  const unknown = await grade.onRequestPost({
    request: jsonRequest('/api/grade', { questionId: 'nope', kind: 'mcq', selectedIndex: 1 }),
    env: { DB: db }
  });
  assert.equal(unknown.status, 400);

  await insertUser(db);
  const token = await insertSession(db, 'user-1');
  const solved = await grade.onRequestPost({
    request: jsonRequest('/api/grade', { questionId: 'b01-q1', kind: 'mcq', selectedIndex: MCQ_KEYS['b01-q1'].answerIndex }, `spaceeggz_session=${token}`),
    env: { DB: db }
  });
  assert.equal(solved.status, 200);
  const listed = await grade.onRequestGet({
    request: jsonRequest('/api/grade', null, `spaceeggz_session=${token}`),
    env: { DB: db }
  });
  const payload = await listed.json();
  assert.equal(payload.verifiedSolves['b01-q1'], true);
});

test('auth status stays honest about GitHub and reset', async () => {
  const res = await status.onRequestGet({ env: {} });
  const body = await res.json();
  assert.equal(body.githubConfigured, false);
  assert.equal(body.emailResetAvailable, false);
  assert.match(body.githubSignIn, /unavailable/i);
  assert.match(body.passwordReset, /not live yet/i);
});

test('homepage, nav, llms, and crawlable fallbacks follow the registry split', () => {
  const index = readFileSync('public/index.html', 'utf8');
  assert.match(index, /Beginner, then Foundations Primer, then Builder, then the security tracks \(Intermediate ROOM-00–03, Mastery ROOM-04–09\)/);
  assert.match(index, /href="\/beginner\/01"[^>]*>Enter BEGINNER-01/);
  assert.match(index, /href="\/beginner">[\s\S]*Beginner/);
  assert.match(index, /href="\/intermediate">[\s\S]*Intermediate/);
  assert.match(index, /href="\/mastery">[\s\S]*Mastery/);
  assert.match(index, /Learning Path/);
  assert.doesNotMatch(index, /10-room crucible/);
  assert.doesNotMatch(index, /GitHub sign-in is not configured/);

  const llms = readFileSync('public/llms.txt', 'utf8');
  for (const path of ['/beginner', '/intermediate', '/mastery', '/about', '/faq', '/glossary', '/placement']) {
    assert.match(llms, new RegExp(`https://spaceeggz.com${path}`));
  }
  assert.match(llms, /Beginner, then Foundations Primer, then Builder, then the security tracks \(Intermediate ROOM-00–03, Mastery ROOM-04–09\)/);

  const privacy = readFileSync('public/privacy/index.html', 'utf8');
  assert.match(privacy, /Effective Date:<\/strong> December 31, 2026/);
  assert.match(privacy, /href="\/beginner\/01"/);
  assert.doesNotMatch(privacy, /Enter Room 00/);

  const beginner = readFileSync('public/beginner/index.html', 'utf8');
  assert.match(beginner, /BEGINNER-01: What an AI Agent Is/);
  assert.match(beginner, /href="\/beginner\/01"/);

  const lesson = readFileSync('public/beginner/03/index.html', 'utf8');
  assert.match(lesson, /href="\/learning-path"/);
  assert.doesNotMatch(lesson, /Enter BEGINNER-03/);
});

test('gradeSubmission never returns the stored key', () => {
  const result = gradeSubmission({ questionId: 'b03-q3', kind: 'mcq', selectedIndex: MCQ_KEYS['b03-q3'].answerIndex });
  assert.equal(result.correct, true);
  assert.equal(JSON.stringify(result).includes('answerIndex'), false);
});

test('MCQ answer positions are not all the same index', () => {
  const indexes = Object.values(MCQ_KEYS).map((key) => key.answerIndex);
  assert.ok(new Set(indexes).size > 1);
  assert.equal(indexes.every((index) => index === 1), false);
});

test('grade rejects coerced selectedIndex values and a null body', async () => {
  const db = createMemoryD1();
  for (const selectedIndex of [true, [1], '1', 1.5, -1]) {
    const res = await grade.onRequestPost({
      request: jsonRequest('/api/grade', { questionId: 'b01-q1', kind: 'mcq', selectedIndex }),
      env: { DB: db }
    });
    assert.equal(res.status, 400, `selectedIndex ${JSON.stringify(selectedIndex)} should be 400`);
  }

  const nullBody = await grade.onRequestPost({
    request: new Request('https://spaceeggz.com/api/grade', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://spaceeggz.com',
        'CF-Connecting-IP': '203.0.113.80'
      },
      body: 'null'
    }),
    env: { DB: db }
  });
  assert.equal(nullBody.status, 400);
});

test('digest grading accepts the bare digest and documented wrappers after trimming', () => {
  const answer = DIGEST_KEYS['r00-t2-digest'].answer;
  for (const submission of [
    `  ${answer}  `,
    `FLAG{${answer}}`,
    `  DRILL-CHECKPOINT{${answer}}  `
  ]) {
    const result = gradeSubmission({ questionId: 'r00-t2-digest', kind: 'digest', submission });
    assert.equal(result.ok, true);
    assert.equal(result.correct, true);
  }
  const wrong = gradeSubmission({
    questionId: 'r00-t2-digest',
    kind: 'digest',
    submission: 'FLAG{ROOM00-VERIFIED:000000000000}'
  });
  assert.equal(wrong.correct, false);
});
