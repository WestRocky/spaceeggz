import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { scriptsForRoute, routeModulesFor } from '../public/js/data/rooms.config.js';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];
const HERO_SENTENCE = 'Completions are practice records, not a certification.';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function loadHints() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/roomStuckHints.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('homepage hero states that completions are practice records, not a certification', () => {
  const index = readFileSync('public/index.html', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  assert.match(index, /data-completions-practice-records/);
  assert.equal(index.includes(HERO_SENTENCE), true);
  assert.equal(app.includes(HERO_SENTENCE), true);
  assert.equal(prerender.includes(HERO_SENTENCE), true);
  assert.match(index, /not a certification/);
});

test('every room page prerenders a collapsed If you\'re stuck hint for each task', () => {
  for (const id of ROOM_IDS) {
    const n = id.slice(-2);
    const page = htmlFor(`/room/${n}`);
    assert.match(page, new RegExp(`data-room-stuck-hints="${id}"`));
    const details = [...page.matchAll(/<details class="room-stuck-hint"[^>]*data-task-id="([^"]+)"[^>]*>\s*<summary>If you're stuck<\/summary>/g)];
    assert.equal(details.length, 3, `${id} should prerender one hint details per task`);
    assert.equal(new Set(details.map((match) => match[1])).size, 3, `${id} hint task ids must be unique`);
    assert.doesNotMatch(page, /<details class="room-stuck-hint"[^>]*\sopen[\s>]/);
    assert.match(page, /src="\/js\/data\/roomStuckHints\.js"/);
  }
});

test('ROOM-05, ROOM-06, and ROOM-09 Task 1 labels describe the defense', () => {
  const room05 = htmlFor('/room/05');
  const room06 = htmlFor('/room/06');
  const room09 = htmlFor('/room/09');
  const playbook = readFileSync('public/js/data/playbookData.js', 'utf8');
  assert.match(room05, /Task 1: Meter the run and halt the retry storm/);
  assert.match(room06, /Task 1: Redact spans, attribute cost, and fail the eval gate closed/);
  assert.match(room09, /Task 1: Make writes idempotent, bound retries, and park poison messages/);
  assert.doesNotMatch(room05, /Task 1: Metered Token Accounting &amp; Retry-Storm Forensics/);
  assert.doesNotMatch(room06, /Task 1: Span Redaction, Cost Attribution &amp; Eval-Gate Diagnostics/);
  assert.doesNotMatch(room09, /Task 1: Idempotency, Backoff, Breakers &amp; Dead-Letter Diagnostics/);
  assert.match(playbook, /id: 'r05-t1'/);
  assert.match(playbook, /id: 'r05-t1-audit'/);
  assert.match(playbook, /id: 'r06-t1'/);
  assert.match(playbook, /id: 'r06-t1-audit'/);
  assert.match(playbook, /id: 'r09-t1'/);
  assert.match(playbook, /id: 'r09-t1-audit'/);
});

test('stuck hints stay on public checks and omit verdict vectors', () => {
  const AgentBox = loadHints();
  for (const id of ROOM_IDS) {
    const html = AgentBox.renderRoomStuckHintsHtml(id);
    assert.match(html, /If you're stuck/);
    assert.equal((html.match(/<details class="room-stuck-hint"/g) || []).length, 3, id);
    assert.doesNotMatch(html, /lines 4, 5, 6/);
    assert.doesNotMatch(html, /case_03 through case_08/);
    assert.doesNotMatch(html, /EXPECTED_DIGEST/);
    assert.doesNotMatch(html, /ROOM0[0-9]-VERIFIED:/);
  }
});

test('room routes load the stuck-hint module', () => {
  for (const id of ROOM_IDS) {
    const n = id.slice(-2);
    const scripts = scriptsForRoute(`/room/${n}`).map((item) => item.src);
    assert.equal(scripts.includes('/js/data/roomStuckHints.js'), true, id);
    const modules = routeModulesFor('room', id).map((item) => item.src);
    assert.equal(modules.includes('/js/data/roomStuckHints.js'), true, id);
  }
});

test('locked production rooms still open as read-only previews with stuck hints', () => {
  const storage = new Map();
  const mainEl = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const locationObj = { hash: '', pathname: '/room/05', search: '' };
  const sandbox = {
    window: {
      AgentBox: { Labs: { render: () => '' } },
      location: locationObj,
      history: {
        replaceState: (_s, _t, url) => { locationObj.pathname = String(url).split('?')[0]; },
        pushState: (_s, _t, url) => { locationObj.pathname = String(url).split('?')[0]; }
      },
      scrollTo: () => {},
      addEventListener: () => {},
      localStorage: {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k),
        clear: () => storage.clear()
      }
    },
    document: {
      getElementById: (id) => (id === 'main-content' ? mainEl : null),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { dataset: {}, classList: { toggle: () => {}, add: () => {}, remove: () => {} } }
    },
    location: locationObj,
    history: null,
    localStorage: null,
    console,
    setTimeout,
    clearTimeout,
    URLSearchParams,
    encodeURIComponent,
    decodeURIComponent
  };
  sandbox.history = sandbox.window.history;
  sandbox.localStorage = sandbox.window.localStorage;
  vm.createContext(sandbox);
  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/data/roomDefenseWalkthroughs.js',
    'public/js/data/roomStuckHints.js',
    'public/js/data/roomPrimers.js',
    'public/js/state/store.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  sandbox.window.AgentBox.App.openRoom('room-05');
  assert.equal(locationObj.pathname, '/room/05');
  assert.match(mainEl.innerHTML, /data-room-preview-banner="room-05"/);
  assert.match(mainEl.innerHTML, /ROOM-05 is locked/);
  assert.match(mainEl.innerHTML, /data-room-stuck-hints="room-05"/);
  assert.match(mainEl.innerHTML, /If you're stuck/);
  assert.match(mainEl.innerHTML, /Task 1: Meter the run and halt the retry storm/);
  assert.match(mainEl.innerHTML, /READ-ONLY PREVIEW/);
});
