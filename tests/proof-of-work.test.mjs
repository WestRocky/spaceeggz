import test from 'node:test';
import assert from 'node:assert/strict';

const pow = await import('../functions/_lib/proofOfWork.js');

const completedState = {
  xp: 900,
  solvedQuestions: {
    'r0-q1': true,
    'r0-q2': true,
    'r0-q3': true,
    'r1-q1': true,
    'r1-q2': true,
    'r1-q3': true
  },
  unlockedBadges: {
    'first-blood': '2026-12-23T01:00:00.000Z',
    'one-percent-doctrine': '2026-12-23T02:00:00.000Z',
    'inbox-shield': '2026-12-23T03:00:00.000Z'
  }
};

test('proof-of-work summary includes rank, badges, and room completion without flags', () => {
  const summary = pow.summarizeProgress(completedState, {
    displayName: 'Lab Operator',
    githubLogin: 'octocat',
    generatedAt: '2026-12-23T04:00:00.000Z'
  });
  assert.equal(summary.rank, 'Harness Engineer');
  assert.equal(summary.completedRooms, 2);
  assert.equal(summary.rooms[0].complete, true);
  assert.equal(summary.rooms[0].flag, 'verified');
  assert.equal(summary.rooms[2].complete, false);
  assert.equal(JSON.stringify(summary).includes('FLAG{'), false);
});

test('generated portfolio files omit raw flag answers and include verification footer', () => {
  const { files } = pow.generateProofOfWorkFiles(completedState, {
    displayName: 'Lab Operator',
    githubLogin: 'octocat',
    generatedAt: '2026-12-23T04:00:00.000Z'
  });

  assert.ok(files['README.md']);
  assert.ok(files['progress.json']);
  assert.ok(files['rooms/room-01.md']);
  assert.ok(files['rooms/room-02.md']);
  assert.equal(files['rooms/room-03.md'], undefined);

  for (const content of Object.values(files)) {
    assert.equal(content.includes('FLAG{'), false);
    assert.equal(/1PCT_BUILD_BOUND_GOVERN|BLOCKED_NO_SILENT_SKIP/.test(content), false);
  }

  assert.match(files['README.md'], /Lab Operator/);
  assert.match(files['README.md'], /Harness Engineer/);
  assert.match(files['README.md'], /spaceeggz\.com/);
  assert.match(files['rooms/room-01.md'], /verified/);
  assert.match(files['rooms/room-01.md'], /Skills demonstrated/);

  const parsed = JSON.parse(files['progress.json']);
  assert.equal(parsed.xp, 900);
  assert.equal(parsed.rooms[0].flag, 'verified');
  assert.equal(parsed.source, 'https://spaceeggz.com/');
  assert.equal('solvedQuestions' in parsed, false);
});
