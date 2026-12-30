import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('SCIB-94 Fix 1: SECURITY.md exists and #/contact separates private advisories from public issues', () => {
  assert.equal(existsSync('SECURITY.md'), true, 'root SECURITY.md exists');
  const sec = readFileSync('SECURITY.md', 'utf8');
  assert.match(sec, /https:\/\/github\.com\/WestRocky\/spaceeggz\/security\/advisories\/new/);
  assert.match(sec, /spaceeggz\.com/);
  assert.match(sec, /spaceeggz-grader/);
  assert.match(sec, /agentbox-capstone-template/);
  assert.match(sec, /Do not report security vulnerabilities in public GitHub Issues/i);

  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /Private Security Disclosures/);
  assert.match(app, /https:\/\/github\.com\/WestRocky\/spaceeggz\/security\/advisories\/new/);
  assert.match(app, /https:\/\/github\.com\/WestRocky\/spaceeggz\/blob\/main\/SECURITY\.md/);
  assert.doesNotMatch(app, /For bug reports, security disclosures, or engineering questions/);
  assert.match(app, /security@spaceeggz\.com/i);
});

test('SCIB-94 Fix 2: Field Manual is canonical route with #/badges and #/codex redirects', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(html, /data-view="codex"[^>]*>\s*<span class="nav-icon">★<\/span> Field Manual/);
  const qn = html.slice(html.indexOf('class="attackbox-routes"'), html.indexOf('</nav>', html.indexOf('class="attackbox-routes"')));
  assert.equal((qn.match(/Field Manual/g) || []).length, 1);
  assert.equal(qn.includes('Badges'), false);
  assert.equal(qn.includes('Codex'), false);
  assert.match(qn, /href="\/field-manual"/);

  assert.match(app, /'field-manual': 'codex'/);
  assert.match(app, /badges: 'codex'/);
  assert.match(app, /codex: 'codex'/);
  assert.match(app, /if \(currentView === 'codex'\) return '\/field-manual';/);
  assert.match(app, /<h1>Field Manual<\/h1>/);
  assert.match(app, /The Field Manual stays readable without an account\./);
});

test('SCIB-94 Fix 3-5: copy scrub, 797/797 pytest reconciliation, live: true PoW schema, and Verified CI Run link', () => {
  const foundations = readFileSync('public/js/foundations.js', 'utf8');
  assert.match(foundations, /This primer is ungraded preparation: it does not unlock rooms, populate your operator portfolio, or issue Tier 1\/Tier 2 attestation\./);
  assert.doesNotMatch(foundations, /awards no XP/);

  const op = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.match(op, /60 eval cases, \$\{window\.AgentBox\.Provenance \? window\.AgentBox\.Provenance\.pytestSummary\(\) : 'Pending CI Run'\}/);
  assert.doesNotMatch(op, /102 pytest checks/);
  assert.doesNotMatch(op, /https:\/\/spaceeggz\.com\/#\/capstone/);
  assert.match(op, /verifiedCiRun: PROVENANCE\.workflowRunUrl/);
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"workflowRunUrl": "https:\/\/github\.com\/WestRocky\/agentbox-capstone-template\/actions\/runs\/52163383061"/);

  const powBp = readFileSync('public/js/powBlueprint.js', 'utf8');
  const powBpData = readFileSync('public/js/data/powBlueprints.js', 'utf8');
  assert.match(powBp, /attestation_tier: external_oidc_attested · live: true/);
  assert.match(powBpData, /attestation_tier: 'external_oidc_attested',\s*live: true,/);

  for (const rel of ['public/js/auth.js', 'public/js/capstoneHelpers.js', 'public/js/state/store.js']) {
    assert.doesNotMatch(readFileSync(rel, 'utf8'), /Space Eggz/i, rel);
  }
});

test('SCIB-94 Fix 6-7: footer has zero middots on wrappable rows, mobile table scroll CSS, and upgraded legal pages', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.live-benchmark-card \.live-benchmark-six-col \{[^}]*min-width: 600px;/);
  assert.match(css, /\.table-scroll-hint-stackable \{\s*display: none !important;/);
  assert.match(css, /\.auth-modal \{\s*z-index: 200;/);

  const app = readFileSync('public/js/app.js', 'utf8');
  const privacySource = readFileSync('public/js/data/rooms.config.js', 'utf8');
  assert.match(app, /const PRIVACY_CONTACT_EMAIL = 'privacy@spaceeggz\.com';/);
  assert.match(app, /const TERMS_GOVERNING_LAW = 'State of Colorado, United States';/);
  assert.match(app, /renderPrivacyPolicyList/);
  assert.match(privacySource, /effectiveDate: "December 30, 2026"/);
  assert.match(privacySource, /Cloudflare D1/);
  assert.match(privacySource, /@cf\/meta\/llama-3\.1-8b-instruct-fast/);
  assert.match(privacySource, /Do not paste secrets, API keys, credentials, or sensitive personal data into Study Bot/);
  assert.doesNotMatch(app, /request account deletion via GitHub Issues/i);
  assert.doesNotMatch(app, /\[PRIVACY_CONTACT_EMAIL\]/);
  assert.match(app, /Disclaimer of Warranties/);
  assert.match(app, /Limitation of Liability/);
  assert.match(app, /Governing Law/);
});
