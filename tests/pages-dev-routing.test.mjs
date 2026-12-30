import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';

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

function indexAssets() {
  const html = readFileSync('public/index.html', 'utf8');
  const assets = new Set();
  for (const match of html.matchAll(/\s(?:src|href)="(\/[^"]+)"/g)) {
    const href = match[1];
    if (href.startsWith('/api/')) continue;
    if (/\.(js|css|png|svg|ico|txt|xml|webmanifest|json)$/i.test(href) || href.startsWith('/js/') || href.startsWith('/styles/')) {
      assets.add(href);
    }
  }
  assets.add('/sitemap.xml');
  assets.add('/robots.txt');
  assets.add('/llms.txt');
  assets.add('/.well-known/security.txt');
  assets.add('/og-card.png');
  assets.add('/favicon.ico');
  assets.add('/favicon.png');
  assets.add('/favicon.svg');
  assets.add('/index.html');
  assets.add('/404.html');
  return [...assets];
}

function sitemapRoutes() {
  const xml = readFileSync('public/sitemap.xml', 'utf8');
  return [...xml.matchAll(/<loc>https:\/\/spaceeggz\.com([^<]*)<\/loc>/g)].map((match) => match[1] || '/');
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

test('wrangler pages dev serves assets, sitemap routes, redirects, API, and real 404s', async (t) => {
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
    {
      cwd: process.cwd(),
      env: { ...process.env, CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe']
    }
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

  for (const asset of indexAssets()) {
    const res = await fetch(base + asset);
    assert.equal(res.status, 200, `${asset} expected 200, got ${res.status}`);
    const type = res.headers.get('content-type') || '';
    assert.equal(type.includes('text/html') && !asset.endsWith('.html'), false, `${asset} unexpectedly returned HTML`);
  }

  for (const route of sitemapRoutes()) {
    const res = await fetch(base + route, { redirect: 'manual' });
    assert.equal(res.status, 200, `${route} expected 200, got ${res.status}`);
    const html = await res.text();
    assert.match(html, /<title>[^<]*SpaceEggz/i, `${route} missing SpaceEggz title`);
  }

  const redirect = await fetch(base + '/command-hq', { redirect: 'manual' });
  assert.equal(redirect.status, 302, `/command-hq expected 302, got ${redirect.status}`);
  assert.equal(new URL(redirect.headers.get('location'), base).pathname, '/');

  const missing = await fetch(base + '/this-route-does-not-exist-xyz');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);

  const api = await fetch(base + '/api/auth/me');
  assert.notEqual(api.status, 404, '/api/auth/me must reach the API function');
  const apiType = api.headers.get('content-type') || '';
  assert.match(apiType, /application\/json/);
  const payload = await api.json();
  assert.equal(typeof payload, 'object');

  const grade = await fetch(base + '/api/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ questionId: 'b01-q1', kind: 'mcq', selectedIndex: 2 })
  });
  assert.equal(grade.status, 200);
  const graded = await grade.json();
  assert.equal(graded.ok, true);
  assert.equal(graded.correct, true);
  assert.equal(typeof graded.explanation, 'string');
  assert.equal('answerIndex' in graded, false);

  const verifyMissing = await fetch(base + '/api/grade/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ receipts: [{ payload: { v: 1, questionId: 'b01-q1', correct: true, iat: 'x' }, signature: '00' }] })
  });
  if (graded.receiptsAvailable) {
    assert.equal(typeof graded.receipt.signature, 'string');
    const verified = await fetch(base + '/api/grade/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: base },
      body: JSON.stringify({ receipts: [graded.receipt] })
    });
    assert.equal(verified.status, 200);
    assert.equal((await verified.json()).verifiedSolves['b01-q1'], true);
    assert.equal(verifyMissing.status, 200);
    assert.deepEqual((await verifyMissing.json()).verifiedSolves, {});
  } else {
    assert.equal(graded.receipt, undefined);
    assert.equal(verifyMissing.status, 503);
  }
});
