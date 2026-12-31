import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import {
  CONTENT_SECURITY_POLICY,
  FRAME_OPTIONS,
  HSTS_VALUE,
  PERMISSIONS_POLICY,
  applySecurityHeaders
} from '../functions/_lib/securityHeaders.js';
import { onRequest as applyMiddleware } from '../functions/_middleware.js';

const HEADERS_FILE = readFileSync('public/_headers', 'utf8');
const FAQ_SMOOTH = 'The rest of Beginner and Builder do not. BEGINNER-01 through BEGINNER-03 and BUILDER-01 through BUILDER-08 are server-graded practice with no Cosign signature.';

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

function walkFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

function headerMap(res) {
  const out = {};
  for (const [key, value] of res.headers.entries()) out[key.toLowerCase()] = value;
  return out;
}

function assertNoWildcardCors(headers, label) {
  const acao = headers['access-control-allow-origin'];
  assert.equal(acao, undefined, `${label} still sends Access-Control-Allow-Origin: ${acao}`);
  assert.equal(headers['access-control-allow-credentials'], undefined, `${label} CORS credentials`);
}

function assertHtmlSecurity(headers, label, { https }) {
  assert.equal(headers['x-frame-options'], FRAME_OPTIONS, `${label} X-Frame-Options`);
  assert.equal(headers['content-security-policy'], CONTENT_SECURITY_POLICY, `${label} CSP`);
  assert.equal(headers['permissions-policy'], PERMISSIONS_POLICY, `${label} Permissions-Policy`);
  assert.equal(headers['x-content-type-options'], 'nosniff', `${label} nosniff`);
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin', `${label} referrer`);
  if (https) {
    assert.equal(headers['strict-transport-security'], HSTS_VALUE, `${label} HSTS`);
  }
  assert.equal(String(headers['strict-transport-security'] || '').includes('includeSubDomains'), false, `${label} HSTS subdomains`);
  assert.equal(String(headers['strict-transport-security'] || '').includes('preload'), false, `${label} HSTS preload`);
  assertNoWildcardCors(headers, label);
}

test('_headers ships conservative security headers and detaches the Pages CORS wildcard', () => {
  assert.match(HEADERS_FILE, /^\/\*\s*$/m);
  assert.match(HEADERS_FILE, /X-Frame-Options: DENY/);
  assert.match(HEADERS_FILE, /Content-Security-Policy: frame-ancestors 'none'/);
  assert.match(HEADERS_FILE, /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)/);
  assert.match(HEADERS_FILE, /Strict-Transport-Security: max-age=31536000/);
  assert.match(HEADERS_FILE, /! Access-Control-Allow-Origin/);
  assert.equal(/^\s*Access-Control-Allow-Origin:\s*\*/m.test(HEADERS_FILE), false);
  assert.equal(HEADERS_FILE.includes('includeSubDomains'), false);
  assert.equal(HEADERS_FILE.includes('preload'), false);
  assert.equal(HEADERS_FILE.includes('Content-Security-Policy-Report-Only'), false);
  assert.match(HEADERS_FILE, /Cache-Control: public, max-age=0, must-revalidate/);
  assert.equal(HEADERS_FILE.includes(PERMISSIONS_POLICY), true);
});

test('application source never sets Access-Control-Allow-Origin', () => {
  const files = [
    ...walkFiles('functions'),
    ...walkFiles('public').filter((path) => !path.endsWith('/_headers') && path !== 'public/_headers')
  ];
  for (const file of files) {
    if (!/\.(js|mjs|html|json|txt|css)$/.test(file) && !file.endsWith('_headers')) continue;
    const text = readFileSync(file, 'utf8');
    assert.equal(/Access-Control-Allow-Origin:\s*\*/i.test(text), false, file);
    assert.equal(text.includes("'Access-Control-Allow-Origin': '*'"), false, file);
    assert.equal(text.includes('"Access-Control-Allow-Origin": "*"'), false, file);
  }
});

test('middleware adds HTML security headers, strips CORS, and keeps HTTPS-only HSTS', async () => {
  const httpResponse = applySecurityHeaders(
    new Response('<html></html>', {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Set-Cookie': 'spaceeggz_session=abc; HttpOnly; SameSite=Lax'
      }
    }),
    new Request('http://127.0.0.1:8788/faq')
  );
  const httpHeaders = headerMap(httpResponse);
  assertHtmlSecurity(httpHeaders, 'middleware http html', { https: false });
  assert.equal(httpHeaders['strict-transport-security'], undefined);
  assert.match(httpResponse.headers.get('set-cookie') || '', /spaceeggz_session=abc/);
  assert.match(httpResponse.headers.get('set-cookie') || '', /HttpOnly/i);
  assert.match(httpResponse.headers.get('set-cookie') || '', /SameSite=Lax/i);

  const httpsResponse = await applyMiddleware({
    request: new Request('https://spaceeggz.com/api/grade', { method: 'OPTIONS' }),
    next: async () => new Response(null, {
      status: 405,
      headers: { 'Access-Control-Allow-Origin': '*' }
    })
  });
  const httpsHeaders = headerMap(httpsResponse);
  assert.equal(httpsResponse.status, 405);
  assertHtmlSecurity(httpsHeaders, 'middleware https api', { https: true });

  const forwarded = applySecurityHeaders(
    new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    new Request('http://spaceeggz.com/api/auth/me', { headers: { 'X-Forwarded-Proto': 'https' } })
  );
  assert.equal(headerMap(forwarded)['strict-transport-security'], HSTS_VALUE);
});

