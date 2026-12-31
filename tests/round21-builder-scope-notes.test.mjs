import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  builder01SchemaGuidanceSentence,
  builder05StdioScopeSentence,
  builder07ClockSentence,
  capstoneTriadGuardrailSentence
} from '../public/js/data/rooms.config.js';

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

test('BUILDER-07 prerender states the injected test clock and production wall-clock once', () => {
  const page = decode(htmlFor('/builder/07'));
  const walk = readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8');
  assert.equal(
    builder07ClockSentence,
    'The test clock is injected so the result is deterministic. A production span records wall-clock duration.'
  );
  assert.equal(countOccurrences(page, builder07ClockSentence), 1);
  assert.equal(countOccurrences(page, 'A production span records wall-clock duration.'), 1);
  assert.match(walk, /The test clock is injected so the result is deterministic/);
  assert.match(readFileSync('templates/builder-07-tracing/tests/test_tracing.py', 'utf8'), /injected clock/);
  assert.doesNotMatch(page, /Tests inject a deterministic clock, so duration is not wall-clock time/);
});

test('BUILDER-01 prerender gives schema guidance without claiming the grader checks it', () => {
  const page = decode(htmlFor('/builder/01'));
  const handsOn = readFileSync('public/js/builderHandsOn.js', 'utf8');
  const starterMatch = handsOn.match(/'builder-state-loop': `([\s\S]*?)`/);
  const starter = starterMatch ? starterMatch[1] : '';
  const grader = readFileSync('functions/_lib/labChecks.js', 'utf8');
  assert.equal(
    builder01SchemaGuidanceSentence,
    "Guidance only: reject a call whose arguments do not match the tool's schema and do not coerce them; this BUILDER-01 starter and its server grader do not check schema matching."
  );
  assert.equal(countOccurrences(page, builder01SchemaGuidanceSentence), 1);
  assert.match(page, /data-builder01-schema-guidance/);
  assert.match(page, /A tool argument is data, not an instruction/);
  assert.match(starter, /function runAgentLoop\(goal, mockModel, tools, options\)/);
  assert.doesNotMatch(starter, /schema|coerce/);
  assert.match(grader, /tool\(decision\.arguments \|\| \{\}\)/);
  assert.doesNotMatch(page, /the tests check schema matching/i);
});

test('BUILDER-05 prerender states the stdio tool-subset scope once', () => {
  const page = decode(htmlFor('/builder/05'));
  const walk = readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8');
  const starter = readFileSync('templates/builder-05-mcp-server/server.mjs', 'utf8');
  assert.equal(
    builder05StdioScopeSentence,
    'This is the tool subset over stdio. Resources, prompts, and other transports are not in this lesson.'
  );
  assert.equal(countOccurrences(page, builder05StdioScopeSentence), 1);
  assert.match(page, /data-builder05-stdio-scope/);
  assert.match(walk, /This is the tool subset over stdio/);
  assert.match(starter, /startStdio/);
  assert.match(starter, /process\.stdin/);
  assert.doesNotMatch(starter, /resources\/list|prompts\/list|text\/event-stream/);
});

test('capstone prerender states the triad reviewer guardrail once under the verified-build list', () => {
  const page = decode(htmlFor('/capstone'));
  const tests = readFileSync('templates/capstone/tests/test_capstone.py', 'utf8');
  assert.equal(
    capstoneTriadGuardrailSentence,
    'The triad reviewer is the guardrail in this verified build: it reviews the worker handoff before that result is accepted, and the required tests check that a payload marked REJECT finishes rejected with reason reviewer_rejected.'
  );
  assert.equal(countOccurrences(page, capstoneTriadGuardrailSentence), 1);
  assert.match(page, /data-capstone-triad-guardrail/);
  const verified = page.indexOf('data-capstone-verified-build');
  const guardrail = page.indexOf(capstoneTriadGuardrailSentence);
  const walkthrough = page.indexOf('data-lesson-walkthrough="capstone"');
  assert.ok(verified !== -1 && guardrail > verified && walkthrough > guardrail);
  assert.match(tests, /test_cap_06_reviewer_rejects_marked_payload/);
  assert.match(tests, /reviewer_rejected/);
});
