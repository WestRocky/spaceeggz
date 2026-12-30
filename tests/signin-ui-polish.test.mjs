
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(p, 'utf8');
const plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function load() {
  const storage = new Map();
  const elements = {};
  const make = () => ({
    children: [], className: '', textContent: '', scrollTop: 0, scrollHeight: 0,
    appendChild(child) { this.children.push(child); }
  });
  elements['attackbox-output'] = make();
  const c = {
    console, URL, Date, setTimeout, clearTimeout,
    localStorage: {
      getItem: (k) => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    document: {
      getElementById: (id) => elements[id] || null,
      createElement: make,
      addEventListener() {},
      querySelector() { return null; },
      querySelectorAll() { return []; }
    },
    location: { hash: '#/command-hq' },
    addEventListener() {}
  };
  c.window = c;
  c.AgentBox = {};
  vm.createContext(c);
  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/tier2Bundle.js',
    'public/js/capstoneHelpers.js',
    'public/js/state/store.js',
    'public/js/traceReplayViewer.js',
    'public/js/operatorProfile.js',
    'public/js/components/attackBox.js'
  ]) vm.runInContext(read(file), c, { filename: file });
  return { c, AB: c.AgentBox, output: elements['attackbox-output'] };
}

test('QuickNav reports the actual lock and redirect for blocked rooms', () => {
  const { c, AB, output } = load();
  const app = read('public/js/app.js');
  const start = app.indexOf('  function checkRoomGate(roomId) {');
  const end = app.indexOf('  function openPow(roomId) {');
  assert.ok(start >= 0 && end > start);
  c.location.pathname = '/';
  c.history = {
    replaceState(_a, _b, url) {
      c.location.pathname = String(url).split('?')[0];
      c.location.hash = '';
    },
    pushState(_a, _b, url) {
      c.location.pathname = String(url).split('?')[0];
      c.location.hash = '';
    }
  };
  vm.runInContext(
    'var gateLockBanner, currentView, activeRoomId;' +
    'function buildGateLockMessage() { return "locked"; }' +
    'function closeMobileNav() {} function render() {} function scrollViewToTop() {}' +
    'function readRoute() { return window.location.pathname || "/"; }' +
    'function normalizePath(route) { const raw = String(route || "").replace(/^\\/+/, "").replace(/\\/+$/, ""); return raw ? "/" + raw : "/"; }' +
    'function currentSearch() { return ""; }' +
    'function applyHistoryUrl(url) { window.history.replaceState(null, "", url); }' +
    'function writeRoute() { window.history.pushState(null, "", "/room/" + activeRoomId.slice(-2)); }' +
    'function writeHash() { writeRoute(); }' +
    app.slice(start, end) +
    'window.AgentBox.App = { openRoom };', c);
  const run = (cmd) => {
    output.children = [];
    AB.AttackBox.runCommand(cmd);
    return output.children.map((x) => x.textContent).join('\n');
  };

  const blocked = run('open room-03');
  assert.equal(c.location.pathname, '/learning-path');
  assert.match(blocked, /Locked: ROOM-03\. Requires ROOM-02 \(0\/3 completed\)\. Redirected to \/learning-path\./);
  assert.doesNotMatch(blocked, /Navigated to ROOM-03/);

  const allowed = run('open room-00');
  assert.equal(c.location.pathname, '/room/00');
  assert.match(allowed, /Navigated to ROOM-00:/);
  assert.doesNotMatch(allowed, /Locked:/);
});

test('QuickNav placeholder lists only supported commands', () => {
  const { AB, output } = load();
  const input = read('public/index.html').match(/<input[^>]*id="attackbox-input"[^>]*>/);
  assert.ok(input);
  const placeholder = input[0].match(/placeholder="([^"]*)"/)[1];
  assert.doesNotMatch(placeholder, /status|audit/i);
  const commands = [...placeholder.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(commands, ['help', 'rooms', 'open room-00']);
  AB.App = { openRoom() {} };
  for (const cmd of commands) {
    output.children = [];
    AB.AttackBox.runCommand(cmd);
    assert.doesNotMatch(output.children.map((x) => x.textContent).join('\n'), /Command not found|unknown room/);
  }
});

