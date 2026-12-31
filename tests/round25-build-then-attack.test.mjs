import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  builderIndexAttackMap,
  capstoneVerifiedRunPublicRecordSentence,
  portfolioBuildThenAttackSentence,
  portfolioLearnerRecordSentence,
  roomBuilderMap
} from '../public/js/data/rooms.config.js';

const EXPECTED_MAP = {
  'ROOM-00': [],
  'ROOM-01': ['BUILDER-01'],
  'ROOM-02': ['BUILDER-05'],
  'ROOM-03': [],
  'ROOM-04': ['BUILDER-06'],
  'ROOM-05': ['BUILDER-07'],
  'ROOM-06': ['BUILDER-07', 'BUILDER-03'],
  'ROOM-07': ['BUILDER-02'],
  'ROOM-08': ['BUILDER-05'],
  'ROOM-09': ['BUILDER-08']
};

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

function registryApi() {
  return {
    portfolioBuildThenAttackSentence,
    portfolioLearnerRecordSentence,
    capstoneVerifiedRunPublicRecordSentence
  };
}

function loadPortfolioRenderer() {
  const sandbox = {
    window: { AgentBox: { ROOM_REGISTRY: registryApi() } },
    console,
    fetch: async () => ({ json: async () => ({ ok: false }) })
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/sitePages.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.SitePages.renderPortfolioSettings();
}

function loadCapstoneRenderer() {
  const sandbox = {
    window: {
      AgentBox: { ROOM_REGISTRY: registryApi() },
      localStorage: { getItem() { return null; }, setItem() {} }
    },
    console,
    localStorage: { getItem() { return null; }, setItem() {} }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/capstoneData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/capstoneHelpers.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/capstone.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.Capstone.render();
}

test('registry room-to-Builder map matches the published attack map', () => {
  assert.equal(roomBuilderMap.length, 10);
  for (const entry of roomBuilderMap) {
    assert.deepEqual([...entry.builders], EXPECTED_MAP[entry.room], entry.room);
  }
  assert.match(builderIndexAttackMap, /ROOM-00 is a fail-closed JSONL triage and verifier-contract lesson\. It does not attack a Builder lesson/);
  assert.match(builderIndexAttackMap, /ROOM-01 attacks unconstrained or injected tool calls in a BUILDER-01-style loop/);
  assert.match(builderIndexAttackMap, /ROOM-02 attacks the BUILDER-05 MCP server supply chain/);
  assert.match(builderIndexAttackMap, /ROOM-03 is a cryptographic HITL approval gate and does not map to a Builder lesson/);
  assert.match(builderIndexAttackMap, /ROOM-04 attacks the BUILDER-06 planner, worker, and reviewer triad/);
  assert.match(builderIndexAttackMap, /ROOM-05 attacks BUILDER-07 cost tracking/);
  assert.match(builderIndexAttackMap, /ROOM-06 attacks BUILDER-07 tracing and BUILDER-03 eval gates/);
  assert.match(builderIndexAttackMap, /ROOM-07 attacks BUILDER-02 retrieval/);
  assert.match(builderIndexAttackMap, /ROOM-08 mediates MCP responses from a BUILDER-05-style server/);
  assert.match(builderIndexAttackMap, /ROOM-09 attacks BUILDER-08 idempotency and retries/);
  assert.match(portfolioBuildThenAttackSentence, /ROOM-01 attacks the BUILDER-01 loop/);
  assert.match(portfolioBuildThenAttackSentence, /ROOM-04 attacks the BUILDER-06 triad/);
  assert.match(portfolioBuildThenAttackSentence, /ROOM-00 and ROOM-03 have no Builder lesson/);
  for (const entry of roomBuilderMap) {
    if (!entry.pair) {
      assert.equal(entry.builders.length, 0, entry.room);
      continue;
    }
    assert.equal(portfolioBuildThenAttackSentence.includes(entry.pair), true, entry.pair);
    for (const builder of entry.builders) {
      assert.equal(entry.pair.includes(builder) || entry.room === 'ROOM-08', true, `${entry.room} ${builder}`);
    }
  }
});

test('public profile labels list room digests and Builder labs', () => {
  const profile = readFileSync('functions/_lib/publicProfile.js', 'utf8');
  for (const n of ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09']) {
    assert.match(profile, new RegExp(`'r${n}-t2-digest': 'ROOM-${n} digest verified'`));
  }
  for (const n of ['01', '02', '03', '04', '05', '06', '07', '08']) {
    assert.match(profile, new RegExp(`'bld${n}-lab': 'BUILDER-${n} lab verified'`));
  }
  assert.match(portfolioLearnerRecordSentence, /ROOM-00 through ROOM-09 digest verified/);
  assert.match(portfolioLearnerRecordSentence, /BUILDER-01 through BUILDER-08 lab verified/);
  assert.match(portfolioLearnerRecordSentence, /not a learner/);
  assert.match(portfolioLearnerRecordSentence, /not a certification/);
});

test('new portfolio and capstone sentences appear once in prerendered HTML', () => {
  const portfolio = decode(htmlFor('/portfolio'));
  const capstone = decode(htmlFor('/capstone'));
  assert.equal(countOccurrences(portfolio, portfolioBuildThenAttackSentence), 1);
  assert.equal(countOccurrences(portfolio, portfolioLearnerRecordSentence), 1);
  assert.equal(countOccurrences(capstone, capstoneVerifiedRunPublicRecordSentence), 1);
  assert.match(portfolio, /data-portfolio-build-then-attack/);
  assert.match(portfolio, /data-portfolio-learner-record/);
  assert.match(capstone, /data-capstone-verified-run-public-record/);
  assert.match(portfolio, /Example: the site's own capstone proof run, not a learner\./);
  assert.match(portfolio, /Verified build, not a certification\./);
  for (const entry of roomBuilderMap) {
    if (!entry.pair) continue;
    assert.equal(portfolio.includes(entry.pair), true, entry.pair);
  }
  assert.doesNotMatch(htmlFor('/builder/03'), new RegExp(capstoneVerifiedRunPublicRecordSentence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('JS-on portfolio and capstone renderers keep each new sentence once', () => {
  const portfolio = decode(loadPortfolioRenderer());
  const capstone = decode(loadCapstoneRenderer());
  assert.equal(countOccurrences(portfolio, portfolioBuildThenAttackSentence), 1);
  assert.equal(countOccurrences(portfolio, portfolioLearnerRecordSentence), 1);
  assert.equal(countOccurrences(capstone, capstoneVerifiedRunPublicRecordSentence), 1);
});

test('llms.txt has no LangGraph and names planner, worker, and reviewer routing', () => {
  const llms = readFileSync('public/llms.txt', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  assert.doesNotMatch(llms, /LangGraph/);
  assert.doesNotMatch(prerender, /LangGraph routing/);
  assert.match(llms, /planner, worker, and reviewer routing/);
  assert.doesNotMatch(llms, /LangChain|CrewAI|AutoGen|n8n routing/i);
});
