import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

const PAGES = ['/', '/start-here', '/beginner/01', '/learning-path', '/builder/03', '/builder/live', '/room/01', '/room/09'];
const WIDTHS = [1280, 390];

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on('error', reject);
  });
}

async function waitForReady(base, child) {
  const start = Date.now();
  while (Date.now() - start < 45000) {
    if (child.exitCode !== null) throw new Error('wrangler exited early');
    try {
      const res = await fetch(base + '/');
      if (res.status) return;
    } catch (_) {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('wrangler pages dev did not become ready');
}

async function waitForPageReady(page, path) {
  await page.waitForLoadState('networkidle');
  if (path === '/beginner/01') {
    await page.locator('#beginner-code-beginner-agent-loop').waitFor({ timeout: 20000 });
  } else if (path === '/builder/03') {
    await page.locator('[data-builder-hands-on], #builder-code-builder-evals').first().waitFor({ timeout: 20000 });
  } else if (path === '/builder/live') {
    await page.locator('[data-builder-live-setup], main h1').first().waitFor({ timeout: 20000 });
  } else if (path === '/room/01') {
    await page.locator('a[aria-label^="Previous room"]').waitFor({ timeout: 20000 });
  } else if (path === '/room/09') {
    await page.locator('[data-09-select]').first().waitFor({ timeout: 20000 });
  } else {
    await page.locator('main h1').first().waitFor({ timeout: 20000 });
  }
}

async function seriousCritical(page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
}

let child;
let base;

test.beforeAll(async () => {
  const migrate = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'migrations', 'apply', 'spaceeggz-agentbox-db', '--local'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await new Promise((resolve, reject) => {
    migrate.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('migrate failed'))));
    migrate.on('error', reject);
  });
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'pages', 'dev', 'public',
      '--port', String(port),
      '--ip', '127.0.0.1',
      '--binding', 'AI=local',
      '--binding', 'GRADE_RECEIPT_SECRET=ci-lab-grade-secret'
    ],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await waitForReady(base, child);
});

test.afterAll(async () => {
  if (child && child.exitCode === null) child.kill('SIGTERM');
});

for (const width of WIDTHS) {
  test.describe(`axe serious/critical at ${width}px`, () => {
    test.use({
      viewport: { width, height: width === 390 ? 844 : 800 },
      javaScriptEnabled: true
    });

    for (const path of PAGES) {
      test(`${path} has no serious or critical axe violations`, async ({ page }) => {
        await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
        await waitForPageReady(page, path);
        const violations = await seriousCritical(page);
        expect(violations, JSON.stringify(violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => n.target)
        })), null, 2)).toEqual([]);
      });
    }

    if (width === 390) {
      for (const path of PAGES) {
        test(`${path} has no horizontal overflow at 390px`, async ({ page }) => {
          await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
          await waitForPageReady(page, path);
          const overflow = await page.evaluate(() => {
            const doc = document.documentElement;
            return {
              delta: doc.scrollWidth - doc.clientWidth,
              overflowingPres: [...document.querySelectorAll('pre')].filter((pre) => {
                const style = getComputedStyle(pre);
                const contained = style.overflowX === 'auto' || style.overflowX === 'scroll' || style.whiteSpace === 'pre-wrap' || style.whiteSpace === 'break-spaces';
                return pre.scrollWidth > pre.clientWidth + 1 && !contained && style.overflowX !== 'hidden';
              }).length
            };
          });
          expect(overflow.delta).toBeLessThanOrEqual(1);
          expect(overflow.overflowingPres).toBe(0);
        });
      }
    }
  });
}

test.describe('BEGINNER-01 guest grading accessibility', () => {
  test.use({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: true });

  test('answer field is labeled and grading results use a polite live region', async ({ page }) => {
    await page.goto(base + '/beginner/01', { waitUntil: 'networkidle', timeout: 60000 });
    await waitForPageReady(page, '/beginner/01');

    const answer = page.getByLabel('Starter (edit, then submit for server grading)');
    await expect(answer).toBeVisible();
    await expect(page.locator('#beginner-code-beginner-agent-loop')).toHaveAttribute('id', 'beginner-code-beginner-agent-loop');

    const group = page.locator('[aria-labelledby="prompt-b01-q1"]');
    await expect(group).toBeVisible();

    // Existing guest-grading tests use selectedIndex 0 as a wrong MCQ and 2 as the matching choice.
    await page.locator('[data-mcq-qid="b01-q1"][data-mcq-idx="0"]').click();
    const mcqStatus = page.locator('[data-mcq-result="b01-q1"]');
    await expect(mcqStatus).toHaveAttribute('role', 'status');
    await expect(mcqStatus).toHaveAttribute('aria-live', 'polite');
    await expect(mcqStatus).not.toHaveText('');
    const wrongMcq = (await mcqStatus.textContent()) || '';

    await page.locator('[data-mcq-qid="b01-q1"][data-mcq-idx="2"]').click();
    await expect(mcqStatus).not.toHaveText(wrongMcq);
    await expect(page.locator('[data-mcq-result="b01-q1"]')).toHaveCount(1);

    await answer.fill('function classifyTrace(trace) { return "chat"; }');
    await page.locator('[data-beginner-run="beginner-agent-loop"]').click();
    const labStatus = page.locator('[data-beginner-self-check]');
    await expect(labStatus).toBeVisible();
    await expect(labStatus).toHaveAttribute('role', 'status');
    await expect(labStatus).toHaveAttribute('aria-live', 'polite');
    const wrongText = (await labStatus.textContent()) || '';
    expect(wrongText.length).toBeGreaterThan(0);

    await page.getByLabel('Starter (edit, then submit for server grading)').fill(LAB_SOLUTIONS['b01-lab']);
    await page.locator('[data-beginner-run="beginner-agent-loop"]').click();
    await expect(page.locator('[data-beginner-self-check]')).toBeVisible();
    await expect(page.locator('[data-beginner-self-check]')).not.toHaveText(wrongText);
    await expect(page.locator('[data-beginner-self-check]')).toHaveAttribute('role', 'status');
    await expect(page.locator('[data-beginner-self-check]')).toHaveAttribute('aria-live', 'polite');
    const rightText = (await page.locator('[data-beginner-self-check]').textContent()) || '';
    expect(rightText.length).toBeGreaterThan(0);
  });

  test('auth modal traps focus, closes on Escape, and restores focus', async ({ page }) => {
    await page.goto(base + '/beginner/01', { waitUntil: 'networkidle', timeout: 60000 });
    await waitForPageReady(page, '/beginner/01');
    await page.locator('#account-signin-btn').click();
    await expect(page.locator('#auth-modal')).toBeVisible();
    await expect(page.locator('#auth-email')).toBeFocused();

    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      const inModal = await page.evaluate(() => {
        const active = document.activeElement;
        return !!(active && active.closest('#auth-modal'));
      });
      expect(inModal).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(page.locator('#auth-modal')).toBeHidden();
    await expect(page.locator('#account-signin-btn')).toBeFocused();
  });
});
