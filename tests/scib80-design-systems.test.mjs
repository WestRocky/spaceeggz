import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('desktop header stays single-row and nowrap across routes', () => {
  const css = read('public/styles/main.css');
  assert.match(css, /SCIB-80: keep the desktop header on one immutable row/);
  assert.match(css, /@media \(min-width: 961px\) \{\s*\.topbar \{\s*flex-wrap: nowrap;/);
  assert.match(css, /@media \(max-width: 1360px\) and \(min-width: 961px\)/);
  assert.match(css, /@media \(max-width: 1160px\) and \(min-width: 961px\)/);
  assert.doesNotMatch(css, /\.topbar \{ flex-wrap: wrap; \}/);
});

test('Command HQ hero places prerequisites and architectural summary under the CTAs and stacks telemetry', () => {
  const app = read('public/js/app.js');
  const css = read('public/styles/main.css');
  const start = app.indexOf('<section class="hero-banner">');
  const hero = app.slice(start, app.indexOf('renderCallout', start));
  assert.match(hero, /data-hq-prereq-strip/);
  assert.match(hero, /data-hq-arch-summary/);
  assert.match(hero, /ARCHITECTURAL SUMMARY/);
  assert.match(css, /Command HQ telemetry becomes a full-width band/);
});

test('personal study-plan jargon is replaced with institutional module copy', () => {
  const files = [
    'public/js/data/playbookData.js',
    'public/js/labs/labEngine.js',
    'public/js/components/attackBox.js',
    'public/js/capstone.js',
    'public/js/data/capstoneData.js',
    'public/js/app.js',
    'public/index.html'
  ].map(read).join('\n');
  assert.doesNotMatch(files, /DRILL 1 \(START TODAY\)/i);
  assert.doesNotMatch(files, /Drill 2 \+ Buffer/i);
  assert.doesNotMatch(files, /Pillar 1 \+ Drill 1/);
  assert.doesNotMatch(files, /2027 Gap & Triage Simulator/i);
  assert.doesNotMatch(files, /GROK BOT WEEKDAY INBOX SCAN/i);
  assert.doesNotMatch(files, /Local GPU Node/);
  assert.doesNotMatch(files, /Gil estimates open models trail the frontier/);
  assert.doesNotMatch(files, /hire-worthy/i);
  assert.doesNotMatch(files, /Senior Engineer Review/);
  assert.match(read('public/js/labs/labEngine.js'), /TARGET: Automated Inbox Triage Agent/);
  assert.match(read('public/js/capstone.js'), /Principal-Level Self-Audit Rubric/);
  assert.match(read('public/js/foundations.js'), /Optional Appendix: Local Dev &amp; Workstation Hygiene/);
});

test('Engineering Codex rename and Ops Tracker single source of truth', () => {
  const html = read('public/index.html');
  const app = read('public/js/app.js');
  assert.match(html, /aria-label="Manual"/);
  assert.doesNotMatch(html, /Badges &amp; Codex/);
  assert.match(app, /<h1>Manual<\/h1>/);
  const codex = app.slice(app.indexOf('function renderCodex('), app.indexOf('function renderOperatorCodex('));
  assert.doesNotMatch(codex, /export-save-btn|import-save-input/);
  assert.match(html, /id="export-save-btn"/);
  assert.doesNotMatch(app, /tracker-status-select/);
  assert.match(app, /tracker-status-derived/);
  assert.match(app, /function derivedRoomStatus/);
  assert.match(app, /placeholder="e\.g\., Hardened inbox scan"/);
  assert.match(app, /placeholder="e\.g\., Commit Room 02 skill"/);
});

test('Capstone charter stays grouped into four collapsible sections', () => {
  const capstone = read('public/js/capstone.js');
  assert.match(capstone, /accordion\('problem-scope', 'Problem &amp; Scope'/);
  assert.match(capstone, /Problem &amp; Scope/);
  assert.match(capstone, /Threat Model &amp; Safety Rules/);
  assert.match(capstone, /Eval &amp; Telemetry Targets/);
  assert.match(capstone, /Architecture &amp; Rollout/);
});
