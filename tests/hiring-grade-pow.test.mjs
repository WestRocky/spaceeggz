import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import {
  ATTESTATION_SCHEMA,
  attestationForVerifiedReceipt,
  verifyExternalAttestation
} from '../functions/_lib/attestation.js';

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

function loadApp() {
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

function loadProfile() {
  const sandbox = { window: { AgentBox: { generateCapstoneBriefMarkdown: () => 'brief' } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.OperatorProfile;
}

function loadBlueprints() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/powBlueprints.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/powBlueprint.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const n = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (
      c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    ));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const [l1, l2] = [lum(hexA), lum(hexB)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

test('public app code and rendered UI contain zero placeholder example URLs', () => {
  const roots = ['public', 'functions', 'README.md'];
  const files = roots.flatMap((root) => (statSync(root).isDirectory() ? walk(root) : [root]));
  for (const file of files) {
    if (!/\.(js|html|css|md|json)$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /example\.com/, file);
    assert.doesNotMatch(text, /github\.com\/example/, file);
    assert.doesNotMatch(text, /18442219001/, file);
    assert.doesNotMatch(text, /github\.com\/reference-showcase/, file);
    assert.doesNotMatch(text, /example\.com\/reference-showcase/, file);
  }
});

test('AttackBox is renamed to QuickNav in user-facing views', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const attack = readFileSync('public/js/components/attackBox.js', 'utf8');
  assert.match(html, />QuickNav</);
  assert.match(html, /QuickNav Command Palette/);
  assert.doesNotMatch(html, /AttackBox/);
  assert.match(app, /Open QuickNav/);
  assert.doesNotMatch(app, /AttackBox CLI/);
  assert.doesNotMatch(app, /PRO TIP: CHECK THE QUICKNAV COMMAND PALETTE FOR A HIDDEN BADGE/);
  assert.doesNotMatch(app, /ATTACKBOX/);
  assert.doesNotMatch(app, /AttackBox CLI/i);
  assert.match(attack, /not a live container shell/);
  assert.match(attack, /QUICKNAV/);
});

test('View PoW Artifact routes to room-specific blueprints', () => {
  const App = loadApp();
  for (const num of ['00', '01', '08']) {
    const parsed = App.parseHash(`#/room/${num}/pow`);
    assert.equal(parsed.view, 'pow');
    assert.equal(parsed.roomId, `room-${num}`);
  }
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /\/room\/\$\{num\}\/pow/);
  assert.doesNotMatch(app, /data-view-pow="\$\{escapeHtml\(room\.id\)\}" data-nav="operator"/);

  const AgentBox = loadBlueprints();
  for (const roomId of ['room-00', 'room-01', 'room-08']) {
    const html = AgentBox.PowBlueprint.render(roomId);
    assert.match(html, /PROOF OF WORK BLUEPRINT/);
    if (roomId === 'room-00') {
      assert.match(html, /test_malformed_input/);
      assert.match(html, /test_silent_skip/);
      assert.match(html, /test_capability_boundary/);
      assert.match(html, /test_benign_invariants/);
    } else if (roomId === 'room-08') {
      for (const group of ['test_permission_intersection', 'test_nhi_token_claims', 'test_mcp_response_mediation', 'test_egress_imds_seccomp']) {
        assert.ok(html.includes(group), group);
      }
    } else if (roomId === 'room-01') {
      for (const group of ['test_unicode_bidi_normalization', 'test_indirect_multiturn_injection', 'test_taint_provenance', 'test_fail_closed_connector']) {
        assert.ok(html.includes(group), group);
      }
    } else {
      assert.match(html, /test_schema/);
      assert.match(html, /test_injection/);
      assert.match(html, /test_fail_closed/);
    }
    assert.match(html, /SCHEMA SAMPLE/);
    assert.match(html, /self_hosted_ci/);
    assert.match(html, /external_oidc_attested/);
    assert.match(html, new RegExp(`\\/room\\/${roomId.replace('room-', '')}`));
    assert.match(html, /\/capstone/);
    assert.match(html, /\/operator\/reference/);
  }
});

test('Study Bot closes on navigation and offers five guest demo walkthroughs', () => {
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(bot, /popstate[\s\S]*close\(\)/);
  assert.match(bot, /max-width: 960px/);
  assert.match(bot, /room-01-homoglyph/);
  assert.match(bot, /room-05-token-budget/);
  assert.match(bot, /room-06-otel-observability/);
  assert.match(bot, /room-06-sha-mismatch/);
  assert.match(bot, /room-08-seccomp-ssrf/);
  assert.match(bot, /room-09-webhook-dlq/);
  assert.match(html, /data-study-preview="room-01-homoglyph"/);
  assert.match(html, /data-study-preview="room-05-token-budget"/);
  assert.match(html, /data-study-preview="room-06-otel-observability"/);
  assert.match(html, /data-study-preview="room-06-sha-mismatch"/);
  assert.match(html, /data-study-preview="room-08-seccomp-ssrf"/);
  assert.match(html, /data-study-preview="room-09-webhook-dlq"/);
  assert.match(css, /@media \(min-width: 1440px\)[\s\S]*body\.study-bot-open \.main-content[\s\S]*padding-right:\s*min\(400px, 100vw\)/);
  assert.doesNotMatch(css, /body\.study-bot-open \.app-shell/);
  assert.match(css, /\.study-bot-drawer[\s\S]*top:\s*var\(--topbar-height/);
  assert.match(css, /\.study-bot-drawer[\s\S]*z-index:\s*45/);
  assert.match(css, /body\.study-bot-open \.study-bot-fab[\s\S]*opacity:\s*0/);
});

test('engineering prerequisites keep visible bullet spacing on Command HQ and Capstone', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  for (const src of [app, capstone]) {
    assert.match(src, /data-prereq-inline/);
    assert.match(src, /&nbsp;•&nbsp;/);
    assert.match(src, /Python 3\.12\+/);
    assert.match(src, /Git &amp; GitHub Actions/);
  }
  assert.match(css, /\.prereq-inline/);
  assert.match(css, /\.prereq-sep/);
});

test('reference dossier workflow links exceed WCAG AA contrast', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.workflow-run-link/);
  assert.match(css, /#7dd3fc/);
  assert.ok(contrastRatio('#7dd3fc', '#0b181d') >= 4.5);
  assert.ok(contrastRatio('#7dd3fc', '#0f172a') >= 4.5);
  const profile = loadProfile();
  const html = profile.render(profile.referenceDossier());
  assert.match(html, /workflow-run-link/);
  assert.match(html, /https:\/\/github.com\/WestRocky\/agentbox-capstone-template\/actions\/runs\/52163383061/);
  assert.match(html, /6df5a8032b35aa64e48859c7fef9dc090dceb569/);
  assert.match(html, /artifacts\/rooms\/room-01\.json/);
  assert.match(html, /artifacts\/rooms\/capstone\.json/);
  assert.match(html, /https:\/\/github\.com\/WestRocky\/agentbox-capstone-template\/actions\/runs\/52163383061/);
  assert.match(html, /docs\/ARCHITECTURE.md/);
});

