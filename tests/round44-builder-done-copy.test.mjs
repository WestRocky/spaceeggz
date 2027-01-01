import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as registry from '../public/js/data/rooms.config.js';
import { gradedQuestionIdsFor } from '../public/js/data/rooms.config.js';

const BUILDER02_DONE = 'This lesson is done when the server accepts your three concept checks and your browser lab. There is no GitHub step.';
const BUILDER_CI_DONE = 'Done means a verified GitHub Actions run. Concept checks and the browser lab are optional practice and do not complete this lesson.';
const BUILDER08_DONE = 'Done means the container passes the tests in a verified CI run. It is not a service deployed for real users. Concept checks and the browser lab are optional practice and do not complete this lesson.';
const CI_PLAN_REMAINDER = 'This is not Cosign-attested hiring evidence, and ROOM-00 stays reachable without it.';
const EXAMPLE_SENTENCE = 'No public example run is published yet';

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
    'public/js/builderHandsOn.js',
    'public/js/sitePages.js',
    'public/js/data/lessonWalkthroughs.js',
    'public/js/appLite.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  for (const handler of listeners) handler();
  return mainEl.innerHTML;
}

test('BUILDER-02 done line matches the four browser solves and has no GitHub step', () => {
  assert.deepEqual(gradedQuestionIdsFor('builder-02'), ['bld02-q1', 'bld02-q2', 'bld02-q3', 'bld02-lab']);
  assert.equal(registry.roomById('builder-02').ci.workflow, null);
  const page = decode(htmlFor('/builder/02'));
  assert.equal(countOccurrences(page, BUILDER02_DONE), 1);
  assert.match(page, /data-builder-done="builder-02"/);
  const rendered = decode(loadAppLite('/builder/02'));
  assert.equal(countOccurrences(rendered, BUILDER02_DONE), 1);
});

test('BUILDER-03 through BUILDER-07 done lines match the CI-only finish rule once near the top', () => {
  for (const n of ['03', '04', '05', '06', '07']) {
    const id = `builder-${n}`;
    assert.deepEqual(gradedQuestionIdsFor(id), [`bld${n}-ci`]);
    const page = decode(htmlFor(`/builder/${n}`));
    assert.equal(countOccurrences(page, BUILDER_CI_DONE), 1, id);
    assert.match(page, new RegExp(`data-builder-done="${id}"`));
    assert.equal(countOccurrences(page, CI_PLAN_REMAINDER), 1, id);
    assert.doesNotMatch(page, /data-grading-plan="builder-0[3-7]"[^>]*>The verified GitHub Actions run/);
    const rendered = decode(loadAppLite(`/builder/${n}`));
    assert.equal(countOccurrences(rendered, BUILDER_CI_DONE), 1, `${id} JS-on`);
    assert.equal(countOccurrences(rendered, CI_PLAN_REMAINDER), 1, `${id} JS-on remainder`);
  }
});

test('BUILDER-08 done line says the container tests pass in verified CI and is not a live service', () => {
  assert.deepEqual(gradedQuestionIdsFor('builder-08'), ['bld08-ci']);
  const page = decode(htmlFor('/builder/08'));
  assert.equal(countOccurrences(page, BUILDER08_DONE), 1);
  assert.match(page, /This is a single container; it does not cover secrets management, multiple instances, or rollback/);
  assert.equal(countOccurrences(page, 'This is a single container; it does not cover secrets management, multiple instances, or rollback'), 2);
  const rendered = decode(loadAppLite('/builder/08'));
  assert.equal(countOccurrences(rendered, BUILDER08_DONE), 1);
  assert.match(rendered, /This is a single container; it does not cover secrets management, multiple instances, or rollback/);
});

test('example-run counts, homepage JS budget, and public name guard stay unchanged', () => {
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    assert.equal(countOccurrences(htmlFor(`/builder/${n}`), EXAMPLE_SENTENCE), 1, n);
  }
  assert.equal(countOccurrences(htmlFor('/builder/live'), EXAMPLE_SENTENCE), 1);
  const home = ['/js/data/rooms.config.js', '/js/homeBoot.js', '/js/modals.js', '/js/auth.js'];
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(bytes, 119893);
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes(BUILDER02_DONE), false);
  assert.equal(readFileSync('public/js/appLite.js', 'utf8').includes(BUILDER_CI_DONE), true);
});
