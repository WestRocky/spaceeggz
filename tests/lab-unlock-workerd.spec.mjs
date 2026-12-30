import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { CHOICE_KEYS, DIGEST_KEYS, ROOM00_AUDIT } from '../functions/_lib/gateKeys.js';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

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

async function gradeInPage(page, payload) {
  return page.evaluate(async (body) => {
    const res = await fetch('/api/grade', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (data && data.receipt) {
      const key = 'spaceeggz-grade-receipts';
      const current = JSON.parse(localStorage.getItem(key) || '[]');
      const next = current.filter((item) => !(item && item.payload && item.payload.questionId === data.receipt.payload.questionId));
      next.push(data.receipt);
      localStorage.setItem(key, JSON.stringify(next));
    }
    if (window.AgentBox && window.AgentBox.GradeClient) {
      const verified = await window.AgentBox.GradeClient.loadVerifiedSolves();
      window.AgentBox.Store.applyVerifiedSolves(verified);
    }
    return data;
  }, payload);
}

test('BEGINNER and BUILDER labs pass with correct code under workerd', async ({ page }) => {
  await page.goto(base + '/beginner/01', { waitUntil: 'networkidle' });
  for (const questionId of ['b01-lab', 'b02-lab', 'b03-lab', 'bld01-lab', 'bld02-lab', 'bld03-lab', 'bld04-lab', 'bld05-lab', 'bld06-lab', 'bld07-lab', 'bld08-lab']) {
    const result = await page.evaluate(async ({ questionId, code }) => {
      return window.AgentBox.GradeClient.gradeLab(questionId, code);
    }, { questionId, code: LAB_SOLUTIONS[questionId] });
    expect(result.ok, questionId).toBe(true);
    expect(result.correct, `${questionId}: ${result.error || result.explanation}`).toBe(true);
  }
});

test('ROOM-00 through ROOM-09 unlock the next room only after verified grades', async ({ page }) => {
  await page.goto(base + '/room/00', { waitUntil: 'networkidle' });

  for (let roomNumber = 0; roomNumber <= 9; roomNumber += 1) {
    const code = String(roomNumber).padStart(2, '0');
    await page.goto(`${base}/room/${code}`, { waitUntil: 'networkidle' });
    const before = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-${code}`);
    expect(before.status).not.toBe('LOCKED');

    const task3 = page.locator('.r00-workspace button', { hasText: /verified unlock status/i });
    await expect(task3).toBeVisible();
    await task3.click();
    const afterTask3 = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-${code}`);
    expect(afterTask3.status).not.toBe('COMPLETE');
    if (roomNumber < 9) {
      const nextLocked = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-0${roomNumber + 1}`);
      expect(nextLocked.status).toBe('LOCKED');
    }

    if (roomNumber === 0) {
      const audit = await gradeInPage(page, {
        questionId: 'r00-t1-audit',
        kind: 'audit',
        flagged: ROOM00_AUDIT.flagged,
        classifications: ROOM00_AUDIT.classifications
      });
      expect(audit.correct).toBe(true);
    } else {
      const answers = {};
      for (const [id, key] of Object.entries(CHOICE_KEYS)) {
        if (id.startsWith(`r${code}-`)) answers[id] = key.answer;
      }
      const audit = await gradeInPage(page, {
        questionId: `r${code}-t1-audit`,
        kind: 'audit',
        answers
      });
      expect(audit.correct, JSON.stringify(audit)).toBe(true);
    }

    const digest = await gradeInPage(page, {
      questionId: `r${code}-t2-digest`,
      kind: 'digest',
      submission: DIGEST_KEYS[`r${code}-t2-digest`].answer
    });
    expect(digest.correct, JSON.stringify(digest)).toBe(true);

    const gate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-${code}`);
    expect(gate.status).toBe('COMPLETE');
    if (roomNumber < 9) {
      const next = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-0${roomNumber + 1}`);
      expect(next.status).not.toBe('LOCKED');
    }
  }
});
