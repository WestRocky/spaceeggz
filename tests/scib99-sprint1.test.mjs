import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function createStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}

function loadSprint1Context() {
  const storage = createStorage();
  const sandbox = {
    window: {},
    localStorage: storage,
    console,
    setTimeout,
    clearTimeout
  };
  sandbox.window = sandbox;
  sandbox.window.AgentBox = { generateCapstoneBriefMarkdown: () => '' };
  vm.createContext(sandbox);

  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/roomVideos.js',
    'public/js/data/complianceMappings.js',
    'public/js/state/store.js',
    'public/js/room03Lab.js',
    'public/js/room05Lab.js',
    'public/js/data/foundationsData.js',
    'public/js/foundations.js',
    'public/js/operatorProfile.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return { AB: sandbox.window.AgentBox, storage };
}

test('Command HQ hero copy & synthetic cost demotion on #/command-hq and #/operator/reference', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const { AB } = loadSprint1Context();

  assert.doesNotMatch(app, /n8n approval gates/);
  assert.doesNotMatch(app, /Beginners with basic Python and Git are welcome/);
  assert.ok(app.includes('cryptographic approval gates') && app.includes('metered eval telemetry'));
  assert.ok(app.replace(/\s+/g, ' ').includes('the 10-room crucible enforces production security-engineering standards with CI-verified proof of work'));
  assert.doesNotMatch(html, /n8n approval gates/);
  assert.doesNotMatch(html, /Beginners with basic Python and Git are welcome/);

  assert.equal(app.includes('data-telemetry="cost_per_task"'), false);
  assert.match(app, /costPer1kSuccessUsd/);

  const refHtml = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  const foldStart = refHtml.indexOf('data-recruiter-fold');
  const foldEnd = refHtml.indexOf('</section>', foldStart);
  const recruiterFold = refHtml.slice(foldStart, foldEnd);
  assert.ok(recruiterFold.includes('$0.0831 / 1K runs'));
  assert.equal(recruiterFold.includes('-55.9%'), false);

  assert.ok(refHtml.includes('Synthetic Unit-Test Cost Model (Non-Metered Fixture Formula)'));
  assert.equal(refHtml.includes('Auditable Cost/Task Math'), false);
});

test('Honest dual time-framing badges across all 10 rooms + Learning Path effort summary', () => {
  const { AB } = loadSprint1Context();
  const expected = {
    'room-00': '45m brief · 3–4h crucible',
    'room-01': '60m brief · 5–7h crucible',
    'room-02': '60m brief · 5–7h crucible',
    'room-03': '60m brief · 6–8h crucible',
    'room-04': '75m brief · 7–9h crucible',
    'room-05': '75m brief · 6–8h crucible',
    'room-06': '75m brief · 6–8h crucible',
    'room-07': '90m brief · 8–10h crucible',
    'room-08': '90m brief · 8–10h crucible',
    'room-09': '90m brief · 8–10h crucible'
  };
  for (const room of AB.DATA.rooms.filter((item) => String(item.id).startsWith('room-'))) {
    assert.equal(room.durationLabel, expected[room.id], `${room.id} dual duration badge`);
  }
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.ok(app.includes('10 Sequential Rooms · ~65–80h verifiable repo engineering + Capstone'));
});

test('ROOM-03 interactive HITL audit, digest verification, and metadata parity', () => {
  const { AB } = loadSprint1Context();
  const r03 = AB.DATA.rooms.find((r) => r.id === 'room-03');
  assert.equal(r03.pillar, 'APPROVAL PROTOCOLS');
  assert.equal(r03.title, 'Durable Cryptographic HITL Approval Gates');
  assert.equal(r03.labTitle, 'ROOM-03 // Signed Approval State Machine & TOCTOU Fault Injector');
  assert.equal(r03.tasks.length, 3);
  assert.equal(r03.tasks.reduce((n, t) => n + t.questions.length, 0), 3);

  const lab = AB.Room03Lab;
  assert.equal(lab.EXPECTED_DIGEST, 'ROOM03-VERIFIED:66c996de5310');
  assert.equal(lab.verifyAudit({}).ok, false);
  assert.equal(lab.verifyAudit({
    inv_fsm: 'allow_timeout',
    inv_hash: 'canonical_sha256',
    inv_sig: 'compare_digest',
    inv_ttl_nonce: 'ttl_nonce_block'
  }).ok, false);
  assert.equal(lab.verifyAudit({
    inv_fsm: 'strict_fsm',
    inv_hash: 'canonical_sha256',
    inv_sig: 'compare_digest',
    inv_ttl_nonce: 'ttl_nonce_block'
  }).ok, true);

  assert.equal(lab.verifyDigest('not-a-digest').ok, false);
  assert.equal(lab.verifyDigest('ROOM03-VERIFIED:000000000000').ok, false);
  assert.equal(lab.verifyDigest('ROOM03-VERIFIED:66c996de5310').ok, true);

  const wsHtml = lab.renderWorkspace(r03, { solvedQuestions: {} }, {});
  assert.match(wsHtml, /Optional Adapter: Wiring Signed Approvals into n8n, Slack, or PagerDuty/);
  assert.ok(wsHtml.includes('SHELL — create chaos_cases.json via heredoc'));
  assert.ok(wsHtml.includes('SHELL — create approval_gate.py via heredoc'));
  assert.ok(wsHtml.includes('SHELL — create verify_room03.py via heredoc'));
});

