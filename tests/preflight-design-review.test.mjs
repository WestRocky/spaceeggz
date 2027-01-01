import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];
const PREFLIGHT = 'Phase 1 · Pre-Flight Design Review (Browser · Unattested)';

function createStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(String(key), String(value)); },
    removeItem(key) { data.delete(key); }
  };
}

function createElement(id) {
  return {
    id,
    innerHTML: '',
    textContent: '',
    style: {},
    dataset: {},
    hidden: false,
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    querySelectorAll() { return []; },
    querySelector() { return null; },
    setAttribute() {},
    getAttribute() { return null; },
    appendChild() {},
    remove() {}
  };
}

function loadRoomApp() {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, createElement(id));
    return elements.get(id);
  };
  const localStorage = createStorage();
  const sandbox = {
    window: { AgentBox: {}, location: { hash: '' }, history: { replaceState() {} }, addEventListener() {}, scrollTo() {}, localStorage },
    document: {
      addEventListener() {},
      getElementById: getEl,
      querySelectorAll() { return []; },
      querySelector() { return null; },
      createElement() { return createElement('created'); }
    },
    history: { replaceState() {} },
    localStorage,
    setTimeout,
    clearTimeout
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);
  for (const file of [
    'public/js/drillCheckpoint.js',
    'public/js/copyGuard.js',
    'public/js/data/playbookData.js',
    'public/js/data/labArtifacts.js',
    'public/js/data/roomVideos.js',
    'public/js/data/roomPrimers.js',
    'public/js/data/powBlueprints.js',
    'public/js/opsTracker.js',
    'public/js/state/store.js',
    'public/js/labs/labEngine.js',
    'public/js/powBlueprint.js',
    'public/js/room02Lab.js',
    'public/js/room07Lab.js',
    'public/js/room08Lab.js',
    'public/js/roomPhase.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox);
  }
  return {
    App: sandbox.window.AgentBox.App,
    Labs: sandbox.window.AgentBox.Labs,
    RoomPhase: sandbox.window.AgentBox.RoomPhase,
    DATA: sandbox.window.AgentBox.DATA,
    Store: sandbox.window.AgentBox.Store,
    PowBlueprint: sandbox.window.AgentBox.PowBlueprint,
    html() { return getEl('main-content').innerHTML; }
  };
}

test('Fix 1: getRoomPhaseConfig returns the Orientation Check framing for ROOM-00', () => {
  const { RoomPhase } = loadRoomApp();
  for (const [roomId, tier] of [['00', 'ORIENTATION'], ['room-00', 'CORE'], ['ROOM-00', undefined], ['05', 'ORIENTATION']]) {
    const cfg = RoomPhase.getRoomPhaseConfig(roomId, tier);
    assert.equal(cfg.browserPhaseLabel, 'Phase 1 · Forensic Trace Audit & Local Crucible (Browser + Local Python)');
    assert.equal(cfg.browserDisclaimer, 'Tasks 1 and 2 record local pacing checkpoints in this browser only. Real Proof of Work requires shipping the hardened verifier, pytest suite, threat model, and SHA-pinned CI gate in Task 3.');
    assert.equal(cfg.engineeringPhaseLabel, 'Phase 2 · Task 3 CI Attestation & Threat Model (GitHub Repo)');
    assert.equal(cfg.requiredGate, 'scripts/enforce_eval_gate.py');
  }
});

