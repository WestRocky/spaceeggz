import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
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

async function waitForReady(base, child) {
  const start = Date.now();
  while (Date.now() - start < 45000) {
    if (child.exitCode !== null) throw new Error('wrangler exited early');
    try {
      const res = await fetch(base + '/');
      if (res.status) return;
    } catch (_) {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('wrangler pages dev did not become ready');
}

let child;
let base;

test.beforeAll(async () => {
  const migrate = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'migrations', 'apply', 'spaceeggz-agentbox-db', '--local'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await new Promise((resolve, reject) => {
    migrate.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('migrate failed'))));
    migrate.on('error', reject);
  });
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'pages', 'dev', 'public',
      '--port', String(port),
      '--ip', '127.0.0.1',
      '--binding', 'AI=local'
    ],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await waitForReady(base, child);
});

test.afterAll(async () => {
  if (child && child.exitCode === null) child.kill('SIGTERM');
});

function collectCspErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (/content security policy|csp/i.test(text)) errors.push(text);
  });
  page.on('pageerror', (err) => {
    if (/content security policy|csp/i.test(String(err))) errors.push(String(err));
  });
  return errors;
}

const ROUTES = ['/', '/faq', '/about', '/beginner/01', '/builder/01', '/room/00', '/room/01', '/privacy', '/start-here'];

test('HTML routes send frame protections and no CORS wildcard', async ({ request }) => {
  for (const route of ROUTES) {
    const res = await request.get(base + route);
    expect(res.status(), route).toBe(200);
    const headers = res.headers();
    expect(headers['x-frame-options'], route).toBe('DENY');
    expect(headers['content-security-policy'], route).toBe("frame-ancestors 'none'");
    expect(headers['permissions-policy'], route).toContain('camera=()');
    expect(headers['permissions-policy'], route).toContain('microphone=()');
    expect(headers['permissions-policy'], route).toContain('geolocation=()');
    expect(headers['access-control-allow-origin'], route).toBeUndefined();
  }
});

test('API routes stay same-origin and never send ACAO *', async ({ request }) => {
  const me = await request.get(base + '/api/auth/me');
  expect(me.status()).toBe(200);
  expect(me.headers()['access-control-allow-origin']).toBeUndefined();
  expect(me.headers()['x-frame-options']).toBe('DENY');

  const options = await request.fetch(base + '/api/grade', { method: 'OPTIONS' });
  expect(options.status()).toBe(405);
  expect(options.headers()['access-control-allow-origin']).toBeUndefined();

  const grade = await request.post(base + '/api/grade', {
    headers: { 'Content-Type': 'application/json', Origin: base },
    data: { questionId: 'b01-q1', kind: 'mcq', selectedIndex: 2 }
  });
  expect(grade.status()).toBe(200);
  expect(grade.headers()['access-control-allow-origin']).toBeUndefined();
  const body = await grade.json();
  expect(body.ok).toBe(true);
  expect(body.correct).toBe(true);

  const start = await request.get(base + '/api/auth/github/start', { maxRedirects: 0 });
  expect(start.status()).toBe(302);
  expect(start.headers()['access-control-allow-origin']).toBeUndefined();
});

test.describe('JS-on pages have no CSP console errors', () => {
  for (const route of ROUTES) {
    test(`${route} loads with JS and no CSP errors`, async ({ page }) => {
      const errors = collectCspErrors(page);
      await page.goto(base + route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      expect(errors, errors.join('\n')).toEqual([]);
      await expect(page.locator('body')).toBeVisible();
    });
  }
});

test('auth modal opens for login and signup', async ({ page }) => {
  const errors = collectCspErrors(page);
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('#account-signin-btn').click();
  await expect(page.locator('#auth-modal')).toBeVisible();
  await expect(page.locator('#auth-modal-title')).toHaveText('Sign In to SpaceEggz');
  await page.locator('#auth-switch-mode').click();
  await expect(page.locator('#auth-modal-title')).toHaveText('Create Operator Account');
  await page.locator('#auth-close-btn').click();
  await expect(page.locator('#auth-modal')).toBeHidden();

  await page.goto(base + '/?auth=login', { waitUntil: 'networkidle' });
  await expect(page.locator('#auth-modal')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('guest BEGINNER-01 grading still works same-origin', async ({ page }) => {
  const errors = collectCspErrors(page);
  await page.goto(base + '/beginner/01', { waitUntil: 'networkidle' });
  const result = await page.evaluate(async () => {
    const res = await fetch('/api/grade', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId: 'b01-q1', kind: 'mcq', selectedIndex: 2 })
    });
    return { status: res.status, acao: res.headers.get('access-control-allow-origin'), body: await res.json() };
  });
  expect(result.status).toBe(200);
  expect(result.acao).toBeNull();
  expect(result.body.ok).toBe(true);
  expect(result.body.correct).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('locked rooms stay locked and still open as read-only previews', async ({ page }) => {
  const errors = collectCspErrors(page);
  await page.goto(base + '/room/01', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-preview-banner="room-01"]')).toBeVisible();
  const gate = await page.evaluate(() => window.AgentBox.Store.getRoomGateState('room-01'));
  expect(gate.status).toBe('LOCKED');
  await page.goto(base + '/room/01/pow', { waitUntil: 'networkidle' });
  await expect(page.locator('body')).toContainText(/preview|locked|ROOM-01/i);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('FAQ grading answer starts with the beginner-room No.', async ({ page }) => {
  await page.goto(base + '/faq', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Are beginner rooms CI-attested?' }).click();
  const text = await page.locator('main').innerText();
  expect(text).toContain('No. BEGINNER-01 through BEGINNER-03 are checked in your browser, with no GitHub step.');
  expect(text).toContain('The rest of Beginner and Builder do not. BEGINNER-01 through BEGINNER-03');
  expect(text).not.toContain('do not. No. BEGINNER-01');
});
