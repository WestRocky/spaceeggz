import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryD1 } from './helpers/d1.mjs';

const login = await import('../functions/api/auth/login.js');
const register = await import('../functions/api/auth/register.js');
const { checkRateLimit } = await import('../functions/_lib/rateLimit.js');

function jsonRequest(path, body, ip = '203.0.113.10') {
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

function attemptCount(d1, key) {
  return d1.sqlite.prepare('SELECT COUNT(*) AS n FROM auth_attempts WHERE key = ?').get(key).n;
}

test('login and register succeed under the rate-limit cap', async () => {
  const d1 = createMemoryD1();
  const env = { DB: d1 };

  const registerRes = await register.onRequestPost({
    request: jsonRequest('/api/auth/register', {
      email: 'operator@example.com',
      password: 'lab-password-1',
      displayName: 'Lab Operator'
    }),
    env
  });
  assert.equal(registerRes.status, 201);

  const loginRes = await login.onRequestPost({
    request: jsonRequest('/api/auth/login', {
      email: 'operator@example.com',
      password: 'lab-password-1'
    }),
    env
  });
  assert.equal(loginRes.status, 200);
  assert.equal(attemptCount(d1, 'register:203.0.113.10'), 1);
  assert.equal(attemptCount(d1, 'login:203.0.113.10'), 1);
});

test('login returns 429 after 10 attempts and blocked requests do not insert extra rows', async () => {
  const d1 = createMemoryD1();
  const env = { DB: d1 };
  const ip = '198.51.100.20';

  for (let i = 0; i < 10; i += 1) {
    const res = await login.onRequestPost({
      request: jsonRequest('/api/auth/login', {
        email: 'missing@example.com',
        password: 'wrong-password'
      }, ip),
      env
    });
    assert.equal(res.status, 401);
  }

  assert.equal(attemptCount(d1, `login:${ip}`), 10);

  const blocked = await login.onRequestPost({
    request: jsonRequest('/api/auth/login', {
      email: 'missing@example.com',
      password: 'wrong-password'
    }, ip),
    env
  });
  const data = await blocked.json();
  assert.equal(blocked.status, 429);
  assert.equal(data.error, 'Too many attempts. Try again in 15 minutes.');
  assert.equal(attemptCount(d1, `login:${ip}`), 10);
});

test('register returns 429 after 20 attempts and blocked requests do not insert extra rows', async () => {
  const d1 = createMemoryD1();
  const env = { DB: d1 };
  const ip = '198.51.100.30';

  for (let i = 0; i < 20; i += 1) {
    const res = await register.onRequestPost({
      request: jsonRequest('/api/auth/register', {
        email: `operator${i}@example.com`,
        password: 'lab-password-1',
        displayName: 'Lab Operator'
      }, ip),
      env
    });
    assert.equal(res.status, 201);
  }

  assert.equal(attemptCount(d1, `register:${ip}`), 20);

  const blocked = await register.onRequestPost({
    request: jsonRequest('/api/auth/register', {
      email: 'overflow@example.com',
      password: 'lab-password-1',
      displayName: 'Lab Operator'
    }, ip),
    env
  });
  const data = await blocked.json();
  assert.equal(blocked.status, 429);
  assert.equal(data.error, 'Too many attempts. Try again in 15 minutes.');
  assert.equal(attemptCount(d1, `register:${ip}`), 20);
});

test('checkRateLimit counts before insert so a blocked key stays at the cap', async () => {
  const d1 = createMemoryD1();
  const request = new Request('https://spaceeggz.com/api/auth/login', {
    headers: { 'CF-Connecting-IP': '192.0.2.8' }
  });

  for (let i = 0; i < 3; i += 1) {
    await checkRateLimit(d1, request, 'login', 3);
  }

  await assert.rejects(
    () => checkRateLimit(d1, request, 'login', 3),
    (err) => err.status === 429 && err.message === 'Too many attempts. Try again in 15 minutes.'
  );
  assert.equal(attemptCount(d1, 'login:192.0.2.8'), 3);
});
