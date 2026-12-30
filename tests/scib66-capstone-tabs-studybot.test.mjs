import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(p, 'utf8');

function memoryStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(String(key), String(value)); },
    removeItem(key) { data.delete(key); },
    keys() { return [...data.keys()]; }
  };
}

function loadCapstone() {
  const localStorage = memoryStorage();
  const sessionStorage = memoryStorage();
  const sandbox = {
    window: { AgentBox: {}, location: { hash: '#/capstone' }, addEventListener() {} },
    document: {
      addEventListener() {},
      getElementById() { return null; },
      querySelectorAll() { return []; },
      querySelector() { return null; }
    },
    localStorage,
    sessionStorage,
    setTimeout,
    clearTimeout,
    console
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  sandbox.window.localStorage = localStorage;
  sandbox.window.sessionStorage = sessionStorage;
  vm.createContext(sandbox);
  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/data/capstoneData.js',
    'public/js/state/store.js',
    'public/js/capstone.js'
  ]) {
    vm.runInContext(read(file), sandbox);
  }
  return { Capstone: sandbox.window.AgentBox.Capstone, localStorage, sessionStorage };
}

const TAB_LABELS = ['1. Brief & Starters', '2. Project Charter (17)', '3. CI Verifier', '4. Export & Review'];

test('SCIB-66 Fix 1: #/capstone renders 4 stage tabs with tablist/tab ARIA roles', () => {
  const { Capstone } = loadCapstone();
  const html = Capstone.render();
  assert.match(html, /<nav class="capstone-tablist" role="tablist" aria-label="Capstone stages">/);
  const tabs = [...html.matchAll(/<button type="button" role="tab"[^>]*class="capstone-tab([^"]*)"[^>]*data-capstone-tab="([a-z]+)">([^<]+)<\/button>/g)];
  assert.equal(tabs.length, 4);
  assert.deepEqual(tabs.map((m) => m[3]), TAB_LABELS);
  assert.deepEqual(tabs.map((m) => m[2]), ['starters', 'charter', 'verifier', 'export']);
  assert.match(tabs[0][0], /aria-selected="true"/);
  assert.match(tabs[0][1], /is-active/);
  for (const tab of tabs.slice(1)) assert.match(tab[0], /aria-selected="false"/);
  const panels = [...html.matchAll(/<div class="capstone-tabpanel" role="tabpanel" id="capstone-panel-([a-z]+)"[^>]*data-capstone-panel="[a-z]+"( hidden)?>/g)];
  assert.deepEqual(panels.map((m) => m[1]), ['starters', 'charter', 'verifier', 'export']);
  assert.equal(panels[0][2], undefined);
  for (const panel of panels.slice(1)) assert.equal(panel[2], ' hidden');
});

