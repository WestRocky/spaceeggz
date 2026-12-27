import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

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

function loadFoundations() {
  const store = new Map();
  const sandbox = {
    window: {
      AgentBox: {},
      localStorage: {
        getItem(key) { return store.has(key) ? store.get(key) : null; },
        setItem(key, value) { store.set(key, String(value)); }
      }
    }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/foundations.js', 'utf8'), sandbox);
  return { Foundations: sandbox.window.AgentBox.Foundations, store };
}

test('#/foundations and #/primer resolve to the Foundations view and alias to #/foundations', () => {
  const App = loadApp();
  assert.equal(App.parseHash('#/foundations').view, 'foundations');
  assert.equal(App.parseHash('#/primer').view, 'foundations');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /if \(currentView === 'foundations'\) return '#\/foundations';/);
});

test('all 5 modules and the Graduation Gate render objective, deliverable, drill, and self-check', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  for (const code of ['P1', 'P2', 'P3', 'P4', 'P5']) {
    assert.match(html, new RegExp(code + ' \\/\\/'));
  }
  assert.equal((html.match(/<h3>Objective<\/h3>/g) || []).length, 5);
  assert.equal((html.match(/<h3>Hands-On Deliverable<\/h3>/g) || []).length, 5);
  assert.equal((html.match(/<h3>Deliberate Fault-Injection Drill<\/h3>/g) || []).length, 5);
  assert.equal((html.match(/<h3>Self-Check Command<\/h3>/g) || []).length, 5);
  assert.match(html, /Graduation Gate: Pre-Flight Check/);
  assert.match(html, /PRE-FLIGHT PREP · NOT HIRING EVIDENCE/);
  assert.match(html, /Ready for the Harness\? Enter ROOM-00 →/);
  assert.match(html, /href="#\/room\/00"/);
  assert.match(html, /0 \/ 6 local checks/);
});

test('primary top navigation bar does not include Foundations', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const nav = html.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)[0];
  assert.doesNotMatch(nav, /Foundations|foundations|primer/);
  assert.match(nav, /Command HQ/);
  assert.match(nav, /Learning Path/);
  assert.match(nav, /Badges/);
  assert.match(nav, /Capstone/);
  assert.match(nav, /Example portfolio/);
  assert.match(html, /data-quicknav-route>Engineering Foundations Primer/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /Missing any of these\? Complete the Engineering Foundations Primer →/);
  assert.match(app, /Learn to build AI agents that fail safely\./);
});

test('spaceeggz_foundations_v1 local state never leaks into Public Dossier artifacts or AgentBox.Store', () => {
  const foundations = readFileSync('public/js/foundations.js', 'utf8');
  assert.match(foundations, /spaceeggz_foundations_v1/);
  assert.doesNotMatch(foundations, /AgentBox\.Store/);
  const store = readFileSync('public/js/state/store.js', 'utf8');
  const dossier = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.doesNotMatch(store, /spaceeggz_foundations_v1/);
  assert.doesNotMatch(dossier, /spaceeggz_foundations_v1/);
  const { Foundations, store: local } = loadFoundations();
  Foundations.readState();
  assert.equal(local.has('spaceeggz_foundations_v1'), false);
});

test('Graduation Gate links to the Pre-Flight starter template without leaking into other surfaces', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  const gate = html.match(/<section class="panel foundations-gate" data-foundations-gate>[\s\S]*?<\/section>/);
  assert.ok(gate, 'Graduation Gate card must render');
  const links = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).filter((a) => a.includes('spaceeggz-preflight-gate'));
  assert.equal(links.length, 1);
  assert.ok(gate[0].includes(links[0]), 'starter template link must be inside the Graduation Gate card');
  assert.match(links[0], /href="https:\/\/github\.com\/WestRocky\/spaceeggz-preflight-gate"/);
  assert.match(links[0], /target="_blank"/);
  assert.match(links[0], /rel="noopener noreferrer"/);
  assert.equal((html.match(/spaceeggz-preflight-gate/g) || []).length, 1);

  const index = readFileSync('public/index.html', 'utf8');
  const nav = index.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)[0];
  assert.doesNotMatch(nav, /spaceeggz-preflight-gate/);
  assert.doesNotMatch(index, /spaceeggz-preflight-gate/);

  const app = readFileSync('public/js/app.js', 'utf8');
  const dashboardStart = app.indexOf('function renderDashboard(');
  assert.notEqual(dashboardStart, -1);
  const dashboardEnd = app.indexOf('\n  function ', dashboardStart + 1);
  const dashboard = app.slice(dashboardStart, dashboardEnd === -1 ? undefined : dashboardEnd);
  assert.doesNotMatch(dashboard, /spaceeggz-preflight-gate/);
  assert.doesNotMatch(app, /spaceeggz-preflight-gate/);
  for (const path of ['public/js/operatorProfile.js', 'public/js/state/store.js']) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /spaceeggz-preflight-gate/, path);
  }

  const references = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile() && readFileSync(path).includes('spaceeggz-preflight-gate')) references.push(path);
    }
  }
  for (const dir of ['public', 'functions', 'artifacts']) walk(dir);
  assert.deepEqual(references, ['public/js/foundations.js']);
});
