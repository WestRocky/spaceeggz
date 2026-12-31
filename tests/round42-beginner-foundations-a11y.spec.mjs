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

const HARNESS_GLOSS = "The harness is your code: it checks the model's proposed call, runs the tool, and returns the result. The model never runs the tool itself.";
const COUNTER = "0 of 6 optional local checks. These don't grade you and don't unlock a room.";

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
    if (existsSync(directoryIndex) && statSync(directoryIndex).isFile()) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(readFileSync(directoryIndex));
      return;
    }
    res.writeHead(404);
    res.end('not found');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  if (spa && spa.server) spa.server.close();
});

test('hydrated BEGINNER-02 shows the harness gloss after the first harness use', async ({ page }) => {
  await page.goto(spa.base + '/beginner/02', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-beginner02-harness-gloss]')).toHaveText(HARNESS_GLOSS);
  const body = await page.locator('#main-content').innerText();
  expect(body.indexOf('harness')).toBeGreaterThan(-1);
  expect(body.indexOf(HARNESS_GLOSS)).toBeGreaterThan(body.toLowerCase().indexOf('harness'));
});

test('hydrated Foundations shows the optional counter and P1-P5 overview', async ({ page }) => {
  await page.goto(spa.base + '/foundations', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-foundations-counter]')).toHaveText(COUNTER);
  await expect(page.locator('[data-foundations-module-overview]')).toContainText('5 modules, in order:');
  await expect(page.locator('[data-foundations-module-overview] a[href="#p1"]')).toHaveText('P1 Python 3.12+ & pytest Discipline');
  await expect(page.locator('[data-foundations-module-overview] a[href="#p5"]')).toHaveText('P5 Git & CI Forensics');
  await expect(page.locator('[data-foundations-boundary]')).toContainText('NOT HIRING EVIDENCE');
  await page.locator('[data-foundations-check="p1"]').check();
  await expect(page.locator('[data-foundations-counter]')).toHaveText("1 of 6 optional local checks. These don't grade you and don't unlock a room.");
});

test('hydrated ROOM-09 diagnostic selects have accessible names', async ({ page }) => {
  await page.goto(spa.base + '/room/09', { waitUntil: 'networkidle' });
  const selects = page.locator('[data-09-select]');
  await expect(selects).toHaveCount(3);
  await expect(selects.nth(0)).toHaveAttribute('aria-label', '1. Idempotent writes');
  await expect(selects.nth(1)).toHaveAttribute('aria-label', '2. Rate-limit backoff');
  await expect(selects.nth(2)).toHaveAttribute('aria-label', '3. Circuit breaker and DLQ');
  await expect(page.locator('body')).toContainText('eval-verify.yml');
});
