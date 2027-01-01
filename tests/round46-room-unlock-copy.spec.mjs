import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageMeta, roomById } from '../public/js/data/rooms.config.js';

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

const PORTFOLIO_START = "You don't need this page to start. Come back after you have a server-verified completion.";

function unlockLine(n) {
  if (n === 9) {
    return 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not complete this room by itself.';
  }
  return `This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-0${n + 1}. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.`;
}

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

test.describe('round 46 copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const n of [0, 1, 9]) {
    test(`static /room/0${n} states the completion rule and canonical heading`, async ({ page }) => {
      const room = roomById(`room-0${n}`);
      await page.goto(`${spa.base}/room/0${n}`);
      await expect(page.locator('main h1')).toHaveText(`${room.code}: ${room.title}`);
      await expect(page.locator('main')).toContainText(unlockLine(n));
      if (n === 0) {
        await expect(page.locator('main')).not.toContainText('CI-gated');
      }
    });
  }

  test('static /portfolio says to come back after a server-verified completion', async ({ page }) => {
    await page.goto(`${spa.base}/portfolio`);
    await expect(page.locator('main')).toContainText(PORTFOLIO_START);
  });
});

for (const n of [0, 1, 9]) {
  test(`/room/0${n} with JavaScript keeps the same heading and completion rule`, async ({ page }) => {
    const room = roomById(`room-0${n}`);
    await page.goto(`${spa.base}/room/0${n}`, { waitUntil: 'networkidle' });
    await expect(page.locator('main h1')).toHaveText(pageMeta(`/room/0${n}`).h1);
    await expect(page.locator('main h1')).toHaveText(`${room.code}: ${room.title}`);
    await expect(page.locator('main')).toContainText(unlockLine(n));
    if (n === 0) {
      await expect(page.locator('main')).not.toContainText('CI-gated');
    }
  });
}

test('/portfolio with JavaScript keeps the come-back sentence', async ({ page }) => {
  await page.goto(`${spa.base}/portfolio`, { waitUntil: 'networkidle' });
  await expect(page.locator('main')).toContainText(PORTFOLIO_START);
});
