import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roomBuilderMap } from '../public/js/data/rooms.config.js';
import { loadRoomPageCopy } from './helpers/load-room-page-copy.mjs';

const {
  roomScopeLine,
  roomScopeLineFor,
  roomBuildsOnLineFor,
  room02RugPullGloss,
  room05Status429Gloss,
  room05RetryAfterGloss,
  room05FrontierGloss,
  roomPageJargonGlossFor
} = loadRoomPageCopy();

const ROOM_IDS = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09'];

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

const TERMS_SCOPE = 'Do not run security or adversarial testing techniques from these rooms against systems you do not own or lack explicit written authorization to test.';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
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

test('room scope line matches Terms acceptable-use wording and appears once on every room prerender', () => {
  const terms = decode(htmlFor('/terms'));
  assert.match(terms, new RegExp(TERMS_SCOPE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal(roomScopeLine.includes(TERMS_SCOPE), true);
  assert.match(roomScopeLine, /You attack only your own build and this room's lab/);
  assert.doesNotMatch(decode(htmlFor('/about')), /You attack only your own build/);
  assert.doesNotMatch(decode(htmlFor('/faq')), /You attack only your own build/);

  for (const n of ROOM_IDS) {
    const page = decode(htmlFor(`/room/${n}`));
    assert.equal(roomScopeLineFor(`room-${n}`), roomScopeLine);
    assert.equal(countOccurrences(page, roomScopeLine), 1, `room-${n} scope count`);
    const scopeAt = page.indexOf('data-room-scope');
    const titleAt = page.indexOf('<h1>');
    assert.ok(scopeAt > titleAt, `room-${n} scope follows the title`);
  }
});

test('Builds on lines follow the room-to-Builder map and say Builder completion is not a lock', () => {
  assert.deepEqual(Object.keys(roomBuilderMap), Object.keys(EXPECTED_MAP));
  for (const [room, builders] of Object.entries(EXPECTED_MAP)) {
    assert.deepEqual([...roomBuilderMap[room]], builders, room);
  }

  for (const n of ROOM_IDS) {
    const id = `room-${n}`;
    const code = `ROOM-${n}`;
    const line = roomBuildsOnLineFor(id);
    const builders = EXPECTED_MAP[code];
    const page = decode(htmlFor(`/room/${n}`));
    assert.equal(countOccurrences(page, line), 1, `${code} prerender Builds on count`);
    assert.match(line, /^Builds on:/);
    assert.match(line, /not a lock|not required to open this room/);
    assert.doesNotMatch(line, /\bBuilder lab\b/);
    assert.doesNotMatch(line, /must complete BUILDER/);
    if (!builders.length) {
      assert.match(line, /no Builder lesson/);
    } else if (builders.length === 1) {
      assert.match(line, new RegExp(`${builders[0]} is recommended background`));
    } else {
      assert.match(line, /BUILDER-07 and BUILDER-03 are recommended background/);
    }
    if (n === '00') {
      assert.match(line, /ROOM-00 stays open/);
    } else {
      const prev = `ROOM-0${Number(n) - 1}`;
      assert.match(line, new RegExp(`unlocks after ${prev} is verified`));
    }
  }
});

test('ROOM-02 and ROOM-05 glosses match the room content', () => {
  const room02 = decode(htmlFor('/room/02'));
  const room05 = decode(htmlFor('/room/05'));
  assert.equal(countOccurrences(room02, room02RugPullGloss), 1);
  assert.match(room02, /schema, default, description, or version change/);
    assert.equal(roomPageJargonGlossFor('room-02'), room02RugPullGloss);
  assert.equal(countOccurrences(room05, room05Status429Gloss), 1);
  assert.equal(countOccurrences(room05, room05RetryAfterGloss), 1);
  assert.equal(countOccurrences(room05, room05FrontierGloss), 1);
  assert.match(room05, /frontier-reasoning/);
  assert.match(room05, /small-fast/);
  assert.match(room05, /Retry-After/);
  assert.match(room05, /429/);
});

test('JS renderers keep one copy of the new room lines', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const lite = readFileSync('public/js/appLite.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  assert.match(app, /roomScopeLineHtml/);
  assert.match(app, /roomBuildsOnHtml/);
  assert.match(prerender, /roomScopeLineHtml/);
  assert.match(prerender, /roomBuildsOnHtml/);
  assert.match(lite, /room\\\/0\[0-9\]/);
  assert.match(readFileSync('public/terms/index.html', 'utf8'), /December 30, 2026/);
  assert.match(readFileSync('public/privacy/index.html', 'utf8'), /December 31, 2026/);
});
