import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  gradedQuestionIdsFor,
  gradingPlanFor,
  roomById
} from '../public/js/data/rooms.config.js';
import { loadRoomPageCopy } from './helpers/load-room-page-copy.mjs';

const TASK3_PLAN = 'Tasks 1 and 2 are server-graded practice. For Task 3, submit your GitHub Actions run URL. That run is the CI attestation gate.';
const FORENSIC_GLOSS = 'Forensic here means you read the overnight JSONL trace and work out what failed. Task 1 is that audit. Task 2 still asks you to harden triage_gate.py.';
const CAPSTONE_LEAD = 'The capstone is building one agent repository and proving it with a verified CI run. Done means a verified GitHub Actions run of your repo. It is not a hosted-service deploy, and it is not a certificate.';

const { room0009Task3PlanSummary, room00ForensicGloss, roomGradingPlanSummaryFor } = loadRoomPageCopy();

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

function loadPlaybook() {
  const sandbox = { window: { AgentBox: {} }, console };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function loadCapstone() {
  const sandbox = { window: { AgentBox: {} }, console };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/capstoneData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.CAPSTONE;
}

test('ROOM-00, ROOM-01, and ROOM-09 Task 3 lines match attested CI rooms', () => {
  const playbook = loadPlaybook();
  assert.equal(room0009Task3PlanSummary, TASK3_PLAN);
  for (const id of ['room-00', 'room-01', 'room-09']) {
    const n = id.slice(-2);
    assert.deepEqual(gradedQuestionIdsFor(id), [`r${n}-t1-audit`, `r${n}-t2-digest`]);
    assert.equal(roomById(id).ci.attested, true);
    assert.equal(gradingPlanFor(id).ciLabel, 'CI attestation gate');
    assert.equal(roomGradingPlanSummaryFor(id, gradingPlanFor(id).summary), TASK3_PLAN);
    const room = playbook.rooms.find((item) => item.id === id);
    const task3 = room.tasks[2];
    assert.equal(task3.questions[0].type, 'pow');
    assert.match(task3.title, /submit your GitHub Actions run URL/);
    const page = decode(htmlFor(`/room/${n}`));
    assert.equal(countOccurrences(page, TASK3_PLAN), 1, id);
    assert.doesNotMatch(page, /Task 3 is the CI attestation gate\./);
    assert.match(page, /data-task-grade-kind="server">Server-graded practice/);
    assert.match(page, /data-task-grade-kind="ci">CI attestation gate/);
  }
  assert.equal(roomById('room-00').ci.workflow, '.github/workflows/room00-gate.yml');
  assert.equal(roomById('room-01').ci.workflow, '.github/workflows/room01-gate.yml');
  assert.equal(roomById('room-09').ci.workflow, '.github/workflows/eval-verify.yml');
  assert.match(decode(htmlFor('/room/09')), /eval-verify\.yml/);
  assert.match(decode(htmlFor('/room/09')), /ROOM-09 keeps this workflow name/);
});

test('ROOM-00 forensic gloss follows the first body use and does not claim the room is read-only', () => {
  assert.equal(room00ForensicGloss, FORENSIC_GLOSS);
  assert.doesNotMatch(FORENSIC_GLOSS, /don't fix the agent|do not fix the agent/);
  const page = decode(htmlFor('/room/00'));
  const summaryAt = page.indexOf('Forensic JSONL trace triage');
  const glossAt = page.indexOf(FORENSIC_GLOSS);
  assert.ok(summaryAt >= 0);
  assert.ok(glossAt > summaryAt);
  assert.equal(countOccurrences(page, FORENSIC_GLOSS), 1);
  assert.match(page, /data-room00-forensic-gloss/);
  assert.match(page, /Harden triage_gate\.py/);
  const playbook = loadPlaybook();
  const room00 = playbook.rooms.find((item) => item.id === 'room-00');
  assert.match(room00.tasks[0].title, /Forensic Trace Audit/);
  assert.match(room00.tasks[1].title, /Harden triage_gate\.py/);
});

test('capstone lead merges Done means with the existing scope sentence', () => {
  const capstone = loadCapstone();
  assert.match(capstone.intro, new RegExp(CAPSTONE_LEAD.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal(countOccurrences(capstone.intro, 'not a hosted-service deploy'), 1);
  assert.equal(countOccurrences(capstone.intro, 'not a certificate'), 1);
  const page = decode(htmlFor('/capstone'));
  assert.equal(countOccurrences(page, 'Done means a verified GitHub Actions run of your repo.'), 1);
  assert.match(page, /The capstone completes only after a verified GitHub Actions run/);
  assert.match(readFileSync('functions/api/capstone-ci/verify.js', 'utf8'), /lessonId: 'capstone'/);
  assert.match(readFileSync('functions/_lib/builderCiVerify.js', 'utf8'), /questionId: 'capstone-ci'/);
  assert.match(readFileSync('functions/_lib/completionRecords.js', 'utf8'), /capstoneComplete = map\['capstone-ci'\] === true/);
  assert.match(readFileSync('public/js/capstone.js', 'utf8'), /DATA\(\)\.intro/);
});

test('homepage JS budget stays unchanged and the Task 3 line stays out of rooms.config.js', () => {
  const home = ['/js/data/rooms.config.js', '/js/homeBoot.js', '/js/modals.js', '/js/auth.js'];
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(bytes, 119727);
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes(TASK3_PLAN), false);
});
