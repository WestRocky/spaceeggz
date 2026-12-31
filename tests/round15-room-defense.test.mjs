import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { builderIndexAttackMap, scriptsForRoute, routeModulesFor } from '../public/js/data/rooms.config.js';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function loadWalkthroughs() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/roomDefenseWalkthroughs.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('every security room page prerenders How this defense works and a Builder link before Task 1', () => {
  for (const id of ROOM_IDS) {
    const n = id.slice(-2);
    const page = htmlFor(`/room/${n}`);
    const headingAt = page.indexOf('How this defense works');
    const builderAt = page.indexOf(`data-room-builder-link="${id}"`);
    const taskAt = page.indexOf('Task 1:');
    assert.ok(headingAt >= 0, `${id} is missing the How this defense works heading`);
    assert.ok(builderAt >= 0, `${id} is missing the Builder link line`);
    assert.ok(taskAt >= 0, `${id} is missing Task 1`);
    assert.ok(headingAt < taskAt, `${id} walkthrough must appear before Task 1`);
    assert.ok(builderAt < taskAt, `${id} Builder link must appear before Task 1`);
    assert.match(page, new RegExp(`data-room-defense-walkthrough="${id}"`));
    assert.match(page, /src="\/js\/data\/roomDefenseWalkthroughs\.js"/);
  }
});

test('ROOM-00 walkthrough and Builder map describe triage, not a BUILDER-01 attack', () => {
  const page = htmlFor('/room/00');
  const builder = htmlFor('/builder');
  assert.match(page, /fail-closed JSONL triage and verifier-contract lesson/);
  assert.match(page, /does not attack a Builder lesson/);
  assert.match(page, /ROOM-01 is the room that attacks injected tool calls in a BUILDER-01-style loop/);
  assert.doesNotMatch(page, /ROOM-00 and ROOM-01 attack unconstrained/);
  assert.equal(builder.includes(builderIndexAttackMap), true);
  assert.match(builder, /ROOM-00 is a fail-closed JSONL triage and verifier-contract lesson/);
  assert.doesNotMatch(builder, /ROOM-00 and ROOM-01 attack unconstrained or injected tool calls/);
});

test('ROOM-03 connects the approval gate to a BUILDER-01-style loop', () => {
  const page = htmlFor('/room/03');
  assert.match(page, /A BUILDER-01-style loop that reaches a high-impact tool should stop and wait for a signed approval/);
});

test('ROOM-08 says seccomp and IMDS are container and host-level controls', () => {
  const page = htmlFor('/room/08');
  assert.match(page, /seccomp/i);
  assert.match(page, /IMDS/);
  assert.match(page, /container and host-level controls/);
  assert.match(page, /not something the BUILDER-08 HTTP server implements/);
});

test('defense walkthroughs stay on public task text and omit verdict vectors', () => {
  const AgentBox = loadWalkthroughs();
  for (const id of ROOM_IDS) {
    const html = AgentBox.renderRoomDefenseWalkthroughHtml(id);
    assert.match(html, /How this defense works/);
    assert.match(html, /data-room-builder-link/);
    assert.doesNotMatch(html, /lines 4, 5, 6/);
    assert.doesNotMatch(html, /case_03 through case_08/);
    assert.doesNotMatch(html, /EXPECTED_DIGEST/);
  }
  assert.match(AgentBox.roomBuilderLinkFor('room-05'), /BUILDER-07/);
  assert.match(AgentBox.roomBuilderLinkFor('room-06'), /BUILDER-07/);
  assert.match(AgentBox.roomBuilderLinkFor('room-06'), /BUILDER-03/);
  assert.match(AgentBox.roomBuilderLinkFor('room-09'), /BUILDER-08/);
});

test('room routes load the defense walkthrough module', () => {
  for (const id of ROOM_IDS) {
    const n = id.slice(-2);
    const scripts = scriptsForRoute(`/room/${n}`).map((item) => item.src);
    assert.equal(scripts.includes('/js/data/roomDefenseWalkthroughs.js'), true, id);
    const modules = routeModulesFor('room', id).map((item) => item.src);
    assert.equal(modules.includes('/js/data/roomDefenseWalkthroughs.js'), true, id);
  }
});

test('locked production rooms still open as read-only previews with the defense walkthrough', () => {
  const storage = new Map();
  const mainEl = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const locationObj = { hash: '', pathname: '/room/04', search: '' };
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
    'public/js/data/roomPrimers.js',
    'public/js/state/store.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  sandbox.window.AgentBox.App.openRoom('room-04');
  assert.equal(locationObj.pathname, '/room/04');
  assert.match(mainEl.innerHTML, /data-room-preview-banner="room-04"/);
  assert.match(mainEl.innerHTML, /ROOM-04 is locked/);
  assert.match(mainEl.innerHTML, /How this defense works/);
  assert.match(mainEl.innerHTML, /data-room-builder-link="room-04"/);
  assert.match(mainEl.innerHTML, /READ-ONLY PREVIEW/);
});