test('FAQ grading answer no longer has a standalone No. after the opener', () => {
  const sources = [
    readFileSync('public/faq/index.html', 'utf8'),
    readFileSync('public/js/sitePages.js', 'utf8'),
    readFileSync('scripts/prerender-routes.mjs', 'utf8')
  ];
  for (const source of sources) {
    assert.equal(source.includes(FAQ_SMOOTH), true);
    assert.equal(source.includes('do not. No. BEGINNER-01'), false);
  }
});

test('site pages do not embed iframes or frame themselves', () => {
  const hits = [];
  for (const file of walkFiles('public')) {
    if (!/\.(html|js)$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (/<iframe\b/i.test(text) || /<frame\b/i.test(text) || /frame-ancestors 'self'/.test(text)) {
      hits.push(file);
    }
  }
  assert.deepEqual(hits, []);
});

test('wrangler pages dev sends security headers and never ACAO *', async (t) => {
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

  const htmlRoutes = ['/', '/faq', '/about', '/beginner/01', '/room/01', '/privacy'];
  for (const route of htmlRoutes) {
    const res = await fetch(base + route);
    assert.equal(res.status, 200, `${route} status`);
    const headers = headerMap(res);
    assertHtmlSecurity(headers, route, { https: false });
    assert.equal(headers['strict-transport-security'], undefined, `${route} local HTTP HSTS`);
    const html = await res.text();
    assert.match(html, /SpaceEggz/);
  }

  const faq = await fetch(base + '/faq');
  const faqHtml = await faq.text();
  assert.equal(faqHtml.includes(FAQ_SMOOTH), true);
  assert.equal(faqHtml.includes('do not. No. BEGINNER-01'), false);

  for (const asset of ['/js/app.js', '/styles/core.css', '/.well-known/security.txt', '/index.html']) {
    const res = await fetch(base + asset, { redirect: 'manual' });
    const headers = headerMap(res);
    assertNoWildcardCors(headers, asset);
    if (res.status === 200) {
      assert.equal(headers['x-frame-options'], FRAME_OPTIONS, `${asset} X-Frame-Options`);
      assert.equal(headers['content-security-policy'], CONTENT_SECURITY_POLICY, `${asset} CSP`);
      assert.equal(headers['permissions-policy'], PERMISSIONS_POLICY, `${asset} Permissions-Policy`);
      assert.equal(headers['strict-transport-security'], HSTS_VALUE, `${asset} static HSTS from _headers`);
    }
  }

  const apiGets = ['/api/auth/me', '/api/auth/status', '/api/grade', '/api/github/status'];
  for (const route of apiGets) {
    const res = await fetch(base + route);
    assert.notEqual(res.status, 404, `${route} must reach the API`);
    const headers = headerMap(res);
    assertHtmlSecurity(headers, route, { https: false });
    assert.equal(headers['strict-transport-security'], undefined, `${route} local HTTP HSTS`);
    assert.match(headers['content-type'] || '', /application\/json/);
  }

  const options = await fetch(base + '/api/grade', { method: 'OPTIONS' });
  assert.equal(options.status, 405);
  assertHtmlSecurity(headerMap(options), 'OPTIONS /api/grade', { https: false });

  const githubStart = await fetch(base + '/api/auth/github/start', { redirect: 'manual' });
  assert.equal(githubStart.status, 302);
  assertHtmlSecurity(headerMap(githubStart), 'GET /api/auth/github/start', { https: false });
  assert.ok(githubStart.headers.get('location'));

  const grade = await fetch(base + '/api/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ questionId: 'b01-q1', kind: 'mcq', selectedIndex: 2 })
  });
  assert.equal(grade.status, 200);
  assertHtmlSecurity(headerMap(grade), 'POST /api/grade', { https: false });
  const graded = await grade.json();
  assert.equal(graded.ok, true);
  assert.equal(graded.correct, true);

  const cross = await fetch(base + '/api/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify({ questionId: 'b01-q1', kind: 'mcq', selectedIndex: 2 })
  });
  assert.equal(cross.status, 403);
  assertNoWildcardCors(headerMap(cross), 'cross-origin POST /api/grade');

  const verify = await fetch(base + '/api/verify-artifact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({})
  });
  assert.notEqual(verify.status, 404);
  assertHtmlSecurity(headerMap(verify), 'POST /api/verify-artifact', { https: false });

  const email = `headers-${Date.now()}@example.com`;
  const register = await fetch(base + '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ email, password: 'lab-password-1', displayName: 'Header Check' })
  });
  assert.equal(register.status, 201);
  const registerHeaders = headerMap(register);
  assertHtmlSecurity(registerHeaders, 'POST /api/auth/register', { https: false });
  const setCookie = register.headers.getSetCookie ? register.headers.getSetCookie().join('\n') : (register.headers.get('set-cookie') || '');
  assert.match(setCookie, /spaceeggz_session=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.equal(/Secure/i.test(setCookie), false);
});
