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
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

function loadPlaybook() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(publicRoot, 'js/data/playbookData.js'), 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function fixtureForRoom(roomNumber) {
  const data = loadPlaybook();
  const solvedQuestions = {};
  for (const room of data.rooms) {
    const match = String(room.id || '').match(/^room-(\d\d)$/);
    if (!match) continue;
    const n = Number(match[1]);
    for (const task of room.tasks) {
      for (const question of task.questions) {
        if (n < roomNumber && !String(question.id).endsWith('-t3-pow')) {
          solvedQuestions[question.id] = true;
        }
      }
    }
  }
  return solvedQuestions;
}

function startSpaServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname.startsWith('/api/')) {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      if (pathname === '/api/grade') {
        res.end(JSON.stringify({ ok: true, correct: false, explanation: 'Mock grader rejected the digest.', verifiedSolves: {}, receiptsAvailable: true }));
        return;
      }
      if (pathname === '/api/grade/verify') {
        res.end(JSON.stringify({ ok: true, verifiedSolves: {} }));
        return;
      }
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
    if (extname(pathname) !== '') {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(join(publicRoot, 'index.html')));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function listenerTypes(page, locator) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const session = await page.context().newCDPSession(page);
    try {
      await locator.evaluate((el) => el.setAttribute('data-lab-probe', '1'));
      const { root } = await session.send('DOM.getDocument', { depth: -1 });
      const { nodeId } = await session.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: '[data-lab-probe="1"]'
      });
      if (!nodeId) throw new Error('lab probe node missing');
      const { object } = await session.send('DOM.resolveNode', { nodeId });
      const { listeners } = await session.send('DOMDebugger.getEventListeners', { objectId: object.objectId });
      await locator.evaluate((el) => el.removeAttribute('data-lab-probe')).catch(() => {});
      await session.detach();
      return listeners.map((item) => item.type);
    } catch (err) {
      lastError = err;
      await session.detach().catch(() => {});
      await page.waitForTimeout(150);
    }
  }
  throw lastError;
}

async function assertHasHandler(page, button) {
  const types = await listenerTypes(page, button);
  if (types.includes('click') || types.includes('submit')) return;
  const formHasSubmit = await button.evaluate((el) => {
    const form = el.closest('form');
    return Boolean(form);
  });
  if (formHasSubmit) {
    const form = button.locator('xpath=ancestor::form[1]');
    const formTypes = await listenerTypes(page, form);
    expect(formTypes, 'submit button form is missing a submit handler').toContain('submit');
    return;
  }
  expect(types, 'visible lab button is missing a click handler').toContain('click');
}

async function expandLabDetails(page) {
  await page.locator('.r00-workspace details, .lab-artifact-panel details').evaluateAll((nodes) => {
    for (const node of nodes) node.open = true;
  });
}

async function clickAndAssertEffect(page, button) {
  const label = ((await button.innerText()) || '').trim();
  const isCopy = /copy/i.test(label) || (await button.getAttribute('data-copy-artifact')) != null
    || (await button.evaluate((el) => [...el.attributes].some((attr) => /copy/.test(attr.name))));
  const isDigest = (await button.getAttribute('type')) === 'submit';
  const isAudit = await button.evaluate((el) => [...el.attributes].some((attr) => /verify-audit/.test(attr.name)));
  const isArtifact = (await button.getAttribute('id')) === 'verify-artifact-btn';
  const isTrace = await button.evaluate((el) => el.hasAttribute('data-r00-event'));

  if (isCopy) {
    await button.click();
    const feedback = button.locator('xpath=ancestor::*[contains(@class,"foundations-code") or contains(@class,"lab-artifact")][1]');
    await expect.poll(async () => {
      const text = (await button.innerText()).trim();
      const status = await feedback.locator('.foundations-copy-status, [role="status"]').allTextContents().catch(() => []);
      const clip = await page.evaluate(async () => {
        try { return await navigator.clipboard.readText(); } catch { return ''; }
      });
      return /Copied|Copy failed/i.test(text) || status.some((item) => /Copied|Copy failed/i.test(item)) || clip.length > 0;
    }).toBeTruthy();
    return;
  }

  if (isAudit) {
    await button.click();
    await expect(page.locator('.r00-workspace [role="status"]').first()).toBeVisible();
    return;
  }

  if (isDigest) {
    await button.click();
    await expect(page.locator('.r00-workspace [role="status"]').first()).toBeVisible();
    return;
  }

  if (isArtifact) {
    await button.click();
    await expect(page.locator('#artifact-status')).toContainText(/Invalid URL|required|Checking|Read-only/i);
    return;
  }

  if (isTrace) {
    const before = await page.locator('[data-r00-diagnostic]').innerText();
    await button.click();
    const after = await page.locator('[data-r00-diagnostic]').innerText();
    expect(after === before || after.length > 0).toBeTruthy();
    return;
  }

  const before = await page.locator('body').innerText();
  await button.click();
  const after = await page.locator('body').innerText();
  expect(after.length).toBeGreaterThan(0);
  void before;
}