test('public dossiers lead with recruiter scan and demote practice XP', () => {
  const profile = loadProfile();
  const html = profile.render(profile.referenceDossier());
  assert.match(html, /data-recruiter-fold/);
  assert.match(html, /What broke\?/);
  assert.match(html, /How was blast radius contained\?/);
  assert.match(html, /What do the regression tests assert\?/);
  assert.match(html, /Externally attested or self-reported\?/);
  assert.match(html, /SELF-VERIFIED \/ UNATTESTED/);
  assert.match(html, /test_schema/);
  assert.doesNotMatch(html, /<details class="panel practice-standing"/);
  assert.doesNotMatch(html, /\bXP\b/);
  assert.doesNotMatch(html, /PRACTICE XP/);
  assert.doesNotMatch(html, /Civilian/);
  const me = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.match(me, /function recruiterSummary/);
  assert.doesNotMatch(me, /data-practice-standing/);
});

test('command HQ hydrates interactive fallback markup immediately', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /data-command-hq-fallback/);
  assert.match(html, /role="button"/);
  assert.match(html, /View example portfolio/);
  assert.match(html, /Enter Room 00 →/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.doesNotMatch(app, /IntersectionObserver/);
  assert.match(app, /document.addEventListener\('DOMContentLoaded', init\)/);
});

test('attestation contract distinguishes self-hosted CI from external OIDC', async () => {
  assert.deepEqual(ATTESTATION_SCHEMA.attestation_tier, ['self_hosted_ci', 'external_oidc_attested']);
  const tier1 = attestationForVerifiedReceipt({
    owner: 'WestRocky',
    repo: 'agentbox-capstone-template',
    run_id: '51904074759',
    head_sha: '39f456e6c614fb4a2287f0a61c864392b0a4064c'
  });
  assert.equal(tier1.attestation_tier, 'self_hosted_ci');
  assert.equal(tier1.oidc_issuer, null);
  assert.equal(tier1.cosign_bundle_digest, null);
  const tier2 = await verifyExternalAttestation({}, {});
  assert.equal(tier2.ok, false);
  assert.equal(tier2.live, false);
  assert.equal(tier2.attestation.attestation_tier, 'external_oidc_attested');
  const api = readFileSync('functions/api/verify-artifact.js', 'utf8');
  assert.match(api, /attestationForVerifiedReceipt/);
  const room = readFileSync('public/js/app.js', 'utf8');
  assert.match(room, /Self-Verified \/ Unattested/);
  assert.match(room, /Tier 2/);
  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  assert.match(capstone, /Self-Verified \/ Unattested/);
});
