import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { CHOICE_KEYS, DIGEST_KEYS, MCQ_KEYS, ROOM00_AUDIT } from '../functions/_lib/gateKeys.js';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';
import { gradedQuestionIdsFor, rooms } from '../public/js/data/rooms.config.js';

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
  const reset = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'spaceeggz-agentbox-db', '--local', '--command', 'DELETE FROM auth_attempts'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: 'ignore' }
  );
  await new Promise((resolve, reject) => {
    reset.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('rate-limit reset failed'))));
    reset.on('error', reject);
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

async function applyVerified(page) {
  await page.evaluate(async () => {
    const verified = await window.AgentBox.GradeClient.loadVerifiedSolves();
    window.AgentBox.Store.applyVerifiedSolves(verified);
  });
}

async function gradeRoom(page, room) {
  const ids = gradedQuestionIdsFor(room.id);
  for (const questionId of ids) {
    if (MCQ_KEYS[questionId]) {
      const result = await page.evaluate(async ({ questionId, selectedIndex }) => {
        return window.AgentBox.GradeClient.grade({ questionId, kind: 'mcq', selectedIndex });
      }, { questionId, selectedIndex: MCQ_KEYS[questionId].answerIndex });
      expect(result.ok, questionId).toBe(true);
      expect(result.correct, `${questionId}: ${result.error || result.explanation}`).toBe(true);
      continue;
    }
    if (/^bld0[3-8]-ci$/.test(questionId)) {
      const lessonId = `builder-${questionId.slice(3, 5)}`;
      const denied = await page.evaluate(async ({ lessonId }) => {
        const res = await fetch('/api/builder-ci/verify', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId, runUrl: 'https://github.com/octocat/Hello-World/actions/runs/1' })
        });
        return { status: res.status, data: await res.json().catch(() => ({})) };
      }, { lessonId });
      expect(denied.status).not.toBe(200);
      expect(denied.data.verified).not.toBe(true);
      continue;
    }
    if (LAB_SOLUTIONS[questionId]) {
      const result = await page.evaluate(async ({ questionId, code }) => {
        return window.AgentBox.GradeClient.gradeLab(questionId, code);
      }, { questionId, code: LAB_SOLUTIONS[questionId] });
      expect(result.ok, `${questionId}: ${result.error || ''}`).toBe(true);
      expect(result.correct, `${questionId}: ${result.error || result.explanation}`).toBe(true);
      continue;
    }
    if (questionId === 'r00-t1-audit') {
      const result = await page.evaluate(async (audit) => {
        const res = await fetch('/api/grade', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionId: 'r00-t1-audit',
            kind: 'audit',
            flagged: audit.flagged,
            classifications: audit.classifications
          })
        });
        const data = await res.json();
        if (data && data.receipt) {
          const key = 'spaceeggz-grade-receipts';
          const current = JSON.parse(localStorage.getItem(key) || '[]');
          const next = current.filter((item) => !(item && item.payload && item.payload.questionId === data.receipt.payload.questionId));
          next.push(data.receipt);
          localStorage.setItem(key, JSON.stringify(next));
        }
        return data;
      }, ROOM00_AUDIT);
      expect(result.correct, JSON.stringify(result)).toBe(true);
      continue;
    }
    if (CHOICE_KEYS && questionId.endsWith('-t1-audit')) {
      const code = questionId.slice(1, 3);
      const answers = {};
      for (const [id, key] of Object.entries(CHOICE_KEYS)) {
        if (id.startsWith(`r${code}-`)) answers[id] = key.answer;
      }
      const result = await page.evaluate(async ({ questionId, answers }) => {
        const res = await fetch('/api/grade', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId, kind: 'audit', answers })
        });
        const data = await res.json();
        if (data && data.receipt) {
          const key = 'spaceeggz-grade-receipts';
          const current = JSON.parse(localStorage.getItem(key) || '[]');
          const next = current.filter((item) => !(item && item.payload && item.payload.questionId === data.receipt.payload.questionId));
          next.push(data.receipt);
          localStorage.setItem(key, JSON.stringify(next));
        }
        return data;
      }, { questionId, answers });
      expect(result.correct, JSON.stringify(result)).toBe(true);
      continue;
    }
    if (DIGEST_KEYS[questionId]) {
      const result = await page.evaluate(async ({ questionId, submission }) => {
        const res = await fetch('/api/grade', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId, kind: 'digest', submission })
        });
        const data = await res.json();
        if (data && data.receipt) {
          const key = 'spaceeggz-grade-receipts';
          const current = JSON.parse(localStorage.getItem(key) || '[]');
          const next = current.filter((item) => !(item && item.payload && item.payload.questionId === data.receipt.payload.questionId));
          next.push(data.receipt);
          localStorage.setItem(key, JSON.stringify(next));
        }
        return data;
      }, { questionId, submission: DIGEST_KEYS[questionId].answer });
      expect(result.correct, JSON.stringify(result)).toBe(true);
    }
  }
  await applyVerified(page);
}