test('Fix 1: getRoomPhaseConfig returns tier-specific Pre-Flight framing for ROOM-01..ROOM-09', () => {
  const { RoomPhase, DATA } = loadRoomApp();
  for (const tier of ['CORE', 'SENIOR', 'PRINCIPAL']) {
    const cfg = RoomPhase.getRoomPhaseConfig('room-03', tier);
    const name = tier.charAt(0) + tier.slice(1).toLowerCase();
    assert.equal(cfg.browserPhaseLabel, PREFLIGHT);
    assert.equal(cfg.browserDisclaimer, `Passing these sanity checks does NOT validate ${name}-level mastery. Real Proof of Work requires implementing the controls in your repository and passing the CI eval gate below.`);
    assert.equal(cfg.engineeringPhaseLabel, 'Phase 2 · Engineering Crucible (GitHub Repo · CI attestation)');
    assert.equal(cfg.requiredGate, 'scripts/enforce_eval_gate.py');
  }
  const tiers = Object.fromEntries(DATA.rooms.filter((room) => String(room.id).startsWith('room-')).map((room) => [room.id, RoomPhase.roomTier(room)]));
  assert.deepEqual(tiers, {
    'room-00': 'ORIENTATION', 'room-01': 'CORE', 'room-02': 'CORE', 'room-03': 'CORE',
    'room-04': 'SENIOR', 'room-05': 'SENIOR', 'room-06': 'SENIOR', 'room-07': 'SENIOR',
    'room-08': 'PRINCIPAL', 'room-09': 'PRINCIPAL'
  });
  assert.match(RoomPhase.phaseConfigForRoom(DATA.rooms.find((r) => r.id === 'room-08')).browserDisclaimer, /NOT validate Principal-level mastery/);
});

