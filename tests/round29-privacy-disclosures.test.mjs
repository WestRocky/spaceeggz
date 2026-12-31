import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { privacyPolicy } from '../public/js/data/rooms.config.js';
import {
  renderPrivacyCookiesHtml,
  renderPrivacyHostingHtml
} from '../scripts/privacy-disclosures.mjs';
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from '../functions/_lib/session.js';
import { OAUTH_STATE_COOKIE, OAUTH_STATE_TTL_SECONDS } from '../functions/_lib/githubOauth.js';
import { onRequest as applyMiddleware } from '../functions/_middleware.js';
import { onRequestGet as authMe } from '../functions/api/auth/me.js';
import { onRequestGet as authStatus } from '../functions/api/auth/status.js';
import { createMemoryD1 } from './helpers/d1.mjs';

function walkFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

function cookieNamesFromSource() {
  const names = new Set();
  for (const file of walkFiles('functions')) {
    if (!file.endsWith('.js')) continue;
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/export const [A-Z_]*COOKIE = '([^']+)'/g)) {
      names.add(match[1]);
    }
  }
  return [...names].sort();
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on('error', reject);
  });
}

async function waitForReady(base, child, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`wrangler pages dev exited early with ${child.exitCode}`);
    }
    try {
      const res = await fetch(base + '/');
      if (res.status) return;
    } catch (_) {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('wrangler pages dev did not become ready');
}

function setCookieHeaders(res) {
  if (typeof res.headers.getSetCookie === 'function') return res.headers.getSetCookie();
  const single = res.headers.get('set-cookie');
  return single ? [single] : [];
}

