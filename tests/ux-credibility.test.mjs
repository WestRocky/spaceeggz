import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { validateVerifiedArtifactUrl } from '../functions/_lib/artifacts.js';

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function loadAppHelpers() {
  const sandbox = {
    window: {
      AgentBox: {},
      location: { hash: '' },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {}
    },
    document: {
      addEventListener() {},
      getElementById() { return null; },
      querySelectorAll() { return []; },
      querySelector() { return null; }
    },
    history: { replaceState() {} }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/app.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.App;
}

test('operator routes highlight only Dossier and hash aliases include tracker', () => {
  const App = loadAppHelpers();
  const parsed = App.parseHash('#/operator/me');
  assert.equal(parsed.view, 'operator');
  assert.equal(parsed.handle, 'me');
  assert.equal(App.parseHash('#/operator/reference').handle, 'reference');
  assert.equal(App.parseHash('#/tracker').view, 'tracker');

  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /if \(currentView === 'operator'\) active = view === 'operator'/);
  assert.match(app, /window\.scrollTo\(0, 0\)/);
  assert.doesNotMatch(app, /window\.scrollTo\(\{\s*top:\s*0,\s*behavior:\s*'smooth'\s*\}\)/);
});

test('Command HQ keeps one View example portfolio CTA and an above-fold Start Here link', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const matches = app.match(/View example portfolio/g) || [];
  assert.equal(matches.length, 1);
  assert.match(app, /New to SpaceEggz\? Start the 4-step orientation →/);
  assert.match(app, /href="\/start-here"/);
  assert.match(app, /data-open-dossier="\$\{publicDossierHandle\(\)\}"/);
  assert.match(app, /return isSignedIn\(\) \? 'me' : 'reference'/);
  assert.match(app, /Start Here/);

  const start = app.slice(app.indexOf('function renderStartHere'));
  assert.doesNotMatch(start, /renderCallout/);
});

test('guest dossier uses a populated Reference Showcase instead of empty me fields', () => {
  const profile = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.match(profile, /function referenceDossier/);
  assert.match(profile, /REFERENCE SHOWCASE \/\/ EXAMPLE PORTFOLIO/);
  assert.match(profile, /Reference Showcase Operator/);
  assert.match(profile, /PROVENANCE\.workflowRunUrl/);
  assert.match(profile, /PROVENANCE\.commitSha/);
  const manifest = readFileSync('public/js/data/provenanceManifest.js', 'utf8');
  assert.match(manifest, /actions\/runs\/52163383061/);
  assert.match(manifest, /6df5a8032b35aa64e48859c7fef9dc090dceb569/);
  assert.match(profile, /artifacts\/rooms\/room-01\.json/);
  assert.match(profile, /WestRocky\/agentbox-capstone-template/);
  assert.match(profile, /CI-Verified Artifacts/);
  assert.match(profile, /Self-Reported/);
  assert.doesNotMatch(profile, /example\.com/);
  assert.doesNotMatch(profile, /github\.com\/example/);
});

test('Ops Tracker uses Room 00: through Room 09: labels and unclipped Train buttons', () => {
  const data = loadPlaybook();
  const titles = data.milestones.map((item) => item.title);
  for (const code of ['Room 00:', 'Room 01:', 'Room 02:', 'Room 03:', 'Room 04:', 'Room 05:', 'Room 06:', 'Room 07:', 'Room 08:', 'Room 09:']) {
    assert.equal(titles.some((title) => title.startsWith(code)), true, code);
  }
  assert.equal(titles.includes('Room 01: Indirect Multi-Turn Injection & Taint-Tracked Verifiers'), true);
  assert.equal(titles.some((title) => /Drill |Buffer/.test(title)), false);

  const css = readFileSync('public/styles/main.css', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /tracker-train-btn/);
  assert.match(app, /Train →/);
  assert.match(css, /\.tracker-train-btn[\s\S]*white-space:\s*nowrap;/);
  assert.match(css, /\.tracker-lab-col[\s\S]*min-width:\s*132px;/);
  assert.match(css, /\.tracker-table[\s\S]*min-width:\s*0;/);
});

test('QuickNav, Study Bot, lab rigor, resume template, and artifact gate copy are updated', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const attack = readFileSync('public/js/components/attackBox.js', 'utf8');
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const capstone = readFileSync('public/js/capstone.js', 'utf8');

  assert.match(html, /QUICKNAV/);
  assert.match(html, />QuickNav</);
  assert.doesNotMatch(html, /AttackBox/);
  assert.doesNotMatch(html, /SANDBOXED/);
  assert.match(attack, /not a live container shell/);

  assert.match(bot, /roomSpecific && !roomRoute/);
  assert.match(bot, /setComposerEnabled\(true\)/);
  assert.match(bot, /Live custom Workers AI prompts require a signed-in SpaceEggz account/);
  assert.match(bot, /send\.disabled = !enabled/);

  assert.doesNotMatch(engine, /Allow Verifier to Auto-Approve Urgent Replies/);
  assert.match(engine, /Choose a verifier confidence threshold/);
  assert.match(engine, /false-positive vs missed-injection/);
  assert.match(engine, /DRILL-CHECKPOINT\{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF\}/);

  assert.match(app, /Resume bullet template/);
  assert.match(app, /artifact-run-url/);
  assert.match(capstone, /CI baseline eval metrics/);
  assert.doesNotMatch(capstone, /data-capstone-eval=/);
  assert.match(capstone, /data-capstone-evidence/);
});

test('verified artifact gate accepts CI runs and commits, not generic repo URLs', () => {
  assert.equal(validateVerifiedArtifactUrl('https://github.com/octocat/Hello-World').ok, false);
  assert.equal(validateVerifiedArtifactUrl('https://github.com/octocat/Hello-World/commit/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa').ok, true);
  assert.equal(validateVerifiedArtifactUrl('https://github.com/octocat/Hello-World/actions/runs/18442219001').ok, true);
  assert.equal(validateVerifiedArtifactUrl('https://github.com/octocat/Hello-World/actions/workflows/agent-evals.yml').ok, false);
});