test('Fix 2: ROOM-01 through ROOM-09 render the Pre-Flight banner above MCQs with a Phase 2 jump target', () => {
  const app = loadRoomApp();
  const solvedAll = {}; for (const r of app.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; app.Store.hydrate({ solvedQuestions: solvedAll });
  for (const roomId of ROOM_IDS.slice(1)) {
    app.App.openRoom(roomId);
    const html = app.html();
    if (['room-02', 'room-07', 'room-08'].includes(roomId)) {
      const n = roomId.slice(-2);
      const bannerAt = html.indexOf('class="room-phase-banner"');
      const workspaceAt = html.indexOf('data-room' + n + '-workspace');
      const phase2At = html.indexOf('id="phase-2-crucible"');
      assert.ok(bannerAt > -1 && bannerAt < workspaceAt && workspaceAt < phase2At, roomId + ' banner sits above upgraded workspace');
      assert.equal((html.match(/id="phase-2-crucible"/g) || []).length, 1);
      assert.match(html, /<button type="button" class="phase-jump-link" data-phase-jump="phase-2-crucible">/);
      continue;
    }
    const bannerAt = html.indexOf('class="room-phase-banner"');
    const workspaceAt = html.indexOf('class="room-workspace"');
    const tasksAt = html.indexOf('class="tasks-column"');
    const labAt = html.indexOf('id="active-lab-body"');
    assert.ok(bannerAt > -1, `${roomId} has banner`);
    assert.ok(bannerAt < workspaceAt && workspaceAt < tasksAt && bannerAt < labAt, `${roomId} banner sits above MCQs and checklist`);
    assert.match(html, /<section class="room-phase-banner" aria-label="Pre-flight design review notice"/);
    assert.ok(html.includes(`<span class="phase-pill phase-pill--preflight">${PREFLIGHT}</span>`), `${roomId} preflight label`);
    assert.match(html, /Passing these sanity checks does NOT validate (Core|Senior|Principal)-level mastery\. Real Proof of Work requires implementing the controls in your repository and passing the CI eval gate below\./);
    assert.match(html, /<button type="button" class="phase-jump-link" data-phase-jump="phase-2-crucible">Skip to Phase 2: Engineering Crucible &rarr;<\/button>/);
    const targetAt = html.indexOf('id="phase-2-crucible"');
    assert.ok(targetAt > labAt, `${roomId} Phase 2 section exists below the lab`);
    assert.equal((html.match(/id="phase-2-crucible"/g) || []).length, 1);
  }
});

test('Fix 2: ROOM-00 is framed as an Orientation Check without mastery disclaimers', () => {
  const app = loadRoomApp();
  app.App.openRoom('room-00');
  const html = app.html();
  assert.match(html, /<span class="phase-pill phase-pill--preflight">Phase 1 · Forensic Trace Audit &amp; Local Crucible \(Browser \+ Local Python\)<\/span>/);
  assert.match(html, /Tasks 1 and 2 record local pacing checkpoints in this browser only\./);
  assert.doesNotMatch(html, /does NOT validate/);
  assert.doesNotMatch(html, /Principal-level/);
  assert.doesNotMatch(html, new RegExp(PREFLIGHT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, /data-engineering-phase-heading>Phase 2 · Task 3 CI Attestation &amp; Threat Model \(GitHub Repo\)</);
});

test('Fix 2: jump link intercepts clicks so the SPA hash route is preserved', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /root\.querySelectorAll\('\[data-phase-jump\]'\)\.forEach\(link => \{\s*link\.addEventListener\('click', \(event\) => \{\s*event\.preventDefault\(\);\s*const target = document\.getElementById\(link\.dataset\.phaseJump\);\s*if \(target\) target\.scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\);/);
  const index = readFileSync('public/index.html', 'utf8');
  const roomHtml = readFileSync('public/room/00/index.html', 'utf8');
  assert.ok(roomHtml.indexOf('/js/roomPhase.js') < roomHtml.indexOf('/js/app.js'), 'roomPhase.js loads before app.js');
  const css = readFileSync('public/styles/main.css', 'utf8');
  for (const rule of ['.room-phase-banner {', '.room-phase-header {', '.phase-pill--preflight {', '.phase-jump-link {', '.phase-jump-link:hover {', '.room-phase-disclaimer {']) {
    assert.ok(css.includes(rule), `${rule} present`);
  }
  assert.match(css, /\.room-phase-banner \{[^}]*border-left: 3px solid #38bdf8;/);
});

test('Fix 3: ROOM-08 uses upgraded NHI audit, containment controls, and Phase 2 heading', () => {
  const app = loadRoomApp();
  const solvedAll = {}; for (const r of app.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; app.Store.hydrate({ solvedQuestions: solvedAll });
  app.App.openRoom('room-08');
  const html = app.html();
  assert.match(html, /data-room08-workspace/);
  assert.match(html, /Effective Scope = User_RBAC ∩ Agent_Policy ∩ Task_Grant/);
  assert.match(html, /seccomp EPERM/);
  assert.match(html, /169\.254\.169\.254/);
  assert.doesNotMatch(html, /LAB 08 \/\/ Tool Sandbox/);
  assert.doesNotMatch(html, /Run generated shell commands on the app server/);
  assert.match(html, /data-engineering-phase-heading>Phase 2 · Engineering Crucible \(GitHub Repo · CI attestation\)</);

  app.App.openRoom('room-07');
  const other = app.html();
  assert.match(other, /ROOM-07 \/\/ Pre-Retrieval RBAC Filter/);
  assert.match(other, /data-room07-workspace/);
});

test('Fix 3: ROOM-08 grading still fails closed on the distractor and clears only with required controls', () => {
  const { Labs } = loadRoomApp();
  const required = ['ephemeral_vm', 'readonly_fs', 'egress_allowlist', 'block_metadata', 'capability_tokens'];
  const trapped = Labs.runLab08Suite([...required, 'host_shell']);
  assert.equal(trapped.passed, false);
  assert.ok(trapped.logs.some((line) => line.includes('169.254.169.254')));
  assert.equal(Labs.runLab08Suite(required.slice(1)).passed, false);
  assert.equal(Labs.runLab08Suite(required).passed, true);
});

test('Fix 3: completing the ROOM-08 checklist renders Pre-Flight Cleared and keeps checkpoint + gate instructions', () => {
  const app = loadRoomApp();
  const solvedAll = {}; for (const r of app.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; app.Store.hydrate({ solvedQuestions: solvedAll });
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.match(engine, /data-preflight-cleared>Pre-Flight Cleared · Proceed to Repo Implementation</);
  app.App.openRoom('room-08');
  const html = app.html();
  assert.match(html, /DRILL-CHECKPOINT\{\.\.\.\}|Architecture readiness|conceptual readiness|Local pacing checkpoint only/i);
  assert.match(html, /scripts\/enforce_eval_gate\.py/);
  assert.match(html, /Verified Artifact Gate/);
  assert.doesNotMatch(html, /Lab Completed/);
  const blueprint = app.PowBlueprint.render('room-08');
  assert.match(blueprint, /PROOF OF WORK BLUEPRINT/);
  assert.match(blueprint, /scripts\/enforce_eval_gate\.py/);
});
