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
const BUILDER_SCOPE = 'Grading uses a deterministic practice model. Except the optional BUILDER-LIVE lab, nothing graded on SpaceEggz calls OpenAI, Anthropic, or any other live model. Optional local Ollama practice is unverified and is not graded.';
const CAPSTONE_SCOPE = 'The Capstone — verified build record proves that the 12 required tests passed in a public GitHub Actions run of the pinned capstone-build.yml workflow on your repository, including building and running the container in CI. It is not a deployed or hosted service, not proof of use with a live model, and not a certificate.';
const PORTFOLIO_SCOPE = 'A count such as 12/12 means those required tests passed in that run. It does not show that a live model was used or that a service is running.';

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

test.describe('round 37 copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('static pages show each scope sentence once', async ({ page }) => {
    await page.goto(`${spa.base}/builder/01`);
    let text = await mainText(page);
    expect(text.split(BUILDER_SCOPE).length - 1).toBe(1);
    await expect(page.locator('[data-builder01-grading-scope]')).toHaveCount(1);

    await page.goto(`${spa.base}/capstone`);
    text = await mainText(page);
    expect(text.split(CAPSTONE_SCOPE).length - 1).toBe(1);
    expect(text).toContain('Control Mapping Targets only — not a certification');
    expect(text).toContain('52856726955');
    await expect(page.locator('[data-capstone-verified-build-scope]')).toHaveCount(1);

    await page.goto(`${spa.base}/portfolio`);
    text = await mainText(page);
    expect(text.split(PORTFOLIO_SCOPE).length - 1).toBe(1);
    expect(text).toContain("Example: the site's own capstone proof run, not a learner.");
    expect(text).toContain('12/12 tests passed');
    await expect(page.locator('[data-portfolio-test-count-scope]')).toHaveCount(1);
  });
});

test('JS-on pages keep each scope sentence once', async ({ page }) => {
  await page.goto(`${spa.base}/builder/01`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-builder01-grading-scope]')).toHaveCount(1);
  let text = await mainText(page);
  expect(text.split(BUILDER_SCOPE).length - 1).toBe(1);

  await page.goto(`${spa.base}/capstone`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-capstone-ci-url]')).toHaveCount(1);
  await expect(page.locator('[data-capstone-verified-build-scope]')).toHaveCount(1);
  text = await mainText(page);
  expect(text.split(CAPSTONE_SCOPE).length - 1).toBe(1);
  expect(text).toContain('52856726955');

  await page.goto(`${spa.base}/portfolio`, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-portfolio-form]')).toHaveCount(1);
  await expect(page.locator('[data-portfolio-test-count-scope]')).toHaveCount(1);
  text = await mainText(page);
  expect(text.split(PORTFOLIO_SCOPE).length - 1).toBe(1);
  expect(text).toContain("Example: the site's own capstone proof run, not a learner.");
});

test.describe('round 37 copy at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const route of ['/builder/01', '/capstone', '/portfolio']) {
    test(`${route} has no horizontal overflow at 390px`, async ({ page }) => {
      await page.goto(`${spa.base}${route}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});
