import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as registry from '../public/js/data/rooms.config.js';

const { rooms, tracks, project, ciRooms } = registry;

function loadApp(initialPath = '/') {
  const storage = new Map();
  const mainEl = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const locationObj = { hash: '', pathname: initialPath, search: '' };
  const applyUrl = (url) => {
    locationObj.pathname = String(url).split('?')[0] || '/';
    locationObj.hash = '';
  };
  const sandbox = {
    window: {
      AgentBox: { Labs: { render: () => '' } },
      location: locationObj,
      history: {
        replaceState: (_s, _t, url) => applyUrl(url),
        pushState: (_s, _t, url) => applyUrl(url)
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
  sandbox.window.AgentBox.ROOM_REGISTRY = {
    rooms: registry.rooms,
    tracks: registry.tracks,
    forbiddenTitles: registry.forbiddenTitles,
    roomById: registry.roomById,
    roomByCode: registry.roomByCode,
    roomsForTrack: registry.roomsForTrack,
    trackByRoute: registry.trackByRoute,
    roomByRoute: registry.roomByRoute,
    ciRooms: registry.ciRooms,
    project: registry.project,
    curriculumSplit: registry.curriculumSplit,
    curriculumLabel: registry.curriculumLabel,
    curriculumHoursLabel: registry.curriculumHoursLabel,
    homepageValueLine: registry.homepageValueLine,
    homepageStartLine: registry.homepageStartLine,
    assertRegistry: registry.assertRegistry,
    assertSurfaceCopy: registry.assertSurfaceCopy
  };
  for (const file of [
    'public/js/roomIdentity.js',
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/labs/labEngine.js',
    'public/js/roomPhase.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return { AgentBox: sandbox.window.AgentBox, mainEl, locationObj };
}

test('registry assigns beginner, builder, intermediate, and mastery tracks without renaming production rooms', () => {
  assert.deepEqual(tracks.map((track) => track.id), ['beginner', 'builder', 'intermediate', 'mastery']);
  assert.equal(rooms.filter((room) => room.track === 'beginner').length, 3);
  assert.equal(rooms.filter((room) => room.track === 'builder').length, 8);
  assert.deepEqual(
    rooms.filter((room) => room.track === 'intermediate').map((room) => room.id),
    ['room-00', 'room-01', 'room-02', 'room-03']
  );
  assert.deepEqual(
    rooms.filter((room) => room.track === 'mastery').map((room) => room.id),
    ['room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09']
  );
  assert.equal(ciRooms().length, 10);
  for (const room of rooms.filter((item) => item.track === 'beginner' || item.track === 'builder')) {
    assert.equal(room.ci.attested, false);
    if (room.id === 'builder-03') {
      assert.equal(room.ci.testFile, 'tests/test_agent_evals.py');
    } else if (['builder-04', 'builder-05', 'builder-06', 'builder-07', 'builder-08'].includes(room.id)) {
      assert.equal(Boolean(room.ci.testFile), true);
      assert.equal(room.ci.attested, false);
    } else {
      assert.equal(room.ci.testFile, null);
      assert.equal(project(room.id, 'ci-matrix').testFile, null);
    }
    assert.equal(String(room.prerequisiteId || '').startsWith('room-'), false);
  }
});

test('beginner rooms stay unlocked and production sequential locks remain', () => {
  const { AgentBox } = loadApp('/');
  assert.equal(AgentBox.Store.getRoomGateState('beginner-01').status, 'UNLOCKED');
  assert.equal(AgentBox.Store.getRoomGateState('beginner-02').status, 'UNLOCKED');
  assert.equal(AgentBox.Store.getRoomGateState('beginner-03').status, 'UNLOCKED');
  assert.equal(AgentBox.Store.getRoomGateState('builder-01').status, 'UNLOCKED');
  assert.equal(AgentBox.Store.getRoomGateState('room-00').status, 'UNLOCKED');
  assert.equal(AgentBox.Store.getRoomGateState('room-01').status, 'LOCKED');
  AgentBox.App.openRoom('beginner-01');
  assert.equal(AgentBox.App.parseHash('/beginner/01').roomId, 'beginner-01');
  assert.equal(AgentBox.App.parseHash('/beginner').track, 'beginner');
  assert.equal(AgentBox.App.parseHash('/builder').track, 'builder');
  assert.equal(AgentBox.App.parseHash('/builder/01').roomId, 'builder-01');
  assert.equal(AgentBox.App.parseHash('/intermediate').track, 'intermediate');
  assert.equal(AgentBox.App.parseHash('/mastery').track, 'mastery');
});

test('homepage chooser and learning path render registry tracks', () => {
  const { AgentBox, mainEl } = loadApp('/');
  AgentBox.App.navigate('dashboard');
  assert.match(mainEl.innerHTML, /data-homepage-choice="beginner"/);
  assert.match(mainEl.innerHTML, /New to AI agents/);
  assert.match(mainEl.innerHTML, /Already building agents/);
  assert.match(mainEl.innerHTML, /Production security/);
  AgentBox.App.navigateTo('/learning-path');
  assert.match(mainEl.innerHTML, /data-track-section="beginner"/);
  assert.match(mainEl.innerHTML, /What an AI Agent Is/);
  assert.match(mainEl.innerHTML, /Fail-Closed Triage &amp; Verifier Contract/);
  AgentBox.App.navigateTo('/beginner/01');
  assert.match(mainEl.innerHTML, /What an AI Agent Is/);
  assert.match(mainEl.innerHTML, /No CI attestation/);
});
