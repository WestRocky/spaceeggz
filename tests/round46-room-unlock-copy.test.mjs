import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gradedQuestionIdsFor, pageMeta, roomById } from '../public/js/data/rooms.config.js';

const PORTFOLIO_START = "You don't need this page to start. Come back after you have a server-verified completion.";
const CI_GATED = 'the first CI-gated proof of work';

const ROOM00_PAGE_SUMMARY = 'Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and a Task 3 CI attestation. Verified Tasks 1 and 2 also complete this room.';

function unlockLine(n) {
  if (n === 9) {
    return 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not complete this room by itself.';
  }
  return `This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-0${n + 1}. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.`;
}

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let from = 0;
  while (from <= haystack.length) {
    const index = haystack.indexOf(needle, from);
    if (index === -1) break;
    count += 1;
    from = index + needle.length;
  }
  return count;
}

function loadPlaybook() {
  const sandbox = { window: { AgentBox: {} }, console };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function loadStore() {
  const storage = new Map();
  const sandbox = {
    window: {
      AgentBox: {},
      localStorage: {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k)
      }
    },
    console
  };
  sandbox.localStorage = sandbox.window.localStorage;
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/pacingGate.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('production room completion is verified Tasks 1+2 or a verified CI attestation', () => {
  const AB = loadStore();
  const room00 = AB.DATA.rooms.find((room) => room.id === 'room-00');
  assert.deepEqual(gradedQuestionIdsFor('room-00'), ['r00-t1-audit', 'r00-t2-digest']);
  assert.equal(AB.Store.getRoomProgress(room00).total, 3);
  assert.deepEqual({ ...AB.Store.getRoomGateState('room-01') }, {
    status: 'LOCKED', blockedByRoomId: 'room-00', completed: 0, total: 2, remaining: 2
  });

  const local = AB.Store.exportState();
  local.solvedQuestions = { 'r00-t1-audit': true, 'r00-t2-digest': true, 'r00-t3-pow': true };
  local.verifiedSolves = {};
  AB.Store.hydrate(local);
  assert.equal(AB.Store.getRoomProgress(room00).complete, true);
  assert.equal(AB.Store.getRoomGateState('room-00').status, 'UNLOCKED');
  assert.equal(AB.Store.getRoomGateState('room-01').status, 'LOCKED');

  const verified = AB.Store.exportState();
  verified.solvedQuestions = { 'r00-t1-audit': true, 'r00-t2-digest': true };
  verified.verifiedSolves = { 'r00-t1-audit': true, 'r00-t2-digest': true };
  AB.Store.hydrate(verified);
  assert.equal(AB.Store.getVerifiedRoomProgressForState(room00, AB.Store.getState()).complete, true);
  assert.equal(AB.Store.getRoomGateState('room-00').status, 'COMPLETE');
  assert.equal(AB.Store.getRoomGateState('room-01').status, 'UNLOCKED');
  assert.equal(AB.PacingGate.roomReady(room00, AB.Store.getState()), true);

  AB.Store.hydrate({ solvedQuestions: {}, verifiedSolves: {}, verifiedArtifacts: {} });
  AB.Store.setVerifiedArtifact('room-00', {
    url: 'https://github.com/example/repo/actions/runs/1',
    receipt: { signature: 'sig', payload: {} },
    receiptVerified: true
  });
  assert.equal(AB.Store.getVerifiedRoomProgressForState(room00, AB.Store.getState()).complete, true);
  assert.equal(AB.Store.getRoomGateState('room-01').status, 'UNLOCKED');
  assert.equal(AB.PacingGate.roomReady(room00, AB.Store.getState()), true);
});

test('room unlock lines match the verified Tasks 1+2 or CI rule', () => {
  const playbook = loadPlaybook();
  for (let n = 0; n <= 9; n += 1) {
    const id = `room-0${n}`;
    const line = unlockLine(n);
    assert.deepEqual(gradedQuestionIdsFor(id), [`r0${n}-t1-audit`, `r0${n}-t2-digest`]);
    const room = playbook.rooms.find((item) => item.id === id);
    assert.equal(room.tasks[2].questions[0].prompt, line, id);
    const page = decode(htmlFor(`/room/0${n}`));
    assert.equal(countOccurrences(page, line), 1, `${id} prerender`);
    assert.doesNotMatch(page, /reach 3\/3 and unlock/);
    const lab = readFileSync(`public/js/room0${n}Lab.js`, 'utf8');
    assert.equal(lab.includes(line), true, `${id} JS-on lab copy`);
  }
  assert.match(decode(htmlFor('/room/09')), /eval-verify\.yml/);
  assert.match(decode(htmlFor('/room/09')), /ROOM-09 keeps this workflow name/);
});

test('ROOM-00 page summary drops CI-gated because Tasks 1 and 2 also complete the room', () => {
  assert.equal(roomById('room-00').ci.attested, true);
  const page = decode(htmlFor('/room/00'));
  assert.equal(countOccurrences(page, `<p>${ROOM00_PAGE_SUMMARY}</p>`), 1);
  assert.doesNotMatch(page, /CI-gated/);
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes(CI_GATED), false);
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes('your first Task 3 CI attestation'), true);
});

test('portfolio tells learners to come back after a server-verified completion', () => {
  const page = decode(htmlFor('/portfolio'));
  assert.equal(countOccurrences(page, `<p>${PORTFOLIO_START}</p>`), 1);
  assert.ok(page.indexOf(PORTFOLIO_START) < page.indexOf('Signed-in learners can opt in'));
  assert.equal(readFileSync('scripts/prerender-routes.mjs', 'utf8').includes(PORTFOLIO_START), true);
  assert.equal(readFileSync('public/js/sitePages.js', 'utf8').includes(PORTFOLIO_START), false);
});

test('prerender room headings stay CODE: title and JS-on uses the same form', () => {
  const copy = readFileSync('public/js/data/roomPageCopy.js', 'utf8');
  assert.match(copy, /canonicalRoomHeading/);
  assert.match(copy, /room\.code \+ ": " \+ room\.title/);
  for (let n = 0; n <= 9; n += 1) {
    const room = roomById(`room-0${n}`);
    const heading = `${room.code}: ${room.title}`;
    assert.equal(pageMeta(`/room/0${n}`).h1, heading);
    assert.match(decode(htmlFor(`/room/0${n}`)), new RegExp(`<h1>${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
  }
});

test('homepage JS budget, example-run counts, and public name guard stay unchanged', () => {
  const home = ['/js/data/rooms.config.js', '/js/homeBoot.js', '/js/modals.js', '/js/auth.js'];
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(bytes, 119893);
  assert.equal(countOccurrences(htmlFor('/builder/03'), 'No public example run is published yet'), 1);
  assert.equal(countOccurrences(htmlFor('/builder/live'), 'No public example run is published yet'), 1);
  assert.match(htmlFor('/capstone'), /Control Mapping Targets only — not a certification/);
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes('Westley'), false);
});
