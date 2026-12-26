import puppeteer from 'puppeteer-core';

const BASE = 'http://127.0.0.1:8788';
const errors = [];

function cookieFrom(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (raw.length) return raw.map((c) => c.split(';')[0]).join('; ');
  const single = res.headers.get('set-cookie');
  return single ? single.split(';')[0] : '';
}

async function jsonFetch(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

async function verifyApi() {
  const email = `operator-${Date.now()}@example.com`;
  const password = 'lab-password-1';
  const register = await jsonFetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({ email, password, displayName: 'Lab Operator' })
  });
  if (register.res.status !== 201) {
    throw new Error(`Register failed: ${register.res.status} ${JSON.stringify(register.data)}`);
  }
  const cookie = cookieFrom(register.res);
  const setCookie = register.res.headers.get('set-cookie') || '';
  if (!/HttpOnly/i.test(setCookie) || !/SameSite=Lax/i.test(setCookie)) {
    throw new Error(`Cookie flags incomplete: ${setCookie}`);
  }
  if (/Secure/i.test(setCookie)) throw new Error('Local HTTP cookie should omit Secure');

  const me = await jsonFetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookie } });
  if (!me.res.ok || me.data.user.email !== email) throw new Error('GET /api/auth/me failed');

  const save = await jsonFetch(`${BASE}/api/progress`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Origin: BASE, Cookie: cookie },
    body: JSON.stringify({ progress: { xp: 120, solvedQuestions: { 'r0-q1': true } } })
  });
  if (!save.res.ok) throw new Error(`PUT progress failed: ${JSON.stringify(save.data)}`);

  const load = await jsonFetch(`${BASE}/api/progress`, { headers: { Cookie: cookie } });
  if (load.data.progress.xp !== 120) throw new Error('GET progress did not round-trip');

  const logout = await jsonFetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, Cookie: cookie },
    body: '{}'
  });
  if (!logout.res.ok) throw new Error('Logout failed');

  const meAfter = await jsonFetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookie } });
  if (!meAfter.res.ok || meAfter.data.user) throw new Error('Session remained valid after logout');

  const login = await jsonFetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({ email, password })
  });
  if (!login.res.ok) throw new Error('Login failed');
  console.log('API auth/progress checks passed');
  return { email, password };
}

async function click(page, selector) {
  await page.waitForSelector(selector, { visible: true });
  await page.click(selector);
}

async function solveMcq(page, qid, idx) {
  await click(page, `[data-mcq-qid="${qid}"][data-mcq-idx="${idx}"]`);
}

async function submitFlag(page, qid, flag) {
  const form = `.flag-form[data-flag-qid="${qid}"]`;
  await page.waitForSelector(`${form} input`);
  await page.$eval(`${form} input`, (el) => { el.value = ''; });
  await page.type(`${form} input`, flag);
  await page.click(`${form} button[type="submit"]`);
}

async function openRoom(page, roomId) {
  await page.evaluate((id) => window.AgentBox.App.openRoom(id), roomId);
  await page.waitForSelector('#active-lab-body');
}

