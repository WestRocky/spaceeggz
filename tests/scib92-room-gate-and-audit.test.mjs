import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function routePath(route) {
  const raw = String(route || '/');
  if (raw.startsWith('#/')) return raw.slice(1).split('?')[0] || '/';
  return raw.split('?')[0] || '/';
}

function createSandbox(initialHash = '#/command-hq') {
  const storage = new Map();
  const mainEl = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const replacedHashes = [];
  const locationObj = { hash: '', pathname: routePath(initialHash), search: '' };
  const applyUrl = (url) => {
    const next = String(url);
    replacedHashes.push(next);
    locationObj.pathname = routePath(next);
    locationObj.hash = '';
  };
  const historyObj = {
    replaceState: (_state, _title, url) => applyUrl(url),
    pushState: (_state, _title, url) => applyUrl(url)
  };
  const documentObj = {
    getElementById: (id) => (id === 'main-content' ? mainEl : null),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    body: { dataset: {}, classList: { toggle: () => {}, add: () => {}, remove: () => {} } }
  };
  const windowObj = {
    AgentBox: { Labs: { render: () => '' } },
    location: locationObj,
    history: historyObj,
    scrollTo: () => {},
    addEventListener: () => {},
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear()
    }
  };
  const sandbox = {
    window: windowObj,
    document: documentObj,
    location: locationObj,
    history: historyObj,
    localStorage: windowObj.localStorage,
    console,
    setTimeout,
    clearTimeout,
    URLSearchParams,
    encodeURIComponent,
    decodeURIComponent
  };
  vm.createContext(sandbox);
  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/roomVideos.js',
    'public/js/data/roomPrimers.js',
    'public/js/roomPhase.js',
    'public/js/powBlueprint.js',
    'public/js/state/store.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return {
    AgentBox: sandbox.window.AgentBox,
    mainEl,
    locationObj,
    replacedHashes,
    storage
  };
}

function solveRoom(AgentBox, roomId, count = 3) {
  const room = AgentBox.DATA.rooms.find((r) => r.id === roomId);
  const qs = room.tasks.flatMap((t) => t.questions);
  const st = AgentBox.Store.exportState();
  st.solvedQuestions = st.solvedQuestions || {};
  for (let i = 0; i < count; i++) {
    st.solvedQuestions[qs[i].id] = true;
  }
  AgentBox.Store.hydrate(st);
}

test('getRoomGateState enforces sequential 3/3 local completion without requiring Tier 2 PoW', () => {
  const { AgentBox } = createSandbox();
  const { getRoomGateState } = AgentBox.Store;

  assert.deepEqual({ ...getRoomGateState('room-00') }, {
    status: 'UNLOCKED', blockedByRoomId: null, completed: 0, total: 3, remaining: 3
  });
  assert.deepEqual({ ...getRoomGateState('01') }, {
    status: 'LOCKED', blockedByRoomId: 'room-00', completed: 0, total: 3, remaining: 3
  });
  assert.deepEqual({ ...getRoomGateState('room-08') }, {
    status: 'LOCKED', blockedByRoomId: 'room-07', completed: 0, total: 3, remaining: 3
  });
  assert.equal(getRoomGateState('room-99').status, 'LOCKED');
  assert.equal(getRoomGateState('abc').status, 'LOCKED');

  solveRoom(AgentBox, 'room-00', 2);
  assert.deepEqual({ ...getRoomGateState('room-00') }, {
    status: 'UNLOCKED', blockedByRoomId: null, completed: 2, total: 3, remaining: 1
  });
  assert.deepEqual({ ...getRoomGateState('room-01') }, {
    status: 'LOCKED', blockedByRoomId: 'room-00', completed: 2, total: 3, remaining: 1
  });

  solveRoom(AgentBox, 'room-00', 3);
  assert.deepEqual({ ...getRoomGateState('room-00') }, {
    status: 'COMPLETE', blockedByRoomId: null, completed: 3, total: 3, remaining: 0
  });
  assert.deepEqual({ ...getRoomGateState('room-01') }, {
    status: 'UNLOCKED', blockedByRoomId: null, completed: 0, total: 3, remaining: 3
  });
  assert.deepEqual({ ...getRoomGateState('room-02') }, {
    status: 'LOCKED', blockedByRoomId: 'room-01', completed: 0, total: 3, remaining: 3
  });
});

