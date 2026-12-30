import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { verifyArtifactRequest } from '../functions/_lib/verifyArtifact.js';

const read = (p) => readFileSync(p, 'utf8');

function load() {
  const elements = {};
  const make = () => ({
    children: [], className: '', textContent: '', scrollTop: 0, scrollHeight: 0,
    appendChild(child) { this.children.push(child); },
    set innerHTML(v) { if (v === '') this.children = []; },
    get innerHTML() { return ''; }
  });
  elements['attackbox-output'] = make();
  const sandbox = {
    console, Date, JSON, Math, Number, String, Array, Object, Set, Map, RegExp, Boolean,
    setTimeout: () => 0,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      getElementById: (id) => elements[id] || null,
      createElement: make,
      addEventListener() {}
    },
    location: { hash: '', pathname: '/command-hq' },
    addEventListener() {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.AgentBox = {};
  vm.createContext(sandbox);
  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/drillCheckpoint.js',
    'public/js/data/playbookData.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/complianceMappings.js',
    'public/js/room00Lab.js',
    'public/js/powBlueprint.js',
    'public/js/state/store.js',
    'public/js/components/attackBox.js'
  ]) vm.runInContext(read(file), sandbox, { filename: file });
  return { AB: sandbox.AgentBox, sandbox, output: elements['attackbox-output'] };
}

test('ROOM-00 Task 3, Verified Artifact Gate, and PoW blueprint share one contract', () => {
  const { AB, sandbox } = load();
  const room = AB.DATA.rooms.find((r) => r.id === 'room-00');
  const state = AB.Store.getState();
  const app = read('public/js/app.js');
  const start = app.indexOf('  function renderArtifactGate(room, st) {');
  const end = app.indexOf('  function renderFlagDock(room, st) {');
  assert.ok(start >= 0 && end > start);
  vm.runInContext('function escapeHtml(v) { return String(v ?? ""); }\n' + app.slice(start, end) + '\nglobalThis.renderGateForTest = renderArtifactGate;', sandbox);
  const gate = sandbox.renderGateForTest(room, state);
  const workspace = AB.Room00Lab.renderWorkspace(room, state, { renderArtifactGate: sandbox.renderGateForTest });
  const task3 = workspace.slice(workspace.indexOf('data-r00-task="3"'), workspace.length);
  const pow = AB.PowBlueprint.render('room-00');

  for (const html of [task3, gate, pow]) {
    for (const value of [
      '.github/workflows/room00-gate.yml',
      '15 deterministic pytest tests',
      'test_malformed_input',
      'test_silent_skip',
      'test_capability_boundary',
      'test_benign_invariants',
      'ROOM00-VERIFIED:&lt;12-hex&gt;'
    ]) assert.ok(html.includes(value), 'missing ' + value);
  }
  assert.equal(task3.split('ROOM-00 verification contract:').length - 1, 1);
  assert.equal(task3.split('Accepted alternate:').length - 1, 1);
  assert.ok(task3.slice(task3.indexOf('<section class="poW-gate"')).includes('ROOM-00 verification contract:'));
  assert.doesNotMatch(gate, /DRILL-CHECKPOINT|agent-evals\.yml|25 tests|test_schema|test_injection|test_fail_closed/);
  assert.equal(AB.POW_BLUEPRINTS.blueprintFor('room-00').sampleReceipt.payload.workflow_hash,
    '<sha256 of .github/workflows/room00-gate.yml at head_sha>');
  assert.equal(AB.POW_BLUEPRINTS.blueprintFor('room-01').sampleReceipt.payload.workflow_hash,
    '<sha256 of .github/workflows/room01-gate.yml at head_sha>');

  const other = AB.DATA.rooms.find((r) => r.id === 'room-01');
  assert.match(sandbox.renderGateForTest(other, state), /50 tests/);
  assert.doesNotMatch(AB.Room00Lab.NAIVE_HANDLER_PYTHON, /evt_04|evt_07|evt_11|BUG [123]/);
});

