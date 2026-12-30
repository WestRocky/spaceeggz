import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadBrowserHelpers() {
  const sandbox = { window: { AgentBox: {} } };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/drillCheckpoint.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/copyGuard.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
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

test('legacy FLAG tokens migrate to DRILL-CHECKPOINT and still match', () => {
  const { DrillCheckpoint } = loadBrowserHelpers();
  assert.equal(
    DrillCheckpoint.display('FLAG{1PCT_BUILD_BOUND_GOVERN}'),
    'DRILL-CHECKPOINT{1PCT_BUILD_BOUND_GOVERN}'
  );
  assert.equal(
    DrillCheckpoint.matches('FLAG{C1_EVAL_G4T3_L0CK3D_2027}', 'DRILL-CHECKPOINT{C1_EVAL_G4T3_L0CK3D_2027}'),
    true
  );
  assert.equal(
    DrillCheckpoint.matches('DRILL-CHECKPOINT{C1_EVAL_G4T3_L0CK3D_2027}', 'DRILL-CHECKPOINT{C1_EVAL_G4T3_L0CK3D_2027}'),
    true
  );
  assert.equal(
    DrillCheckpoint.matches('FLAG{WRONG}', 'DRILL-CHECKPOINT{C1_EVAL_G4T3_L0CK3D_2027}'),
    false
  );
  const migrated = DrillCheckpoint.migrateState({
    notes: 'Saved FLAG{CLI_HYGIENE_LOCAL_FIRST} from QuickNav',
    weeklyReviews: [{ built: 'Minted FLAG{1PCT_BUILD_BOUND_GOVERN}' }]
  });
  assert.equal(migrated.notes, 'Saved DRILL-CHECKPOINT{CLI_HYGIENE_LOCAL_FIRST} from QuickNav');
  assert.equal(migrated.weeklyReviews[0].built, 'Minted DRILL-CHECKPOINT{1PCT_BUILD_BOUND_GOVERN}');
});

test('Verified Credential / 1% OPS stays gated behind live Tier 2 OIDC/Cosign attestation', () => {
  const { CopyGuard } = loadBrowserHelpers();
  assert.equal(CopyGuard.prestigeCopy(null), '');
  assert.equal(CopyGuard.prestigeCopy({ attestation_tier: 'self_hosted_ci', live: true }), '');
  assert.equal(CopyGuard.prestigeCopy({
    attestation: { attestation_tier: 'external_oidc_attested', live: false, oidc_issuer: 'https://token.actions.githubusercontent.com', cosign_bundle_digest: 'sha256:abc' }
  }), '');
  assert.equal(CopyGuard.prestigeCopy({
    attestation_tier: 'external_oidc_attested',
    live: true,
    oidc_issuer: 'https://token.actions.githubusercontent.com',
    cosign_bundle_digest: 'sha256:abc'
  }), 'Verified Credential / 1% OPS');

  assert.throws(
    () => CopyGuard.assertHonestCopy('Verified Credential / 1% OPS', { attestation_tier: 'self_hosted_ci' }),
    /Tier 2/
  );
  assert.equal(
    CopyGuard.sanitize('Rank: Verified Credential / 1% OPS', { attestation_tier: 'self_hosted_ci' }),
    'Rank: Self-Verified / Unattested'
  );

  const sources = [
    'public/index.html',
    'public/js/app.js',
    'public/js/data/provenanceManifest.js',
    'public/js/operatorProfile.js',
    'public/js/labs/labEngine.js',
    'public/js/studyBot.js'
  ];
  for (const file of sources) {
    const text = readFileSync(file, 'utf8');
    assert.equal(CopyGuard.containsPrestigeCopy(text), false, `${file} leaked prestige copy`);
  }
});

test('#/badges stays a public catalog route and never loads a private operator profile', () => {
  const App = loadAppHelpers();
  const parsed = App.parseHash('#/badges');
  assert.equal(parsed.view, 'codex');
  assert.equal(parsed.handle, null);

  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /data-badges-guest-banner/);
  assert.match(app, /Browser drill checkpoints remain local to this device/);
  assert.match(app, /The Field Manual stays readable without an account\. Browser drill checkpoints remain local to this device; sign in with email and password, or use Create Account, to sync progress to the cloud and attach Tier 1 \(self-hosted CI\) credentials to your own operator portfolio\./);
  assert.match(app, /function renderCodexFallback/);
  assert.match(app, /if \(currentView === 'codex'\)/);
  assert.doesNotMatch(app, /parsed\.view === 'codex'[\s\S]{0,80}loadRemoteOperator/);
  assert.match(app, /openOperator\(publicDossierHandle\(\)\)/);
});

test('QuickNav closes on route change, Escape, backdrop, and narrow viewports', () => {
  const attack = readFileSync('public/js/components/attackBox.js', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');

  assert.match(html, /id="attackbox-backdrop"/);
  assert.match(html, /aria-controls="attackbox-drawer"/);
  assert.match(html, /data-quicknav-route/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(attack, /popstate[\s\S]*close\(\)/);
  assert.match(attack, /e\.key === 'Escape'/);
  assert.match(attack, /restoreFocus: true/);
  assert.match(attack, /aria-expanded/);
  assert.match(attack, /max-width: 960px/);
  assert.match(attack, /data-quicknav-route/);
  assert.match(app, /AttackBox\.close/);
  assert.match(css, /\.attackbox-backdrop/);
  assert.match(css, /\.guest-preview-banner/);
});

test('Study Bot guest demo exposes five cached walkthroughs and gates custom Workers AI prompts', () => {
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  assert.match(bot, /FNR=0\.041/);
  assert.match(bot, /src\/metered_router\.py/);
  assert.match(bot, /artifacts\/eval_telemetry\.json/);
  assert.match(bot, /HTTP 422/);
  assert.match(bot, /scripts\/enforce_eval_gate\.py/);
  assert.match(bot, /eval-verify\.yml/);
  assert.match(bot, /seccomp/);
  assert.match(bot, /169\.254\.169\.254/);
  assert.match(bot, /duplicate-webhook|delivery_id=wh_19aa/);
  assert.match(bot, /DLQ replay/);
  assert.match(bot, /setComposerEnabled\(true\)/);
  assert.match(bot, /Live custom Workers AI prompts require a signed-in SpaceEggz account/);
  assert.match(bot, /gate\.dataset\.guestPrompt = '1'/);
});

test('browser widgets are framed as Interactive Sandboxes / Pre-Flight Drills with Principal difficulty', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  const data = readFileSync('public/js/data/playbookData.js', 'utf8');

  assert.match(app, /INTERACTIVE SANDBOX \/ PRE-FLIGHT DRILL/);
  assert.match(app, /Drill Checkpoint Submission/);
  assert.match(engine, /INTERACTIVE SANDBOX \/ PRE-FLIGHT DRILL/);
  assert.match(engine, /LOCAL CHECKPOINT MINTED/);
  assert.doesNotMatch(app, /Live Interactive Lab Simulator/);
  assert.doesNotMatch(data, /difficulty: 'Insane'/);
  assert.match(data, /difficulty: 'Principal'/);
  assert.match(app, /\['All', 'Easy', 'Medium', 'Hard', 'Principal'\]/);
});
