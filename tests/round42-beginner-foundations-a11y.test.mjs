import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { rooms } from '../public/js/data/rooms.config.js';

const HARNESS_GLOSS = "The harness is your code: it checks the model's proposed call, runs the tool, and returns the result. The model never runs the tool itself.";
const COUNTER = "0 of 6 optional local checks. These don't grade you and don't unlock a room.";

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'");
}

function loadBrowser(rel) {
  const sandbox = { window: { AgentBox: {} }, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(rel, 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function loadAppLite(pathname) {
  const mainEl = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
  const listeners = [];
  const locationObj = { pathname, search: '', hash: '' };
  const sandbox = {
    window: {
      AgentBox: {},
      location: locationObj,
      localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
      }
    },
    document: {
      getElementById: (id) => (id === 'main-content' ? mainEl : null),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: (type, handler) => {
        if (type === 'DOMContentLoaded') listeners.push(handler);
      }
    },
    location: locationObj,
    localStorage: null,
    console,
    fetch: async () => ({ json: async () => ({}) })
  };
  sandbox.window.window = sandbox.window;
  sandbox.localStorage = sandbox.window.localStorage;
  vm.createContext(sandbox);
  sandbox.window.AgentBox.ROOM_REGISTRY = awaitRegistry();
  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/beginnerHandsOn.js',
    'public/js/sitePages.js',
    'public/js/appLite.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  for (const handler of listeners) handler();
  return mainEl.innerHTML;
}

function awaitRegistry() {
  return {
    rooms,
    gradingPlanFor: () => null,
    roomById: (id) => rooms.find((room) => room.id === id)
  };
}

function loadFoundations() {
  const sandbox = {
    window: {
      AgentBox: {},
      localStorage: {
        getItem() { return null; },
        setItem() {}
      }
    }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/foundationsData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/foundations.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('BEGINNER-02 glosses harness at first use and matches the lesson starter', () => {
  const starter = loadBrowser('public/js/beginnerHandsOn.js').BeginnerHandsOn;
  assert.equal(starter.harnessGloss, HARNESS_GLOSS);
  const summary = rooms.find((room) => room.id === 'beginner-02').summary;
  assert.match(summary, /The harness validates that call/);
  const help = readFileSync('public/js/beginnerHandsOn.js', 'utf8');
  assert.match(help, /The model only proposes\. Your harness validates the name and arguments, then runs the tool\./);
  assert.match(help, /run tools\[proposal\.name\]\(proposal\.arguments\) and return the result/);
  assert.equal(typeof starter.render, 'function');

  const page = decode(htmlFor('/beginner/02'));
  const firstHarness = page.indexOf('harness');
  const glossAt = page.indexOf(HARNESS_GLOSS);
  assert.ok(firstHarness !== -1 && glossAt > firstHarness);
  assert.equal(page.indexOf(HARNESS_GLOSS, glossAt + 1), -1);
  assert.match(page, /data-beginner02-harness-gloss/);

  const rendered = decode(loadAppLite('/beginner/02'));
  const renderedFirst = rendered.toLowerCase().indexOf('harness');
  const renderedGloss = rendered.indexOf(HARNESS_GLOSS);
  assert.ok(renderedFirst !== -1 && renderedGloss > renderedFirst);
  assert.match(rendered, /data-beginner02-harness-gloss/);
});

test('Foundations counter is optional and ungraded, and the overview lists P1 through P5', () => {
  const AgentBox = loadFoundations();
  const modules = AgentBox.FoundationsData.MODULES;
  assert.equal(modules.length, 5);
  const html = AgentBox.Foundations.render();
  assert.match(html, new RegExp(COUNTER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(html, /0 \/ 6 local checks/);
  assert.match(html, /PRE-FLIGHT PREP · NOT HIRING EVIDENCE/);
  assert.match(html, /data-foundations-module-overview/);
  const overview = decode(html.match(/data-foundations-module-overview>([\s\S]*?)<\/p>/)[1]);
  assert.match(overview, /^5 modules, in order: /);
  for (const mod of modules) {
    assert.match(html, new RegExp('id="' + mod.id + '"'));
    assert.match(overview, new RegExp('href="#' + mod.id + '"'));
    assert.match(overview, new RegExp(mod.code + ' ' + mod.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  const page = decode(htmlFor('/foundations'));
  assert.match(page, /0 of 6 optional local checks\. These don't grade you and don't unlock a room\./);
  assert.match(page, /NOT HIRING EVIDENCE/);
  assert.match(page, /Take it after Beginner and before Builder/);
  assert.match(page, /does not unlock rooms/);
});

test('ROOM-09 diagnostic selects use the same aria-label pattern as ROOM-06', () => {
  const room06 = readFileSync('public/js/room06Lab.js', 'utf8');
  const room09 = readFileSync('public/js/room09Lab.js', 'utf8');
  assert.match(room06, /<select class="text-input" aria-label="' \+ escapeHtml\(d\.title\) \+ '" data-06-select="/);
  assert.match(room09, /<select class="text-input" aria-label="' \+ escapeHtml\(d\.title\) \+ '" data-09-select="/);
  assert.doesNotMatch(room09, /<select class="text-input" data-09-select="/);
  const registry = readFileSync('public/js/data/rooms.config.js', 'utf8');
  assert.match(registry, /room-09 workflow must remain \.github\/workflows\/eval-verify\.yml/);
  const room = rooms.find((item) => item.id === 'room-09');
  assert.equal(room.ci.workflow, '.github/workflows/eval-verify.yml');
});
