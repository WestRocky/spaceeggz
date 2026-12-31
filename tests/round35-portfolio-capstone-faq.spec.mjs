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
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const HOWTO_HEADING = 'Turn on your public profile';
const SETUP_HEADING = 'Set up your repo';
const FAQ_QUESTION = 'What does a public profile show?';
const SHARE_SENTENCE = 'When you share it, describe it as a verified completion record, not a certificate or certification.';
const RUN_URL_FORM = 'https://github.com/<owner>/<repo>/actions/runs/<run_id>';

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

test.describe('round 35 copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static /portfolio shows one public-profile how-to', async ({ page }) => {
    await page.goto(`${spa.base}/portfolio`);
    const text = await mainText(page);
    expect(text.split(HOWTO_HEADING).length - 1).toBe(1);
    expect(text.split(SHARE_SENTENCE).length - 1).toBe(1);
    expect(text).toContain('Publish my public profile');
    expect(text).toContain('Save portfolio settings');
    expect(text).toContain('/u/<handle>');
    expect(text).toContain('shows no email');
    await expect(page.locator('[data-portfolio-public-profile-howto]')).toHaveCount(1);
  });

  test('static /capstone shows one Set up your repo block', async ({ page }) => {
    await page.goto(`${spa.base}/capstone`);
    const text = await mainText(page);
    expect(text.split(SETUP_HEADING).length - 1).toBe(1);
    expect(text).toContain('templates/capstone');
    expect(text).toContain('.github/workflows/capstone-build.yml');
    expect(text).toContain('python -m pytest -v tests/test_capstone.py');
    expect(text).toContain('docker build -t spaceeggz-capstone .');
    expect(text).toContain(RUN_URL_FORM);
    expect(text).toContain('Docker is required for the GitHub Actions job');
    expect(text).not.toContain('Use this template');
    await expect(page.locator('[data-capstone-setup]')).toHaveCount(1);
  });

  test('static /faq shows one public-profile answer', async ({ page }) => {
    await page.goto(`${spa.base}/faq`);
    const text = await mainText(page);
    expect(text.split(FAQ_QUESTION).length - 1).toBe(1);
    expect(text).toContain('/u/<handle>');
    expect(text).toContain('not a certificate, not a certification, and not a placement');
  });
});

test('JS-on /portfolio, /capstone, and /faq keep each addition once', async ({ page }) => {
  await page.goto(`${spa.base}/portfolio`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-portfolio-public-profile-howto]')).toHaveCount(1);
  await expect(page.locator('main h2', { hasText: HOWTO_HEADING })).toHaveCount(1);
  let text = await mainText(page);
  expect(text.split(HOWTO_HEADING).length - 1).toBe(1);
  expect(text.split(SHARE_SENTENCE).length - 1).toBe(1);
  expect(text).toContain('Publish my public profile');
  await expect(page.locator('[data-portfolio-form]')).toHaveCount(1);

  await page.goto(`${spa.base}/capstone`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-capstone-setup]')).toHaveCount(1);
  await expect(page.locator('main h2', { hasText: SETUP_HEADING })).toHaveCount(1);
  text = await mainText(page);
  expect(text.split(SETUP_HEADING).length - 1).toBe(1);
  expect(text).toContain('python -m pytest -v tests/test_capstone.py');
  expect(text).toContain(RUN_URL_FORM);
  await expect(page.locator('[data-capstone-ci-url]')).toHaveCount(1);

  await page.goto(`${spa.base}/faq`, { waitUntil: 'networkidle' });
  text = await mainText(page);
  expect(text.split(FAQ_QUESTION).length - 1).toBe(1);
  await page.getByRole('button', { name: FAQ_QUESTION }).click();
  await expect(page.locator('.faq-panel', { hasText: '/u/<handle>' })).toHaveCount(1);
  text = await mainText(page);
  expect(text).toContain('not a certificate, not a certification, and not a placement');
});

test.describe('round 35 copy at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const route of ['/portfolio', '/capstone', '/faq']) {
    test(`${route} has no horizontal overflow at 390px`, async ({ page }) => {
      await page.goto(`${spa.base}${route}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});
