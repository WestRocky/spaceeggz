import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homepageValueLine } from '../public/js/data/rooms.config.js';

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
const HERO_H1 = 'Free. Learn to build AI agents, then attack what you built.';
const OLD_H1 = 'Learn to build AI agents, then attack them.';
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

async function assertHomepageHero(page) {
  const main = page.locator('main');
  await expect(main.locator('h1')).toHaveText(HERO_H1);
  const text = await main.innerText();
  expect(text.split(HERO_H1).length - 1).toBe(1);
  expect(text.includes(OLD_H1)).toBe(false);
  expect(text.split(homepageValueLine).length - 1).toBe(1);
  expect(text.includes('Start with BEGINNER-01.')).toBe(true);
  await expect(page.locator('main a.btn-primary')).toHaveAttribute('href', /\/beginner\/01/);
  await expect(page.locator('#primary-nav a[data-view="codex"]')).toContainText('Manual');
  await expect(page.locator('#primary-nav a[data-view="codex"]')).toHaveAttribute('aria-label', 'Manual');
  await expect(page.locator('#primary-nav a[data-view="dashboard"]')).toContainText('Home');
  await expect(page.locator('#primary-nav a[data-view="dashboard"]')).toHaveAttribute('aria-label', 'Home');
  await expect(page.locator('.brand-sub')).toHaveText('SpaceEggz');
}

test.describe('homepage hero and nav without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static homepage keeps one hero line, the start CTA, and the renamed nav', async ({ page }) => {
    await page.goto(`${spa.base}/`);
    await assertHomepageHero(page);
  });
});

test.describe('homepage hero and nav with JavaScript', () => {
  test('hydrated homepage keeps one hero line, the start CTA, and the renamed nav', async ({ page }) => {
    await page.goto(`${spa.base}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertHomepageHero(page);
  });
});

test('desktop homepage nav shows Home and Manual without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${spa.base}/`, { waitUntil: 'networkidle' });
  await expect(page.locator('#primary-nav a[data-view="dashboard"]')).toBeVisible();
  await expect(page.locator('#primary-nav a[data-view="dashboard"]')).toContainText('Home');
  await expect(page.locator('#primary-nav a[data-view="codex"]')).toBeVisible();
  await expect(page.locator('#primary-nav a[data-view="codex"]')).toContainText('Manual');
  expect(await overflowProblems(page)).toEqual([]);
});

test.describe('round 49 nav at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  test('opened mobile nav shows Home and Manual without overflow', async ({ page }) => {
    await page.goto(`${spa.base}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    expect(await overflowProblems(page)).toEqual([]);
    await page.locator('#nav-toggle').click();
    const home = page.locator('#primary-nav a[data-view="dashboard"]');
    const manual = page.locator('#primary-nav a[data-view="codex"]');
    await expect(home).toBeVisible();
    await expect(home).toContainText('Home');
    await expect(manual).toBeVisible();
    await expect(manual).toContainText('Manual');
    expect(await overflowProblems(page)).toEqual([]);
    const box = await manual.boundingBox();
    expect(box).toBeTruthy();
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });
});
