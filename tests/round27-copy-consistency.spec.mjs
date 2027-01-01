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
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const ABOUT_SENTENCES = [
  'Beginner and BUILDER-01 and BUILDER-02 run in the browser.',
  'Foundations is a local walkthrough.',
  'BUILDER-03 through BUILDER-08 run in your own public repo with CI.'
];
const FAQ_DIRECT = 'No. BEGINNER-01 through BEGINNER-03 are checked in your browser, with no GitHub step.';
const FAQ_LEAD = 'BUILDER-03 through BUILDER-08 need a verified GitHub Actions run. Optional BUILDER-LIVE also needs a verified GitHub Actions run and is not required to finish Builder. The rest of Beginner and Builder do not.';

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

async function headingSkips(page) {
  return page.evaluate(() => {
    const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((el) => Number(el.tagName.slice(1)));
    const skips = [];
    let previous = 0;
    for (const level of levels) {
      if (previous && level > previous + 1) skips.push(`${previous}->${level}`);
      previous = level;
    }
    return { levels, skips };
  });
}

async function mainText(page) {
  return page.locator('main').evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

async function assertAboutAndFaq(page) {
  await page.goto(`${spa.base}/about`);
  const about = await mainText(page);
  for (const sentence of ABOUT_SENTENCES) {
    expect(about.split(sentence).length - 1, sentence).toBe(1);
  }
  expect(about).not.toContain('Foundations and Builder in your own public repo with CI.');
  await page.goto(`${spa.base}/faq`);
  const faq = await mainText(page);
  expect(faq.split(FAQ_DIRECT).length - 1).toBe(1);
  expect(faq.indexOf(FAQ_DIRECT)).toBeGreaterThanOrEqual(0);
  expect(faq.indexOf(FAQ_DIRECT)).toBeLessThan(faq.indexOf(FAQ_LEAD));
  expect(faq.split(FAQ_LEAD).length - 1).toBe(1);
  expect(faq.indexOf(FAQ_LEAD)).toBeGreaterThanOrEqual(0);
}

test.describe('about and FAQ without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static about and FAQ show the corrected sentences once', async ({ page }) => {
    await assertAboutAndFaq(page);
    await page.goto(`${spa.base}/`);
    const headings = await headingSkips(page);
    expect(headings.levels[0]).toBe(1);
    expect(headings.skips).toEqual([]);
  });
});

test.describe('about, FAQ, and homepage with JavaScript', () => {
  test('hydrated about, FAQ, and homepage heading order stay consistent', async ({ page }) => {
    await page.goto(`${spa.base}/about`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await assertAboutAndFaq(page);
    await page.goto(`${spa.base}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await expect(page.locator('main h1')).toHaveText('Free. Learn to build AI agents, then attack what you built.');
    await expect(page.getByRole('heading', { name: 'Multi-tier expansion' })).toBeVisible();
    const headings = await headingSkips(page);
    expect(headings.levels[0]).toBe(1);
    expect(headings.skips).toEqual([]);
    expect(headings.levels.includes(2)).toBe(true);
  });
});

for (const width of [320, 375, 390, 430]) {
  test.describe(`round 27 overflow at ${width}px`, () => {
    test.use({
      viewport: { width, height: 844 },
      userAgent: IPHONE_UA,
      isMobile: true,
      hasTouch: true
    });

    for (const route of ['/', '/about', '/faq']) {
      test(`${route} has no horizontal overflow at ${width}px`, async ({ page }) => {
        await page.goto(spa.base + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(500);
        expect(await overflowProblems(page)).toEqual([]);
      });
    }
  });
}
