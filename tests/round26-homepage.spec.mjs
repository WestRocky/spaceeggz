import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { curriculumSplit, homepageStartLine, homepageValueLine } from '../public/js/data/rooms.config.js';

const publicRoot = fileURLToPath(new URL('../public', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};
const TRACK_SEQUENCE = curriculumSplit().sentence;
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function startSpaServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.startsWith('/api/')) {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ user: null, ok: true, configured: false }));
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

async function overflowProblems(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const problems = [];
    if (doc.scrollWidth > doc.clientWidth) {
      problems.push(`document scrollWidth ${doc.scrollWidth} > clientWidth ${doc.clientWidth}`);
    }
    return problems;
  });
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

async function assertHomepage(page) {
  const main = page.locator('main');
  await expect(main.locator('h1')).toHaveText('Free. Learn to build AI agents, then attack what you built.');
  const text = await main.innerText();
  expect(text.split(homepageValueLine).length - 1).toBe(1);
  expect(text.split(homepageStartLine).length - 1).toBe(1);
  expect(text.split(TRACK_SEQUENCE).length - 1).toBe(1);
  expect(text.toLowerCase()).toContain('attack');
  await expect(page.locator('main .btn-primary')).toHaveCount(1);
  await expect(page.locator('main a.btn-primary')).toHaveAttribute('href', /\/beginner\/01/);
  await expect(page.locator('main a[href="/operator/reference"]', { hasText: 'View example portfolio' })).toBeVisible();
  await expect(page.locator('main a[href="/portfolio"]', { hasText: 'View example completion record' })).toBeVisible();
}

async function assertStartHere(page) {
  const steps = page.locator('.start-step');
  await expect(steps.nth(0)).toContainText('Open BEGINNER-01');
  await expect(steps.nth(0)).toContainText('A browser is enough');
  await expect(steps.nth(1)).toContainText('Sign in');
  await expect(steps.nth(1)).toContainText('saves progress to your SpaceEggz cloud account');
}

test.describe('homepage and start-here without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static homepage and start-here match the first-visit copy', async ({ page }) => {
    await page.goto(`${spa.base}/`);
    await assertHomepage(page);
    await page.goto(`${spa.base}/start-here`);
    await assertStartHere(page);
  });
});

test.describe('homepage and start-here with JavaScript', () => {
  test('hydrated homepage and start-here match the first-visit copy', async ({ page }) => {
    await page.goto(`${spa.base}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertHomepage(page);
    await page.goto(`${spa.base}/start-here`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertStartHere(page);
  });
});

for (const width of [320, 375, 390, 430]) {
  test.describe(`round 26 overflow at ${width}px`, () => {
    test.use({
      viewport: { width, height: 844 },
      userAgent: IPHONE_UA,
      isMobile: true,
      hasTouch: true
    });

    for (const route of ['/', '/start-here']) {
      test(`${route} has no horizontal overflow at ${width}px`, async ({ page }) => {
        await page.goto(spa.base + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(500);
        expect(await overflowProblems(page)).toEqual([]);
      });
    }
  });
}