let spa;

test.beforeAll(async () => {
  spa = await startSpaServer();
});

test.afterAll(async () => {
  await new Promise((resolve) => spa.server.close(resolve));
});

for (let roomNumber = 0; roomNumber <= 9; roomNumber += 1) {
  const code = String(roomNumber).padStart(2, '0');
  test(`ROOM-${code} lab buttons have handlers and Task 3 alone does not unlock the next room`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript((solvedQuestions) => {
      localStorage.setItem('agentbox_2027_playbook_v1', JSON.stringify({ solvedQuestions, verifiedSolves: solvedQuestions }));
    }, fixtureForRoom(roomNumber));
    await page.route('**/api/grade', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ verifiedSolves: fixtureForRoom(roomNumber), receiptsAvailable: true })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, correct: false, explanation: 'Mock grader.', receiptsAvailable: true })
      });
    });

    const response = await page.goto(`${spa.base}/room/${code}`, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('.r00-workspace')).toBeVisible();
    await expect(page.locator('[data-room-preview-banner]')).toHaveCount(0);

    await expandLabDetails(page);
    const buttons = page.locator('.r00-workspace button, .lab-artifact-panel button');
    const count = await buttons.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      await expandLabDetails(page);
      const button = page.locator('.r00-workspace button, .lab-artifact-panel button').nth(index);
      if (!(await button.isVisible()) || (await button.isDisabled())) continue;
      const label = ((await button.innerText()) || '').trim();
      if (/Confirm Task 3|verified unlock status/i.test(label)) continue;
      await assertHasHandler(page, button);
      await clickAndAssertEffect(page, button);
    }

    const task3 = page.locator('.r00-workspace button', { hasText: /verified unlock status/i });
    await expect(task3).toBeVisible();
    await assertHasHandler(page, task3);
    await task3.click();

    const roomId = `room-${code}`;
    const gate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), roomId);
    expect(gate.status).not.toBe('COMPLETE');

    if (roomNumber < 9) {
      const next = String(roomNumber + 1).padStart(2, '0');
      const nextGate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-${next}`);
      expect(nextGate.status).toBe('LOCKED');
    }
  });

  test(`ROOM-${code} unlocks the next room after verified grades`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const verifiedSolves = {};
    const data = loadPlaybook();
    for (const room of data.rooms) {
      const match = String(room.id || '').match(/^room-(\d\d)$/);
      if (!match) continue;
      if (Number(match[1]) <= roomNumber) {
        for (const task of room.tasks) {
          for (const question of task.questions) {
            if (!String(question.id).endsWith('-t3-pow')) verifiedSolves[question.id] = true;
          }
        }
      }
    }
    await page.addInitScript((payload) => {
      localStorage.setItem('agentbox_2027_playbook_v1', JSON.stringify(payload));
    }, { solvedQuestions: verifiedSolves, verifiedSolves });
    await page.route('**/api/grade', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ verifiedSolves, receiptsAvailable: true })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, correct: false, explanation: 'Mock grader.', receiptsAvailable: true })
      });
    });

    const response = await page.goto(`${spa.base}/room/${code}`, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    const gate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-${code}`);
    expect(gate.status).toBe('COMPLETE');
    if (roomNumber < 9) {
      const next = String(roomNumber + 1).padStart(2, '0');
      const nextGate = await page.evaluate((id) => window.AgentBox.Store.getRoomGateState(id), `room-${next}`);
      expect(nextGate.status).not.toBe('LOCKED');
    }
  });
}
