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

const ROOM00_LIST_SUMMARY = 'Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and your first Task 3 CI attestation. Verified Tasks 1 and 2 also complete this room.';
const LEARNING_PATH_COMPLETE = 'A security room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks the next room.';
const FAQ_COMPLETE = 'A security room is complete when Tasks 1 and 2 are verified, or when the Task 3 CI run is verified. Either one unlocks the next room.';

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

test.describe('round 47 copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static /learning-path drops CI-gated ROOM-00 copy and states the completion rule', async ({ page }) => {
    await page.goto(`${spa.base}/learning-path`);
    await expect(page.locator('main')).toContainText(ROOM00_LIST_SUMMARY);
    await expect(page.locator('main')).toContainText(LEARNING_PATH_COMPLETE);
    await expect(page.locator('main')).not.toContainText('CI-gated');
  });

  test('static /faq states when a security room is complete', async ({ page }) => {
    await page.goto(`${spa.base}/faq`);
    await expect(page.locator('main')).toContainText('When is a security room complete?');
    await expect(page.locator('main')).toContainText(FAQ_COMPLETE);
  });

  for (const route of ['/intermediate', '/glossary', '/room/00/pow']) {
    test(`static ${route} drops CI-gated ROOM-00 copy`, async ({ page }) => {
      await page.goto(`${spa.base}${route}`);
      await expect(page.locator('main')).toContainText('your first Task 3 CI attestation');
      await expect(page.locator('main')).toContainText('Verified Tasks 1 and 2 also complete this room.');
      await expect(page.locator('main')).not.toContainText('CI-gated');
    });
  }
});

test('/learning-path with JavaScript keeps the ROOM-00 summary and completion rule', async ({ page }) => {
  await page.goto(`${spa.base}/learning-path`, { waitUntil: 'networkidle' });
  await expect(page.locator('main')).toContainText(ROOM00_LIST_SUMMARY);
  await expect(page.locator('main')).toContainText(LEARNING_PATH_COMPLETE);
  await expect(page.locator('main')).not.toContainText('CI-gated');
});

test('/faq with JavaScript keeps the security-room completion answer', async ({ page }) => {
  await page.goto(`${spa.base}/faq`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'When is a security room complete?' }).click();
  await expect(page.locator('main')).toContainText(FAQ_COMPLETE);
});

test('/glossary with JavaScript keeps the ROOM-00 Task 3 CI attestation summary', async ({ page }) => {
  await page.goto(`${spa.base}/glossary`, { waitUntil: 'networkidle' });
  await expect(page.locator('main')).toContainText(ROOM00_LIST_SUMMARY);
  await expect(page.locator('main')).not.toContainText('CI-gated');
});
