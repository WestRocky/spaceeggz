import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import * as registry from '../public/js/data/rooms.config.js';

const ABOUT_BROWSER = 'Beginner and BUILDER-01 and BUILDER-02 run in the browser.';
const ABOUT_FOUNDATIONS = 'Foundations is a local walkthrough.';
const ABOUT_BUILDER_CI = 'BUILDER-03 through BUILDER-08 run in your own public repo with CI.';
const ABOUT_SECURITY = 'Security rooms that attack those Builder pieces, then the capstone.';
const FAQ_DIRECT = 'No. BEGINNER-01 through BEGINNER-03 are checked in your browser, with no GitHub step.';
const FAQ_LEAD = 'BUILDER-03 through BUILDER-08 need a verified GitHub Actions run. Optional BUILDER-LIVE also needs a verified GitHub Actions run and is not required to finish Builder. The rest of Beginner and Builder do not.';
const FAQ_COSIGN = 'BEGINNER-01 through BEGINNER-03 and BUILDER-01 through BUILDER-08 are server-graded practice with no Cosign signature.';
const FAQ_GATE = 'That practice gate is not hiring evidence, and ROOM-00 stays reachable without Builder completion.';
const STALE_ABOUT = 'Foundations and Builder in your own public repo with CI.';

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

function walkFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

function headingLevels(html) {
  return [...String(html).matchAll(/<h([1-6])\b/gi)].map((match) => Number(match[1]));
}

function headingSkips(levels) {
  const skips = [];
  let previous = 0;
  for (const level of levels) {
    if (previous && level > previous + 1) skips.push(`${previous}->${level}`);
    previous = level;
  }
  return skips;
}

