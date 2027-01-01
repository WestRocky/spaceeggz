import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { learningPathOrder } from '../public/js/data/rooms.config.js';

const INTERMEDIATE_START = 'New here? Start at BEGINNER-01. The suggested order is Beginner, Foundations Primer, Builder, then these security rooms.';
const GLOSSARY_START = 'This is a reference page. New here? Start at BEGINNER-01.';
const EXAMPLE_SENTENCE = 'No public example run is published yet';
const CERT_LINE = 'Control Mapping Targets only — not a certification';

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

function textOf(html) {
  return decode(String(html || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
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
  return sandbox.window.AgentBox;
}

test('learning path order is Beginner, Foundations Primer, Builder, then security rooms', () => {
  assert.deepEqual([...learningPathOrder], ['beginner', 'foundations', 'builder', 'intermediate', 'mastery']);
  const path = decode(htmlFor('/learning-path'));
  assert.match(path, /Start at <a href="\/beginner\/01">BEGINNER-01<\/a>, then <a href="\/foundations">Foundations Primer<\/a>, <a href="\/builder">Builder<\/a>/);
});

test('ROOM-00 stays open and later rooms lock only on the previous room', () => {
  const AB = loadStore();
  assert.equal(AB.Store.getRoomGateState('room-00').status, 'UNLOCKED');
  assert.equal(AB.Store.getRoomGateState('builder-01').status, 'UNLOCKED');
  assert.deepEqual({ ...AB.Store.getRoomGateState('room-01') }, {
    status: 'LOCKED', blockedByRoomId: 'room-00', completed: 0, total: 2, remaining: 2
  });
});

test('/intermediate prerender points new learners to BEGINNER-01 as a suggested order', () => {
  const page = decode(htmlFor('/intermediate'));
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.equal(countOccurrences(textOf(main), INTERMEDIATE_START), 1);
  assert.match(main, /href="\/beginner\/01">BEGINNER-01<\/a>/);
  assert.ok(textOf(main).indexOf(INTERMEDIATE_START) < textOf(main).indexOf('ROOM-00 through ROOM-03'));
  assert.doesNotMatch(main, /must complete Builder|Builder is required|locked until Builder/i);
  assert.equal(readFileSync('scripts/prerender-routes.mjs', 'utf8').includes('The suggested order is Beginner, Foundations Primer, Builder, then these security rooms.'), true);
  assert.equal(readFileSync('public/js/app.js', 'utf8').includes('The suggested order is Beginner, Foundations Primer, Builder, then these security rooms.'), true);
});

test('/start-here puts Open BEGINNER-01 before the tools list without duplicating the browser sentence', () => {
  const page = decode(htmlFor('/start-here'));
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.ok(main.indexOf('Open BEGINNER-01') < main.indexOf('Beginner needs only a browser'));
  assert.ok(main.indexOf('A browser is enough') < main.indexOf('Python 3.12+'));
  assert.equal(countOccurrences(main, 'A browser is enough'), 1);
  assert.match(main, /Beginner needs only a browser/);
  assert.match(main, /Before Builder/);
  assert.match(main, /Python 3\.12\+/);
  const app = readFileSync('public/js/app.js', 'utf8');
  const start = app.slice(app.indexOf('function renderStartHere'), app.indexOf('function renderGovernancePage'));
  assert.ok(start.indexOf('start-step-num">1') < start.indexOf('renderEngineeringPrereqs()'));
  assert.equal(countOccurrences(start, 'A browser is enough'), 1);
});

test('/glossary prerender and JS renderer mark the page as a reference and link BEGINNER-01', () => {
  const page = decode(htmlFor('/glossary'));
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.equal(countOccurrences(textOf(main), GLOSSARY_START), 1);
  assert.match(main, /href="\/beginner\/01">BEGINNER-01<\/a>/);
  assert.ok(main.indexOf('<h1>Glossary</h1>') < main.indexOf('This is a reference page.'));
  assert.ok(main.indexOf('This is a reference page.') < main.indexOf('glossary-list'));
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  assert.equal(pages.includes('This is a reference page. New here? Start at <a href="/beginner/01">BEGINNER-01</a>.'), true);
  assert.equal(readFileSync('scripts/prerender-routes.mjs', 'utf8').includes('This is a reference page. New here? Start at <a href="/beginner/01">BEGINNER-01</a>.'), true);
});

test('homepage JS budget, example-run counts, certification line, and public name guard stay unchanged', () => {
  const home = ['/js/data/rooms.config.js', '/js/homeBoot.js', '/js/modals.js', '/js/auth.js'];
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(bytes, 119881);
  const boot = readFileSync('public/js/homeBoot.js', 'utf8');
  const eagerBlock = boot.slice(boot.indexOf('HOME_SCRIPTS'), boot.indexOf('const loaded'));
  const eager = [...eagerBlock.matchAll(/src: '([^']+)'/g)].map((match) => match[1]);
  const afterBoot = bytes + eager.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.ok(afterBoot < 420000, `homepage JS after boot is ${afterBoot} bytes`);
  assert.ok(afterBoot <= 419737, `homepage JS after boot grew to ${afterBoot} bytes`);
  assert.equal(countOccurrences(htmlFor('/builder/03'), EXAMPLE_SENTENCE), 1);
  assert.equal(countOccurrences(htmlFor('/builder/live'), EXAMPLE_SENTENCE), 1);
  assert.match(htmlFor('/capstone'), new RegExp(CERT_LINE));
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes('Westley'), false);
});
