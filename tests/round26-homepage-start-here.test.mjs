import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as registry from '../public/js/data/rooms.config.js';

const {
  curriculumHoursLabel,
  curriculumSplit,
  homepageSeo,
  homepageStartLine,
  homepageValueLine
} = registry;

const TRACK_SEQUENCE = curriculumSplit().sentence;
const COUNT_PHRASE = '3 beginner lessons, 5 Foundations Primer modules, 8 builder lessons, 4 intermediate rooms, and 6 mastery rooms';

function htmlFor(route) {
  return readFileSync(route === '/' ? 'public/index.html' : `public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function bodyText(html) {
  const main = String(html).match(/<main[\s\S]*?<\/main>/i);
  return decode((main ? main[0] : html).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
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

function loadApp(pathname = '/') {
  const storage = new Map();
  const mainEl = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const locationObj = { hash: '', pathname, search: '' };
  const sandbox = {
    window: {
      AgentBox: {},
      location: locationObj,
      history: { replaceState() {}, pushState() {} },
      scrollTo() {},
      addEventListener() {},
      localStorage: {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k)
      }
    },
    document: {
      getElementById: (id) => (id === 'main-content' ? mainEl : null),
      querySelector: () => ({}),
      querySelectorAll: () => [],
      addEventListener: () => {},
      body: { dataset: {}, classList: { toggle() {}, add() {}, remove() {} } }
    },
    location: locationObj,
    localStorage: null,
    console,
    setTimeout,
    clearTimeout
  };
  sandbox.window.window = sandbox.window;
  sandbox.localStorage = sandbox.window.localStorage;
  vm.createContext(sandbox);
  sandbox.window.AgentBox.Labs = { render: () => '' };
  sandbox.window.AgentBox.ROOM_REGISTRY = registry;
  sandbox.URLSearchParams = URLSearchParams;
  sandbox.encodeURIComponent = encodeURIComponent;
  sandbox.decodeURIComponent = decodeURIComponent;
  for (const file of [
    'public/js/roomIdentity.js',
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/labs/labEngine.js',
    'public/js/roomPhase.js',
    'public/js/data/badges.js',
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/sitePages.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return { AgentBox: sandbox.window.AgentBox, mainEl };
}

test('homepage title stays the agent-building line and the body leads with the value line', () => {
  const seo = homepageSeo();
  const index = htmlFor('/');
  const app = readFileSync('public/js/app.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  assert.equal(seo.title, 'SpaceEggz — learn to build AI agents, then attack what you built');
  assert.match(index, /<title>SpaceEggz — learn to build AI agents, then attack what you built<\/title>/);
  assert.equal(homepageValueLine.includes('attack'), true);
  assert.match(homepageValueLine, /Beginner runs in your browser/);
  assert.match(homepageValueLine, /BUILDER-03 through BUILDER-08 run in your own GitHub repo with CI/);
  assert.match(homepageValueLine, /security rooms attack the Builder pieces they map to/);
  assert.doesNotMatch(homepageValueLine, /build an agent in the browser and then attack/i);
  assert.equal(index.includes(homepageValueLine), true);
  assert.equal(index.includes(homepageStartLine), true);
  assert.equal(app.includes(homepageValueLine), true);
  assert.equal(app.includes(homepageStartLine), true);
  assert.match(prerender, /homepageValueLine/);
  assert.match(prerender, /homepageStartLine/);
  for (const source of [index, app, prerender]) {
    assert.match(source, /Completions are practice records, not a certification\./);
  }
});

test('prerendered homepage body shows the value line, track sequence, and counts once', () => {
  const html = htmlFor('/');
  const text = bodyText(html);
  assert.equal(countOccurrences(text, homepageValueLine), 1);
  assert.equal(countOccurrences(text, TRACK_SEQUENCE), 1);
  assert.equal(countOccurrences(text, COUNT_PHRASE), 1);
  assert.equal(countOccurrences(text, homepageStartLine), 1);
  assert.match(text, /attack/);
  assert.match(text, /Beginner ~/);
  assert.equal(text.includes(curriculumHoursLabel()), true);
  assert.doesNotMatch(html, /3 Beginner Lessons · 5 Foundations Primer Modules/);
  const hoursIndex = text.indexOf(curriculumHoursLabel());
  const valueIndex = text.indexOf(homepageValueLine);
  assert.ok(valueIndex >= 0 && hoursIndex > valueIndex);
});

test('prerendered homepage has one primary button and secondary example links', () => {
  const html = htmlFor('/');
  const main = html.match(/<main[\s\S]*?<\/main>/i)[0];
  const primary = [...main.matchAll(/class="[^"]*btn-primary[^"]*"/g)];
  assert.equal(primary.length, 1);
  assert.match(main, /<a class="btn btn-primary" href="\/beginner\/01"[^>]*>Enter BEGINNER-01 →<\/a>/);
  assert.match(main, /class="hero-secondary-links"/);
  assert.match(main, /href="\/operator\/reference"[^>]*>View example portfolio</);
  assert.match(main, /href="\/portfolio"[^>]*>View example completion record</);
  assert.doesNotMatch(main, /class="btn[^"]*"[^>]*>View example portfolio/);
  assert.doesNotMatch(main, /class="btn[^"]*"[^>]*>View example completion record/);
});

test('hydrated homepage keeps one primary button, one value line, and attack in the body', () => {
  const { AgentBox, mainEl } = loadApp('/');
  AgentBox.App.navigate('dashboard');
  const html = mainEl.innerHTML;
  const text = decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
  const primary = [...html.matchAll(/class="[^"]*btn-primary[^"]*"/g)];
  assert.equal(primary.length, 1);
  assert.match(html, /data-hq-hero-room-cta>Enter BEGINNER-01 →</);
  assert.equal(countOccurrences(text, homepageValueLine), 1);
  assert.equal(countOccurrences(text, TRACK_SEQUENCE), 1);
  assert.equal(countOccurrences(text, homepageStartLine), 1);
  assert.match(text, /attack/);
  assert.match(html, /href="\/operator\/reference"[^>]*>View example portfolio</);
  assert.match(html, /href="\/portfolio"[^>]*>View example completion record</);
  assert.doesNotMatch(html, /class="btn[^"]*"[^>]*>View example portfolio/);
});

test('start-here opens BEGINNER-01 first because grading does not require sign-in', () => {
  const start = htmlFor('/start-here');
  const app = readFileSync('public/js/app.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  const grade = readFileSync('functions/api/grade.js', 'utf8');
  assert.match(grade, /export async function onRequestPost/);
  assert.doesNotMatch(grade, /if \(!user\) return error\('Not signed in/);
  for (const source of [start, app, prerender]) {
    const step1 = source.indexOf('start-step-num">1');
    const step2 = source.indexOf('start-step-num">2');
    assert.ok(step1 >= 0 && step2 > step1);
    const first = source.slice(step1, step2);
    const second = source.slice(step2, source.indexOf('start-step-num">3'));
    assert.match(first, /Open BEGINNER-01/);
    assert.match(first, /A browser is enough/);
    assert.doesNotMatch(first, /<h2>Sign in<\/h2>/);
    assert.match(second, /Sign in/);
    assert.match(second, /saves progress to your SpaceEggz cloud account/);
  }
});

test('footer, license, privacy date, and security contact stay in place', () => {
  const index = htmlFor('/');
  const privacy = htmlFor('/privacy');
  assert.match(index, /MIT License/);
  assert.match(index, /© 2026 Space Eggz LLC/);
  assert.match(privacy, /Effective Date:<\/strong> December 31, 2026/);
  assert.equal(readFileSync('public/.well-known/security.txt', 'utf8').includes('Contact:'), true);
});
