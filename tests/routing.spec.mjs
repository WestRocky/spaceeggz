import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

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
  '.xml': 'application/xml; charset=utf-8',
  '.jsonl': 'application/jsonl; charset=utf-8',
  '.png': 'image/png'
};

function loadPlaybook() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(publicRoot, 'js/data/playbookData.js'), 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function solvedAllQuestions() {
  const data = loadPlaybook();
  const solvedQuestions = {};
  for (const room of data.rooms) {
    for (const task of room.tasks) {
      for (const question of task.questions) solvedQuestions[question.id] = true;
    }
  }
  return solvedQuestions;
}

function startSpaServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname.startsWith('/api/')) {
      if (pathname === '/api/auth/me') {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ user: null }));
        return;
      }
      if (pathname === '/api/github/status') {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ configured: false, signedIn: false, linked: false, repos: [] }));
        return;
      }
      if (pathname === '/api/grade' || pathname === '/api/grade/verify') {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, correct: false, explanation: 'Mock grader.', verifiedSolves: {}, receiptsAvailable: true }));
        return;
      }
      if (pathname.startsWith('/api/operator/')) {
        const handle = decodeURIComponent(pathname.slice('/api/operator/'.length));
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          operator: {
            operatorName: handle,
            githubHandle: handle,
            rank: 'Unverified',
            verifiedRooms: 0,
            totalRooms: 10,
            artifacts: [],
            capstone: {},
            evals: {},
            contact: { github: `https://github.com/${handle}` }
          }
        }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, user: null, configured: false }));
      return;
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidate = normalize(join(publicRoot, relative));
    if (!candidate.startsWith(publicRoot)) {
      res.writeHead(400);
      res.end('Bad request');
      return;
    }

    if (existsSync(candidate) && statSync(candidate).isFile()) {
      const body = readFileSync(candidate);
      res.writeHead(200, { 'content-type': types[extname(candidate)] || 'application/octet-stream' });
      res.end(body);
      return;
    }

    const directoryIndex = normalize(join(publicRoot, relative, 'index.html'));
    if (directoryIndex.startsWith(publicRoot) && existsSync(directoryIndex) && statSync(directoryIndex).isFile()) {
      const body = readFileSync(directoryIndex);
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(body);
      return;
    }

    if (pathname === '/command-hq' || pathname === '/command-hq/') {
      res.writeHead(302, { location: '/' });
      res.end();
      return;
    }

    if (/^\/operator\/[A-Za-z0-9._-]+$/.test(pathname)) {
      const html = readFileSync(join(publicRoot, 'index.html'));
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    const looksLikeFile = extname(pathname) !== '';
    if (looksLikeFile) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const notFound = readFileSync(join(publicRoot, '404.html'));
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end(notFound);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

async function attachDiagnostics(page) {
  const consoleErrors = [];
  const failedAssets = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('requestfailed', (req) => {
    failedAssets.push(`${req.failure()?.errorText || 'failed'} ${req.url()}`);
  });
  page.on('response', (res) => {
    const url = new URL(res.url());
    if (url.origin !== spa.base) return;
    if (res.status() >= 400) {
      failedAssets.push(`${res.status()} ${url.pathname}`);
    }
  });
  return { consoleErrors, failedAssets };
}

const DIRECT_ROUTES = [
  { path: '/', heading: /Free\. Learn to build AI agents, then attack what you built/i },
  { path: '/start-here', heading: /Start Here/i },
  { path: '/foundations', heading: /Engineering Foundations Primer/i },
  { path: '/capstone', heading: /Build a production agent project as you learn/i },
  { path: '/operator/reference', heading: /Example portfolio|Reference Showcase|SpaceEggz/i },
  { path: '/operator/WestRocky', heading: /WestRocky|Operator/i },
  { path: '/room/08', heading: /ROOM-08|Room 08|Sandbox/i },
  { path: '/learning-path', heading: /Learning Path/i },
  { path: '/beginner', heading: /Beginner Track/i },
  { path: '/beginner/01', heading: /What an AI Agent Is/i },
  { path: '/beginner/02', heading: /Tool Calling/i },
  { path: '/beginner/03', heading: /A Simple Multi-Step Agent/i },
  { path: '/builder', heading: /Builder Track/i },
  { path: '/builder/01', heading: /Multi-Tool Loop With State/i },
  { path: '/builder/02', heading: /Hybrid Retrieval With Citations/i },
  { path: '/builder/03', heading: /Evals That Fail Closed/i },
  { path: '/builder/04', heading: /Agent Memory/i },
  { path: '/builder/05', heading: /MCP Server/i },
  { path: '/builder/06', heading: /Multi-Agent Orchestration/i },
  { path: '/builder/07', heading: /Tracing/i },
  { path: '/builder/08', heading: /Deploy an Agent/i },
  { path: '/builder/live', heading: /Pinned Open Model/i },
  { path: '/intermediate', heading: /Intermediate Track/i },
  { path: '/mastery', heading: /Mastery Track/i },
  { path: '/field-manual', heading: /Field Manual/i },
  { path: '/privacy', heading: /Privacy Policy/i },
  { path: '/terms', heading: /Terms of Service/i },
  { path: '/contact', heading: /Contact/i },
  { path: '/about', heading: /About SpaceEggz/i },
  { path: '/faq', heading: /Frequently asked questions/i },
  { path: '/glossary', heading: /Glossary/i },
  { path: '/placement', heading: /Placement diagnostic/i },
  { path: '/room/00', heading: /Fail-Closed Triage/i },
  { path: '/room/00/pow', heading: /Fail-Closed Triage/i },
  { path: '/room/03', heading: /HITL Approval Gates|read-only preview|Sequential/i },
  { path: '/room/09/pow', heading: /Concurrency, Rate Limits/i }
];

test.describe('History API routing', () => {
  test('direct clean-route loads return 200 and render the expected view', async ({ page }) => {
    await page.addInitScript((solvedQuestions) => {
      localStorage.setItem('agentbox_2027_playbook_v1', JSON.stringify({ solvedQuestions }));
    }, solvedAllQuestions());

    for (const route of DIRECT_ROUTES) {
      const diagnostics = await attachDiagnostics(page);
      const response = await page.goto(spa.base + route.path, { waitUntil: 'networkidle' });
      expect(response?.status(), route.path).toBe(200);
      await expect(page.locator('#main-content')).toBeVisible();
      await expect(page.locator('#main-content')).toContainText(route.heading);
      expect(diagnostics.consoleErrors, `${route.path} console`).toEqual([]);
      expect(diagnostics.failedAssets, `${route.path} assets`).toEqual([]);
    }
  });

  test('JS-on beginner pages keep plain copy once and Task headings as h2', async ({ page }) => {
    const beginnerSentence = 'You do this lesson in your browser, and the site checks your answers. There is no GitHub step in this lesson.';
    for (const n of ['01', '02', '03']) {
      const response = await page.goto(spa.base + `/beginner/${n}`, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('#main-content')).toContainText(beginnerSentence);
      await expect(page.locator('#main-content h2', { hasText: /^Task 1:/ })).toHaveCount(1);
      await expect(page.locator('#main-content h2', { hasText: /^Task 2:/ })).toHaveCount(1);
      await expect(page.locator('#main-content h2', { hasText: /^Task 3:/ })).toHaveCount(1);
      const text = await page.locator('#main-content').innerText();
      expect(text.split(beginnerSentence).length - 1).toBe(1);
    }
    await page.goto(spa.base + '/beginner/03', { waitUntil: 'networkidle' });
    const mockSentence = 'The practice model is not a live AI. It always makes the same choice for the same step, and it needs no key.';
    await expect(page.locator('#main-content')).toContainText(mockSentence);
    const beginner03 = await page.locator('#main-content').innerText();
    expect(beginner03.split(mockSentence).length - 1).toBe(1);

    await page.goto(spa.base + '/placement', { waitUntil: 'networkidle' });
    const skipSentence = 'It is fine to skip a task you cannot read: leave its starter code in place. All six tasks are still graded, a skipped task counts as not passed, and the recommendation uses which tasks passed.';
    await expect(page.locator('#main-content')).toContainText(skipSentence);
    const placement = await page.locator('#main-content').innerText();
    expect(placement.split(skipSentence).length - 1).toBe(1);
  });

  test('JS-on security rooms gloss jargon once and use the plain Task 3 label', async ({ page }) => {
    const glosses = {
      '/room/01': [
        'NFKC (Unicode Normalization Form KC) is compatibility composition: it rewrites compatibility characters such as ligatures and fullwidth forms into a standard composed form. It does not map every look-alike letter; this room still flags confusable homoglyphs separately.',
        'bidi means bidirectional text controls, the Unicode formatting characters that can reorder how text is displayed.'
      ],
      '/room/03': ['HITL (human-in-the-loop) means a person must approve the action before it runs.'],
      '/room/07': [
        'Recall@3: the fraction of relevant chunks that appear in the top 3 results. If a query has one right chunk, that is whether the right chunk is in the top 3.',
        'MRR (mean reciprocal rank): how high the first right chunk ranks, averaged across queries.'
      ],
      '/room/08': [
        "NHI (non-human identity) is the agent's own workload identity and service credentials.",
        'seccomp is a Linux kernel filter that limits which system calls a process can make. This room applies that filter to the sandboxed container or microVM.',
        'IMDS is the cloud instance metadata service, which can hand out credentials if a workload can reach it.'
      ]
    };
    for (const [path, sentences] of Object.entries(glosses)) {
      const response = await page.goto(spa.base + path, { waitUntil: 'networkidle' });
      expect(response?.status(), path).toBe(200);
      const text = await page.locator('#main-content').innerText();
      for (const sentence of sentences) {
        expect(text.split(sentence).length - 1, `${path} ${sentence}`).toBe(1);
      }
    }
    for (const n of ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09']) {
      await page.goto(spa.base + `/room/${n}`, { waitUntil: 'networkidle' });
      await expect(page.locator('#main-content')).toContainText('Task 3: submit your GitHub Actions run URL');
      await expect(page.locator('#main-content')).toContainText('CI attestation gate');
      const text = await page.locator('#main-content').innerText();
      expect(text.split('Task 3: submit your GitHub Actions run URL').length - 1).toBe(1);
      expect(text).not.toContain('Task 3: CI-Gated Proof of Work');
    }
  });

  test('JS-on /portfolio and /capstone keep each new sentence once', async ({ page }) => {
    await page.goto(spa.base + '/portfolio', { waitUntil: 'networkidle' });
    const portfolioText = await page.locator('#main-content').innerText();
    const buildThenAttack = 'On SpaceEggz, the security rooms attack the pieces you built:';
    const learnerRecord = "This example is the site's own capstone proof run, not a learner, and it is not a certification.";
    expect(portfolioText.split(buildThenAttack).length - 1).toBe(1);
    expect(portfolioText.split(learnerRecord).length - 1).toBe(1);
    expect(portfolioText).toContain('ROOM-01 attacks the BUILDER-01 loop');
    expect(portfolioText).toContain('ROOM-04 attacks the BUILDER-06 triad');

    await page.goto(spa.base + '/capstone', { waitUntil: 'networkidle' });
    const capstoneText = await page.locator('#main-content').innerText();
    const capstoneRecordSentence = 'A verified run is the public record. It is not a certificate, and it is not a placement.';
    expect(capstoneText.split(capstoneRecordSentence).length - 1).toBe(1);
  });

  test('JS-on /foundations shows exactly one Continue to Builder button', async ({ page }) => {
    const response = await page.goto(spa.base + '/foundations', { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('#main-content')).toContainText(/Engineering Foundations Primer/i);
    const buttons = page.locator('#main-content a.btn.btn-primary[href="/builder"]');
    await expect(buttons).toHaveCount(1);
    await expect(buttons).toBeVisible();
    await expect(buttons).toHaveText('Continue to Builder →');
  });

  test('legacy hash URLs normalize to clean paths and bare anchors stay put', async ({ page }) => {
    const diagnostics = await attachDiagnostics(page);
    await page.goto(spa.base + '/#/capstone', { waitUntil: 'networkidle' });
    await expect.poll(() => new URL(page.url()).pathname).toBe('/capstone');
    expect(new URL(page.url()).hash).toBe('');
    await expect(page.locator('#main-content')).toContainText(/Build a production agent project as you learn/i);

    await page.goto(spa.base + '/start-here#faq', { waitUntil: 'networkidle' });
    expect(new URL(page.url()).pathname).toBe('/start-here');
    expect(new URL(page.url()).hash).toBe('#faq');
    expect(diagnostics.consoleErrors).toEqual([]);
  });

  test('internal navigation uses History API and back/forward restore views', async ({ page }) => {
    const diagnostics = await attachDiagnostics(page);
    await page.goto(spa.base + '/', { waitUntil: 'domcontentloaded' });
    await page.locator('a.hero-start-link').waitFor({ state: 'visible' });
    const startUrl = page.url();

    await page.locator('a.hero-start-link').click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/start-here');
    expect(page.url()).not.toBe(startUrl);
    await expect(page.locator('#main-content')).toContainText(/Start Here/i);

    await page.locator('#toggle-attackbox').click();
    await page.locator('#attackbox-drawer a[href="/foundations"]').click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/foundations');
    await expect(page.locator('#main-content')).toContainText(/Engineering Foundations Primer/i);

    await page.goBack();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/start-here');
    await expect(page.locator('#main-content')).toContainText(/Start Here/i);

    await page.goForward();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/foundations');
    await expect(page.locator('#main-content')).toContainText(/Engineering Foundations Primer/i);
    expect(diagnostics.consoleErrors).toEqual([]);
  });

  test('homepage chooser routes new, building, and production learners to the matching track', async ({ page }) => {
    const diagnostics = await attachDiagnostics(page);
    await page.goto(spa.base + '/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-homepage-chooser]')).toBeVisible();
    const homepageChoices = await page.locator('[data-homepage-choice]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-homepage-choice')));
    expect(homepageChoices).toEqual(['beginner', 'foundations', 'builder', 'intermediate', 'mastery']);

    await page.locator('[data-homepage-choice="beginner"]').click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/beginner');
    await expect(page.locator('#main-content')).toContainText(/What an AI Agent Is/i);

    await page.goto(spa.base + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-homepage-choice="builder"]').click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/builder');
    await expect(page.locator('#main-content')).toContainText(/Multi-Tool Loop With State/i);

    await page.goto(spa.base + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-homepage-choice="intermediate"]').click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/intermediate');
    await expect(page.locator('#main-content')).toContainText(/Fail-Closed Triage/i);

    await page.goto(spa.base + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-homepage-choice="mastery"]').click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/mastery');
    await expect(page.locator('#main-content')).toContainText(/Multi-Agent Taint Provenance/i);
    expect(diagnostics.consoleErrors).toEqual([]);
  });

  test('legacy hash beginner routes normalize to clean History API paths', async ({ page }) => {
    await page.goto(spa.base + '/#/beginner/02', { waitUntil: 'networkidle' });
    await expect.poll(() => new URL(page.url()).pathname).toBe('/beginner/02');
    expect(new URL(page.url()).hash).toBe('');
    await expect(page.locator('#main-content')).toContainText(/Tool Calling/i);
  });

  test('static manifests are served directly with non-HTML content types', async ({ request }) => {
    const llms = await request.get(spa.base + '/llms.txt');
    expect(llms.status()).toBe(200);
    expect(llms.headers()['content-type'] || '').toMatch(/text\/plain/);
    expect(await llms.text()).toContain('SpaceEggz');
    expect(await llms.text()).not.toContain('<!DOCTYPE html>');

    const sitemap = await request.get(spa.base + '/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()['content-type'] || '').toMatch(/application\/xml|text\/xml/);
    expect(await sitemap.text()).toContain('<urlset');
    expect(await sitemap.text()).not.toContain('<!DOCTYPE html>');
    expect(await sitemap.text()).toContain('https://spaceeggz.com/room/00');
    expect(await sitemap.text()).toContain('https://spaceeggz.com/field-manual');
    expect(await sitemap.text()).toContain('https://spaceeggz.com/privacy');
  });

  test('unknown routes return HTTP 404 and a dedicated not-found view', async ({ page, request }) => {
    const response = await request.get(spa.base + '/nonexistent-route-404-check');
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain('Page not found');

    await page.goto(spa.base + '/nonexistent-route-404-check', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-not-found]')).toBeVisible();
    await expect(page.locator('h1')).toContainText(/Page not found/i);
  });

  test('security room pages keep the defense walkthrough after hydration', async ({ page }) => {
    for (const n of ['00', '01', '05', '06', '09']) {
      await page.goto(spa.base + `/room/${n}`, { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText('How this defense works');
      await expect(page.locator(`[data-room-builder-link="room-${n}"]`)).toHaveCount(1);
    }
  });

  test('locked ROOM-01 stays a read-only preview and still shows the defense walkthrough', async ({ page }) => {
    await page.goto(spa.base + '/room/01', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-room-preview-banner="room-01"]')).toBeVisible();
    await expect(page.locator('main')).toContainText('ROOM-01 is locked');
    await expect(page.locator('main')).toContainText('How this defense works');
    await expect(page.locator('[data-room-builder-link="room-01"]')).toHaveCount(1);
    await expect(page.locator('main')).toContainText('READ-ONLY PREVIEW');
  });

  test('prerendered routes expose unique titles and canonicals before hydration', async ({ request }) => {
    const beginner = await request.get(spa.base + '/beginner/01');
    expect(beginner.status()).toBe(200);
    const beginnerHtml = await beginner.text();
    expect(beginnerHtml).toContain('<title>BEGINNER-01: What an AI Agent Is — SpaceEggz</title>');
    expect(beginnerHtml).toContain('rel="canonical" href="https://spaceeggz.com/beginner/01"');

    const pow = await request.get(spa.base + '/room/05/pow');
    expect(pow.status()).toBe(200);
    const powHtml = await pow.text();
    expect(powHtml).toContain('ROOM-05 Proof of Work');
    expect(powHtml).toContain('rel="canonical" href="https://spaceeggz.com/room/05/pow"');
  });
});
