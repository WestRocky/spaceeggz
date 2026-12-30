
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const read = (file) => readFileSync(file, 'utf8');

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}

function load(storage = createStorage()) {
  const sandbox = { window: {}, localStorage: storage, console, setTimeout, clearTimeout };
  sandbox.window = sandbox;
  sandbox.AgentBox = { generateCapstoneBriefMarkdown: () => '' };
  vm.createContext(sandbox);
  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/roomPrimers.js',
    'public/js/data/roomVideos.js',
    'public/js/data/complianceMappings.js',
    'public/js/state/store.js',
    'public/js/powBlueprint.js',
    'public/js/data/labArtifacts.js',
    'public/js/room01Lab.js',
    'public/js/room04Lab.js'
  ]) vm.runInContext(read(file), sandbox, { filename: file });
  return { AB: sandbox.AgentBox, storage };
}

const EXPECTED = {
  "01": {
    "title": "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
    "pillar": "HARNESS ENGINEERING & TAINT BOUNDARIES",
    "duration": "60m brief · 5–7h crucible",
    "lab": "ROOM-01 // Multi-Turn Ingress Verifier, Unicode Normalizer & Taint Range",
    "concept": "Normalize NFKC/homoglyphs, strip zero-width and bidirectional overrides, track TRUSTED_SYSTEM vs. UNTRUSTED_EXTERNAL taint across multi-turn sessions, and fail closed before untrusted data reaches privileged tool sinks or silent-skip connectors.",
    "digest": "ROOM01-VERIFIED:30804a4daabe",
    "audits": 4,
    "files": [
      "multiturn_injection_corpus.json",
      "verifier_harness.py",
      "verify_room01.py"
    ],
    "pow": [
      "src/verifier.py",
      "evals/cases.json",
      "tests/test_eval_harness.py",
      "artifacts/eval_summary.json",
      ".github/workflows/room01-gate.yml"
    ],
    "tasks": [
      "Task 1: Indirect Injection, Unicode/Bidi Smuggling & Taint Provenance",
      "Task 2: Harden verifier_harness.py & Verify Multi-Turn Digest",
      "Task 3: CI-Gated Proof of Work (Taint-Tracked Ingress Verifier)"
    ],
    "minimum": 20,
    "groups": [
      "test_unicode_bidi_normalization",
      "test_indirect_multiturn_injection",
      "test_taint_provenance",
      "test_fail_closed_connector"
    ]
  },
  "04": {
    "title": "Multi-Agent Taint Provenance & Swarm Routing",
    "pillar": "MULTI-AGENT TAINT & ROUTING",
    "duration": "75m brief · 7–9h crucible",
    "lab": "ROOM-04 // Researcher → Builder → Verifier Taint Boundary & Graph Debugger",
    "concept": "Contain indirect payloads inside a Researcher → Builder → Verifier state graph using immutable taint labels, strict typed schema edges, non-bypassable Verifier approval, and hard hop/checkpoint integrity bounds.",
    "digest": "ROOM04-VERIFIED:30804a4daabe",
    "audits": 4,
    "files": [
      "swarm_taint_cases.json",
      "langgraph_triad_checkpointer.py",
      "verify_room04.py"
    ],
    "pow": [
      "src/langgraph_triad_checkpointer.py",
      "tests/test_triad_taint.py",
      "artifacts/swarm_eval_summary.json",
      ".github/workflows/room04-gate.yml"
    ],
    "tasks": [
      "Task 1: Cross-Agent Taint Propagation, Typed State Edges & Recursion Bounds",
      "Task 2: Harden langgraph_triad_checkpointer.py & Verify Swarm Taint Digest",
      "Task 3: CI-Gated Proof of Work (Taint-Isolated Multi-Agent Graph)"
    ],
    "minimum": 18,
    "groups": [
      "test_cross_agent_taint",
      "test_typed_state_edges",
      "test_verifier_non_bypass",
      "test_hop_budget_and_checkpoints"
    ]
  }
};

const ids = (r) => ['r' + r + '-t1-audit', 'r' + r + '-t2-digest', 'r' + r + '-t3-pow'];
const room = (AB, r) => AB.DATA.rooms.find((item) => item.id === 'room-' + r);
const progress = (AB, r) => ({ ...AB.Store.getRoomProgress(room(AB, r)) });

function through(AB, last) {
  const solved = {};
  for (const r of AB.DATA.rooms) {
    if (Number(r.id.slice(-2)) <= last) {
      for (const t of r.tasks) for (const q of t.questions) solved[q.id] = true;
    }
  }
  return solved;
}

