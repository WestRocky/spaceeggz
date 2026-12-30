import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { rooms, workflowSnippet } from '../public/js/data/rooms.config.js';

function loadPlaybook() {
  const sandbox = { window: { AgentBox: { ROOM_REGISTRY: { rooms, workflowSnippet } } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/labs/labEngine.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/room06Lab.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('ROOM-06 data matches the 3-task crucible and registry workflow', () => {
  const AgentBox = loadPlaybook();
  const room = AgentBox.DATA.rooms.find((item) => item.id === 'room-06');
  assert.ok(room, 'ROOM-06 is present');
  assert.equal(room.code, 'ROOM-06');
  assert.equal(room.title, 'Observability & CI/CD Eval Gates');
  assert.equal(room.tasks.length, 3);
  assert.equal(room.tasks[0].questions[0].id, 'r06-t1-audit');
  assert.equal(room.tasks[1].questions[0].id, 'r06-t2-digest');
  assert.equal(room.tasks[2].questions[0].id, 'r06-t3-pow');
  assert.equal(room.tasks[1].questions[0].answer, undefined);
  assert.match(AgentBox.DATA.agentEvalsYml, /tests\/test_observability_gate\.py/);
  assert.match(AgentBox.DATA.agentEvalsYml, /room06-gate/);
  assert.doesNotMatch(AgentBox.DATA.agentEvalsYml, /actions\/checkout@v4/);
  assert.equal(room.careerCard.heading, 'Career Translation // Proof of Work');
  assert.equal(room.careerCard.interviewTalkingPoints.length, 4);
});

test('ROOM-06 lab renders the offline crucible rather than a checkbox readiness gate', () => {
  const AgentBox = loadPlaybook();
  const html = AgentBox.Room06Lab.renderWorkspace(
    AgentBox.DATA.rooms.find((room) => room.id === 'room-06'),
    { solvedQuestions: {} },
    {}
  );
  assert.match(html, /LOCAL RUNNABLE PYTHON CRUCIBLE/);
  assert.match(html, /verify_room06\.py/);
  assert.match(html, /observability_gate\.py/);
  assert.doesNotMatch(html, /Architecture Readiness Gate/);
  assert.equal(AgentBox.Room06Lab.verifyDigest('').ok, false);
  assert.equal(AgentBox.Room06Lab.verifyDigest('ROOM06-VERIFIED:aff2a96d2ec1').ok, true);
  assert.equal(AgentBox.Room06Lab.EXPECTED_DIGEST, undefined);
});

test('ROOM-06 sources stay free of TryHackMe and HackTheBox branding', () => {
  const files = [
    'public/js/data/playbookData.js',
    'public/js/labs/labEngine.js',
    'public/js/app.js',
    'public/js/room06Lab.js',
    'functions/_lib/playbookCatalog.js'
  ];
  const banned = [/tryhackme/i, /hackthebox/i, /\bthm\b/i, /\bhtb\b/i];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.equal(pattern.test(text), false, `${file} still matches ${pattern}`);
    }
  }
});
