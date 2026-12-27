import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

function loadBundle(files) {
  const sandbox = {
    window: { AgentBox: {} },
    console, URL, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map,
    document: { createElement: () => ({ textContent: '', innerHTML: '' }) }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  for (const file of files) vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  return sandbox.window.AgentBox;
}

const dataBundle = () => loadBundle([
  'public/js/data/referenceTelemetry.js',
  'public/js/data/playbookData.js',
  'public/js/data/codexEntries.js'
]);

test('Study Bot placeholder is short enough to render without clipping', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /id="study-bot-input"[^>]*placeholder="Ask about evals or CI gates\.\.\."/);
  assert.doesNotMatch(html, /Ask about evals, sandboxing, or CI gates/);
});

test('Learning Path Room 01 card header uses the scrubbed ingress verifier label', () => {
  const AB = dataBundle();
  const room = AB.DATA.rooms.find((r) => r.id === 'room-01');
  assert.equal(room.labTitle, 'ROOM-01 // Ingress Verifier & Injection Range');
  const pb = readFileSync('public/js/data/playbookData.js', 'utf8');
  assert.doesNotMatch(pb, /LAB 01 \/\/ Grok Bot Harness/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /room-progress-label">\$\{r\.labTitle\}/);
});

test('Learning Path and Command HQ room lists use a balanced 2-column desktop grid', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.rooms-grid \{\s*display: grid;\s*grid-template-columns: 1fr;/);
  assert.match(css, /@media \(min-width: 768px\) \{\s*\.rooms-grid \{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.doesNotMatch(css, /\.rooms-grid \{\s*display: grid;\s*grid-template-columns: repeat\(auto-fill/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.doesNotMatch(app, /<div class="hq-room-list">/);
  assert.match(css, /\.hq-room-list \{\s*display: grid;\s*grid-template-columns: 1fr;/);
  assert.match(css, /@media \(min-width: 768px\) \{\s*\.hq-room-list \{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
});

test('Room 08 Task 1 overview states invariants without telegraphing winning implementation tokens', () => {
  const AB = dataBundle();
  const room = AB.DATA.rooms.find((r) => r.id === 'room-08');
  const task = room.tasks.find((t) => t.id === 'r8-t1');
  const intel = task.intel;
  assert.match(intel, /hard kernel and privilege isolation boundary/);
  assert.match(intel, /non-persistent state/);
  assert.match(intel, /gap between the address check and the moment the connection is opened/);
  for (const token of [
    'ephemeral container',
    'microVM',
    'seccomp',
    'AppArmor',
    '--cap-drop=ALL',
    'post-resolution IP',
    'connect time',
    'DNS-rebinding TOCTOU'
  ]) {
    assert.equal(intel.includes(token), false, 'Task 1 intel still telegraphs: ' + token);
  }
  const q1 = task.questions.find((q) => q.id === 'r8-q1');
  const q2 = task.questions.find((q) => q.id === 'r8-q2');
  assert.match(q1.rationale, /ephemeral container or microVM with strict seccomp\/AppArmor profiles, <code>--cap-drop=ALL<\/code>/);
  assert.match(q2.rationale, /post-resolution IP validation at connect time to defeat DNS-rebinding TOCTOU/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /solved && q\.rationale/);
  assert.match(app, /data-answer-rationale/);
});

test('Round-3 pass leaves eval gate, dossier comparison telemetry, and Study Bot push intact', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /@media \(min-width: 1280px\) \{\s*body\.study-bot-open \.main-content \{\s*padding-right: calc\(min\(400px, 100vw\) \+ 24px\);/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /DETERMINISTIC FIXTURE COVERAGE \/\/ BASELINE VS\. HARDENED/);
  const AB = dataBundle();
  assert.equal(AB.REFERENCE_TELEMETRY.comparison.schemaPassRate.baseline, '0%');
  assert.equal(AB.CODEX_ENTRIES.length, 20);
});