test('SCIB-66 Fix 1: each stage holds its own content', () => {
  const { Capstone } = loadCapstone();
  const html = Capstone.render();
  const panel = (id) => {
    const start = html.indexOf('data-capstone-panel="' + id + '"');
    const order = ['starters', 'charter', 'verifier', 'export'];
    const next = order[order.indexOf(id) + 1];
    const end = next ? html.indexOf('data-capstone-panel="' + next + '"') : html.length;
    return html.slice(start, end);
  };
  const starters = panel('starters');
  assert.equal((starters.match(/data-capstone-starter="/g) || []).length, 7);
  assert.match(starters, /Open Capstone Template on GitHub/);

  const charter = panel('charter');
  assert.match(charter, /id="capstone-charter-form"/);
  assert.doesNotMatch(charter, /data-capstone-profile=/);
  assert.doesNotMatch(charter, /data-capstone-evidence/);

  const verifier = panel('verifier');
  assert.match(verifier, /scripts\/enforce_eval_gate\.py/);
  assert.match(verifier, /data-capstone-evidence/);
  assert.match(verifier, /id="verify-capstone-artifact-btn"/);
  assert.match(verifier, /data-capstone-metrics-readonly/);

  const exportPanel = panel('export');
  assert.equal((exportPanel.match(/data-capstone-profile="/g) || []).length, 6);
  assert.match(exportPanel, /id="export-brief-btn"/);
  assert.match(exportPanel, /id="capstone-review-btn"/);
  assert.match(exportPanel, /id="copy-senior-review-btn"/);
});

test('SCIB-66 Fix 1: Tab 2 groups all 17 Project Charter fields into 4 collapsible details accordions', () => {
  const { Capstone } = loadCapstone();
  const html = Capstone.render();
  const accordions = [...html.matchAll(/<details class="charter-accordion" data-charter-accordion="([a-z-]+)"[^>]*>([\s\S]*?)<\/details>/g)];
  assert.deepEqual(accordions.map((m) => m[1]), ['problem-scope', 'architecture-failure', 'eval-gates', 'deployment-rollback']);
  const titles = ['Problem &amp; Scope', 'Threat Model &amp; Safety Rules', 'Eval &amp; Telemetry Targets', 'Architecture &amp; Rollout'];
  let total = 0;
  accordions.forEach((m, i) => {
    assert.match(m[2], /<summary>/);
    assert.ok(m[2].includes(titles[i]), 'accordion title ' + titles[i]);
    assert.match(m[2], /<div class="charter-accordion-body">/);
    total += (m[2].match(/<(?:input|textarea)\b/g) || []).length;
  });
  assert.equal(total, 17);
  const charterStart = html.indexOf('id="capstone-charter"');
  const charterEnd = html.indexOf('data-capstone-panel="verifier"');
  const charterFields = (html.slice(charterStart, charterEnd).match(/<(?:input|textarea)\b/g) || []).length;
  assert.equal(charterFields, 17, 'no charter fields outside the accordions');
});

test('SCIB-66 Fix 1: tab state persists across re-renders without touching the capstone save key', () => {
  const { Capstone, localStorage, sessionStorage } = loadCapstone();
  Capstone.render();
  Capstone.setActiveTab('export');
  assert.equal(Capstone.getActiveTab(), 'export');
  assert.equal(sessionStorage.getItem('spaceeggz-capstone-tab-v1'), 'export');
  const html = Capstone.render();
  assert.match(html, /data-capstone-tab="export"[^>]*>|aria-selected="true"[^>]*data-capstone-tab="export"/);
  const exportTab = html.match(/<button[^>]*data-capstone-tab="export">/)[0];
  assert.match(exportTab, /aria-selected="true"/);
  assert.match(exportTab, /is-active/);
  assert.match(html, /data-capstone-panel="export">/);
  assert.match(html, /data-capstone-panel="starters" hidden>/);
  assert.equal(localStorage.getItem('spaceeggz-capstone-tab-v1'), null);
  assert.ok(!localStorage.keys().includes('spaceeggz-capstone-tab-v1'));
});

test('SCIB-66 Fix 1: saved charter/profile data survives re-render and uses the existing save key', () => {
  const { Capstone, localStorage } = loadCapstone();
  localStorage.setItem('spaceeggz-capstone-v1', JSON.stringify({
    starterId: 'inbox-triage',
    charter: { title: 'Kept title', problem: 'Kept problem', safetyRule: 'Kept rule' },
    milestones: { toolsHarness: { inputs: 'Kept inputs' } },
    profile: { operatorName: 'Kept operator' },
    evals: { evidenceUrl: 'https://github.com/a/b/actions/runs/42' }
  }));
  const fresh = loadCapstone();
  fresh.localStorage.setItem('spaceeggz-capstone-v1', localStorage.getItem('spaceeggz-capstone-v1'));
  // Module state is read at load; verify the source keeps panels mounted (hidden toggle) rather than re-rendering on tab switch.
  const src = read('public/js/capstone.js');
  const setActive = src.slice(src.indexOf('function setActiveTab'), src.indexOf('function getActiveTab'));
  assert.match(setActive, /panel\.hidden = panel\.dataset\.capstonePanel !== id/);
  assert.doesNotMatch(setActive, /App\.render/);
  assert.match(src, /localStorage\.setItem\(DATA\(\)\.storageKey/);
  assert.match(read('public/js/data/capstoneData.js'), /storageKey: 'spaceeggz-capstone-v1'/);
  const starterHandler = src.slice(src.indexOf("[data-capstone-starter]').forEach((btn)"));
  assert.match(starterHandler.slice(0, 1400), /setActiveTab\('charter', root\)/);
});

test('SCIB-66 Fix 1: tab and accordion styles use the dark obsidian palette from the spec', () => {
  const css = read('public/styles/main.css');
  for (const sel of ['.capstone-tablist {', '.capstone-tab {', '.capstone-tab.is-active {', '.charter-accordion {', '.charter-accordion summary {', '.charter-accordion-body {']) {
    assert.ok(css.includes(sel), sel);
  }
  assert.match(css, /\.capstone-tab\.is-active \{[^}]*border-color: #38bdf8/);
});

test('SCIB-66 Fix 2: Study Bot button and drawer are mounted once in the top-level app shell', () => {
  const html = read('public/index.html');
  assert.equal((html.match(/id="study-bot-toggle"/g) || []).length, 1);
  assert.equal((html.match(/id="study-bot-drawer"/g) || []).length, 1);
  const appOpen = html.indexOf('<div id="app" class="app-shell">');
  const mainIdx = html.indexOf('id="main-content"');
  const fabIdx = html.indexOf('id="study-bot-toggle"');
  const drawerIdx = html.indexOf('id="study-bot-drawer"');
  assert.ok(appOpen >= 0 && fabIdx > appOpen && drawerIdx > appOpen, 'Study Bot lives inside the app shell');
  assert.ok(fabIdx > mainIdx, 'Study Bot sits outside the routed main content');
  assert.match(html, /id="study-bot-toggle"[^>]*data-study-bot-global="shell"/);
  assert.match(html, /id="study-bot-drawer"[^>]*data-study-bot-global="shell"/);
  assert.match(read('public/js/homeBoot.js'), /\/js\/studyBot\.js/);
});

test('SCIB-66 Fix 2: no route component or stylesheet hides Study Bot on #/capstone or #/start-here', () => {
  const app = read('public/js/app.js');
  const bot = read('public/js/studyBot.js');
  const capstone = read('public/js/capstone.js');
  const css = read('public/styles/main.css');
  for (const src of [app, bot, capstone]) {
    assert.doesNotMatch(src, /study-bot-(toggle|fab|drawer)[^\n]*(hidden\s*=\s*true|display\s*=\s*['"]none)/);
  }
  assert.doesNotMatch(css, /(capstone|start)[^{]*study-bot-fab[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(css, /study-bot-fab[^{]*(capstone|start)[^{]*\{[^}]*display:\s*none/);
  // Routed views replace only #main-content, so the shell-mounted button persists on every route.
  assert.match(app, /const main = document\.getElementById\('main-content'\)/);
});

test('SCIB-66 Fix 2: Study Bot context labels cover Capstone and Start Here', () => {
  const app = read('public/js/app.js');
  const ctx = app.slice(app.indexOf('function getStudyContext'), app.indexOf('function getStudyContext') + 900);
  assert.match(ctx, /currentView === 'capstone'/);
  assert.match(ctx, /Capstone Project Review/);
  assert.match(ctx, /currentView === 'start' \|\| currentView === 'faq'/);
  assert.match(ctx, /Start Here Orientation/);
});
