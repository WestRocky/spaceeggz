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
const SETUP_HEADING = 'Set up your repo';
const EXAMPLE_SENTENCE = 'No public example run is published yet';
const RUN_URL_FORM = 'https://github.com/<owner>/<repo>/actions/runs/<run_id>';

const LABS = [
  {
    n: '03',
    folder: 'templates/builder-03-evals',
    command: 'python -m pytest -v tests/test_agent_evals.py',
    impl: 'agent.py'
  },
  {
    n: '04',
    folder: 'templates/builder-04-memory',
    command: 'python -m pytest -v tests/test_memory.py',
    impl: 'memory.py'
  },
  {
    n: '05',
    folder: 'templates/builder-05-mcp-server',
    command: 'node --test tests/server.test.mjs',
    impl: 'server.mjs',
    workflow: 'builder-05-mcp.yml'
  },
  {
    n: '06',
    folder: 'templates/builder-06-orchestration',
    command: 'python -m pytest -v tests/test_orchestration.py',
    impl: 'triad.py'
  },
  {
    n: '07',
    folder: 'templates/builder-07-tracing',
    command: 'python -m pytest -v tests/test_tracing.py',
    impl: 'tracing.py'
  },
  {
    n: '08',
    folder: 'templates/builder-08-deploy',
    command: 'docker build -t spaceeggz-builder-08 .',
    impl: 'server.mjs'
  }
];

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

test.describe('BUILDER setup steps without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const lab of LABS) {
    test(`static BUILDER-${lab.n} shows one setup block and one unpublished-example sentence`, async ({ page }) => {
      await page.goto(`${spa.base}/builder/${lab.n}`);
      const text = await mainText(page);
      expect(text.split(SETUP_HEADING).length - 1).toBe(1);
      expect(text.split(EXAMPLE_SENTENCE).length - 1).toBe(1);
      expect(text).toContain(lab.folder);
      expect(text).toContain(lab.command);
      expect(text).toContain(lab.impl);
      expect(text).toContain(RUN_URL_FORM);
      expect(text).toContain('Create a new public GitHub repository');
      expect(text).not.toContain('Use this template');
      expect(text).not.toContain('uv run pytest');
      await expect(page.locator(`[data-builder-${lab.n}-setup]`)).toHaveCount(1);
    });
  }
});

for (const lab of LABS) {
  test(`BUILDER-${lab.n} with JavaScript still shows one setup block and one unpublished-example sentence`, async ({ page }) => {
    await page.goto(`${spa.base}/builder/${lab.n}`, { waitUntil: 'networkidle' });
    await expect(page.locator(`[data-builder-${lab.n}-setup]`)).toHaveCount(1);
    await expect(page.locator('main h2', { hasText: SETUP_HEADING })).toHaveCount(1);
    const text = await mainText(page);
    expect(text.split(SETUP_HEADING).length - 1).toBe(1);
    expect(text.split(EXAMPLE_SENTENCE).length - 1).toBe(1);
    expect(text).toContain(lab.command);
    expect(text).toContain(RUN_URL_FORM);
    await expect(page.locator('[data-builder-ci-url]')).toHaveCount(1);
  });
}

test.describe('BUILDER setup at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true
  });

  for (const lab of LABS.filter((item) => item.n !== '03')) {
    test(`BUILDER-${lab.n} setup steps have no horizontal overflow at 390px`, async ({ page }) => {
      await page.goto(`${spa.base}/builder/${lab.n}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(700);
      await expect(page.locator(`[data-builder-${lab.n}-setup]`)).toHaveCount(1);
      const problems = await overflowProblems(page);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});
