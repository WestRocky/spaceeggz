import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { DIGEST_KEYS } from '../functions/_lib/gateKeys.js';

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

test('Room 00 exposes Fail-Closed Triage & Verifier Contract with 3 tasks and deterministic digest', () => {
  const data = loadPlaybook();
  const room = data.rooms.find((item) => item.id === 'room-00');
  assert.ok(room, 'room-00 is present');
  assert.equal(room.title, 'Fail-Closed Triage & Verifier Contract');
  assert.equal(room.trackBadge, 'ROOM-00 // FAIL-CLOSED TRIAGE');
  assert.equal(room.durationLabel, '45m brief · 3–4h crucible');
  assert.equal(room.tasks.length, 3);
  assert.deepEqual(Array.from(room.tasks.map((t) => t.title)), [
    'Task 1: Forensic Trace Audit (trace_inc_0419.jsonl)',
    'Task 2: Harden triage_gate.py & Verify Deterministic Digest',
    'Task 3: CI-Gated Proof of Work & 1-Page Threat Model'
  ]);
  const totalQ = room.tasks.reduce((sum, t) => sum + t.questions.length, 0);
  assert.equal(totalQ, 3);
  assert.equal(room.tasks[1].questions[0].answer, undefined);
  assert.equal(DIGEST_KEYS['r00-t2-digest'].answer, 'ROOM00-VERIFIED:2bcdd90bbb57');
});
