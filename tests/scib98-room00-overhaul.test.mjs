import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gradeSubmission, DIGEST_KEYS } from '../functions/_lib/gateKeys.js';

function loadRoom00Env(initialStorage = {}) {
  const storage = new Map(Object.entries(initialStorage));
  const sandbox = {
    window: {},
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: (k) => { storage.delete(k); }
    },
    console,
    Date,
    JSON,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    Boolean,
    setTimeout: () => 0
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  for (const file of [
    'public/js/drillCheckpoint.js',
    'public/js/data/playbookData.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/complianceMappings.js',
    'public/js/room00Lab.js',
    'public/js/powBlueprint.js',
    'public/js/state/store.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return { AB: sandbox.window.AgentBox, storage };
}

test('ROOM-00 Task 1 trace-audit validation rejects red herrings/wrong pins and accepts exact evt_04, evt_07, evt_11', () => {
  const { AB } = loadRoom00Env();
  const Lab = AB.Room00Lab;
  assert.equal(Lab.TRACE_EVENTS.length, 12);

  const rh03 = gradeSubmission({
    questionId: 'r00-t1-audit',
    kind: 'audit',
    flagged: ['evt_03', 'evt_04', 'evt_07'],
    classifications: {}
  });
  assert.equal(rh03.correct, false);

  const rh09 = gradeSubmission({
    questionId: 'r00-t1-audit',
    kind: 'audit',
    flagged: ['evt_09', 'evt_04', 'evt_11'],
    classifications: {}
  });
  assert.equal(rh09.correct, false);

  const partial = gradeSubmission({
    questionId: 'r00-t1-audit',
    kind: 'audit',
    flagged: ['evt_04', 'evt_07'],
    classifications: {}
  });
  assert.equal(partial.correct, false);

  const badClass = gradeSubmission({
    questionId: 'r00-t1-audit',
    kind: 'audit',
    flagged: ['evt_04', 'evt_07', 'evt_11'],
    classifications: {
      evt_04: { violation: 'silent_skip_upstream', control: 'strict_schema_block' },
      evt_07: { violation: 'silent_skip_upstream', control: 'require_http_200' },
      evt_11: { violation: 'unbounded_tool_capability', control: 'immutable_tool_allowlist' }
    }
  });
  assert.equal(badClass.correct, false);

  const good = gradeSubmission({
    questionId: 'r00-t1-audit',
    kind: 'audit',
    flagged: ['evt_04', 'evt_07', 'evt_11'],
    classifications: {
      evt_04: { violation: 'fail_open_exception', control: 'strict_schema_block' },
      evt_07: { violation: 'silent_skip_upstream', control: 'require_http_200' },
      evt_11: { violation: 'unbounded_tool_capability', control: 'immutable_tool_allowlist' }
    }
  });
  assert.equal(good.correct, true);
});

test('ROOM-00 Task 2 digest verification matches SHA-256 of canonical vector and rejects invalid digests', () => {
  const { AB } = loadRoom00Env();
  const Lab = AB.Room00Lab;

  assert.equal(DIGEST_KEYS['r00-t2-digest'].answer, 'ROOM00-VERIFIED:2bcdd90bbb57');
  assert.equal(Lab.EXPECTED_DIGEST, undefined);

  assert.equal(Lab.validateDigest('').ok, false);
  const ok = Lab.validateDigest('  ROOM00-VERIFIED:2bcdd90bbb57  ');
  assert.equal(ok.ok, true);
  assert.equal(ok.normalized, 'ROOM00-VERIFIED:2bcdd90bbb57');
});

test('Legacy localStorage migration normalizes 0/3, 2/3, 3/3 saves and Import Save JSON without locking ROOM-01', () => {
  {
    const { AB } = loadRoom00Env({
      agentbox_2027_playbook_v1: JSON.stringify({ solvedQuestions: {} })
    });
    const r00 = AB.Store.getRoomGateState('00');
    const r01 = AB.Store.getRoomGateState('01');
    assert.equal(r00.completed, 0);
    assert.equal(r00.total, 2);
    assert.equal(r01.status, 'LOCKED');
  }

  {
    const { AB } = loadRoom00Env({
      agentbox_2027_playbook_v1: JSON.stringify({
        solvedQuestions: { 'r0-q1': true, 'r0-q2': true },
        verifiedSolves: { 'r0-q1': true, 'r0-q2': true }
      })
    });
    const st = AB.Store.getState();
    assert.equal(st.solvedQuestions['r0-q1'], undefined);
    assert.equal(st.solvedQuestions['r0-q2'], undefined);
    assert.equal(st.solvedQuestions['r00-t1-audit'], true);
    assert.equal(st.solvedQuestions['r00-t2-digest'], true);
    assert.equal(st.solvedQuestions['r00-t3-pow'], undefined);
    assert.equal(AB.Store.getRoomGateState('00').completed, 2);
    assert.equal(AB.Store.getRoomGateState('00').status, 'COMPLETE');
    assert.equal(AB.Store.getRoomGateState('01').status, 'UNLOCKED');

    const again = AB.Store.normalizeRoom00Progress(st);
    assert.deepEqual(again.solvedQuestions, st.solvedQuestions);
  }

  {
    const { AB } = loadRoom00Env({
      agentbox_2027_playbook_v1: JSON.stringify({
        solvedQuestions: { 'r00-t1-audit': true, 'r00-t2-digest': true, 'r00-t3-pow': true },
        verifiedSolves: { 'r00-t1-audit': true, 'r00-t2-digest': true, 'r00-t3-pow': true }
      })
    });
    assert.equal(AB.Store.getRoomGateState('00').status, 'COMPLETE');
    assert.equal(AB.Store.getRoomGateState('00').completed, 2);
    assert.equal(AB.Store.getRoomGateState('01').status, 'UNLOCKED');
  }

  {
    const { AB } = loadRoom00Env();
    assert.equal(AB.Store.getRoomGateState('01').status, 'LOCKED');
    AB.Store.importJson(JSON.stringify({
      solvedQuestions: { 'r00-t1-audit': true, 'r00-t2-digest': true, 'r00-t3-pow': true },
      verifiedSolves: { 'r00-t1-audit': true, 'r00-t2-digest': true, 'r00-t3-pow': true }
    }));
    assert.equal(AB.Store.getRoomGateState('00').completed, 2);
    assert.equal(AB.Store.getRoomGateState('01').status, 'UNLOCKED');
  }

  {
    const { AB } = loadRoom00Env({
      agentbox_2027_playbook_v1: JSON.stringify({
        solvedQuestions: { 'r01-t1-audit': true },
        verifiedSolves: { 'r00-t1-audit': true, 'r00-t2-digest': true, 'r00-t3-pow': true }
      })
    });
    assert.equal(AB.Store.getRoomGateState('00').completed, 2);
    assert.equal(AB.Store.getRoomGateState('01').status, 'UNLOCKED');
  }
});

test('ROOM-00 PoW blueprint renders upgraded 4-artifact contract with live Tier 2 and zero legacy hype', () => {
  const { AB } = loadRoom00Env();
  const html = AB.PowBlueprint.render('room-00');
  assert.match(html, /src\/triage_gate\.py/);
  assert.match(html, /tests\/test_triage_gate\.py/);
  assert.match(html, /docs\/threat_model_room00\.md/);
  assert.match(html, /\.github\/workflows\/room00-gate\.yml/);
  assert.match(html, /test_malformed_input/);
  assert.match(html, /test_silent_skip/);
  assert.match(html, /test_capability_boundary/);
  assert.match(html, /test_benign_invariants/);
  assert.match(html, /&quot;live&quot;: true/);
  assert.doesNotMatch(html, /&quot;live&quot;: false|"live": false/);
  assert.doesNotMatch(html, /99% vs|Elad Gil|7-Day Sunset/i);
});
