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
  '.txt': 'text/plain; charset=utf-8'
};

const COOKIE_HEADING = 'Cookies';
const HOSTING_LINE = 'Cloudflare hosts and serves spaceeggz.com';
const SESSION_COOKIE = 'spaceeggz_session';
const OAUTH_COOKIE = 'spaceeggz_github_oauth';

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

async function mainText(page) {
  return page.locator('main').evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
}

async function assertPrivacyDisclosures(page) {
  await page.goto(`${spa.base}/privacy`);
  const text = await mainText(page);
  expect(text).toContain('Effective Date: December 31, 2026');
  expect(text.split(COOKIE_HEADING).length - 1).toBe(1);
  expect(text.split(HOSTING_LINE).length - 1).toBe(1);
  expect(text.split(SESSION_COOKIE).length - 1).toBe(1);
  expect(text.split(OAUTH_COOKIE).length - 1).toBe(1);
  expect(text).toContain('A signed-out visit sets no cookie');
  expect(text).toContain('localStorage');
  expect(text).toContain('not used for advertising or analytics');
  expect(text).toContain('/cdn-cgi/.../email-decode.min.js');
  expect(text).toContain('Network Error Logging (NEL)');
  expect(text).toContain('not advertising or behavioral analytics');
  await expect(page.locator('main h2', { hasText: /^Cookies$/ })).toHaveCount(1);
  await expect(page.locator('main a[href="https://www.cloudflare.com/privacypolicy/"]')).toHaveCount(1);

  await page.goto(`${spa.base}/terms`);
  const terms = await mainText(page);
  expect(terms).toContain('Effective Date: December 30, 2026');
  expect(terms).not.toContain('Effective Date: December 31, 2026');
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

test.describe('privacy disclosures without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static /privacy shows cookies and Cloudflare once', async ({ page }) => {
    await assertPrivacyDisclosures(page);
  });
});

test.describe('privacy disclosures with JavaScript', () => {
  test('hydrated /privacy shows cookies and Cloudflare once', async ({ page }) => {
    await page.goto(`${spa.base}/privacy`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertPrivacyDisclosures(page);
  });
});
