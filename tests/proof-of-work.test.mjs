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
  assert.equal(summary.rank, 'Systems Builder');
  assert.equal(summary.completedRooms, 2);
  assert.equal(summary.rooms[0].complete, true);
  assert.equal(summary.rooms[0].flag, 'verified');
  assert.equal(summary.rooms[2].complete, false);
  assert.equal(JSON.stringify(summary).includes('FLAG{'), false);
  assert.equal(JSON.stringify(summary).includes('DRILL-CHECKPOINT{'), false);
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
    assert.equal(content.includes('DRILL-CHECKPOINT{'), false);
    assert.equal(/1PCT_BUILD_BOUND_GOVERN|BLOCKED_NO_SILENT_SKIP/.test(content), false);
  }

  assert.match(files['README.md'], /Lab Operator/);
  assert.doesNotMatch(files['README.md'], /- \*\*Rank:\*\*/);
  assert.doesNotMatch(files['README.md'], /- \*\*XP:\*\*/);
  assert.doesNotMatch(files['README.md'], /Systems Builder/);
  assert.match(files['README.md'], /Operator \*\*Lab Operator\*\* \(@octocat\)/);
  assert.match(files['README.md'], /- \*\*Rooms complete:\*\* 2\//);
  assert.match(files['README.md'], /## Badges/);
  assert.match(files['README.md'], /## Room completion/);
  assert.match(files['README.md'], /spaceeggz\.com/);
  assert.match(files['rooms/room-01.md'], /self-reported/);
  assert.match(files['rooms/room-01.md'], /About this record/);
  assert.match(files['README.md'], /Completion is self-reported by the learner’s browser and is not independently verified/);
  assert.match(files['rooms/room-01.md'], /Skills demonstrated/);

  const parsed = JSON.parse(files['progress.json']);
  assert.equal(parsed.xp, 900);
  assert.equal(parsed.rooms[0].flag, 'verified');
  assert.equal(parsed.source, 'https://spaceeggz.com/');
  assert.equal('solvedQuestions' in parsed, false);
  assert.equal(parsed.capstone, undefined);
  assert.equal(files['capstone/README.md'], undefined);
  assert.doesNotMatch(files['README.md'], /Featured Capstone Project/);
});

const sampleCapstone = {
  starterId: 'inbox-triage',
  charter: {
    title: 'Inbox & Support Triage Helper',
    domain: 'Everyday Ops',
    problem: 'Urgent maintenance requests wait behind routine questions.',
    targetUser: 'A small ops lead',
    successCriteria: 'Urgent issues are labeled High and drafts wait for approval.',
    safetyRule: 'Never send a customer email without human approval.'
  },
  milestones: {
    toolsHarness: {
      inputs: 'Unread support emails',
      tools: 'Label and draft only',
      approval: 'A person clicks Approve before send'
    },
    guardrails: {
      testCases: 'Leaking pipe, routine bulb, angry follow-up',
      edgeCases: 'Empty inbox and injection attempts',
      measurement: '0 messages sent without approval'
    },
    postmortem: {
      whatBroke: 'Sarcasm was labeled Low',
      howFixed: 'Unclear tone goes to Needs Review'
    },
    caseStudy: {
      demoUrl: 'https://github.com/octocat/spaceeggz-agentbox-portfolio',
      architecture: 'Inbox to draft to human approval to eval log',
      lessons: 'Fail-closed approval mattered more than model choice'
    }
  }
};

test('proof-of-work includes capstone files and a featured README block when a capstone exists', () => {
  const { files } = pow.generateProofOfWorkFiles(completedState, {
    displayName: 'Lab Operator',
    githubLogin: 'octocat',
    generatedAt: '2026-12-23T04:00:00.000Z',
    capstone: sampleCapstone
  });

  assert.ok(files['capstone/README.md']);
  assert.ok(files['capstone/01-charter.md']);
  assert.ok(files['capstone/02-tools-harness.md']);
  assert.ok(files['capstone/03-guardrails-evals.md']);
  assert.ok(files['capstone/04-postmortem.md']);
  assert.ok(files['capstone/05-case-study.md']);
  assert.match(files['README.md'], /Featured Capstone Project/);
  assert.match(files['README.md'], /Inbox & Support Triage Helper/);
  assert.match(files['README.md'], /Never send a customer email without human approval/);
  const featuredAt = files['README.md'].indexOf('Featured Capstone Project');
  const roomsAt = files['README.md'].indexOf('## Room completion');
  assert.ok(featuredAt > -1 && roomsAt > featuredAt);
  assert.match(files['capstone/01-charter.md'], /Generated:\*\* 2026-12-23T04:00:00.000Z/);
  assert.match(files['capstone/05-case-study.md'], /github.com\/octocat\/spaceeggz-agentbox-portfolio/);

  const parsed = JSON.parse(files['progress.json']);
  assert.equal(parsed.capstone.title, 'Inbox & Support Triage Helper');
  assert.equal(parsed.capstone.started, true);
  assert.equal(parsed.rooms[0].flag, 'verified');
});