test('ROOM-05 interactive cost-governance audit, digest verification, and zero Home Lab / Cyber Hygiene residue', () => {
  const { AB } = loadSprint1Context();
  const r05 = AB.DATA.rooms.find((r) => r.id === 'room-05');
  assert.equal(r05.pillar, 'COST GOVERNANCE & EVAL TELEMETRY');
  assert.equal(r05.title, 'Metered Model Routing & Cost Governance');
  assert.equal(r05.labTitle, 'ROOM-05 // Metered Cascade Router & Spend Circuit Breakers');
  assert.equal(r05.tasks.length, 3);
  assert.equal(r05.tasks.reduce((n, t) => n + t.questions.length, 0), 3);
  assert.equal(AB.ROOM_VIDEOS.room05.label, 'Room 05 // Metered Model Routing & Cost Governance');

  const pb = readFileSync('public/js/data/playbookData.js', 'utf8');
  assert.doesNotMatch(pb, /Home Lab Auditor/);
  assert.doesNotMatch(pb, /6 Cyber Hygiene Rules/);

  const lab = AB.Room05Lab;
  assert.equal(lab.EXPECTED_DIGEST, 'ROOM05-VERIFIED:5adc12f93e32');
  assert.equal(lab.verifyAudit({}).ok, false);
  assert.equal(lab.verifyAudit({
    diag_metered: 'char_estimate',
    diag_retry: 'retry_breaker',
    diag_cascade: 'escalate_and_block'
  }).ok, false);
  assert.equal(lab.verifyAudit({
    diag_metered: 'metered_pricing',
    diag_retry: 'retry_breaker',
    diag_cascade: 'escalate_and_block'
  }).ok, true);

  assert.equal(lab.verifyDigest('bad').ok, false);
  assert.equal(lab.verifyDigest('ROOM05-VERIFIED:ffffffffffff').ok, false);
  assert.equal(lab.verifyDigest('ROOM05-VERIFIED:5adc12f93e32').ok, true);

  const wsHtml = lab.renderWorkspace(r05, { solvedQuestions: {} }, {});
  assert.ok(wsHtml.includes('SHELL — create eval_matrix_fixtures.jsonl via heredoc'));
  assert.ok(wsHtml.includes('SHELL — create metered_router.py via heredoc'));
  assert.ok(wsHtml.includes('SHELL — create verify_room05.py via heredoc'));
});

test('Foundations houses collapsed Optional Appendix with reconciled 6-item list without altering P1-P5', () => {
  const { AB } = loadSprint1Context();
  const html = AB.Foundations.render();
  assert.ok(html.includes('Optional Appendix: Local Dev &amp; Workstation Hygiene (Ungraded)'));
  assert.match(html, /6 Local Dev &amp; Workstation Hygiene Controls/);
  const appIdx = html.indexOf('data-foundations-appendix');
  const appSection = html.slice(appIdx, html.indexOf('</details>', appIdx));
  assert.equal((appSection.match(/<li>/g) || []).length, 6);
  assert.equal(html.includes('<details class="panel foundations-appendix" open'), false);
  assert.ok(html.includes('P1 //'));
  assert.ok(html.includes('P5 //'));
  assert.match(html, /Graduation Gate: Pre-Flight Check/);
});

test('Legacy localStorage & Import Save JSON migration preserves ROOM-03 and ROOM-05 progress and gate unlocks', () => {
  const { AB } = loadSprint1Context();
  const Store = AB.Store;
  const r03 = AB.DATA.rooms.find((r) => r.id === 'room-03');
  const r05 = AB.DATA.rooms.find((r) => r.id === 'room-05');

  // 2/3 legacy ROOM-03 save normalizes to 2/3 and keeps ROOM-04 locked
  Store.hydrate({ solvedQuestions: { 'r3-q1': true, 'r3-q2': true } });
  assert.deepEqual({ ...Store.getRoomProgress(r03) }, { solved: 2, total: 3, pct: 67, complete: false });
  assert.equal(Store.getRoomGateState('room-04').status, 'LOCKED');

  // 3/3 legacy ROOM-03 save normalizes to 3/3 and unlocks ROOM-04
  Store.importJson(JSON.stringify({
    solvedQuestions: { 'r3-q1': true, 'r3-q2': true, 'r3-q3': true }
  }));
  assert.deepEqual({ ...Store.getRoomProgress(r03) }, { solved: 3, total: 3, pct: 100, complete: true });
  assert.equal(Store.getRoomGateState('room-04').status, 'UNLOCKED');

  // 3/3 legacy ROOM-05 save normalizes to 3/3 and unlocks ROOM-06
  Store.importJson(JSON.stringify({
    solvedQuestions: { 'r5-q1': true, 'r5-q2': true, 'r5-q3': true }
  }));
  assert.deepEqual({ ...Store.getRoomProgress(r05) }, { solved: 3, total: 3, pct: 100, complete: true });
  assert.equal(Store.getRoomGateState('room-06').status, 'UNLOCKED');

  // Learner who already started ROOM-06 stays unlocked even if legacy ROOM-05 keys were partial
  Store.hydrate({ solvedQuestions: { 'r6-q1': true } });
  assert.deepEqual({ ...Store.getRoomProgress(r05) }, { solved: 3, total: 3, pct: 100, complete: true });
  assert.equal(Store.getRoomGateState('room-06').status, 'UNLOCKED');
});
