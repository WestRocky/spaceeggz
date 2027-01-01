import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicRoot = fileURLToPath(new URL('../public', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp'
};

const TASK3_PLAN = 'Tasks 1 and 2 are server-graded practice. For Task 3, submit your GitHub Actions run URL. That run is the CI attestation gate.';
const FORENSIC_GLOSS = 'Forensic here means you read the overnight JSONL trace and work out what failed. Task 1 is that audit. Task 2 still asks you to harden triage_gate.py.';
const CAPSTONE_DONE = 'Done means a verified GitHub Actions run of your repo.';

function startSpaServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.startsWith('/api/')) {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ user: null, ok: true, configured: false, verifiedSolves: {} }));
      return;
    }
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidate = normalize(join(publicRoot, relative));
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      res.writeHead(200, { 'content-type': types[extname(candidate)] || 'application/octet-stream' });
      res.end(readFileSync(candidate));
      return;
    }
    const directoryIndex = normalize(join(publicRoot, relative, 'index.html'));
    if (directoryIndex.startsWith(publicRoot) && existsSync(directoryIndex) && statSync(directoryIndex).isFile()) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(readFileSync(directoryIndex));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end('missing');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

test.describe('round 45 copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const n of ['00', '01', '09']) {
    test(`static /room/${n} uses the action-first Task 3 line`, async ({ page }) => {
      await page.goto(`${spa.base}/room/${n}`);
      await expect(page.locator(`[data-grading-plan="room-${n}"]`)).toHaveText(TASK3_PLAN);
    });
  }

  test('static /room/00 glosses forensic after the first body use', async ({ page }) => {
    await page.goto(`${spa.base}/room/00`);
    await expect(page.locator('[data-room00-forensic-gloss]')).toHaveText(FORENSIC_GLOSS);
    const text = await page.locator('main').innerText();
    expect(text.indexOf('Forensic JSONL trace triage')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf(FORENSIC_GLOSS)).toBeGreaterThan(text.indexOf('Forensic JSONL trace triage'));
    await expect(page.locator('main')).not.toContainText("you don't fix the agent");
  });

  test('static /room/09 keeps eval-verify.yml', async ({ page }) => {
    await page.goto(`${spa.base}/room/09`);
    await expect(page.locator('main')).toContainText('.github/workflows/eval-verify.yml');
    await expect(page.locator('main')).toContainText('ROOM-09 keeps this workflow name');
  });

  test('static /capstone lead includes Done means once', async ({ page }) => {
    await page.goto(`${spa.base}/capstone`);
    const text = await page.locator('main').innerText();
    expect(text.split(CAPSTONE_DONE).length - 1).toBe(1);
    expect(text).toContain('It is not a hosted-service deploy, and it is not a certificate.');
    expect(text.split('not a hosted-service deploy').length - 1).toBe(1);
  });
});

for (const n of ['00', '01', '09']) {
  test(`/room/${n} with JavaScript keeps the action-first Task 3 line`, async ({ page }) => {
    await page.goto(`${spa.base}/room/${n}`, { waitUntil: 'networkidle' });
    await expect(page.locator(`[data-grading-plan="room-${n}"]`)).toHaveText(TASK3_PLAN);
  });
}

test('/room/00 with JavaScript still shows the forensic gloss', async ({ page }) => {
  await page.goto(`${spa.base}/room/00`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room00-forensic-gloss]')).toHaveText(FORENSIC_GLOSS);
  await expect(page.locator('[data-room00-forensic-gloss]')).toHaveCount(1);
});

test('/capstone with JavaScript keeps the merged Done means lead', async ({ page }) => {
  await page.goto(`${spa.base}/capstone`, { waitUntil: 'networkidle' });
  await expect(page.locator('main')).toContainText(CAPSTONE_DONE);
  const text = await page.locator('main').innerText();
  expect(text.split(CAPSTONE_DONE).length - 1).toBe(1);
  expect(text.split('not a hosted-service deploy').length - 1).toBe(1);
});
