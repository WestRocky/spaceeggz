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
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function startServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidate = normalize(join(publicRoot, relative));
    const directoryIndex = normalize(join(publicRoot, relative, 'index.html'));
    const file = existsSync(candidate) && statSync(candidate).isFile()
      ? candidate
      : (existsSync(directoryIndex) && statSync(directoryIndex).isFile() ? directoryIndex : null);
    if (!file || !file.startsWith(publicRoot)) {
      res.writeHead(404);
      res.end('missing');
      return;
    }
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

let spa;

test.beforeAll(async () => {
  spa = await startServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

test.use({ javaScriptEnabled: false });

test('static pages expose full public content without JavaScript', async ({ page }) => {
  await page.goto(`${spa.base}/start-here`);
  await expect(page.locator('main')).toContainText('BEGINNER-01');
  await expect(page.locator('main')).toContainText('Foundations Primer');
  await expect(page.locator('main')).not.toContainText('Open Start Here');

  await page.goto(`${spa.base}/learning-path`);
  await expect(page.locator('main')).toContainText('BEGINNER-01');
  await expect(page.locator('main')).toContainText('BUILDER-08');
  await expect(page.locator('main')).toContainText('ROOM-09');
  await expect(page.locator('main')).not.toContainText('Open Learning Path');

  await page.goto(`${spa.base}/foundations`);
  await expect(page.locator('main')).toContainText('P1');
  await expect(page.locator('main')).toContainText('P5');
  await expect(page.locator('main')).toContainText('Deliverable');
  await expect(page.locator('main a.btn.btn-primary[href="/builder"]')).toHaveCount(1);
  await expect(page.locator('main a.btn.btn-primary[href="/builder"]')).toBeVisible();
  await expect(page.locator('main a.btn.btn-primary[href="/builder"]')).toHaveText('Continue to Builder →');

  await page.goto(`${spa.base}/capstone`);
  await expect(page.locator('main')).toContainText('Capstone Charter');
  await expect(page.locator('main')).toContainText('Inbox & Support Triage Helper');
  await expect(page.locator('main')).toContainText('Tier 1');
  await expect(page.locator('main')).toContainText('Tier 2');
  await expect(page.locator('main')).toContainText('Extra files fail verification with a 422');
  await expect(page.locator('main')).toContainText('Prerequisite completion not checked (signed out).');

  for (const n of ['03', '04', '05', '06', '07', '08']) {
    await page.goto(`${spa.base}/builder/${n}`);
    await expect(page.locator('main')).toContainText('Extra files fail verification with a 422');
    await expect(page.locator('main')).toContainText('Put all implementation in the starter\'s existing implementation file(s).');
  }

  for (const n of ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09']) {
    await page.goto(`${spa.base}/room/${n}`);
    await expect(page.locator('main')).toContainText('How this defense works');
    await expect(page.locator(`[data-room-builder-link="room-${n}"]`)).toHaveCount(1);
    const mainText = await page.locator('main').innerText();
    expect(mainText.indexOf('How this defense works')).toBeGreaterThanOrEqual(0);
    expect(mainText.indexOf('How this defense works')).toBeLessThan(mainText.indexOf('Task 1:'));
  }

  const beginnerSentence = 'You do this lesson in your browser, and the site checks your answers. There is no GitHub step in this lesson.';
  for (const n of ['01', '02', '03']) {
    await page.goto(`${spa.base}/beginner/${n}`);
    await expect(page.locator('main')).toContainText(beginnerSentence);
    await expect(page.locator('main h2', { hasText: /^Task 1:/ })).toHaveCount(1);
    await expect(page.locator('main h2', { hasText: /^Task 2:/ })).toHaveCount(1);
    await expect(page.locator('main h2', { hasText: /^Task 3:/ })).toHaveCount(1);
    const html = await page.locator('main').innerHTML();
    expect(html.split(beginnerSentence).length - 1).toBe(1);
  }
  await page.goto(`${spa.base}/beginner/03`);
  await expect(page.locator('main')).toContainText('The practice model is not a live AI. It always makes the same choice for the same step, and it needs no key.');

  await page.goto(`${spa.base}/placement`);
  await expect(page.locator('main')).toContainText('It is fine to skip a task you cannot read: leave its starter code in place. All six tasks are still graded, a skipped task counts as not passed, and the recommendation uses which tasks passed.');
});