test('ROOM-00 workflow is accepted only for ROOM-00 and still requires canonical hashes', async () => {
  const workflow = 'name: Room 00\n';
  const gate = 'print("gate")\n';
  const hash = (v) => createHash('sha256').update(v).digest('hex');
  const env = {
    VERIFICATION_SIGNING_SECRET: 'test-secret',
    EXPECTED_WORKFLOW_SHA256: hash(workflow),
    EXPECTED_GATE_SCRIPT_SHA256: hash(gate)
  };
  const fetchImpl = async (url) => {
    const href = String(url);
    if (href.includes('/actions/runs/')) return Response.json({
      status: 'completed', conclusion: 'success', event: 'push',
      path: '.github/workflows/room00-gate.yml',
      head_sha: 'a'.repeat(40),
      repository: { full_name: 'learner/repo' },
      head_repo: undefined,
      head_repository: { full_name: 'learner/repo' }
    });
    return new Response(href.includes('/scripts/') ? gate : workflow);
  };
  const body = {
    room_id: 'room-00',
    github_run_url: 'https://github.com/learner/repo/actions/runs/1',
    claimed_github_username: 'learner'
  };
  assert.equal((await verifyArtifactRequest(body, env, { fetchImpl })).ok, true);
  assert.equal((await verifyArtifactRequest({ ...body, room_id: 'room-01' }, env, { fetchImpl })).status, 422);
  assert.equal((await verifyArtifactRequest(body, { ...env, EXPECTED_WORKFLOW_SHA256: '0'.repeat(64) }, { fetchImpl })).status, 422);
});

test('QuickNav exposes only navigation commands and rejects removed commands', () => {
  const { AB, sandbox, output } = load();
  const opened = [];
  AB.App = { openRoom: (id) => opened.push(id) };
  const run = (cmd) => {
    output.children = [];
    AB.AttackBox.runCommand(cmd);
    return output.children.map((c) => c.textContent).join('\n');
  };
  const help = run('help');
  for (const cmd of ['help', 'rooms', 'open <room-id>', 'command-hq', 'learning-path', 'clear']) {
    assert.ok(help.includes(cmd), cmd);
  }
  const removed = ['check-n8n', 'audit-lab', 'export-cos', 'ls', 'cat', 'scan-inbox', 'whoami', 'status'];
  for (const cmd of removed) {
    assert.equal(help.split(/[\s,]+/).includes(cmd), false, cmd);
    assert.match(run(cmd), /Command not found/);
  }
  assert.match(run('rooms'), /room-09/);
  run('open room-01');
  run('open ROOM-00');
  assert.deepEqual(opened, ['room-01', 'room-00']);
  run('field-manual');
  assert.equal(sandbox.location.pathname, '/field-manual');
  run('constructor');
  assert.equal(sandbox.location.pathname, '/field-manual');
  run('clear');
  assert.equal(output.children.length, 0);
});

test('compliance crosswalk reads the canonical provenance commit', () => {
  const { AB } = load();
  const manifest = JSON.parse(read('public/data/provenance_manifest.json'));
  const mappings = JSON.stringify(AB.COMPLIANCE_MAPPINGS);
  assert.ok(AB.COMPLIANCE_MAPPINGS.evidenceLinks.repoBase.endsWith('/' + manifest.commit_sha));
  assert.ok(AB.COMPLIANCE_MAPPINGS.fedrampCmmcPack.items[0].provenanceStatus.includes(manifest.commit_sha));
  assert.equal(mappings.includes('01a0f3c4c353b1052e535ab9426ba8a86e9aaabd'), false);
  assert.doesNotMatch(mappings, /7-Day Sunset|Home Lab|6 Cyber Hygiene|n8n/i);
  assert.equal(AB.Provenance.pytestSummary(),
    manifest.totals.passed + '/' + manifest.totals.tests + ' pytest tests (' + manifest.totals.assertions.toLocaleString('en-US') + ' static assertions)');
});