function loadSitePages() {
  const sandbox = { window: { AgentBox: { ROOM_REGISTRY: registry } }, console };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/sitePages.js', 'utf8'), sandbox, { filename: 'public/js/sitePages.js' });
  return sandbox.window.AgentBox.SitePages;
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

test('registry grading matches the about and FAQ repo/CI split', () => {
  for (const id of ['beginner-01', 'beginner-02', 'beginner-03', 'builder-01', 'builder-02']) {
    const plan = registry.gradingPlanFor(id);
    assert.equal(plan.ciGate, false, id);
    assert.equal(registry.roomById(id).ci.workflow, null, id);
  }
  for (const id of ['builder-03', 'builder-04', 'builder-05', 'builder-06', 'builder-07', 'builder-08']) {
    const plan = registry.gradingPlanFor(id);
    assert.equal(plan.ciGate, true, id);
    assert.match(plan.summary, /verified GitHub Actions run/);
    assert.ok(registry.roomById(id).ci.workflow, id);
  }
  const foundations = readFileSync('public/js/foundations.js', 'utf8');
  assert.match(foundations, /local pre-flight track/);
  assert.match(htmlFor('/foundations'), /ungraded preparation/);
  assert.match(htmlFor('/foundations'), /does not unlock rooms/);
});

test('prerendered about and FAQ sentences appear once and drop the stale repo claim', () => {
  const about = bodyText(htmlFor('/about'));
  const faq = bodyText(htmlFor('/faq'));
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  for (const sentence of [ABOUT_BROWSER, ABOUT_FOUNDATIONS, ABOUT_BUILDER_CI, ABOUT_SECURITY]) {
    assert.equal(countOccurrences(about, sentence), 1, sentence);
    assert.equal(countOccurrences(pages, sentence), 1, sentence);
    assert.equal(countOccurrences(prerender, sentence), 1, sentence);
  }
  assert.equal(countOccurrences(faq, FAQ_DIRECT), 1);
  assert.equal(countOccurrences(pages, FAQ_DIRECT), 1);
  assert.equal(countOccurrences(prerender, FAQ_DIRECT), 1);
  assert.ok(faq.indexOf(FAQ_DIRECT) < faq.indexOf(FAQ_LEAD));
  assert.equal(countOccurrences(faq, FAQ_LEAD), 1);
  assert.equal(countOccurrences(pages, FAQ_LEAD), 1);
  assert.equal(countOccurrences(prerender, FAQ_LEAD), 1);
  assert.equal(countOccurrences(faq, FAQ_COSIGN), 1);
  assert.equal(countOccurrences(faq, FAQ_GATE), 1);
  assert.ok(faq.indexOf(FAQ_LEAD) < faq.indexOf(FAQ_COSIGN));
  for (const source of [about, faq, pages, prerender, htmlFor('/about'), htmlFor('/faq')]) {
    assert.equal(source.includes(STALE_ABOUT), false);
    assert.doesNotMatch(source, /Foundations and Builder in your own public repo/);
  }
});

test('hydrated about and FAQ keep the new sentences once', () => {
  const pages = loadSitePages();
  const about = decode(pages.renderAbout().replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
  const faq = decode(pages.renderFaq().replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
  for (const sentence of [ABOUT_BROWSER, ABOUT_FOUNDATIONS, ABOUT_BUILDER_CI, ABOUT_SECURITY]) {
    assert.equal(countOccurrences(about, sentence), 1, sentence);
  }
  assert.equal(countOccurrences(faq, FAQ_DIRECT), 1);
  assert.ok(faq.indexOf(FAQ_DIRECT) < faq.indexOf(FAQ_LEAD));
  assert.equal(countOccurrences(faq, FAQ_LEAD), 1);
  assert.equal(countOccurrences(faq, FAQ_COSIGN), 1);
  assert.equal(countOccurrences(faq, FAQ_GATE), 1);
  assert.equal(about.includes(STALE_ABOUT), false);
  assert.equal(faq.includes(STALE_ABOUT), false);
});

test('no public page claims Foundations requires a repo or CI', () => {
  const files = walkFiles('public').filter((path) => /\.(html|js|txt|md)$/.test(path));
  const banned = [
    /Foundations and Builder in your own public repo/i,
    /Foundations.{0,60}(requires|needs|need).{0,40}(repo|CI|GitHub Actions)/i,
    /(all|entire|whole) of Builder.{0,40}(repo|CI)/i,
    /Builder in your own public repo with CI/i
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.doesNotMatch(text, pattern, `${file} ${pattern}`);
    }
  }
  const llms = readFileSync('public/llms.txt', 'utf8');
  assert.match(llms, /BUILDER-03 through BUILDER-08 also require a verified practice CI run/);
  assert.doesNotMatch(llms, /Foundations.{0,40}require/);
});

test('prerendered homepage heading order has no skips', () => {
  const html = htmlFor('/');
  const levels = headingLevels(html);
  assert.equal(levels[0], 1);
  assert.deepEqual(headingSkips(levels), []);
  assert.ok(levels.includes(2));
});

test('hydrated homepage heading order has no skips after multi-tier expansion', () => {
  const { AgentBox, mainEl } = loadApp('/');
  AgentBox.App.navigate('dashboard');
  const live = JSON.parse(readFileSync('public/data/live_benchmark.json', 'utf8'));
  const expansion = AgentBox.Provenance.renderMultiTierExpansion(live);
  const html = `${mainEl.innerHTML}${expansion}<h2>Study Bot</h2><h2>Sign In to SpaceEggz</h2><h2>GitHub Proof of Work</h2><h2>Local state</h2><h3>Account &amp; Cloud Data</h3>`;
  const levels = headingLevels(html);
  assert.equal(levels[0], 1);
  assert.match(expansion, /<h2>Multi-tier expansion<\/h2>/);
  assert.match(expansion, /<h3>/);
  assert.doesNotMatch(expansion, /<h4>/);
  assert.deepEqual(headingSkips(levels), []);
});

test('footer, license, privacy date, and security contact stay in place', () => {
  const index = htmlFor('/');
  const privacy = htmlFor('/privacy');
  assert.match(index, /MIT License/);
  assert.match(index, /© 2026 Space Eggz LLC/);
  assert.match(privacy, /Effective Date:<\/strong> December 31, 2026/);
  assert.equal(readFileSync('public/.well-known/security.txt', 'utf8').includes('Contact:'), true);
  assert.equal(walkFiles('public').some((path) => readFileSync(path, 'utf8').includes('Westley')), false);
});
