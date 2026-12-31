import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PROGRESS_SAVE = 'Guest progress stays in this browser. Sign in to save it to your account.';
const BUILDER_FINISH = 'BUILDER-01 and 02 finish in the browser. BUILDER-03 through 08 finish only after a verified GitHub Actions run.';
const ROOM01_PREVIEW = 'ROOM-01 is readable now as a preview. Submitting it stays locked until this room\'s run is verified.';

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

test('learning path states guest versus signed-in progress once and does not prerender a Continue marker', () => {
  const html = htmlFor('/learning-path');
  const text = bodyText(html);
  assert.equal(countOccurrences(text, PROGRESS_SAVE), 1);
  assert.match(html, /data-curriculum-hours[\s\S]*data-lp-progress-save/);
  assert.equal(text.includes('Start: BEGINNER-01'), false);
  assert.equal(text.includes('Continue: BEGINNER-'), false);
  assert.equal(html.includes('data-lp-continue-marker'), false);
});

test('builder index states browser versus verified-run finish once', () => {
  const text = bodyText(htmlFor('/builder'));
  assert.equal(countOccurrences(text, BUILDER_FINISH), 1);
});

test('ROOM-00 does not claim unlock depends only on a verified run', () => {
  const text = bodyText(htmlFor('/room/00'));
  assert.equal(text.includes(ROOM01_PREVIEW), false);
});

test('privacy and terms effective dates stay unchanged', () => {
  assert.match(htmlFor('/privacy'), /Effective Date:<\/strong> December 31, 2026/);
  assert.match(htmlFor('/terms'), /Effective Date:<\/strong> December 30, 2026/);
});
