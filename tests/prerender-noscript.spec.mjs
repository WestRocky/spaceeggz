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
  const capstoneRecordSentence = 'A verified run is the public record. It is not a certificate, and it is not a placement.';
  const capstoneText = await page.locator('main').innerText();
  expect(capstoneText.split(capstoneRecordSentence).length - 1).toBe(1);

  await page.goto(`${spa.base}/portfolio`);
  await expect(page.locator('main')).toContainText("Example: the site's own capstone proof run, not a learner.");
  const portfolioText = await page.locator('main').innerText();
  const buildThenAttack = 'On SpaceEggz, the security rooms attack the pieces you built:';
  const learnerRecord = "This example is the site's own capstone proof run, not a learner, and it is not a certification.";
  expect(portfolioText.split(buildThenAttack).length - 1).toBe(1);
  expect(portfolioText.split(learnerRecord).length - 1).toBe(1);
  expect(portfolioText).toContain('ROOM-01 attacks the BUILDER-01 loop');
  expect(portfolioText).toContain('ROOM-04 attacks the BUILDER-06 triad');
  expect(portfolioText).toContain('ROOM-00 and ROOM-03 have no Builder lesson');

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

  const glosses = {
    '01': [
      'NFKC (Unicode Normalization Form KC) is compatibility composition: it rewrites compatibility characters such as ligatures and fullwidth forms into a standard composed form. It does not map every look-alike letter; this room still flags confusable homoglyphs separately.',
      'bidi means bidirectional text controls, the Unicode formatting characters that can reorder how text is displayed.'
    ],
    '03': ['HITL (human-in-the-loop) means a person must approve the action before it runs.'],
    '07': [
      'Recall@3: the fraction of relevant chunks that appear in the top 3 results. If a query has one right chunk, that is whether the right chunk is in the top 3.',
      'MRR (mean reciprocal rank): how high the first right chunk ranks, averaged across queries.'
    ],
    '08': [
      "NHI (non-human identity) is the agent's own workload identity and service credentials.",
      'seccomp is a Linux kernel filter that limits which system calls a process can make. This room applies that filter to the sandboxed container or microVM.',
      'IMDS is the cloud instance metadata service, which can hand out credentials if a workload can reach it.'
    ]
  };
  for (const [n, sentences] of Object.entries(glosses)) {
    await page.goto(`${spa.base}/room/${n}`);
    const text = await page.locator('main').innerText();
    for (const sentence of sentences) {
      expect(text.split(sentence).length - 1, `/room/${n} ${sentence}`).toBe(1);
    }
  }
  for (const n of ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09']) {
    await page.goto(`${spa.base}/room/${n}`);
    await expect(page.locator('main')).toContainText('Task 3: submit your GitHub Actions run URL');
    await expect(page.locator('main')).toContainText('CI attestation gate');
    const text = await page.locator('main').innerText();
    expect(text.split('Task 3: submit your GitHub Actions run URL').length - 1).toBe(1);
    expect(text).not.toContain('Task 3: CI-Gated Proof of Work');
  }
});
