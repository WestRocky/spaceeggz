import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRoomPageCopy } from './helpers/load-room-page-copy.mjs';

const {
  roomScopeLine,
  roomBuildsOnLineFor,
  room02RugPullGloss,
  room05Status429Gloss,
  room05RetryAfterGloss,
  room05FrontierGloss
} = loadRoomPageCopy();

const publicRoot = fileURLToPath(new URL('../public', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const ROOM_IDS = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09'];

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

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

test.describe('room scope and Builds on without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const n of ROOM_IDS) {
    test(`static /room/${n} shows one scope line and one Builds on line`, async ({ page }) => {
      await page.goto(`${spa.base}/room/${n}`);
      await expect(page.locator(`[data-room-scope="room-${n}"]`)).toHaveCount(1);
      await expect(page.locator(`[data-room-builds-on="room-${n}"]`)).toHaveCount(1);
      await expect(page.locator(`[data-room-scope="room-${n}"]`)).toHaveText(roomScopeLine);
      await expect(page.locator(`[data-room-builds-on="room-${n}"]`)).toHaveText(roomBuildsOnLineFor(`room-${n}`));
    });
  }

  test('static /room/02 glosses rug-pull once', async ({ page }) => {
    await page.goto(`${spa.base}/room/02`);
    await expect(page.locator('[data-room-jargon-gloss="room-02"]')).toHaveCount(1);
    await expect(page.locator('[data-room-jargon-gloss="room-02"]')).toHaveText(room02RugPullGloss);
  });

  test('static /room/05 glosses 429, Retry-After, and frontier once', async ({ page }) => {
    await page.goto(`${spa.base}/room/05`);
    const gloss = page.locator('[data-room-jargon-gloss="room-05"]');
    await expect(gloss).toHaveCount(1);
    await expect(gloss).toContainText(room05Status429Gloss);
    await expect(gloss).toContainText(room05RetryAfterGloss);
    await expect(gloss).toContainText(room05FrontierGloss);
  });
});

for (const n of ROOM_IDS) {
  test(`/room/${n} with JavaScript still shows one scope line and one Builds on line`, async ({ page }) => {
    await page.goto(`${spa.base}/room/${n}`, { waitUntil: 'networkidle' });
    await expect(page.locator(`[data-room-scope="room-${n}"]`)).toHaveCount(1);
    await expect(page.locator(`[data-room-builds-on="room-${n}"]`)).toHaveCount(1);
    await expect(page.locator(`[data-room-scope="room-${n}"]`)).toHaveText(roomScopeLine);
    await expect(page.locator(`[data-room-builds-on="room-${n}"]`)).toHaveText(roomBuildsOnLineFor(`room-${n}`));
  });
}

test('/room/02 and /room/05 with JavaScript still show one gloss block', async ({ page }) => {
  await page.goto(`${spa.base}/room/02`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-02"]')).toHaveCount(1);
  await page.goto(`${spa.base}/room/05`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-05"]')).toHaveCount(1);
});

test.describe('room scope and Builds on at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const n of ['00', '02', '05', '09']) {
    test(`/room/${n} new lines have no horizontal overflow at 390px`, async ({ page }) => {
      await page.goto(`${spa.base}/room/${n}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      await expect(page.locator(`[data-room-scope="room-${n}"]`)).toHaveCount(1);
      await expect(page.locator(`[data-room-builds-on="room-${n}"]`)).toHaveCount(1);
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});
