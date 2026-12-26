import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ESSAY_URL = 'https://x.com/eladgil/status/2133665154470683001';

const SIX_THESES = [
  'Understanding &amp; deployment lag capability',
  'Single chatbot → agent teams',
  'Money → tokens → labor',
  'Agent governance is a new discipline',
  'Agents accelerate security debt',
  "Give up faster when something isn't working"
];

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

test('Room 00 Task 1 links the Elad Gil essay and briefs all six theses', () => {
  const data = loadPlaybook();
  const room = data.rooms.find((item) => item.id === 'room-00');
  assert.ok(room, 'room-00 is present');

  const task1 = room.tasks.find((task) => task.id === 'r0-t1');
  const task2 = room.tasks.find((task) => task.id === 'r0-t2');
  assert.ok(task1, 'r0-t1 is present');
  assert.ok(task2, 'r0-t2 is present');

  const intel = task1.intel;
  assert.match(intel, /Required Reading/);
  assert.match(intel, /"AI 10X acceleration in 2027" by Elad Gil \(Dec 17, 2026\)/);
  assert.match(intel, /Key Theses from the Essay \(Briefing Notes\)/);

  const anchors = [...intel.matchAll(/<a\b[^>]*>/g)].map((match) => match[0]);
  const essayLink = anchors.find((tag) => tag.includes(ESSAY_URL));
  assert.ok(essayLink, 'Task 1 intel links to the Elad Gil essay');
  assert.match(essayLink, new RegExp(`href="${ESSAY_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.match(essayLink, /target="_blank"/);
  assert.match(essayLink, /rel="noopener noreferrer"/);

  for (const thesis of SIX_THESES) {
    assert.match(intel, new RegExp(thesis.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  const room00Copy = [
    task1.intel,
    task2.intel,
    ...task1.questions.map((question) => question.hint || ''),
    ...task2.questions.map((question) => question.hint || '')
  ].join('\n');
  assert.equal(room00Copy.includes('on the right'), false);
  assert.match(task2.intel, /Complete <strong>LAB 00<\/strong> to map Gil/);
  assert.equal(task2.questions[0].hint, 'Complete both parts of LAB 00 and click "Verify Protocol".');

  assert.equal(task1.xp, 60);
  assert.equal(task2.xp, 120);
  assert.equal(task1.questions[0].xp, 50);
  assert.equal(task1.questions[1].xp, 50);
  assert.equal(task2.questions[0].answer, 'DRILL-CHECKPOINT{1PCT_BUILD_BOUND_GOVERN}');
});
