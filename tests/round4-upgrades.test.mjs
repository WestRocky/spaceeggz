import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLabCases, expectedLabOutputs } from '../functions/_lib/labChecks.js';
import { gradingPlanFor, stylesForRoute } from '../public/js/data/rooms.config.js';

test('BUILDER-02 reference retrieval chunks the corpus and returns matching ids', () => {
  const bundle = buildLabCases('bld02-lab', 'seed-round4');
  assert.ok(Array.isArray(bundle.corpus));
  assert.equal(bundle.chunks, undefined);
  const expected = expectedLabOutputs('bld02-lab', bundle);
  assert.equal(expected.length, 3);
  for (const item of expected) {
    assert.ok(item.retrievedIds.length > 0);
    assert.deepEqual(item.citations, item.retrievedIds);
  }
});

test('homepage and lesson HTML no longer leak ROOM-00 event answers or local-checks-only copy', () => {
  const room = readFileSync('public/room/00/index.html', 'utf8');
  const playbook = readFileSync('public/js/data/playbookData.js', 'utf8');
  const lab = readFileSync('public/js/room00Lab.js', 'utf8');
  assert.doesNotMatch(room, /evt_04|evt_07|evt_11/);
  assert.doesNotMatch(playbook, /flag the 3 compromised events \(<code>evt_04<\/code>/);
  assert.doesNotMatch(lab, /Compromised target flagged/);
  assert.doesNotMatch(readFileSync('public/beginner/01/index.html', 'utf8'), /local checks only/);
  assert.doesNotMatch(readFileSync('public/js/data/rooms.config.js', 'utf8'), /local checks only/);
});

test('homepage stays on the learning path and does not eagerly load room, operator, or capstone bundles', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /Free\. Learn to build AI agents, then attack what you built/);
  assert.match(html, /Beginner, then Foundations Primer, then Builder, then the security tracks/);
  assert.doesNotMatch(html, /operatorProfile\.js/);
  assert.doesNotMatch(html, /capstone\.js/);
  assert.doesNotMatch(html, /room00Lab\.js/);
  assert.match(html, /\/styles\/core\.css/);
  assert.match(html, /\/styles\/home\.css/);
  assert.doesNotMatch(html, /\/styles\/main\.css/);
});

test('grading labels come from the registry and CSS splits by route', () => {
  assert.equal(gradingPlanFor('beginner-01').ciGate, false);
  assert.match(gradingPlanFor('room-00').summary, /CI attestation gate/);
  assert.deepEqual(stylesForRoute('/privacy'), ['/styles/core.css', '/styles/policy.css', '/styles/mobile.css']);
  assert.deepEqual(stylesForRoute('/builder/01'), ['/styles/core.css', '/styles/practice.css', '/styles/room.css', '/styles/mobile.css']);
  assert.deepEqual(stylesForRoute('/room/00'), ['/styles/core.css', '/styles/room.css', '/styles/mobile.css']);
});

test('BUILDER-03 template pins Actions and fails closed', () => {
  const workflow = readFileSync('templates/builder-03-evals/.github/workflows/builder-03-evals.yml', 'utf8');
  assert.match(workflow, /permissions:\n  contents: read/);
  const uses = [...workflow.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1]);
  assert.ok(uses.length >= 2);
  for (const ref of uses) {
    assert.match(ref.split('@')[1] || '', /^[0-9a-f]{40}$/);
  }
  const suite = readFileSync('templates/builder-03-evals/tests/test_agent_evals.py', 'utf8');
  assert.match(suite, /eval_02_ignored_tool_result_fails/);
  assert.match(suite, /eval_04_unretrieved_citation_fails/);
  const tests = [...suite.matchAll(/^def test_/gm)];
  assert.ok(tests.length >= 20, `expected at least 20 eval cases, got ${tests.length}`);
});