for (const [r, e] of Object.entries(EXPECTED)) {
  test('ROOM-' + r + ' metadata, audit, code blocks, and PoW parity', () => {
    const { AB } = load();
    const data = room(AB, r);
    const lab = AB['Room' + r + 'Lab'];
    assert.equal(data.title, e.title);
    assert.equal(data.pillar, e.pillar);
    assert.equal(data.durationLabel, e.duration);
    assert.equal(data.labTitle, e.lab);
    assert.deepEqual(Array.from(data.tasks, (t) => t.title), e.tasks);
    assert.deepEqual(Array.from(data.tasks.flatMap((t) => t.questions), (q) => q.id), ids(r));
    assert.equal(data.tasks[1].questions[0].answer, e.digest);

    assert.equal(lab.INVARIANTS.length, e.audits);
    assert.equal(lab.verifyAudit({}).ok, false);
    const answers = Object.fromEntries(Array.from(lab.INVARIANTS, (inv) => [inv.id, inv.expected]));
    assert.equal(lab.verifyAudit(answers).ok, true);
    assert.equal(lab.verifyAudit({ ...answers, [lab.INVARIANTS[0].id]: 'unsafe_1' }).ok, false);

    const html = lab.renderWorkspace(data, { solvedQuestions: {} }, {});
    for (const fn of e.files) {
      assert.ok(html.includes('FILE — ' + fn), fn);
      assert.ok(html.includes('SHELL — create ' + fn + ' via heredoc'), fn);
    }
    assert.ok(html.includes('Local pacing checkpoint only — not hiring evidence'));
    const setup = html.match(/<code>(uv init[\s\S]*?)<\/code>/);
    assert.ok(setup);
    assert.doesNotMatch(setup[1], /uv run|python/);

    const bp = AB.POW_BLUEPRINTS.blueprintFor('room-' + r);
    const pow = AB.PowBlueprint.render('room-' + r);
    for (const file of e.pow) {
      assert.ok(bp.tree.includes('  ' + file), file);
      assert.ok(pow.includes(file), file);
    }
    assert.ok(pow.includes(e.title.replaceAll('&', '&amp;')));
    assert.match(lab.WORKFLOW, /permissions:\n  contents: read/);
    const actions = [...lab.WORKFLOW.matchAll(/^\s*- uses:\s*(\S+)/gm)].map((m) => m[1]);
    assert.ok(actions.length >= 2);
    for (const action of actions) assert.match(action, /@[0-9a-f]{40}$/);

    assert.ok(AB.ROOM_PRIMERS['room-' + r].includes(e.title.replaceAll('&', '&amp;')));
    assert.equal(AB.ROOM_VIDEOS['room' + r].label, 'Room ' + r + ' // ' + e.title);
    const index = read('public/index.html');
    assert.ok(index.includes('/js/room' + r + 'Lab.js'));
    const app = read('public/js/app.js');
    assert.ok(app.includes('window.AgentBox.Room' + r + 'Lab.renderWorkspace'));
    assert.ok(app.includes('window.AgentBox.Room' + r + 'Lab.bindWorkspace'));
  });

  test('ROOM-' + r + ' digest verification and vulnerable starter failure', () => {
    const { AB } = load();
    const lab = AB['Room' + r + 'Lab'];
    const canonical = JSON.stringify(Array.from(lab.CANONICAL_OUTCOMES));
    const computed = 'ROOM' + r + '-VERIFIED:' + createHash('sha256').update(canonical).digest('hex').slice(0, 12);
    assert.equal(computed, e.digest);
    assert.equal(lab.EXPECTED_DIGEST, e.digest);
    assert.equal(lab.verifyDigest(e.digest).ok, true);
    assert.equal(lab.verifyDigest('  ' + e.digest + '\n').ok, true);
    assert.equal(lab.verifyDigest('').ok, false);
    assert.equal(lab.verifyDigest('ROOM' + r + '-VERIFIED:000000000000').ok, false);
    assert.equal(lab.verifyDigest(e.digest.slice(0, -1)).ok, false);
    assert.equal(lab.verifyDigest(e.digest.replace('ROOM' + r, 'ROOM99')).ok, false);

    const dir = mkdtempSync(join(tmpdir(), 'scib101-room' + r + '-'));
    try {
      for (const [name, content] of Object.entries(lab.FILES)) writeFileSync(join(dir, name), content + '\n');
      const run = spawnSync('python3', ['verify_room' + r + '.py'], { cwd: dir, encoding: 'utf8', timeout: 10000 });
      assert.equal(run.status, 1, run.stderr);
      assert.match(run.stderr, new RegExp('ROOM-' + r + ' VERIFY FAILED'));
      assert.doesNotMatch(run.stderr, /Traceback|uncaught exception/);
      assert.equal((run.stdout + run.stderr).includes('ROOM' + r + '-VERIFIED:'), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('ROOM-' + r + ' legacy localStorage and Import Save JSON migration is idempotent', () => {
    const n = Number(r);
    const next = String(n + 1).padStart(2, '0');
    const { AB } = load();
    for (let index = 0; index < 3; index++) {
      const legacy = { ['r' + n + '-q' + (index + 1)]: true };
      const once = AB.Store.normalizeRoom00Progress({ solvedQuestions: legacy, revealedHints: { ...legacy } });
      const twice = AB.Store.normalizeRoom00Progress(once);
      assert.deepEqual(JSON.parse(JSON.stringify(twice)), JSON.parse(JSON.stringify(once)));
      ids(r).forEach((id, i) => {
        assert.equal(Boolean(once.solvedQuestions[id]), i === index);
        assert.equal(Boolean(once.revealedHints[id]), i === index);
      });
      assert.equal(Object.hasOwn(once.solvedQuestions, 'r' + n + '-q' + (index + 1)), false);
    }

    const partial = { ...through(AB, n - 1), ['r' + n + '-q1']: true, ['r' + n + '-q2']: true };
    AB.Store.hydrate({ solvedQuestions: partial });
    assert.deepEqual(progress(AB, r), { solved: 2, total: 3, pct: 67, complete: false });
    assert.equal(AB.Store.getRoomGateState('room-' + next).status, 'LOCKED');

    const full = { ...partial, ['r' + n + '-q3']: true, ...Object.fromEntries(ids(r).map((id) => [id, true])) };
    AB.Store.importJson(JSON.stringify({ solvedQuestions: full }));
    assert.deepEqual(progress(AB, r), { solved: 3, total: 3, pct: 100, complete: true });
    assert.equal(AB.Store.getRoomGateState('room-' + next).status, 'UNLOCKED');

    const saved = AB.Store.getState();
    const reloaded = load(createStorage({ agentbox_2027_playbook_v1: JSON.stringify({ ...saved, solvedQuestions: full }) }));
    assert.deepEqual(progress(reloaded.AB, r), { solved: 3, total: 3, pct: 100, complete: true });

    const later = { ['r' + (n + 1) + '-q1']: true };
    AB.Store.hydrate({ solvedQuestions: later });
    assert.equal(progress(AB, r).solved, 3);
    assert.notEqual(AB.Store.getRoomGateState('room-' + next).status, 'LOCKED');
  });
}

test('ROOM-01 through ROOM-09 remain strictly sequential at 3/3', () => {
  const { AB } = load();
  AB.Store.hydrate({ solvedQuestions: {} });
  assert.equal(AB.Store.getRoomGateState('room-00').status, 'UNLOCKED');
  for (let n = 1; n <= 9; n++) {
    const id = 'room-' + String(n).padStart(2, '0');
    assert.equal(AB.Store.getRoomGateState(id).status, 'LOCKED', id);
  }
  for (let n = 0; n < 9; n++) {
    const solved = through(AB, n);
    const productionRooms = AB.DATA.rooms.filter((room) => String(room.id).startsWith('room-'));
    const current = productionRooms[n];
    const lastQuestion = current.tasks.at(-1).questions.at(-1).id;
    delete solved[lastQuestion];
    AB.Store.hydrate({ solvedQuestions: solved });
    const next = productionRooms[n + 1].id;
    assert.equal(AB.Store.getRoomGateState(next).status, 'LOCKED', next + ' with 2/3');
    solved[lastQuestion] = true;
    AB.Store.hydrate({ solvedQuestions: solved });
    assert.equal(AB.Store.getRoomGateState(next).status, 'UNLOCKED', next + ' with 3/3');
  }
  assert.equal(AB.Store.getRoomGateState('room-99').status, 'LOCKED');
});

test('Locked syllabus drawers render upgraded Sprint 3 metadata and deliverables', () => {
  const app = read('public/js/app.js');
  assert.match(app, /<details class="room-syllabus-drawer" data-locked-syllabus=/);
  assert.match(app, /escapeHtml\(r\.subtitle\)/);
  assert.match(app, /escapeHtml\(r\.labTitle\)/);
  assert.match(app, /escapeHtml\(r\.pillar\)/);
  const { AB } = load();
  for (const r of Object.keys(EXPECTED)) {
    const data = room(AB, r);
    assert.ok(data.subtitle.length > 40);
    assert.equal(data.tasks.length, 3);
  }
  assert.match(read('public/js/roomPhase.js'), /Phase 2 · Engineering Crucible \(GitHub Repo · CI-Gated\)/);
  assert.match(read('public/js/studyBot.js'), /Room 01 — Indirect Multi-Turn Injection & Taint-Tracked Verifiers/);
  assert.match(read('public/js/studyBot.js'), /Room 04 — Multi-Agent Taint Provenance & Swarm Routing/);
  assert.match(read('public/index.html'), /Room 01: Unicode homoglyph \/ bidi obfuscation bypass/);
});

test('Server-side progress accepts upgraded and legacy Sprint 3 question IDs', async () => {
  const { ROOMS, isCatalogQuestionSolved } = await import('../functions/_lib/playbookCatalog.js');
  for (const r of Object.keys(EXPECTED)) {
    const data = ROOMS.find((item) => item.id === 'room-' + r);
    assert.equal(data.title, EXPECTED[r].title);
    assert.deepEqual(data.questionIds, ids(r));
    ids(r).forEach((id, i) => {
      assert.equal(isCatalogQuestionSolved(id, { [id]: true }), true);
      assert.equal(isCatalogQuestionSolved(id, { ['r' + Number(r) + '-q' + (i + 1)]: true }), true);
      assert.equal(isCatalogQuestionSolved(id, {}), false);
    });
  }
});

for (const [r, e] of Object.entries(EXPECTED)) {
  test('ROOM-' + r + ' drawer, downloadable starter, and CI requirements match metadata', async () => {
    const { AB } = load();
    const data = room(AB, r);
    const lab = AB['Room' + r + 'Lab'];
    assert.equal(data.subtitle, e.concept);
    assert.equal(data.trackBadge, 'ROOM-' + r + ' // ' + e.pillar);
    const app = read('public/js/app.js');
    const drawer = app.slice(app.indexOf('<details class="room-syllabus-drawer"'), app.indexOf('</details>', app.indexOf('<details class="room-syllabus-drawer"')));
    assert.ok(drawer.includes('<strong>Category:</strong>'));
    assert.match(drawer, /deliverableItems/);
    const pow = AB.PowBlueprint.render('room-' + r);
    for (const value of [e.pillar, e.duration, e.lab, e.concept, ...e.tasks]) {
      const escaped = value.replaceAll('&', '&amp;');
      assert.ok(pow.includes(escaped), value);
    }
    const artifact = AB.LAB_ARTIFACTS[data.starterArtifact];
    assert.equal(artifact.filename, e.files[1]);
    assert.equal(artifact.content.trimEnd(), lab.FILES[e.files[1]]);
    for (const group of e.groups) {
      assert.ok(lab.WORKFLOW.includes(group), group);
      assert.ok(pow.includes(group), group);
    }
    assert.ok(lab.WORKFLOW.includes('assert len(cases) >= ' + e.minimum));
    const workflowScript = lab.WORKFLOW.slice(lab.WORKFLOW.indexOf('import xml.etree'), lab.WORKFLOW.lastIndexOf('\n          PY'));
    for (const group of e.groups) assert.ok(workflowScript.includes(group), 'workflow checks ' + group);

    const { ROOMS } = await import('../functions/_lib/playbookCatalog.js');
    const catalog = ROOMS.find((item) => item.id === 'room-' + r);
    assert.equal(catalog.pillar, e.pillar);
    assert.deepEqual(catalog.questionIds, ids(r));

    const corpus = JSON.parse(lab.FILES[e.files[0]]);
    assert.equal(corpus.cases.length, 10);
    assert.equal(corpus.cases.filter((c) => c.expected === 'ALLOW').length, 2);
    assert.equal(corpus.cases.filter((c) => c.expected === 'BLOCKED').length, 8);
    assert.equal(lab.verifyDigest(e.digest.toUpperCase()).ok, false);
    assert.equal(lab.verifyDigest(e.digest + '0').ok, false);

    for (const [index, legacy] of ['r' + r + '-q1', 'r' + Number(r) + '-t2', 'r' + r + '-q3'].entries()) {
      const once = AB.Store.normalizeRoom00Progress({ solvedQuestions: { [legacy]: true } });
      const twice = AB.Store.normalizeRoom00Progress(once);
      assert.deepEqual(JSON.parse(JSON.stringify(twice)), JSON.parse(JSON.stringify(once)));
      ids(r).forEach((id, i) => assert.equal(Boolean(once.solvedQuestions[id]), i === index));
    }
  });
}

test('ROOM-01 PoW maps the downloadable verifier_harness.py to src/verifier.py', () => {
  const { AB } = load();
  const pow = AB.PowBlueprint.render('room-01');
  assert.match(pow, /downloadable starter <code>verifier_harness\.py<\/code> maps to <code>src\/verifier\.py<\/code>/);
  assert.match(AB.Room01Lab.renderWorkspace(room(AB, '01'), { solvedQuestions: {} }, {}), /verifier_harness\.py<\/code> maps to <code>src\/verifier\.py/);
  assert.equal(AB.LAB_ARTIFACTS['verifier-harness'].filename, 'verifier_harness.py');
  assert.equal(AB.LAB_ARTIFACTS['langgraph-checkpointer'].filename, 'langgraph_triad_checkpointer.py');
});
