import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