test('privacy policy lists every site cookie and the December 31, 2026 effective date', () => {
  assert.equal(privacyPolicy.effectiveDate, 'December 31, 2026');
  assert.equal(SESSION_COOKIE, 'spaceeggz_session');
  assert.equal(SESSION_TTL_SECONDS, 60 * 60 * 24 * 14);
  assert.equal(OAUTH_STATE_COOKIE, 'spaceeggz_github_oauth');
  assert.equal(OAUTH_STATE_TTL_SECONDS, 600);
  assert.deepEqual(cookieNamesFromSource(), ['spaceeggz_github_oauth', 'spaceeggz_session']);

  const cookiesHtml = renderPrivacyCookiesHtml();
  const hostingHtml = renderPrivacyHostingHtml();
  assert.match(cookiesHtml, /<h2>Cookies<\/h2>/);
  assert.match(cookiesHtml, /spaceeggz_session/);
  assert.match(cookiesHtml, /spaceeggz_github_oauth/);
  assert.match(cookiesHtml, /HttpOnly/);
  assert.match(cookiesHtml, /SameSite=Lax/);
  assert.match(cookiesHtml, /Secure in production/);
  assert.match(cookiesHtml, /14 days/);
  assert.match(cookiesHtml, /10 minutes/);
  assert.match(cookiesHtml, /signed-out visit sets no cookie/);
  assert.match(cookiesHtml, /localStorage/);
  assert.match(cookiesHtml, /not used for advertising or analytics/);
  assert.match(hostingHtml, /Cloudflare hosts and serves spaceeggz.com/);
  assert.match(hostingHtml, /\/cdn-cgi\/\.\.\.\/email-decode\.min\.js/);
  assert.match(hostingHtml, /Network Error Logging \(NEL\)/);
  assert.match(hostingHtml, /not advertising or behavioral analytics/);
  assert.match(hostingHtml, /https:\/\/www\.cloudflare\.com\/privacypolicy\//);

  const privacy = readFileSync('public/privacy/index.html', 'utf8');
  const terms = readFileSync('public/terms/index.html', 'utf8');
  assert.match(privacy, /Effective Date:<\/strong> December 31, 2026/);
  assert.equal(privacy.includes(cookiesHtml), true);
  assert.equal(privacy.includes(hostingHtml), true);
  assert.equal(privacy.split('<h2>Cookies</h2>').length - 1, 1);
  assert.equal(privacy.split('Cloudflare hosts and serves spaceeggz.com').length - 1, 1);
  assert.match(terms, /Effective Date:<\/strong> December 30, 2026/);
  assert.match(readFileSync('public/js/app.js', 'utf8'), /Effective Date:<\/strong> December 30, 2026 · <strong>Operator:<\/strong>/);
  assert.equal(walkFiles('public').some((path) => readFileSync(path, 'utf8').includes('Westley')), false);
});

test('signed-out auth handlers set no cookie', async () => {
  const me = await authMe({
    request: new Request('https://spaceeggz.com/api/auth/me'),
    env: { DB: createMemoryD1() }
  });
  assert.equal(me.status, 200);
  assert.equal(me.headers.get('Set-Cookie'), null);

  const status = await authStatus({
    request: new Request('https://spaceeggz.com/api/auth/status'),
    env: {}
  });
  assert.equal(status.status, 200);
  assert.equal(status.headers.get('Set-Cookie'), null);
});

test('middleware returns the original response when header application throws', async () => {
  const original = new Response('keep-me', {
    status: 201,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Set-Cookie': 'spaceeggz_session=abc; HttpOnly; SameSite=Lax',
      'X-Original': '1'
    }
  });

  const malformed = await applyMiddleware({
    request: { url: 'http://[', headers: new Headers() },
    next: async () => original
  });
  assert.equal(malformed, original);
  assert.equal(malformed.status, 201);
  assert.equal(await malformed.text(), 'keep-me');
  assert.match(malformed.headers.get('set-cookie') || '', /spaceeggz_session=abc/);
  assert.match(malformed.headers.get('set-cookie') || '', /HttpOnly/i);
  assert.equal(malformed.headers.get('x-original'), '1');
  assert.equal(malformed.headers.get('x-frame-options'), null);

  const throwingOriginal = new Response('still-here', {
    status: 202,
    headers: { 'Set-Cookie': 'spaceeggz_github_oauth=state.login; HttpOnly; SameSite=Lax' }
  });
  const throwingRequest = {
    get url() {
      throw new Error('malformed URL helper');
    },
    headers: {
      get() {
        throw new Error('header helper failed');
      }
    }
  };
  const recovered = await applyMiddleware({
    request: throwingRequest,
    next: async () => throwingOriginal
  });
  assert.equal(recovered, throwingOriginal);
  assert.equal(recovered.status, 202);
  assert.equal(await recovered.text(), 'still-here');
  assert.match(recovered.headers.get('set-cookie') || '', /spaceeggz_github_oauth=state.login/);
});

test('signed-out visits set no cookie', async (t) => {
  const migrate = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'migrations', 'apply', 'spaceeggz-agentbox-db', '--local'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  await new Promise((resolve, reject) => {
    migrate.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`d1 migrate exited ${code}`))));
    migrate.on('error', reject);
  });

  const port = await freePort();
  const child = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'pages', 'dev', 'public', '--port', String(port), '--ip', '127.0.0.1', '--binding', 'AI=local'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  let log = '';
  child.stdout.on('data', (chunk) => { log += chunk; });
  child.stderr.on('data', (chunk) => { log += chunk; });
  t.after(() => {
    if (child.exitCode === null) child.kill('SIGTERM');
  });

  const base = `http://127.0.0.1:${port}`;
  try {
    await waitForReady(base, child);
  } catch (err) {
    throw new Error(`${err.message}\n${log}`);
  }

  for (const route of ['/', '/privacy', '/terms', '/api/auth/me', '/api/auth/status']) {
    const res = await fetch(base + route);
    assert.equal(res.status, 200, `${route} status`);
    assert.deepEqual(setCookieHeaders(res), [], `${route} set a cookie on a signed-out visit`);
  }
});
