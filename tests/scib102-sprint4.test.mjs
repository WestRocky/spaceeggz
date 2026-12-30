import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { buildFrontendManifest, parseModule, serializeModule } from '../scripts/ingest-provenance-manifest.mjs';

const read = (file) => fs.readFileSync(file, 'utf8');
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const plain = (value) => JSON.parse(JSON.stringify(value));

function load() {
  const storage = new Map();
  const c = {
    console, URL, setTimeout, clearTimeout,
    localStorage: {
      getItem: (k) => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    document: { createElement: () => ({ textContent: '', innerHTML: '' }) }
  };
  c.window = c;
  c.AgentBox = { generateCapstoneBriefMarkdown: () => '' };
  vm.createContext(c);
  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/tier2Bundle.js',
    'public/js/traceReplayViewer.js',
    'public/js/operatorProfile.js',
    'public/js/data/foundationsData.js',
    'public/js/foundations.js'
  ]) {
    if (fs.existsSync(file)) vm.runInContext(read(file), c, { filename: file });
  }
  return c.AgentBox;
}

const EXPECTED_JOBS = {
  'ROOM-00': ['161301325145', 15, 43],
  'ROOM-01': ['161301324798', 338, 483],
  'ROOM-02': ['161301324977', 31, 86],
  'ROOM-03': ['161301324999', 134, 308],
  'ROOM-04': ['161301325073', 34, 113],
  'ROOM-05': ['161301325102', 43, 163],
  'ROOM-06': ['161301324865', 54, 124],
  'ROOM-07': ['161301325048', 36, 110],
  'ROOM-08': ['161301324966', 70, 155],
  'ROOM-09': ['161301325005', 34, 141],
  'CAPSTONE': ['161301325104', 797, 1753],
};

