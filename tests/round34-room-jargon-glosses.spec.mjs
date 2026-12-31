import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  room03HitlGloss,
  room08NhiGloss
} from '../public/js/data/rooms.config.js';
import { loadRoomPageCopy } from './helpers/load-room-page-copy.mjs';

const {
  room00JsonlGloss,
  room02RugPullGloss,
  room03HmacGloss,
  room03Ed25519Gloss,
  room03NonceGloss,
  room03TtlGloss,
  room04ConfusedDeputyGloss,
  room05Status429Gloss,
  room06OpenTelemetryGloss,
  room06ScrubGloss,
  room07AclGloss,
  room09IdempotencyKeyGloss,
  room09JitteredBackoffGloss,
  room09CircuitBreakerGloss,
  room09DeadLetterQueueGloss,
  roomCombinedJargonGlossFor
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

function expectedGloss(roomId) {
  return roomCombinedJargonGlossFor(roomId);
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

test.describe('room jargon glosses without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const n of ROOM_IDS) {
    test(`static /room/${n} shows one gloss block`, async ({ page }) => {
      await page.goto(`${spa.base}/room/${n}`);
      const gloss = page.locator(`[data-room-jargon-gloss="room-${n}"]`);
      await expect(gloss).toHaveCount(1);
      await expect(gloss).toHaveText(expectedGloss(`room-${n}`));
    });
  }

  test('static /room/03 glosses HMAC, Ed25519, nonce, and TTL once', async ({ page }) => {
    await page.goto(`${spa.base}/room/03`);
    const gloss = page.locator('[data-room-jargon-gloss="room-03"]');
    await expect(gloss).toHaveCount(1);
    await expect(gloss).toContainText(room03HitlGloss);
    await expect(gloss).toContainText(room03HmacGloss);
    await expect(gloss).toContainText(room03Ed25519Gloss);
    await expect(gloss).toContainText(room03NonceGloss);
    await expect(gloss).toContainText(room03TtlGloss);
  });
});

for (const n of ROOM_IDS) {
  test(`/room/${n} with JavaScript still shows one gloss block`, async ({ page }) => {
    await page.goto(`${spa.base}/room/${n}`, { waitUntil: 'networkidle' });
    const gloss = page.locator(`[data-room-jargon-gloss="room-${n}"]`);
    await expect(gloss).toHaveCount(1);
    await expect(gloss).toHaveText(expectedGloss(`room-${n}`));
  });
}

test('/room/02 and /room/05 with JavaScript keep the round 33 glosses', async ({ page }) => {
  await page.goto(`${spa.base}/room/02`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-02"]')).toHaveText(room02RugPullGloss);
  await page.goto(`${spa.base}/room/05`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-05"]')).toContainText(room05Status429Gloss);
});

test.describe('room jargon glosses at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const n of ['00', '03', '04', '06', '07', '08', '09']) {
    test(`/room/${n} gloss has no horizontal overflow at 390px`, async ({ page }) => {
      await page.goto(`${spa.base}/room/${n}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      await expect(page.locator(`[data-room-jargon-gloss="room-${n}"]`)).toHaveCount(1);
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});

test('JS-on pages still show the requested room terms', async ({ page }) => {
  await page.goto(`${spa.base}/room/00`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-00"]')).toHaveText(room00JsonlGloss);
  await page.goto(`${spa.base}/room/04`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-04"]')).toHaveText(room04ConfusedDeputyGloss);
  await page.goto(`${spa.base}/room/06`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-06"]')).toContainText(room06OpenTelemetryGloss);
  await expect(page.locator('[data-room-jargon-gloss="room-06"]')).toContainText(room06ScrubGloss);
  await page.goto(`${spa.base}/room/07`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-07"]')).toContainText(room07AclGloss);
  await page.goto(`${spa.base}/room/08`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-room-jargon-gloss="room-08"]')).toContainText(room08NhiGloss);
  await page.goto(`${spa.base}/room/09`, { waitUntil: 'networkidle' });
  const room09 = page.locator('[data-room-jargon-gloss="room-09"]');
  await expect(room09).toContainText(room09IdempotencyKeyGloss);
  await expect(room09).toContainText(room09JitteredBackoffGloss);
  await expect(room09).toContainText(room09CircuitBreakerGloss);
  await expect(room09).toContainText(room09DeadLetterQueueGloss);
});
