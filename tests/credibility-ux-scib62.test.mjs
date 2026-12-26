import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync('public/js/app.js', 'utf8');
const capstone = readFileSync('public/js/capstone.js', 'utf8');
const css = readFileSync('public/styles/main.css', 'utf8');

function loadProfile({ signedIn = false, savedState = {} } = {}) {
  const storage = { agentbox_2027_playbook_v1: JSON.stringify(savedState) };
  const sandbox = {
    window: { AgentBox: {} },
    localStorage: {
      getItem(key) { return storage[key] || null; },
      setItem(key, value) { storage[key] = String(value); }
    },
    console
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.localStorage = sandbox.localStorage;
  sandbox.window.AgentBox.generateCapstoneBriefMarkdown = () => '';
  if (signedIn) sandbox.window.AgentBox.Auth = { getUser: () => ({ displayName: 'Signed In' }) };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.OperatorProfile;
}

test('Fix 1: Command HQ showcase relabels harness telemetry and binds live-model latency to REFERENCE_TELEMETRY', () => {
  const tele = readFileSync('public/js/data/referenceTelemetry.js', 'utf8');
  assert.doesNotMatch(app, /End-to-End Task Latency \(P95\)/);
  assert.match(app, /data-telemetry="harness_wall_clock_p95">[\s\S]*?HARNESS WALL-CLOCK \(P95\)[\s\S]*?Deterministic in-memory fixture runtime \(no live LLM or network I\/O\)/);
  assert.match(app, /data-telemetry="verifier_overhead_p95">[\s\S]*?VERIFIER OVERHEAD \(P95\)[\s\S]*?Schema \+ policy assertion cost per mocked case/);
  assert.match(app, /data-telemetry="live_model_e2e_p95">[\s\S]*?LIVE-MODEL E2E LATENCY \(P95\)/);
  assert.match(tele, /harnessWallClockP95Ms:\s*0\.141/);
  assert.match(tele, /verifierOverheadP95Ms:\s*0\.06/);
  assert.match(tele, /p95LatencyMs:\s*518/);
  assert.match(tele, /workflowRunId:\s*'51904074759'/);
  assert.match(app, /<\/div>\s*<p class="telemetry-disclaimer" data-telemetry-disclaimer>Telemetry note: Run [\s\S]*? executes deterministic, mocked pytest fixtures \(60\/60 hardened cases\) to verify fail-closed logic and schema enforcement without live LLM API variance\. Network round-trips and token latency are excluded from this harness\.<\/p>/);
  assert.match(css, /\.telemetry-disclaimer/);
});

test('Fix 1: Capstone telemetry labels match Command HQ and live-model latency is Not recorded', () => {
  assert.doesNotMatch(capstone, /End-to-End Task Latency \(P95\)/);
  assert.match(capstone, /<dt>Harness Wall-Clock \(P95\)<\/dt>/);
  assert.match(capstone, /<dt>Verifier Overhead \(P95\)<\/dt>/);
  assert.match(capstone, /<dt>Live-Model E2E Latency \(P95\)<\/dt><dd>Not recorded<\/dd>/);
});

test('Fix 2: top-nav Dossier resolves to reference for guests and me when signed in', () => {
  assert.match(app, /function publicDossierHandle\(\) \{\s*return isSignedIn\(\) \? 'me' : 'reference';/);
  assert.match(app, /if \(view === 'operator'\) operatorHandle = publicDossierHandle\(\);/);
  assert.doesNotMatch(app, /if \(view === 'operator'\) operatorHandle = 'me';/);
});

test('Fix 2: reference dossier shows local-draft link for guests only; local draft links back', () => {
  const guest = loadProfile();
  const reference = guest.render(guest.referenceDossier());
  assert.match(reference, /<div class="dossier-mode-banner" data-dossier-mode="reference">\s*<span>Viewing Reference Showcase<\/span>\s*<a href="#\/operator\/me" class="dossier-mode-link">Open My Local Draft &rarr;<\/a>/);

  const signed = loadProfile({ signedIn: true });
  assert.doesNotMatch(signed.render(signed.referenceDossier()), /dossier-mode-banner/);

  const local = guest.render(guest.localDossier());
  assert.match(local, /<div class="dossier-mode-banner" data-dossier-mode="local">\s*<span>Local browser draft \(not shareable\)<\/span>\s*<a href="#\/operator\/reference" class="dossier-mode-link">View Reference Dossier &rarr;<\/a>/);

  assert.match(css, /\.dossier-mode-banner \{/);
  assert.match(css, /\.dossier-mode-link \{/);
});

test('Fix 3: reference PoW table uses compact Tier 1 status badges in a scroll wrapper', () => {
  const Profile = loadProfile();
  const html = Profile.render(Profile.referenceDossier());
  assert.match(html, /<div class="table-scroll pow-table-wrapper">\s*<table class="data-table pow-table">/);
  assert.match(html, /<th class="col-status">Status<\/th>/);
  const badges = html.match(/<td class="col-status">(?:<span class="artifact-field-label">Status:<\/span>)?<span class="pow-status-badge" title="CI-checked in self-hosted repo · Self-verified \/ unattested">Tier 1 · Unattested<\/span>/g) || [];
  assert.equal(badges.length, 5);
  assert.doesNotMatch(html, /<td>CI-CHECKED \(SELF-HOSTED REPO\) · UNATTESTED/);

  assert.match(css, /\.pow-table-wrapper \{\s*width: 100%;\s*overflow-x: auto;\s*-webkit-overflow-scrolling: touch;/);
  assert.match(css, /\.pow-table \{\s*width: 100%;\s*min-width: 0;\s*border-collapse: collapse;\s*table-layout: auto;/);
  assert.match(css, /\.pow-table th\.col-status,\s*\.pow-table td\.col-status \{\s*width: auto;\s*white-space: nowrap;/);
  assert.match(css, /\.pow-status-badge \{[\s\S]*?white-space: nowrap;/);
});

test('Fix 3: local unverified rows stay honestly labeled and Tier 2 rows keep a Tier 2 badge', () => {
  const Profile = loadProfile({
    savedState: {
      verifiedArtifacts: {
        'room-06': { url: 'https://github.com/octocat/Hello-World/actions/runs/99', commitSha: 'a'.repeat(40) }
      }
    }
  });
  const local = Profile.render(Profile.localDossier());
  assert.match(local, /pow-status-badge-unverified" title="UNVERIFIED \/ SELF-REPORTED">Unverified · Self-Reported</);
  assert.doesNotMatch(local, /Tier 1 · Unattested/);

  const ref = Profile.referenceDossier();
  ref.artifacts = ref.artifacts.map((row, i) => (i === 0 ? { ...row, verification_status: 'external_oidc_attested' } : row));
  const html = Profile.render(ref);
  assert.match(html, /pow-status-badge pow-status-badge-tier2"[^>]*>Tier 2 · Attested</);
  assert.equal((html.match(/>Tier 1 · Unattested</g) || []).length, 4);
});