test('hash router guard blocks locked room & PoW routes via replaceState and re-evaluates after localStorage clear', () => {
  const { AgentBox, mainEl, locationObj, replacedHashes, storage } = createSandbox('#/room/04');
  assert.equal(AgentBox.App.parseHash('#/room/99').view, 'not-found');
  assert.equal(AgentBox.App.parseHash('#/room/abc').view, 'not-found');
  assert.equal(AgentBox.App.parseHash('#/room/01/pow/extra').view, 'not-found');

  AgentBox.App.openRoom('room-04');
  assert.equal(locationObj.pathname, '/room/04');
  assert.ok(mainEl.innerHTML.includes('data-room-preview-banner="room-04"'));
  assert.ok(mainEl.innerHTML.includes('ROOM-04 is locked. Complete ROOM-03 (0/3 done — 3/3 remaining) to continue sequentially.'));

  // Read-only Reviewer Preview allows inspecting locked PoW blueprints while room workspace stays locked
  AgentBox.App.openPow('room-01');
  assert.equal(locationObj.pathname, '/room/01/pow');
  assert.ok(mainEl.innerHTML.includes('data-pow-readonly-banner="room-01"'));

  solveRoom(AgentBox, 'room-00', 3);
  AgentBox.App.openRoom('room-01');
  assert.equal(locationObj.pathname, '/room/01');

  storage.clear();
  AgentBox.App.openRoom('room-01');
  assert.equal(locationObj.pathname, '/room/01');
  assert.ok(mainEl.innerHTML.includes('data-room-preview-banner="room-01"'));
  assert.ok(mainEl.innerHTML.includes('ROOM-01 is locked'));
});

test('Learning Path locked cards render disabled CTA, dimmed PoW label, and static Prerequisites & Syllabus drawer', () => {
  const { AgentBox, mainEl } = createSandbox('#/learning-path');
  AgentBox.App.navigate('rooms');
  const html = mainEl.innerHTML;
  assert.ok(html.includes('LOCKED · Complete ROOM-00 (3/3 remaining)'));
  assert.ok(html.includes('data-pow-reviewer-preview="room-01"'));
  assert.ok(html.includes('Reviewer Preview (Read-Only) →'));
  assert.equal(html.includes('PoW unavailable until unlocked'), false);
  assert.ok(html.includes('<details class="room-syllabus-drawer" data-locked-syllabus="room-01">'));
  assert.ok(html.includes('<summary>Prerequisites &amp; Syllabus</summary>'));
  const start = html.indexOf('<details class="room-syllabus-drawer" data-locked-syllabus="room-01">');
  const end = html.indexOf('</details>', start);
  const drawer = html.slice(start, end);
  assert.equal(/<input|type="checkbox"/i.test(drawer), false);
});

