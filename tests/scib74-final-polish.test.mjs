import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

function loadBundle(files) {
  const storage = {};
  const sandbox = {
    window: { AgentBox: {} },
    localStorage: {
      getItem(key) { return storage[key] || null; },
      setItem(key, value) { storage[key] = String(value); }
    },
    console, URL, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map,
    document: { createElement: () => ({ textContent: '', innerHTML: '' }) }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.localStorage = sandbox.localStorage;
  sandbox.window.AgentBox.generateCapstoneBriefMarkdown = () => '';
  vm.createContext(sandbox);
  for (const file of files) vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  return sandbox.window.AgentBox;
}

test('Badges & Codex guest banner distinguishes Tier 1B live keyless OIDC from Tier 2 planned external blind-grader attestation', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const copy = 'The Field Manual stays readable without an account. Browser drill checkpoints remain local to this device; sign in with email and password, or use Create Account, to sync progress to the cloud and attach Tier 1 (self-hosted CI) credentials to your own operator portfolio.';
  assert.equal(app.split(copy).length - 1, 2, 'both guest banner render paths carry the honest copy');
  assert.doesNotMatch(app, /attaches Tier 1 \/ Tier 2 credentials/);
});

test('Room 08 Skip to Phase 2 is a button with no hash href, and clicks scroll without touching the route', () => {
  const phase = readFileSync('public/js/roomPhase.js', 'utf8');
  assert.match(phase, /<button type="button" class="phase-jump-link" data-phase-jump="\$\{escapeHtml\(anchor\)\}">Skip to Phase 2: Engineering Crucible &rarr;<\/button>/);
  assert.doesNotMatch(phase, /<a href="#\$\{escapeHtml\(anchor\)\}"/);
  assert.doesNotMatch(phase, /href="[^"]*#phase-2-crucible"/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /root\.querySelectorAll\('\[data-phase-jump\]'\)\.forEach\(link => \{\s*link\.addEventListener\('click', \(event\) => \{\s*event\.preventDefault\(\);\s*const target = document\.getElementById\(link\.dataset\.phaseJump\);\s*if \(target\) target\.scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\);/);
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /button\.phase-jump-link \{\s*appearance: none;/);
});

test('QuickNav header and placeholder are shortened for narrow viewports', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /<span>QUICKNAV \/\/ SpaceEggz<\/span>/);
  assert.doesNotMatch(html, /QUICKNAV \/\/ operator@agentbox:~\/2027-playbook/);
  assert.match(html, /id="attackbox-input"[\s\S]*?placeholder="Type 'help', 'rooms', or 'open room-00'\.\.\."/);
  assert.doesNotMatch(html, /placeholder="Type 'help', 'status', 'scan-inbox'/);
});

test('Ops Tracker milestones Room 00 through Room 09 use consistent sentence case', () => {
  const AB = loadBundle(['public/js/data/playbookData.js']);
  const titles = AB.DATA.milestones.map((m) => m.title);
  assert.deepEqual(Array.from(titles), [
    'Room 00: Fail-Closed Triage & Verifier Contract',
    'Room 01: Harden multi-turn ingress and taint tracking',
    'Room 02: Pin MCP tool manifests and enforce Git secret hygiene',
    'Room 03: n8n fail-closed approval gate and code checks',
    'Room 04: Multi-agent taint provenance and verified routing',
    'Room 05: Eval scorecard across 2 to 3 models',
    'Room 06: Production observability, cost attribution, and CI/CD eval gate',
    'Room 07: Pre-retrieval multi-tenant RBAC, Recall@K, and context-poisoning defenses',
    'Room 08: NHI permission intersection, MCP mediation, egress allowlists, and seccomp',
    'Room 09: Idempotency, backoff, circuit breakers, and dead-letter queues'
  ]);
  titles.forEach((title, i) => assert.ok(title.startsWith(`Room 0${i}: `), title));
  assert.equal(titles.some((title) => /Room-\d/.test(title)), false);
});

test('CI-Verified Artifacts rows carry inline field labels and the run id for stacked mobile layout', () => {
  const AB = loadBundle([
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/tier2Bundle.js',
    'public/js/operatorProfile.js'
  ]);
  const Profile = AB.OperatorProfile;
  const html = Profile.render(Profile.referenceDossier());
  assert.match(html, /workflow-run-link/);
  assert.match(html, /Room Evidence \(room-01\)/);
  const rows = html.match(/<tr data-provenance-row="[^"]+">[\s\S]*?<\/tr>/g) || [];
  assert.equal(rows.length, 11);
  for (const label of ['Artifact ID', 'Room Title', 'Verification Status', 'Pytest Tests / Assertions', 'GitHub Actions Job', 'Artifact SHA-256']) {
    assert.ok(html.includes('<th scope="col">' + label + '</th>'), label);
  }
  assert.match(html, /class="provenance-table-wrap min-w-0 overflow-x-auto" data-provenance-table tabindex="0" role="region"/);
  assert.match(html, /Job #161301324798/);
  assert.match(html, /6df5a8032b35aa64e48859c7fef9dc090dceb569/);
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.provenance-table-wrap \{[\s\S]*?overflow-x: auto;/);
  assert.match(css, /\.provenance-table th \{[\s\S]*?white-space: nowrap;/);
});

test('Final polish keeps Tier 2 fail-closed and the eval gate untouched', () => {
  const tier2 = readFileSync('public/js/data/tier2Bundle.js', 'utf8');
  assert.match(tier2, /function failClosed\(reason\) \{\s*return Object\.freeze\(\{\s*live: false,/);
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /@media \(min-width: 1280px\) \{\s*body\.study-bot-open \.main-content \{\s*padding-right: calc\(min\(400px, 100vw\) \+ 24px\);/);
});