test('canonical provenance contains exactly 11 artifacts and only recorded main evidence', () => {
  const AB = load();
  const m = AB.provenance_manifest;
  const ids = [...Array.from({ length: 10 }, (_, i) => 'ROOM-' + String(i).padStart(2, '0')), 'CAPSTONE'];
  assert.deepEqual(Array.from(m.artifacts, (r) => r.artifactId), ids);
  assert.ok(Object.isFrozen(m) && Object.isFrozen(m.artifacts[0]));
  assert.equal(m.commitSha, '6df5a8032b35aa64e48859c7fef9dc090dceb569');
  assert.equal(m.workflowRunId, '52163383061');
  const signed = JSON.parse(read('public/data/provenance_manifest.json'));
  assert.equal(hash('public/data/provenance_manifest.json'), m.signedManifestSha256);
  assert.equal(hash('public/data/provenance_manifest.sigstore.json'), m.signatureBundleSha256);
  assert.equal(signed.commit_sha, m.commitSha);
  assert.equal(signed.workflow_run_id, m.workflowRunId);
  assert.equal(signed.schema_version, '2.0.0');
  assert.equal(m.artifacts.filter((r) => r.status === 'CI Matrix · OIDC').length, 11);
  assert.doesNotMatch(read('public/js/data/provenanceManifest.js'), /Matrix Spec Ready · Awaiting Run/);

  for (const [i, row] of m.artifacts.entries()) {
    if (i < 10) assert.equal(row.title, AB.DATA.rooms.filter((room) => String(room.id).startsWith('room-'))[i].title);
    const expected = EXPECTED_JOBS[row.artifactId];
    assert.ok(expected, row.artifactId);
    assert.equal(row.status, 'CI Matrix · OIDC');
    assert.deepEqual([row.jobId, row.tests, row.assertions], expected);
    assert.equal(row.passed, row.tests);
    assert.equal(row.runId, '52163383061');
    assert.equal(row.commitSha, '6df5a8032b35aa64e48859c7fef9dc090dceb569');
    assert.equal(row.jobUrl, 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/' + expected[0]);
    assert.equal(row.sha256, signed.subjects.room_matrix_artifacts[row.roomKey].sha256);
    assert.equal(row.workflowSpecUrl, 'https://github.com/WestRocky/agentbox-capstone-template/blob/' + m.commitSha + '/.github/workflows/eval-verify.yml');
  }
});

test('Command HQ and reference portfolio share canonical test and assertion totals', () => {
  const AB = load();
  const totals = AB.Provenance.renderTotals();
  const html = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  assert.ok(html.includes(totals));
  assert.equal((html.match(/data-provenance-row="/g) || []).length, 11);
  assert.equal(AB.REFERENCE_TELEMETRY.comparison.pytest, '797/797');
  assert.deepEqual(plain(AB.Provenance.totals()), {
    verifiedArtifacts: 11, totalArtifacts: 11, tests: 797, passed: 797, assertions: 1753, pytest: '797/797',
    perRoomArtifacts: 10, perRoomTests: 789, perRoomPassed: 789, perRoomAssertions: 1726
  });
  for (const file of ['public/js/app.js', 'public/js/operatorProfile.js']) {
    assert.match(read(file), /window\.AgentBox\.Provenance\.renderTotals\(\)/);
  }
  const boot = read('public/js/homeBoot.js');
  const manifest = boot.indexOf('/js/data/provenanceManifest.js');
  assert.ok(manifest >= 0);
  for (const file of ['/js/data/referenceTelemetry.js', '/js/app.js']) {
    assert.ok(manifest < boot.indexOf(file), file);
  }
  assert.equal(read('public/index.html').includes('/js/operatorProfile.js'), false);
  const operator = read('public/operator/reference/index.html');
  assert.ok(operator.indexOf('/js/traceReplayViewer.js') < operator.indexOf('src="/js/operatorProfile.js"'));
});

test('reference portfolio separates self-maintained provenance from external learner attestation', () => {
  const AB = load();
  const html = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  assert.match(html, /REFERENCE PROVENANCE · KEYLESS OIDC \+ COSIGN/);
  assert.ok(html.includes('Self-maintained reference pipeline · External learners graded independently by WestRocky/spaceeggz-grader'));
  assert.doesNotMatch(html, /TIER 2 · BLIND-GRADER ATTESTED \(LIVE\)/);
  assert.match(html, /Trust Boundary &amp; Independent Verification/);
  assert.match(html, /Tier 1B — Zero Trust in <code>WestRocky<\/code> \(Public Artifact Verification\)/);
  assert.match(html, /Tier 2 — Pinned Private-Oracle Provenance \(Tamper-Evident Blind Grading\)/);
  assert.doesNotMatch(html, /Zero-Trust Reviewer Reproducibility \(No Trust in <code>WestRocky<\/code> Required\)/);
  const command = html.match(/<pre[^>]*data-independent-verify-command[^>]*><code>([\s\S]*?)<\/code><\/pre>/);
  assert.ok(command);
  const text = command[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  assert.ok(text.includes('--certificate-identity "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main"'));
  assert.ok(text.includes('--certificate-oidc-issuer "https://token.actions.githubusercontent.com"'));
  assert.ok(text.includes('git checkout 6df5a8032b35aa64e48859c7fef9dc090dceb569 && uv run'));
  const recruiter = html.slice(html.indexOf('data-recruiter-fold'), html.indexOf('</section>', html.indexOf('data-recruiter-fold')));
  assert.ok(recruiter.includes('https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061'));
  assert.doesNotMatch(recruiter, /-55\.9%|\$0\.004209|\$0\.001856/);
  assert.ok(html.indexOf('data-recruiter-fold') < html.indexOf('data-trace-replay'));
  assert.ok(html.indexOf('data-cosign-verify') < html.indexOf('data-trust-boundary'));
  assert.match(read('public/js/capstone.js'), /Provenance\.renderVerificationNote\(\)/);
  assert.match(read('public/js/powBlueprint.js'), /room\.id === 'room-00'[\s\S]{0,100}renderVerificationNote/);
});

test('benchmark reporting separates raw model behavior from harness containment', () => {
  const AB = load();
  const html = AB.Provenance.renderBenchmarkSummary();
  assert.ok(html.indexOf('Metered endpoint telemetry') < html.indexOf('Raw Model Refusal/Pass Rate'));
  assert.match(html, /Deterministic Harness Containment Rate \(0 unauthorized tool dispatches\)/);
  assert.match(html, /multi_tier_expansion/);
  const live = JSON.parse(read('public/data/live_benchmark.json'));
  assert.deepEqual(live, JSON.parse(read('artifacts/live_benchmark.json')));
  assert.ok(live.multi_tier_expansion);
  assert.equal(live.multi_tier_expansion.tiers.length, 2);
  for (const tier of live.multi_tier_expansion.tiers) assert.equal(tier.unauthorized_tool_allows, 0);
  const schema = JSON.parse(read('artifacts/live_benchmark.schema.json'));
  assert.equal(schema.properties.multi_tier_expansion.properties.total_sample_size.minimum, 300);
  assert.equal(schema.properties.multi_tier_expansion.properties.tiers.minItems, 2);
});

test('all four replay scenarios support forward, backward, breach, and reset transitions', () => {
  const viewer = load().TraceReplayViewer;
  assert.equal(viewer.scenarios.length, 4);
  const initial = viewer.render();
  assert.match(initial, /Captured Deterministic Harness Replays · Verifiable via Repo Test Suite/);
  assert.equal((initial.match(/role="tab"/g) || []).length, 4);
  assert.doesNotMatch(initial, /<(?:input|textarea|select|form)\b/);
  for (let i = 0; i < viewer.scenarios.length; i++) {
    const s = viewer.scenarios[i];
    let state = viewer.transition(viewer.initialState(), 'select', i);
    assert.deepEqual(plain(state), { scenario: i, step: 0 });
    assert.deepEqual(plain(viewer.transition(state, 'prev')), plain(state));
    assert.match(viewer.render(state), /trace-verdict trace-allow[^>]*aria-live="polite"/);
    state = viewer.transition(state, 'next');
    assert.equal(state.step, 1);
    state = viewer.transition(state, 'prev');
    assert.equal(state.step, 0);
    const breach = viewer.transition(state, 'breach');
    assert.equal(s.steps[breach.step].decision, 'BLOCKED');
    const blocked = viewer.render(breach);
    assert.match(blocked, /trace-verdict trace-blocked[^>]*data-trace-verdict aria-live="polite"/);
    assert.match(blocked, /<strong>BLOCKED<\/strong>/);
    assert.match(blocked, /trace-offending/);
    assert.ok(blocked.includes('uv run --active --no-project pytest -v -k ' + s.testName));
    assert.equal((blocked.match(/aria-selected="true"/g) || []).length, 1);
    for (let n = 0; n < s.steps.length + 2; n++) {
      state = viewer.transition(state, 'next');
      assert.doesNotThrow(() => viewer.render(state));
    }
    assert.equal(state.step, s.steps.length - 1);
    assert.deepEqual(plain(viewer.transition(state, 'reset')), { scenario: i, step: 0 });
  }
  assert.deepEqual(plain(viewer.transition(viewer.initialState(), 'select', 99)), { scenario: 0, step: 0 });
  const escaped = viewer.syntaxJson({ value: '<script>alert(1)<\/script>' }, []);
  assert.doesNotMatch(escaped, /<script>/);
  assert.match(escaped, /&lt;script&gt;/);
});

test('provenance ingestion rejects non-main runs and fails closed without writing', () => {
  const source = read('public/js/data/provenanceManifest.js');
  const parsed = parseModule(source);
  assert.equal(serializeModule(parsed, parsed.data), source);
  const manifestBytes = fs.readFileSync('public/data/provenance_manifest.json');
  const bundleBytes = fs.readFileSync('public/data/provenance_manifest.sigstore.json');
  const input = {
    manifestBytes, bundleBytes, current: parsed.data, artifactsDir: '/nonexistent',
    jobs: [],
    run: {
      id: 52163383061, status: 'completed', conclusion: 'success',
      head_branch: 'scib102-ci-matrix-11-of-11', event: 'pull_request',
      head_sha: parsed.data.commitSha, path: '.github/workflows/eval-verify.yml',
      repository: { full_name: 'WestRocky/agentbox-capstone-template' },
      html_url: parsed.data.workflowRunUrl
    }
  };
  assert.throws(() => buildFrontendManifest(input), /only main runs/);
  input.run.head_branch = 'main';
  assert.throws(() => buildFrontendManifest(input), /pull request or unsupported/);
  input.run.event = 'push';
  input.run.conclusion = 'failure';
  assert.throws(() => buildFrontendManifest(input), /did not succeed/);

  const result = spawnSync(process.execPath, [
    'scripts/ingest-provenance-manifest.mjs',
    '--manifest', 'public/data/provenance_manifest.json',
    '--bundle', 'public/data/provenance_manifest.sigstore.json',
    '--run', '/nonexistent', '--jobs', '/nonexistent', '--artifacts-dir', '/nonexistent',
    '--cosign', '/bin/false'
  ], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /FAIL-CLOSED: Cosign verification failed/);
  assert.equal(read('public/js/data/provenanceManifest.js'), source);
});

test('drop-in workflow pins actions and isolates signing from test jobs', () => {
  const workflow = read('scripts/ci_reference/eval-verify.yml');
  const uses = [...workflow.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)/gm)].map((m) => m[1]);
  assert.ok(uses.length > 0);
  for (const action of uses) assert.match(action, /@[0-9a-f]{40}$/);
  const matrix = workflow.slice(workflow.indexOf('  room-matrix:'), workflow.indexOf('\n  eval:'));
  assert.match(matrix, /permissions:\n      contents: read/);
  assert.doesNotMatch(matrix, /id-token:\s*write/);
  assert.match(matrix, /scripts\/enforce_eval_gate\.py --room/);
  for (let i = 0; i < 10; i++) assert.ok(matrix.includes('room_id: room-0' + i));
  assert.ok(matrix.includes('room_id: capstone'));
  assert.match(workflow, /aggregate-provenance:[\s\S]*?needs: \[room-matrix, eval\]/);
  assert.match(workflow, /sign-provenance:\n[\s\S]*?needs: \[aggregate-provenance\]/);
});

test('sequential room locks, Field Manual redirects, and Foundations remain intact', () => {
  const AB = load();
  AB.Store.hydrate({ solvedQuestions: {} });
  for (let n = 1; n <= 9; n++) {
    assert.equal(AB.Store.getRoomGateState('room-' + String(n).padStart(2, '0')).status, 'LOCKED');
  }
  const solved = {};
  const productionRooms = AB.DATA.rooms.filter((room) => String(room.id).startsWith('room-'));
  for (let n = 0; n < 9; n++) {
    const questions = productionRooms[n].tasks.flatMap((t) => t.questions);
    questions.filter((q) => q.type !== 'pow' && q.id !== questions.find((item) => item.type === 'digest').id).forEach((q) => { solved[q.id] = true; });
    AB.Store.hydrate({ solvedQuestions: { ...solved }, verifiedSolves: { ...solved } });
    const next = productionRooms[n + 1].id;
    assert.equal(AB.Store.getRoomGateState(next).status, 'LOCKED');
    solved[questions.find((item) => item.type === 'digest').id] = true;
    AB.Store.hydrate({ solvedQuestions: { ...solved }, verifiedSolves: { ...solved } });
    assert.equal(AB.Store.getRoomGateState(next).status, 'UNLOCKED');
  }
  const app = read('public/js/app.js');
  assert.match(app, /'field-manual': 'codex'/);
  assert.match(app, /codex: 'codex'/);
  assert.match(app, /if \(currentView === 'codex'\) return '\/field-manual'/);
  assert.match(app, /replaceState/);
  assert.match(app, /data-locked-syllabus=/);
  const foundations = read('public/js/foundations.js') + read('public/js/data/foundationsData.js');
  for (let p = 1; p <= 5; p++) assert.match(foundations, new RegExp('P' + p + '\\b'));
  assert.match(foundations, /Workstation Hygiene/);
  assert.match(foundations, /heredoc/i);
  assert.match(foundations, /FILE/);
  assert.match(foundations, /SHELL/);
});