async function assertLabReady(page, room) {
  if (room.track === 'beginner') {
    await expect(page.locator('[data-beginner-hands-on]')).toBeVisible();
    const loaded = await page.evaluate(() => Boolean(window.AgentBox.BeginnerHandsOn));
    expect(loaded).toBe(true);
  } else if (room.track === 'builder') {
    await expect(page.locator('[data-builder-hands-on]')).toBeVisible();
    const loaded = await page.evaluate(() => Boolean(window.AgentBox.BuilderHandsOn));
    expect(loaded).toBe(true);
  } else {
    await expect(page.locator('.r00-workspace')).toBeVisible();
    const globalName = `Room${room.id.slice(-2)}Lab`;
    const loaded = await page.evaluate((name) => Boolean(window.AgentBox[name]), globalName);
    expect(loaded, `${globalName} should load on client-side navigation`).toBe(true);
    await expect(page.locator('[data-lab-load-error]')).toHaveCount(0);
  }

  const button = page.locator('.r00-workspace button:visible, [data-beginner-hands-on] button:visible, [data-builder-hands-on] button:visible, #active-lab-body button:visible').first();
  await expect(button).toBeVisible();
  const before = await page.locator('#main-content').innerText();
  await button.click();
  await expect.poll(async () => {
    const after = await page.locator('#main-content').innerText();
    const status = await page.locator('[role="status"], .toast, .beginner-lab-feedback').count();
    return after !== before || status > 0;
  }).toBeTruthy();
}

test('in-app clicks walk BEGINNER-01 through ROOM-09 with loaded labs and verified unlocks', async ({ page }) => {
  test.setTimeout(240000);
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-hq-hero-room-cta]')).toBeVisible();
  await page.locator('[data-hq-hero-room-cta]').click();
  await expect(page).toHaveURL(/\/beginner\/01$/);

  const ordered = rooms.filter((room) => room.track === 'beginner' || room.track === 'builder' || room.id.startsWith('room-'));
  for (let index = 0; index < ordered.length; index += 1) {
    const room = ordered[index];
    await expect(page).toHaveURL(new RegExp(`${room.routes.room.replace('/', '\\/')}$`));
    await assertLabReady(page, room);

    const gate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), room.id);
    expect(gate.status, `${room.id} should be reachable`).not.toBe('LOCKED');

    await gradeRoom(page, room);
    const after = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), room.id);
    if (/^builder-0[3-8]$/.test(room.id)) {
      expect(after.status, `${room.id} stays incomplete until the practice CI run is verified`).not.toBe('COMPLETE');
    } else {
      expect(after.status, `${room.id} should complete after verified grades`).toBe('COMPLETE');
    }

    const next = ordered[index + 1];
    if (!next) break;
    if (next.id.startsWith('room-0') && next.id !== 'room-00') {
      const nextGate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), next.id);
      expect(nextGate.status, `${next.id} should unlock after ${room.id}`).not.toBe('LOCKED');
    }

    if (room.id === 'beginner-03') {
      await page.locator('a[href="/foundations"]').first().click();
      await expect(page).toHaveURL(/\/foundations$/);
      await page.locator('a.nav-btn[data-view="builder"]').click();
      await expect(page).toHaveURL(/\/builder$/);
      await page.locator('a[href="/builder/01"]').first().click();
      continue;
    }
    if (room.id === 'builder-08') {
      await page.locator('a[aria-label="Next room"]').click();
      await expect(page).toHaveURL(/\/room\/00$/);
      continue;
    }
    await page.locator('a[aria-label="Next room"]').click();
  }

  await expect(page).toHaveURL(/\/room\/09$/);
  await expect(page.locator('.r00-workspace')).toBeVisible();
});