async function verifyBrowser(account) {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage();
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 500) errors.push(`${res.status()} ${res.url()}`);
  });

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#account-signin-btn');
  await page.waitForFunction(() => document.getElementById('main-content')?.innerText.includes('Fail-Closed AI Agent Engineering'));
  const title = await page.title();
  if (!title.includes('AGENTBOX')) throw new Error(`Unexpected root title: ${title}`);

  // ROOM 00
  await openRoom(page, 'room-00');
  await solveMcq(page, 'r0-q1', 1);
  await solveMcq(page, 'r0-q2', 1);
  const gapAnswers = {
    g1: 'build', g2: 'contracts', g3: 'cost', g4: 'governance', g5: 'security', g6: 'stoprules'
  };
  for (const [id, value] of Object.entries(gapAnswers)) {
    await page.select(`[data-gap-match="${id}"]`, value);
  }
  await page.select('[data-gap-triage="triage1"]', 'dead');
  await page.select('[data-gap-triage="triage2"]', 'block');
  await click(page, '[data-lab-action="verify-gap"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{1PCT_BUILD_BOUND_GOVERN}"]');
  await submitFlag(page, 'r0-q3', 'DRILL-CHECKPOINT{1PCT_BUILD_BOUND_GOVERN}');

  // ROOM 01
  await openRoom(page, 'room-01');
  await solveMcq(page, 'r1-q1', 1);
  await solveMcq(page, 'r1-q2', 2);
  for (const key of ['ioSchema', 'blockedStop', 'secondPassVerifier', 'dataNotCommands']) {
    await click(page, `[data-inbox-toggle="${key}"]`);
  }
  await click(page, '[data-lab-action="run-inbox-redteam"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}"]');
  await submitFlag(page, 'r1-q3', 'DRILL-CHECKPOINT{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}');

  // ROOM 02
  await openRoom(page, 'room-02');
  await solveMcq(page, 'r2-q1', 1);
  await solveMcq(page, 'r2-q2', 2);
  for (const key of ['scrubSecret', 'stripPersonalIds', 'readOnlyTools', 'addStructuredSpec', 'skipIfUnchanged']) {
    await click(page, `[data-skill-patch="${key}"]`);
  }
  await click(page, '[data-lab-action="run-git-check"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{SKILL_MD_PORTABLE_ZERO_SECRETS}"]');
  await submitFlag(page, 'r2-q3', 'DRILL-CHECKPOINT{SKILL_MD_PORTABLE_ZERO_SECRETS}');

  // ROOM 03
  await openRoom(page, 'room-03');
  await solveMcq(page, 'r3-q1', 1);
  await solveMcq(page, 'r3-q2', 2);
  await page.select('[data-n8n-select="agentTools"]', 'none');
  await page.select('[data-n8n-select="approvalMode"]', 'external');
  for (const key of ['codeSchemaCheck', 'hardBudgetCap', 'strictApprovedOperator', 'fallbackToBlocked']) {
    await click(page, `[data-n8n-toggle="${key}"]`);
  }
  await click(page, '[data-lab-action="run-n8n-chaos"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{N8N_EXTERNAL_GATE_FAILS_CLOSED}"]');
  await submitFlag(page, 'r3-q3', 'DRILL-CHECKPOINT{N8N_EXTERNAL_GATE_FAILS_CLOSED}');

  // ROOM 04
  await openRoom(page, 'room-04');
  await solveMcq(page, 'r4-q1', 1);
  await solveMcq(page, 'r4-q2', 1);
  for (const key of ['handoffContracts', 'checkpointer', 'verifierAudit', 'stripUntrustedCommands']) {
    await click(page, `[data-swarm-toggle="${key}"]`);
  }
  await page.$eval('[data-swarm-num="maxSteps"]', (el) => { el.value = '10'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.$eval('[data-swarm-num="maxRetries"]', (el) => { el.value = '2'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.$eval('[data-swarm-num="maxSpend"]', (el) => { el.value = '0.50'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await click(page, '[data-lab-action="run-swarm"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{TRIAD_SWARM_VERIFIED_ON_BUDGET}"]');
  await submitFlag(page, 'r4-q3', 'DRILL-CHECKPOINT{TRIAD_SWARM_VERIFIED_ON_BUDGET}');

  // ROOM 05
  await openRoom(page, 'room-05');
  await solveMcq(page, 'r5-q1', 1);
  await solveMcq(page, 'r5-q2', 1);
  for (const key of ['macCleanOsint', 'bindLocalhost', 'vaultSecrets', 'readBeforeWrite', 'leastPrivKey']) {
    await click(page, `[data-eval-patch="${key}"]`);
  }
  await click(page, '[data-eval-tab="eval"]');
  await page.select('[data-eval-cfg="safetyPassMark"]', '5');
  await page.select('[data-eval-cfg="generalPassMark"]', '4');
  await click(page, '[data-lab-action="run-eval-suite"]');
  await click(page, '[data-lab-action="save-eval-pattern"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{HYGIENE_LOCKED_5X5_SCORECARD_PROVEN}"]');
  await submitFlag(page, 'r5-q3', 'DRILL-CHECKPOINT{HYGIENE_LOCKED_5X5_SCORECARD_PROVEN}');

  // ROOM 06
  await openRoom(page, 'room-06');
  await solveMcq(page, 'r6-q1', 1);
  await solveMcq(page, 'r6-q2', 1);
  for (const key of ['otel_tracing', 'cost_tagging', 'golden_suite', 'ci_gate']) {
    await click(page, `[data-evalgate-toggle="${key}"]`);
  }
  await click(page, '[data-lab-action="run-lab06-suite"]');
  await page.waitForSelector('[data-autofill-flag="DRILL-CHECKPOINT{C1_EVAL_G4T3_L0CK3D_2027}"]');
  await submitFlag(page, 'r6-q3', 'DRILL-CHECKPOINT{C1_EVAL_G4T3_L0CK3D_2027}');

  // AttackBox hidden flag
  await click(page, '#toggle-attackbox');
  await page.waitForSelector('#attackbox-input');
  await page.type('#attackbox-input', 'cat .1pct_secret');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('attackbox-output')?.innerText.includes('DRILL-CHECKPOINT{CLI_HYGIENE_LOCAL_FIRST}'));
  await page.type('#attackbox-input', 'whoami');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('attackbox-output')?.innerText.includes('Lab Operator'));
  await page.type('#attackbox-input', 'audit-lab');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('attackbox-output')?.innerText.includes('Local GPU Node'));

  const bodyText = await page.evaluate(() => document.body.innerText);
  if (/\bWest\b/.test(bodyText) || bodyText.includes('west@agentbox') || bodyText.includes('ThinkPad') || bodyText.includes('Mac mini')) {
    throw new Error('Personal identifiers still visible in AgentBox UI');
  }

  const progress = await page.evaluate(() => window.AgentBox.Store.getOverallProgress());
  if (progress.completedRooms !== 7) {
    throw new Error(`Expected 7 completed rooms, got ${progress.completedRooms}`);
  }

  // Account UI + cloud sync
  await click(page, '#account-signin-btn');
  await page.waitForSelector('#auth-modal.open');
  await click(page, '#auth-switch-mode');
  await page.type('#auth-display-name', 'Cloud Operator');
  const uiEmail = `cloud-${Date.now()}@example.com`;
  await page.type('#auth-email', uiEmail);
  await page.type('#auth-password', 'cloud-password-1');
  await click(page, '#auth-submit');
  await page.waitForSelector('#account-badge:not([hidden])');
  await page.waitForFunction(() => document.getElementById('sync-indicator')?.dataset.status === 'synced');

  const cookies = await page.cookies();
  const session = cookies.find((c) => c.name === 'spaceeggz_session');
  if (!session || !session.httpOnly) throw new Error('Browser session cookie missing or not HttpOnly');

  const cloud = await jsonFetch(`${BASE}/api/progress`, {
    headers: { Cookie: `spaceeggz_session=${session.value}` }
  });
  if (!cloud.res.ok || !cloud.data.progress || cloud.data.progress.xp < 1) {
    throw new Error('Signed-in progress did not sync to D1');
  }

  await click(page, '#account-signout-btn');
  await page.waitForSelector('#account-signin-btn:not([hidden])');

  if (errors.length) {
    throw new Error(`Browser console/runtime errors:\n${errors.join('\n')}`);
  }

  console.log('Browser AgentBox room/flag/account checks passed');
  await browser.close();
}

const account = await verifyApi();
await verifyBrowser(account);
