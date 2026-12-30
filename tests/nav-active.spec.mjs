import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { navViewForPath } from '../public/js/data/rooms.config.js';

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

const NAV_ITEMS = [
  { view: 'dashboard', href: '/' },
  { view: 'rooms', href: '/learning-path' },
  { view: 'beginner', href: '/beginner' },
  { view: 'foundations', href: '/foundations' },
  { view: 'builder', href: '/builder' },
  { view: 'intermediate', href: '/intermediate' },
  { view: 'mastery', href: '/mastery' },
  { view: 'codex', href: '/field-manual' },
  { view: 'capstone', href: '/capstone' },
  { view: 'operator', href: '/operator/reference' }
];

const DIRECT_ROUTES = [
  '/',
  '/learning-path',
  '/beginner',
  '/beginner/01',
  '/beginner/02',
  '/beginner/03',
  '/foundations',
  '/builder',
  '/builder/01',
  '/builder/08',
  '/intermediate',
  '/mastery',
  '/room/00',
  '/room/04',
  '/field-manual',
  '/capstone',
  '/operator/reference',
  '/privacy',
  '/terms'
];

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
    if (candidate.startsWith(publicRoot) && existsSync(candidate) && statSync(candidate).isFile()) {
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
    if (/^\/operator\/[A-Za-z0-9._-]+$/.test(pathname)) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(readFileSync(join(publicRoot, 'index.html')));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(join(publicRoot, '404.html')));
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
  await new Promise((resolve) => spa.server.close(resolve));
});

async function activeNav(page) {
  return page.evaluate(() => [...document.querySelectorAll('.nav-btn')].map((btn) => ({
    view: btn.dataset.view,
    active: btn.classList.contains('active'),
    aria: btn.getAttribute('aria-current')
  })));
}

function assertActive(items, expectedView, label) {
  const active = items.filter((item) => item.active);
  const current = items.filter((item) => item.aria === 'page');
  if (!expectedView) {
    expect(active, `${label} should have no active nav item`).toEqual([]);
    expect(current, `${label} should have no aria-current nav item`).toEqual([]);
    return;
  }
  expect(active.map((item) => item.view), `${label} active views`).toEqual([expectedView]);
  expect(current.map((item) => item.view), `${label} aria-current views`).toEqual([expectedView]);
}

test('clicking each nav item leaves exactly one matching active item', async ({ page }) => {
  await page.goto(spa.base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  for (const item of NAV_ITEMS) {
    await page.locator(`.nav-btn[data-view="${item.view}"]`).click();
    await page.waitForTimeout(700);
    await expect(page).toHaveURL(new RegExp(`${item.href.replace('/', '\\/')}/?$`));
    assertActive(await activeNav(page), item.view, `click ${item.view}`);
  }
  await page.locator('.nav-btn[data-view="foundations"]').click();
  await page.waitForTimeout(600);
  await page.locator('.nav-btn[data-view="builder"]').click();
  await page.waitForTimeout(700);
  assertActive(await activeNav(page), 'builder', 'builder after foundations');
  await page.locator('.nav-btn[data-view="intermediate"]').click();
  await page.waitForTimeout(600);
  await page.locator('.nav-btn[data-view="builder"]').click();
  await page.waitForTimeout(700);
  assertActive(await activeNav(page), 'builder', 'builder after intermediate');
});

for (const route of DIRECT_ROUTES) {
  test(`direct load ${route} sets the matching nav item`, async ({ page }) => {
    await page.goto(spa.base + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    assertActive(await activeNav(page), navViewForPath(route), `direct ${route}`);
  });
}

test('mobile nav uses the same active item', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(spa.base + '/', { waitUntil: 'networkidle' });
  await page.locator('#nav-toggle').click();
  await page.locator('.nav-btn[data-view="builder"]').click();
  await page.waitForTimeout(800);
  assertActive(await activeNav(page), 'builder', 'mobile builder');
  await page.locator('#nav-toggle').click();
  await page.locator('.nav-btn[data-view="beginner"]').click();
  await page.waitForTimeout(800);
  assertActive(await activeNav(page), 'beginner', 'mobile beginner');
});
