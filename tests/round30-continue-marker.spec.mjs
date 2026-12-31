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

const STORAGE_KEY = 'agentbox_2027_playbook_v1';
const PROGRESS_SAVE = 'Guest progress stays in this browser. Sign in to save it to your account.';
const BUILDER_FINISH = 'BUILDER-01 and 02 finish in the browser. BUILDER-03 through 08 finish only after a verified GitHub Actions run.';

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

async function mainText(page) {
  return page.locator('main').evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
}

async function seedProgress(page, solvedQuestions) {
  await page.addInitScript(({ key, solved }) => {
    localStorage.setItem(key, JSON.stringify({ solvedQuestions: solved, verifiedSolves: {} }));
  }, { key: STORAGE_KEY, solved: solvedQuestions });
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

test.describe('learning path copy and marker without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static pages show new copy once and no Continue marker', async ({ page }) => {
    await page.goto(`${spa.base}/learning-path`);
    const pathText = await mainText(page);
    expect(pathText.split(PROGRESS_SAVE).length - 1).toBe(1);
    expect(pathText).not.toContain('Start: BEGINNER-01');
    expect(pathText).not.toContain('Continue: BEGINNER-');
    await expect(page.locator('[data-lp-continue-marker]')).toHaveCount(0);

    await page.goto(`${spa.base}/builder`);
    const builderText = await mainText(page);
    expect(builderText.split(BUILDER_FINISH).length - 1).toBe(1);
  });
});

test.describe('learning path Continue marker with JavaScript', () => {
  test('empty state shows Start: BEGINNER-01 and copy once', async ({ page }) => {
    await page.goto(`${spa.base}/learning-path`, { waitUntil: 'networkidle' });
    await expect(page.locator('[data-lp-continue-marker]')).toHaveText('Start: BEGINNER-01');
    await expect(page.locator('[data-lp-continue-marker] a')).toHaveAttribute('href', '/beginner/01');
    await expect(page.locator('[data-room-id="beginner-01"]')).toHaveClass(/is-continue-target/);
    const text = await mainText(page);
    expect(text.split(PROGRESS_SAVE).length - 1).toBe(1);
    expect(text.split('Start: BEGINNER-01').length - 1).toBe(1);
  });

  test('seeded local BEGINNER-01 completion shows Continue: BEGINNER-02', async ({ page }) => {
    await seedProgress(page, { 'b01-q1': true, 'b01-q2': true, 'b01-q3': true });
    await page.goto(`${spa.base}/learning-path`, { waitUntil: 'networkidle' });
    await expect(page.locator('[data-lp-continue-marker]')).toHaveText('Continue: BEGINNER-02');
    await expect(page.locator('[data-lp-continue-marker] a')).toHaveAttribute('href', '/beginner/02');
    await expect(page.locator('[data-room-id="beginner-02"]')).toHaveClass(/is-continue-target/);
    await expect(page.locator('[data-room-id="beginner-01"]')).not.toHaveClass(/is-continue-target/);
  });

  test('seeded BUILDER-03 practice without verified-run state does not count', async ({ page }) => {
    await seedProgress(page, {
      'b01-q1': true,
      'b01-q2': true,
      'b01-q3': true,
      'b02-q1': true,
      'b02-q2': true,
      'b02-q3': true,
      'b03-q1': true,
      'b03-q2': true,
      'b03-q3': true,
      'bld01-q1': true,
      'bld01-q2': true,
      'bld01-q3': true,
      'bld01-lab': true,
      'bld02-q1': true,
      'bld02-q2': true,
      'bld02-q3': true,
      'bld02-lab': true,
      'bld03-q1': true,
      'bld03-q2': true,
      'bld03-q3': true,
      'bld03-lab': true
    });
    await page.goto(`${spa.base}/learning-path`, { waitUntil: 'networkidle' });
    await expect(page.locator('[data-lp-continue-marker]')).toHaveText('Continue: BUILDER-03');
    await expect(page.locator('[data-lp-continue-marker] a')).toHaveAttribute('href', '/builder/03');
    await expect(page.locator('[data-room-id="builder-03"]')).toHaveClass(/is-continue-target/);
  });

  test('hydrated builder index shows the finish rule once', async ({ page }) => {
    await page.goto(`${spa.base}/builder`, { waitUntil: 'networkidle' });
    const text = await mainText(page);
    expect(text.split(BUILDER_FINISH).length - 1).toBe(1);
  });
});
