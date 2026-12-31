import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rooms } from '../public/js/data/rooms.config.js';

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
  '.xml': 'application/xml; charset=utf-8'
};

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function startSpaServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname.startsWith('/api/')) {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      if (pathname === '/api/auth/me') {
        res.end(JSON.stringify({ user: null }));
        return;
      }
      res.end(JSON.stringify({ ok: true, user: null, configured: false }));
      return;
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidate = normalize(join(publicRoot, relative));
    if (!candidate.startsWith(publicRoot)) {
      res.writeHead(400);
      res.end('Bad request');
      return;
    }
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
    if (/^\/(operator|u)\/[A-Za-z0-9._-]+$/.test(pathname) || pathname === '/command-hq') {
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

const ROUTES = [
  '/',
  '/privacy',
  '/terms',
  '/command-hq',
  '/u/reference',
  '/start-here',
  '/learning-path',
  '/foundations',
  '/capstone',
  '/field-manual',
  '/contact',
  '/operator/reference',
  ...rooms.map((room) => room.routes.room)
];

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

async function overflowProblems(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const problems = [];
    if (doc.scrollWidth > doc.clientWidth) {
      problems.push(`document scrollWidth ${doc.scrollWidth} > clientWidth ${doc.clientWidth}`);
    }
    const viewport = doc.clientWidth;
    const isScrollContainer = (el) => {
      const style = getComputedStyle(el);
      const overflowX = style.overflowX;
      return (overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1;
    };
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.right <= viewport + 1) continue;
      let node = el;
      let allowed = false;
      while (node && node !== document.body) {
        if (isScrollContainer(node)) {
          allowed = true;
          break;
        }
        node = node.parentElement;
      }
      if (allowed) continue;
      problems.push(`${el.tagName.toLowerCase()}.${String(el.className).trim().replace(/\s+/g, '.')} right ${Math.round(rect.right)} > ${viewport}`);
      if (problems.length > 12) break;
    }
    return problems;
  });
}

const WALKTHROUGH_ROUTES = ['/builder/04', '/builder/05', '/builder/06', '/builder/07', '/builder/08', '/capstone'];

test.describe('walkthrough diagram labels stay readable at 320px', () => {
  test.use({
    viewport: { width: 320, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const route of WALKTHROUGH_ROUTES) {
    test(`${route} diagram labels are at least 12px`, async ({ page }) => {
      await page.goto(spa.base + route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      const labels = page.locator('.lesson-walkthrough-label, .lesson-walkthrough-sublabel');
      await expect(labels.first()).toBeVisible();
      const sizes = await labels.evaluateAll((nodes) => nodes.map((node) => Number.parseFloat(getComputedStyle(node).fontSize)));
      expect(sizes.length).toBeGreaterThan(0);
      for (const size of sizes) {
        expect(size, `${route} label font size ${size}`).toBeGreaterThanOrEqual(12);
      }
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});

for (const width of [375, 390, 430]) {
  test.describe(`walkthrough pages have no horizontal overflow at ${width}px`, () => {
    test.use({
      viewport: { width, height: 844 },
      userAgent: IPHONE_UA,
      isMobile: true,
      hasTouch: true
    });

    for (const route of WALKTHROUGH_ROUTES) {
      test(`${route} walkthrough has no horizontal overflow at ${width}px`, async ({ page }) => {
        await page.goto(spa.base + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(700);
        const problems = await overflowProblems(page);
        expect(problems, problems.join('\n')).toEqual([]);
      });
    }
  });
}

const ROOM_WALKTHROUGH_ROUTES = ['/room/00', '/room/01', '/room/02', '/room/03', '/room/04', '/room/05', '/room/06', '/room/07', '/room/08', '/room/09'];

test.describe('room defense walkthrough labels stay readable at 320px', () => {
  test.use({
    viewport: { width: 320, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const route of ROOM_WALKTHROUGH_ROUTES) {
    test(`${route} defense walkthrough has no horizontal overflow at 320px`, async ({ page }) => {
      await page.goto(spa.base + route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      await expect(page.locator('main')).toContainText('How this defense works');
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});

for (const width of [320, 375, 390, 430]) {
  test.describe(`mobile overflow at ${width}px`, () => {
    test.use({
      viewport: { width, height: 844 },
      userAgent: IPHONE_UA,
      isMobile: true,
      hasTouch: true
    });

    for (const route of ROUTES) {
      test(`${route} has no horizontal overflow`, async ({ page }) => {
        await page.goto(spa.base + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(700);
        const problems = await overflowProblems(page);
        expect(problems, problems.join('\n')).toEqual([]);
      });
    }
  });
}