test('Command HQ CTAs dynamically follow getRoomGateState(01) across 0/3, 2/3, and 3/3', () => {
  const { AgentBox, mainEl } = createSandbox('#/command-hq');

  AgentBox.App.navigate('dashboard');
  assert.ok(mainEl.innerHTML.includes('data-open-room="room-00" data-hq-hero-room-cta>Enter Room 00 →<'));
  assert.ok(mainEl.innerHTML.includes('data-open-room="room-00" data-hq-postmortem-room-cta>Complete Room 00 (0/3) to unlock Room 01 →<'));

  solveRoom(AgentBox, 'room-00', 2);
  AgentBox.App.navigate('dashboard');
  assert.ok(mainEl.innerHTML.includes('data-open-room="room-00" data-hq-hero-room-cta>Continue Room 00 (2/3) →<'));
  assert.ok(mainEl.innerHTML.includes('data-open-room="room-00" data-hq-postmortem-room-cta>Complete Room 00 (2/3) to unlock Room 01 →<'));

  solveRoom(AgentBox, 'room-00', 3);
  AgentBox.App.navigate('dashboard');
  assert.ok(mainEl.innerHTML.includes('data-open-room="room-01" data-hq-hero-room-cta>Enter Room 01 →<'));
  assert.ok(mainEl.innerHTML.includes('data-open-room="room-01" data-hq-postmortem-room-cta>Enter Room 01: Indirect Multi-Turn Injection &amp; Taint-Tracked Verifiers →<'));
});

test('Part B audit fixes: QuickNav, Badges/Dossier copy, telemetry, footer middots, and room copy parity', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const attackBox = readFileSync('public/js/components/attackBox.js', 'utf8');
  const powBp = readFileSync('public/js/powBlueprint.js', 'utf8');
  const pb = readFileSync('public/js/data/playbookData.js', 'utf8');
  const rv = readFileSync('public/js/data/roomVideos.js', 'utf8');
  const rp = readFileSync('public/js/roomPhase.js', 'utf8');
  const op = readFileSync('public/js/operatorProfile.js', 'utf8');

  const qnStart = html.indexOf('class="attackbox-routes"');
  const qnEnd = html.indexOf('</nav>', qnStart);
  const quicknavSection = html.slice(qnStart, qnEnd);
  assert.equal((quicknavSection.match(/>Field Manual<\/a>/g) || []).length, 1);
  assert.equal(quicknavSection.includes('href="/codex"'), false);
  assert.ok(app.includes("codex: 'codex'"));

  assert.equal(app.includes('The Engineering Codex stays readable'), false);
  assert.ok(app.includes('The Field Manual stays readable without an account.'));
  assert.ok(attackBox.includes('jumping across rooms, Example portfolio, and audit views'));
  assert.ok(powBp.includes('href="/operator/reference">Example portfolio</a>'));
  assert.equal(powBp.includes('>Dossier</a>'), false);

  assert.ok(app.includes('$${Number(structured.costPer1kSuccessUsd).toFixed(4)} / 1K runs'));
  assert.ok(app.includes('Python 3.12+ · Git &amp; GitHub Actions · JSON Schema / Pydantic · basic REST/LLM API error handling · CLI debugging'));
  assert.ok(app.includes('schema_structured_output 15/15, prompt_injection_boundary 20/20, fail_closed_connector 15/15, idempotency_concurrency 10/10'));
  assert.ok(op.includes('schema_structured_output 15/15, prompt_injection_boundary 20/20, fail_closed_connector 15/15, idempotency_concurrency 10/10'));
  assert.ok(op.includes('<code>schema_structured_output</code>'));
  assert.ok(op.includes('<code>prompt_injection_boundary</code>'));
  assert.ok(op.includes('<code>fail_closed_connector</code>'));
  assert.match(html, /Example portfolio<\/a>\s*<a href="\/privacy">Privacy Policy<\/a>\s*<a href="\/terms">Terms of Service<\/a>\s*<a href="\/about">About<\/a>\s*<a href="\/faq">FAQ<\/a>\s*<a href="\/glossary">Glossary<\/a>\s*<a href="\/contact">Contact & Support<\/a>/);

  assert.ok(pb.includes('Fail-Closed Triage & Verifier Contract'));
  assert.ok(pb.includes('maps to <code>src/verifier.py</code>'));
  assert.ok(rv.includes('Room 05 // Metered Model Routing & Cost Governance'));
  assert.ok(rp.includes("if (room && room.id === 'room-08') return 'Phase 2 · Engineering Crucible (GitHub Repo · CI-Gated)';"));
});
