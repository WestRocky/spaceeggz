import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

const PLACEMENT_IDS = [
  'place-beginner',
  'place-foundations',
  'place-room00',
  'place-memory',
  'place-mcp',
  'place-tracing'
];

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
  const reset = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'spaceeggz-agentbox-db', '--local', '--command', 'DELETE FROM auth_attempts'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await new Promise((resolve, reject) => {
    reset.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('rate-limit reset failed'))));
    reset.on('error', reject);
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
      '--binding', 'AI=local',
      '--binding', 'GRADE_RECEIPT_SECRET=ci-lab-grade-secret'
    ],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await waitForReady(base, child);
});

test.afterAll(async () => {
  if (child && child.exitCode === null) child.kill('SIGTERM');
});

test('placement grades all six reference solutions and recommends a starting point', async ({ page }) => {
  await page.goto(base + '/placement', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-placement-form]')).toBeVisible();
  for (const questionId of PLACEMENT_IDS) {
    await page.locator(`textarea[name="${questionId}"]`).fill(LAB_SOLUTIONS[questionId]);
  }
  await page.locator('[data-placement-form] button[type="submit"]').click();
  const result = page.locator('[data-placement-result]');
  await expect(result).toBeVisible({ timeout: 30000 });
  await expect(result).toContainText('Recommended starting point:');
  await expect(result).toContainText('ROOM-00');
  await expect(result).not.toContainText('Grading is unavailable');
});
