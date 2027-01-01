import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roomById } from '../public/js/data/rooms.config.js';

const CI_GATED = 'the first CI-gated proof of work';
const ROOM00_REGISTRY_SUMMARY = 'Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and your first Task 3 CI attestation.';
const ROOM00_LIST_SUMMARY = 'Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and your first Task 3 CI attestation. Verified Tasks 1 and 2 also complete this room.';
const ROOM00_POW_SUMMARY = `ROOM-00 Proof of Work blueprint: ${ROOM00_LIST_SUMMARY}`;
const LEARNING_PATH_COMPLETE = 'A security room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks the next room.';
const FAQ_COMPLETE = 'A security room is complete when Tasks 1 and 2 are verified, or when the Task 3 CI run is verified. Either one unlocks the next room.';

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

test('ROOM-00 registry summary drops CI-gated without growing homepage JS', () => {
  assert.equal(roomById('room-00').summary, ROOM00_REGISTRY_SUMMARY);
  const registry = readFileSync('public/js/data/rooms.config.js', 'utf8');
  assert.equal(registry.includes(CI_GATED), false);
  assert.equal(registry.includes(ROOM00_REGISTRY_SUMMARY), true);
  const home = ['/js/data/rooms.config.js', '/js/homeBoot.js', '/js/modals.js', '/js/auth.js'];
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(bytes, 119727);
});

test('learning path, intermediate, glossary, and ROOM-00 pow drop CI-gated ROOM-00 copy', () => {
  for (const route of ['/learning-path', '/intermediate', '/glossary']) {
    const page = decode(htmlFor(route));
    assert.equal(page.includes(CI_GATED), false, route);
    assert.equal(page.includes(ROOM00_LIST_SUMMARY), true, route);
  }
  const pow = decode(htmlFor('/room/00/pow'));
  assert.equal(pow.includes(CI_GATED), false);
  assert.equal(pow.includes(ROOM00_POW_SUMMARY), true);
  assert.match(pow, /<meta name="description" content="[^"]{1,160}"/);
  assert.equal(readFileSync('scripts/prerender-routes.mjs', 'utf8').includes(ROOM00_LIST_SUMMARY), true);
});

test('learning path and FAQ state the security-room completion rule', () => {
  const path = decode(htmlFor('/learning-path'));
  assert.equal(countOccurrences(path, LEARNING_PATH_COMPLETE), 1);
  assert.ok(path.indexOf('Security rooms ROOM-00 through ROOM-09') < path.indexOf(LEARNING_PATH_COMPLETE));
  assert.equal(readFileSync('public/js/app.js', 'utf8').includes(LEARNING_PATH_COMPLETE), true);
  const faq = decode(htmlFor('/faq'));
  assert.equal(faq.includes('When is a security room complete?'), true);
  assert.equal(countOccurrences(faq, FAQ_COMPLETE), 1);
  assert.equal(readFileSync('public/js/sitePages.js', 'utf8').includes(FAQ_COMPLETE), true);
  assert.equal(readFileSync('scripts/prerender-routes.mjs', 'utf8').includes(FAQ_COMPLETE), true);
});

test('phase labels name Task 3 CI attestation and lab copy no longer says CI alone unlocks', () => {
  const phase = readFileSync('public/js/roomPhase.js', 'utf8');
  assert.equal(phase.includes('CI-Gated'), false);
  assert.equal(phase.includes('CI-GATED'), false);
  for (const file of ['room01Lab.js', 'room02Lab.js', 'room03Lab.js', 'room04Lab.js', 'room05Lab.js', 'room07Lab.js', 'room08Lab.js']) {
    const text = readFileSync(`public/js/${file}`, 'utf8');
    assert.equal(/CI-gated/i.test(text), false, file);
  }
  assert.match(phase, /Phase 2 · Task 3 CI Attestation & Threat Model \(GitHub Repo\)/);
  assert.match(phase, /Phase 2 · Engineering Crucible \(GitHub Repo · CI attestation\)/);
  const lab = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.equal(lab.includes('VERIFIED unlocks only after a passing GitHub Actions CI artifact.'), false);
  assert.equal(lab.includes('VERIFIED still requires CI.'), false);
  assert.match(lab, /This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified/);
});

test('example-run counts, certification line, and public name guard stay unchanged', () => {
  assert.equal(countOccurrences(htmlFor('/builder/03'), 'No public example run is published yet'), 1);
  assert.equal(countOccurrences(htmlFor('/builder/live'), 'No public example run is published yet'), 1);
  assert.match(htmlFor('/capstone'), /Control Mapping Targets only — not a certification/);
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes('Westley'), false);
});
