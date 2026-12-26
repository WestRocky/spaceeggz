import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('header wraps overflowing desktop controls instead of overlapping nav links', () => {
  const css = read('public/styles/main.css');
  assert.match(css, /SCIB-80: keep the desktop header on one immutable row/);
  assert.match(css, /@media \(min-width: 961px\) \{\s*\.topbar \{\s*flex-wrap: nowrap;/);
  assert.match(css, /\.topbar-right \{[\s\S]*?flex-shrink: 0;/);
});

test('CI-Verified Artifacts filenames wrap inside the ROOM ID column and use Artifact / Source', () => {
  const css = read('public/styles/main.css');
  const op = read('public/js/operatorProfile.js');
  assert.match(css, /\.operator-artifacts \.pow-table td\.pow-path-cell a,[\s\S]*?overflow-wrap: anywhere;[\s\S]*?word-break: break-word;/);
  assert.match(op, />Artifact \/ Source<\/a>/);
  assert.doesNotMatch(op, />JSON artifact<\/a>/);
  assert.match(op, /remains fail-closed Tier 1B on this reference view/);
  assert.doesNotMatch(op, /remains fail-closed Tier 1 on this reference view/);
});

test('Command HQ, Ops Tracker, and Start Here polish nits', () => {
  const app = read('public/js/app.js');
  const css = read('public/styles/main.css');
  assert.match(app, /<div class="stat-label">LIVE-MODEL E2E LATENCY<\/div>/);
  assert.doesNotMatch(app, /LIVE-MODEL E2E LATENCY \(P50 \/ P95 \/ P99\)/);
  assert.match(app, /<kbd>\\`<\/kbd> Open QuickNav/);
  assert.doesNotMatch(app, /⌘ Open QuickNav/);
  assert.match(read('public/index.html'), /<kbd>\`<\/kbd>/);
  assert.match(app, /class="tag tag-muted practice-xp-muted">\+40 PRACTICE XP \/ LOG · LOCAL/);
  assert.match(css, /\.start-step \.start-plain-list code \{\s*padding-right: 2px;/);
});
