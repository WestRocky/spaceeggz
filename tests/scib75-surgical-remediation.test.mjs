import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('public/index.html', 'utf8');
const css = fs.readFileSync('public/styles/main.css', 'utf8');
const app = fs.readFileSync('public/js/app.js', 'utf8');
const op = fs.readFileSync('public/js/operatorProfile.js', 'utf8');
const attackBox = fs.readFileSync('public/js/components/attackBox.js', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

test('1. Codex code blocks use white-space: pre and overflow-x: auto for copy-paste safety', () => {
  assert.match(css, /\.codex-pattern pre \{[\s\S]*?overflow-x: auto;[\s\S]*?white-space: pre;/);
  assert.match(css, /\.codex-pattern pre \{[^}]*white-space: pre-wrap;/);
});

test('2. Public Dossier status badge column enforces min-width and non-clipping nowrap', () => {
  assert.match(css, /\.pow-table th\.col-status,\s*\.pow-table td\.col-status \{[\s\S]*?white-space: nowrap;[\s\S]*?min-width: 156px;[\s\S]*?overflow: visible;/);
  assert.match(css, /\.pow-status-badge \{[\s\S]*?white-space: nowrap;[\s\S]*?overflow: visible;/);
});

test('3. Learning Path and Ops Tracker reserve desktop right & bottom Study Bot FAB clearance', () => {
  assert.match(css, /body\.route-learning-path \.main-content,\s*body\.route-ops-tracker \.main-content \{[\s\S]*?padding-right: max\(24px, 11\.5rem\);[\s\S]*?padding-bottom: 8rem;/);
});

test('4. Telemetry relabels mocked fixture metrics explicitly and separates live-model card', () => {
  assert.match(app, /FIXTURE SCHEMA ASSERTION RATE \(MOCKED CORPUS\)/);
  assert.match(app, /FIXTURE INJECTION CATCH RATE \(MOCKED CORPUS\)/);
  assert.match(app, /deterministic eval cases \(schema_structured_output 15\/15, prompt_injection_boundary 20\/20, fail_closed_connector 15\/15, idempotency_concurrency 10\/10\) · \$\{pytestSummary\}/);
  assert.match(app, /data-live-model-card/);
  assert.match(op, /60\/60 deterministic eval cases \(schema_structured_output 15\/15, prompt_injection_boundary 20\/20, fail_closed_connector 15\/15, idempotency_concurrency 10\/10\) · /);
  assert.match(op, /window\.AgentBox\.Provenance\.pytestSummary\(\)/);
  assert.match(op, /Fixture Schema Assertion Rate \(Mocked Corpus\)/);
  assert.match(op, /Fixture Injection Catch Rate \(Mocked Corpus\)/);
});

test('5. Public Dossier consolidates single unified reference CI run #51904074759', () => {
  assert.match(op, /data-unified-reference-run/);
  assert.match(op, /SINGLE UNIFIED REFERENCE RUN/);
  assert.match(op, /pow-table-unified/);
});

test('6. QuickNav drops v2027.1 and ~/2027-playbook future branding', () => {
  assert.match(attackBox, /SpaceEggz QuickNav v1\.0/);
  assert.doesNotMatch(attackBox, /~\/agentbox-playbook/);
  assert.doesNotMatch(attackBox, /v2027\.1|~\/2027-playbook/);
});

test('7. Command HQ removes duplicated 10-room Learning Path and keeps direct CTAs', () => {
  assert.doesNotMatch(app, /<div class="hq-room-list">/);
  assert.doesNotMatch(app, /<h2>Mastery Learning Path<\/h2>/);
  assert.match(app, /data-hq-direct-ctas/);
});

test('8. Recruiter-facing routes hide practice XP pills and keep Command HQ free of XP/CTF fluff', () => {
  assert.match(app, /activeHash\.startsWith\('#\/command-hq'\) \|\| activeHash\.startsWith\('#\/capstone'\)/);
  const dashBody = app.slice(app.indexOf('function renderDashboard()'), app.indexOf('function renderRoomsCatalog()'));
  assert.doesNotMatch(dashBody, /PRACTICE XP|DRILL-CHECKPOINT\{/);
});

test('9. Footer includes Privacy, Terms, Contact, Version/License, and header audio toggle is accessible', () => {
  assert.equal(pkg.version, '1.0.0');
  assert.equal(pkg.license, 'MIT');
  assert.match(html, /href="#\/privacy">Privacy Policy<\/a>/);
  assert.match(html, /href="#\/terms">Terms of Service<\/a>/);
  assert.match(html, /href="#\/contact">Contact & Support<\/a>/);
  assert.match(html, /© 2026 Space Eggz LLC<\/span><span class="site-footer-meta-dot"> · <\/span><span class="site-footer-meta-item"><a[^>]*>spaceeggz v1\.0\.0<\/a><\/span><span class="site-footer-meta-dot"> · <\/span><span class="site-footer-meta-item">MIT License/);
  assert.doesNotMatch(html, /id="toggle-sound"/);
  assert.doesNotMatch(css, /body\.dossier-view #toggle-sound \{\s*display: none;/);
  assert.match(app, /function renderGovernancePage\(kind\)/);
});

test('10. Ops Tracker and Badges & Codex pair LOCAL / PRACTICE notices directly with Save JSON buttons', () => {
  assert.match(fs.readFileSync("public/index.html", "utf8"), /id="local-state-modal"[\s\S]*?id="export-save-btn"[\s\S]*?id="import-save-input"[\s\S]*?id="reset-save-btn"/);
  assert.match(app, /data-codex-local-notice>LOCAL \/ PRACTICE</);
  assert.doesNotMatch(app.slice(app.indexOf('function renderCodex('), app.indexOf('function renderOperatorCodex(')), /id="export-save-btn"|id="import-save-input"/);
});
