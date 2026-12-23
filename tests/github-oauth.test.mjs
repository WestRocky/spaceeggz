import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { createMemoryD1, githubEnv, insertSession, insertUser } from './helpers/d1.mjs';

const start = await import('../functions/api/auth/github/start.js');
const callback = await import('../functions/api/auth/github/callback.js');
const status = await import('../functions/api/github/status.js');

function cookieValue(res, name) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const match = raw.find((item) => item.startsWith(`${name}=`));
  return match ? match.split(';')[0] : '';
}

function pem() {
  return generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs1', format: 'pem' });
}

test('GitHub status reports configured false without secrets', async () => {
  const d1 = createMemoryD1();
  const res = await status.onRequestGet({
    request: new Request('https://spaceeggz.com/api/github/status'),
    env: { DB: d1 }
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.configured, false);
  assert.equal(data.linked, false);
});

test('OAuth start sets CSRF state cookie and redirects to GitHub', async () => {
  const env = { ...githubEnv(pem()), DB: createMemoryD1() };
  const res = await start.onRequestGet({
    request: new Request('https://spaceeggz.com/api/auth/github/start'),
    env
  });
  assert.equal(res.status, 302);
  const location = res.headers.get('Location');
  assert.match(location, /^https:\/\/github\.com\/login\/oauth\/authorize\?/);
  const url = new URL(location);
  assert.equal(url.searchParams.get('client_id'), 'Iv1.client');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://spaceeggz.com/api/auth/github/callback');
  assert.ok(url.searchParams.get('state'));
  const cookie = res.headers.get('Set-Cookie') || '';
  assert.match(cookie, /spaceeggz_github_oauth=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);
});

test('OAuth start derives localhost callback and omits Secure on HTTP', async () => {
  const env = { ...githubEnv(pem()), DB: createMemoryD1() };
  const res = await start.onRequestGet({
    request: new Request('http://localhost:8788/api/auth/github/start'),
    env
  });
  const location = new URL(res.headers.get('Location'));
  assert.equal(location.searchParams.get('redirect_uri'), 'http://localhost:8788/api/auth/github/callback');
  assert.doesNotMatch(res.headers.get('Set-Cookie') || '', /Secure/);
});

test('OAuth callback rejects mismatched state', async () => {
  const env = { ...githubEnv(pem()), DB: createMemoryD1() };
  const res = await callback.onRequestGet({
    request: new Request('https://spaceeggz.com/api/auth/github/callback?code=abc&state=nope', {
      headers: { Cookie: 'spaceeggz_github_oauth=expected.login' }
    }),
    env
  });
  assert.equal(res.status, 302);
  assert.match(res.headers.get('Location'), /github=state/);
});

test('OAuth callback creates a GitHub-only user, session cookie, and connection', async () => {
  const d1 = createMemoryD1();
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href === 'https://github.com/login/oauth/access_token') {
      return new Response(JSON.stringify({ access_token: 'ghu_test' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (href === 'https://api.github.com/user') {
      return new Response(JSON.stringify({
        id: 4242,
        login: 'octocat',
        name: 'Octo Cat',
        avatar_url: 'https://avatars.githubusercontent.com/u/4242',
        email: null
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (href === 'https://api.github.com/user/emails') {
      return new Response(JSON.stringify([
        { email: 'octocat@example.com', primary: true, verified: true }
      ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    throw new Error(`unexpected fetch ${href}`);
  };

  try {
    const res = await callback.onRequestGet({
      request: new Request('https://spaceeggz.com/api/auth/github/callback?code=abc&state=nonce123', {
        headers: { Cookie: 'spaceeggz_github_oauth=nonce123.login' }
      }),
      env
    });
    assert.equal(res.status, 302);
    assert.match(res.headers.get('Location'), /github=signed-in/);
    const cookies = res.headers.getSetCookie();
    assert.ok(cookies.some((item) => item.startsWith('spaceeggz_session=') && /HttpOnly/.test(item)));

    const user = d1.sqlite.prepare('SELECT email, display_name, password_hash, password_salt, password_iterations FROM users').get();
    assert.equal(user.email, 'octocat@example.com');
    assert.equal(user.display_name, 'Octo Cat');
    assert.ok(user.password_hash);
    assert.ok(user.password_salt);
    assert.equal(user.password_iterations, 100000);

    const link = d1.sqlite.prepare('SELECT github_user_id, github_login FROM github_connections').get();
    assert.equal(link.github_user_id, '4242');
    assert.equal(link.github_login, 'octocat');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('OAuth link intent attaches GitHub to an existing email/password session', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href.includes('/access_token')) {
      return new Response(JSON.stringify({ access_token: 'ghu_test' }), { status: 200 });
    }
    if (href.endsWith('/user')) {
      return new Response(JSON.stringify({
        id: 99,
        login: 'linker',
        avatar_url: 'https://example.com/a.png',
        email: 'operator@example.com'
      }), { status: 200 });
    }
    if (href.endsWith('/user/emails')) {
      return new Response(JSON.stringify([
        { email: 'operator@example.com', primary: true, verified: true }
      ]), { status: 200 });
    }
    throw new Error(`unexpected fetch ${href}`);
  };

  try {
    const res = await callback.onRequestGet({
      request: new Request('https://spaceeggz.com/api/auth/github/callback?code=abc&state=linknonce', {
        headers: { Cookie: `spaceeggz_session=${token}; spaceeggz_github_oauth=linknonce.link` }
      }),
      env
    });
    assert.equal(res.status, 302);
    assert.match(res.headers.get('Location'), /github=linked/);
    const users = d1.sqlite.prepare('SELECT COUNT(*) AS n FROM users').get();
    assert.equal(users.n, 1);
    const link = d1.sqlite.prepare('SELECT user_id, github_login FROM github_connections').get();
    assert.equal(link.user_id, user.id);
    assert.equal(link.github_login, 'linker');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('email/password login still works after GitHub tables exist', async () => {
  const login = await import('../functions/api/auth/login.js');
  const register = await import('../functions/api/auth/register.js');
  const d1 = createMemoryD1();
  const env = { DB: d1 };
  const registerRes = await register.onRequestPost({
    request: new Request('https://spaceeggz.com/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://spaceeggz.com' },
      body: JSON.stringify({
        email: 'operator@example.com',
        password: 'lab-password-1',
        displayName: 'Lab Operator'
      })
    }),
    env
  });
  assert.equal(registerRes.status, 201);

  const loginRes = await login.onRequestPost({
    request: new Request('https://spaceeggz.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://spaceeggz.com' },
      body: JSON.stringify({ email: 'operator@example.com', password: 'lab-password-1' })
    }),
    env
  });
  assert.equal(loginRes.status, 200);
});
