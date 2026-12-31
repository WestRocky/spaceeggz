import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as registry from '../public/js/data/rooms.config.js';

const {
  beginnerLessonPlainSentence,
  placementSkipSentence,
  beginner03MockModelSentence,
  gradingPlanFor,
  rooms
} = registry;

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
  sandbox.window.AgentBox.ROOM_REGISTRY = registry;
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

test('beginner 01-03 use the plain lesson sentence once and drop the old jargon', () => {
  assert.equal(
    beginnerLessonPlainSentence,
    'You do this lesson in your browser, and the site checks your answers. There is no GitHub step in this lesson.'
  );
  for (const id of ['beginner-01', 'beginner-02', 'beginner-03']) {
    const room = rooms.find((item) => item.id === id);
    assert.equal(room.ci.testFile, null);
    assert.equal(room.ci.attested, false);
    assert.equal(gradingPlanFor(id).summary, beginnerLessonPlainSentence);
    const page = decode(htmlFor(room.routes.room));
    assert.equal(countOccurrences(page, beginnerLessonPlainSentence), 1, `${id} prerender count`);
    assert.doesNotMatch(page, /Quizzes and the lab are graded on the server/);
    assert.doesNotMatch(page, /This lesson has no CI attestation gate/);
    assert.doesNotMatch(page, /server-graded practice\. This lesson has no CI/);
    const rendered = decode(loadAppLite(room.routes.room));
    assert.equal(countOccurrences(rendered, beginnerLessonPlainSentence), 1, `${id} JS-on count`);
    assert.match(rendered, /<h1>/);
  }
  assert.equal(
    gradingPlanFor('builder-01').summary,
    'Every task in this lesson is server-graded practice. This lesson has no CI attestation gate.'
  );
});

test('placement skip line matches the recommendation algorithm and appears once', () => {
  assert.equal(
    placementSkipSentence,
    'It is fine to skip a task you cannot read: leave its starter code in place. All six tasks are still graded, a skipped task counts as not passed, and the recommendation uses which tasks passed.'
  );
  const page = decode(htmlFor('/placement'));
  assert.equal(countOccurrences(page, placementSkipSentence), 1);
  assert.doesNotMatch(page, /Stop at the first task you cannot read/);
  const site = readFileSync('public/js/sitePages.js', 'utf8');
  assert.match(site, /data-placement-skip/);
  assert.match(site, /placementSkipSentence/);

  const AgentBox = loadBrowser('public/js/sitePages.js');
  const recommend = AgentBox.SitePages.recommend;
  assert.equal(recommend({
    'place-beginner': false,
    'place-foundations': true,
    'place-room00': true,
    'place-memory': true,
    'place-mcp': true,
    'place-tracing': true
  }).id, 'beginner');
  assert.equal(recommend({
    'place-beginner': true,
    'place-foundations': false,
    'place-room00': true,
    'place-memory': true,
    'place-mcp': true,
    'place-tracing': true
  }).id, 'foundations');
  assert.equal(recommend({
    'place-beginner': true,
    'place-foundations': true,
    'place-room00': false,
    'place-memory': true,
    'place-mcp': true,
    'place-tracing': true
  }).id, 'intermediate');
  assert.equal(recommend({
    'place-beginner': true,
    'place-foundations': true,
    'place-room00': false,
    'place-memory': false,
    'place-mcp': false,
    'place-tracing': false
  }).id, 'builder');
  const rendered = decode(loadAppLite('/placement'));
  assert.equal(countOccurrences(rendered, placementSkipSentence), 1);
});

test('beginner task labels are h2 in prerender and JS-rendered output', () => {
  const playbook = loadBrowser('public/js/data/playbookData.js').DATA;
  for (const n of ['01', '02', '03']) {
    const room = playbook.rooms.find((item) => item.id === `beginner-${n}`);
    const page = htmlFor(`/beginner/${n}`);
    const rendered = loadAppLite(`/beginner/${n}`);
    assert.match(page, /<h1>/);
    assert.equal((page.match(/<h1[\s>]/g) || []).length, 1);
    for (const task of room.tasks) {
      const heading = `<h2>${task.title}</h2>`;
      assert.equal(countOccurrences(page, heading), 1, `${room.id} prerender ${task.title}`);
      assert.doesNotMatch(page, new RegExp(`<strong>${task.title}</strong>`));
      assert.equal(countOccurrences(rendered, heading), 1, `${room.id} JS-on ${task.title}`);
    }
    const h1At = page.indexOf('<h1>');
    const firstTask = page.indexOf(`<h2>${room.tasks[0].title}</h2>`);
    assert.ok(h1At !== -1 && firstTask > h1At);
  }
  const room00 = htmlFor('/room/00');
  assert.match(room00, /<strong>Task 1:/);
});

test('BEGINNER-03 mock-model sentence is accurate and appears once', () => {
  assert.equal(
    beginner03MockModelSentence,
    'The practice model is not a live AI. It always makes the same choice for the same step, and it needs no key.'
  );
  const page = decode(htmlFor('/beginner/03'));
  assert.equal(countOccurrences(page, beginner03MockModelSentence), 1);
  assert.doesNotMatch(page, /A deterministic mock model is labeled as a mock/);
  assert.doesNotMatch(page, /always returns the same answer/);
  const rendered = decode(loadAppLite('/beginner/03'));
  assert.equal(countOccurrences(rendered, beginner03MockModelSentence), 1);
  assert.doesNotMatch(decode(htmlFor('/beginner/01')), new RegExp(beginner03MockModelSentence));
  assert.doesNotMatch(decode(htmlFor('/beginner/02')), new RegExp(beginner03MockModelSentence));

  const labs = loadBrowser('public/js/beginnerHandsOn.js').BeginnerHandsOn;
  const first = labs.mockModel('Can I refund order A19?', null);
  const again = labs.mockModel('Can I refund order A19?', null);
  const late = labs.mockModel('Can I refund order A19?', { status: 'delivered_40_days_ago' });
  const recent = labs.mockModel('Can I refund order A19?', { status: 'delivered_recently' });
  assert.deepEqual(first, again);
  assert.equal(first.type, 'tool');
  assert.equal(late.type, 'stop');
  assert.equal(recent.type, 'stop');
  assert.notEqual(first.reply || first.name, late.reply);
  assert.notEqual(late.reply, recent.reply);
  const playbook = loadBrowser('public/js/data/playbookData.js').DATA;
  const task = playbook.rooms.find((room) => room.id === 'beginner-03').tasks[0];
  assert.match(task.intel, new RegExp(beginner03MockModelSentence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});