test('reference pinned Capstone Brief omits the synthetic cost row', () => {
  const { AB } = load();
  const dossier = AB.OperatorProfile.referenceDossier();
  const md = dossier.briefMarkdown;
  const section = md.split('## Quantitative Eval Results')[1].split('## ')[0];
  assert.match(section, /Self-Reported Schema Pass Rate/);
  assert.match(section, /Self-Reported Prompt Injection Resistance/);
  assert.match(section, /Self-Reported P95 Latency/);
  assert.doesNotMatch(md, /0\.004209|0\.001856|Cost\/Task USD/);

  const html = AB.OperatorProfile.render(dossier, 'reference');
  const pinned = html.split('<section').find((s) => /<h2[^>]*>Pinned Capstone Engineering Brief<\/h2>/.test(s));
  assert.ok(pinned, 'pinned brief is rendered');
  assert.match(pinned, /Quantitative Eval Results/);
  assert.doesNotMatch(pinned, /0\.004209|0\.001856|Cost\/Task USD/);

  const custom = AB.generateCapstoneBriefMarkdown({
    evals: { baseline: { costPerTask: '0.12' }, hardened: { costPerTask: '0.08' }, target: { costPerTask: '0.10' } }
  });
  assert.match(custom, /Cost\/Task USD \| 0\.12 \| 0\.08 \| 0\.10/);
});

test('ROOM-00 header shows Fail-Closed Triage only once', () => {
  const { c, AB } = load();
  const app = read('public/js/app.js');
  const start = app.indexOf('<div class="room-topbar">');
  const end = app.indexOf('<h2 style="margin-top:3px;">', start);
  assert.ok(start >= 0 && end > start);
  const template = app.slice(start, end);
  const render = (room) => {
    c.room = room;
    return vm.runInContext('`' + template + '`', c);
  };
  const header = render(AB.DATA.rooms.find((r) => r.id === 'room-00'));
  assert.equal((plain(header).match(/fail-closed triage/gi) || []).length, 1);
  assert.match(header, /ROOM-00 \/\/ FAIL-CLOSED TRIAGE/);
  assert.match(header, /45m brief/);
  const other = AB.DATA.rooms.find((r) => r.id === 'room-01');
  assert.ok(render(other).includes('<span class="tag tag-cyan">' + other.pillar + '</span>'));
});

test('Start Here Step 2 says hints are optional only once', () => {
  const { c } = load();
  const app = read('public/js/app.js');
  const start = app.indexOf('function renderStartHere()');
  const step = app.indexOf('<div class="start-step-num">2</div>', start);
  const end = app.indexOf('<div class="start-step-num">3</div>', step);
  assert.ok(start >= 0 && step > start && end > step);
  const listStart = app.indexOf('<ul class="start-plain-list">', step);
  const listEnd = app.indexOf('</ul>', listStart);
  assert.ok(listStart > step && listEnd < end);
  const html = vm.runInContext('`' + app.slice(listStart, listEnd) + '</ul>`', c);
  const text = plain(html);
  assert.equal((text.match(/hints are optional/gi) || []).length, 1);
  assert.match(text, /Hints are optional\. Use one if you are stuck\./);
});

test('Learning Path room titles wrap separately from prerequisite labels', () => {
  const css = read('public/styles/main.css');
  const rule = (selector) => {
    const i = css.indexOf(selector + ' {');
    assert.ok(i >= 0, selector);
    return css.slice(i, css.indexOf('}', i));
  };
  assert.match(rule('.room-card .room-progress-meta'), /flex-wrap:\s*wrap/);
  assert.match(rule('.room-card .room-progress-label'), /min-width:\s*0/);
  assert.match(rule('.room-card .room-progress-label'), /flex:\s*1 1 100%/);
  assert.match(rule('.room-card .room-progress-count'), /flex:\s*0 0 auto/);
});
