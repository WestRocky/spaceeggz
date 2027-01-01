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

const INTERMEDIATE_START = 'New here? Start at BEGINNER-01. The suggested order is Beginner, Foundations Primer, Builder, then these security rooms.';
const GLOSSARY_START = 'This is a reference page. New here? Start at BEGINNER-01.';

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

async function assertIntermediate(page) {
  const main = page.locator('main');
  await expect(main).toContainText(INTERMEDIATE_START);
  await expect(main.locator('a[href="/beginner/01"]', { hasText: 'BEGINNER-01' }).first()).toBeVisible();
  const text = await main.innerText();
  expect(text.indexOf(INTERMEDIATE_START)).toBeGreaterThan(-1);
  expect(text.indexOf(INTERMEDIATE_START)).toBeLessThan(text.indexOf('ROOM-00'));
}

async function assertStartHere(page) {
  const main = page.locator('main');
  const text = await main.innerText();
  expect(text.indexOf('Open BEGINNER-01')).toBeGreaterThan(-1);
  expect(text.indexOf('Open BEGINNER-01')).toBeLessThan(text.indexOf('Beginner needs only a browser'));
  expect(text.indexOf('A browser is enough')).toBeLessThan(text.indexOf('Python 3.12+'));
  expect(text.split('A browser is enough').length - 1).toBe(1);
  await expect(main).toContainText('Beginner needs only a browser');
  await expect(main).toContainText('Before Builder');
}

async function assertGlossary(page) {
  const main = page.locator('main');
  await expect(main).toContainText(GLOSSARY_START);
  await expect(main.locator('a[href="/beginner/01"]', { hasText: 'BEGINNER-01' }).first()).toBeVisible();
  const text = await main.innerText();
  expect(text.indexOf('Glossary')).toBeLessThan(text.indexOf(GLOSSARY_START));
}

test.describe('round 48 copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static /intermediate shows the suggested start order', async ({ page }) => {
    await page.goto(`${spa.base}/intermediate`);
    await assertIntermediate(page);
  });

  test('static /start-here puts the first step before the tools list', async ({ page }) => {
    await page.goto(`${spa.base}/start-here`);
    await assertStartHere(page);
  });

  test('static /glossary says it is a reference and points to BEGINNER-01', async ({ page }) => {
    await page.goto(`${spa.base}/glossary`);
    await assertGlossary(page);
  });
});

test('/intermediate with JavaScript keeps the suggested start order', async ({ page }) => {
  await page.goto(`${spa.base}/intermediate`, { waitUntil: 'networkidle' });
  await assertIntermediate(page);
});

test('/start-here with JavaScript puts the first step before the tools list', async ({ page }) => {
  await page.goto(`${spa.base}/start-here`, { waitUntil: 'networkidle' });
  await assertStartHere(page);
});

test('/glossary with JavaScript keeps the reference-page start pointer', async ({ page }) => {
  await page.goto(`${spa.base}/glossary`, { waitUntil: 'networkidle' });
  await assertGlossary(page);
});
