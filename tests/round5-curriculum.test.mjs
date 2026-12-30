import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { buildLabCases, expectedLabOutputs, gradeLabOutputs } from '../functions/_lib/labChecks.js';
import { rooms, roomsForTrack, glossaryTerms, scriptsForRoute } from '../public/js/data/rooms.config.js';
import { verifyBuilder03Run } from '../functions/_lib/builder03Verify.js';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

test('builder track now has eight registry lessons before ROOM-00', () => {
  const builder = roomsForTrack('builder');
  assert.equal(builder.length, 8);
  assert.equal(builder[7].id, 'builder-08');
  assert.equal(rooms.find((room) => room.id === 'room-00').prerequisiteId, null);
  const terms = glossaryTerms().map((item) => item.term);
  for (const term of ['Memory', 'Compaction', 'MCP', 'JSON-RPC', 'Orchestration', 'Span', 'Idempotency key']) {
    assert.equal(terms.includes(term), true, term);
  }
});

test('new builder labs grade correct reference outputs and reject empty ones', () => {
  for (const questionId of ['bld02-lab', 'bld04-lab', 'bld05-lab', 'bld06-lab', 'bld07-lab', 'bld08-lab']) {
    const bundle = buildLabCases(questionId, `seed-${questionId}`);
    const expected = expectedLabOutputs(questionId, bundle);
    assert.ok(expected && expected.length, questionId);
    const graded = gradeLabOutputs(questionId, bundle, expected);
    assert.equal(graded.correct, true, questionId);
    const wrong = gradeLabOutputs(questionId, bundle, expected.map(() => null));
    assert.equal(wrong.correct, false, questionId);
  }
});

test('BUILDER-03 verification fail-closes without GITHUB_TOKEN', async () => {
  const missing = await verifyBuilder03Run(
    { runUrl: 'https://github.com/octocat/Hello-World/actions/runs/1' },
    { GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    new Request('https://spaceeggz.com/api/builder-03/verify'),
    async () => {
      throw new Error('GitHub should not be called without GITHUB_TOKEN');
    }
  );
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 503);

  const rejected = await verifyBuilder03Run(
    { runUrl: 'https://github.com/octocat/Hello-World/actions/runs/1' },
    { GITHUB_TOKEN: 'ghs_invalid', GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    new Request('https://spaceeggz.com/api/builder-03/verify'),
    async (_url, init) => {
      assert.equal(init.headers.Authorization, 'Bearer ghs_invalid');
      return new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 });
    }
  );
  assert.equal(rejected.ok, false);
  assert.equal(rejected.status, 503);
});

test('room pages load shared core plus one lab, not the old 1.1 MB bundle', () => {
  const room00 = scriptsForRoute('/room/00').map((item) => item.src);
  const room06 = scriptsForRoute('/room/06').map((item) => item.src);
  assert.equal(room00.includes('/js/room00Lab.js'), true);
  assert.equal(room00.includes('/js/room06Lab.js'), false);
  assert.equal(room06.includes('/js/room06Lab.js'), true);
  assert.equal(room00.includes('/js/operatorProfile.js'), false);
  assert.equal(room00.includes('/js/capstone.js'), false);
  const home = scriptsForRoute('/').map((item) => item.src);
  assert.equal(home.includes('/js/room00Lab.js'), false);
});

test('builder templates run their own tests and pin supply chain inputs', () => {
  const py = spawnSync('python3', ['-m', 'pytest', '-q', 'templates/builder-03-evals/tests/test_agent_evals.py'], { encoding: 'utf8' });
  assert.notEqual(py.status, 0, 'unchanged builder-03 starter must fail');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const mcp = spawnSync(process.execPath, ['--test', 'templates/builder-05-mcp-server/tests/server.test.mjs'], { encoding: 'utf8', env });
  assert.notEqual(mcp.status, 0, 'unchanged builder-05 starter must fail');
  const deploy = spawnSync(process.execPath, ['--test', 'templates/builder-08-deploy/tests/server.test.mjs'], { encoding: 'utf8', env });
  assert.notEqual(deploy.status, 0, 'unchanged builder-08 starter must fail');
  const docker = readFileSync('templates/builder-08-deploy/Dockerfile', 'utf8');
  assert.match(docker, /@sha256:[0-9a-f]{64}/);
  for (const workflow of [
    'templates/builder-03-evals/.github/workflows/builder-03-evals.yml',
    'templates/builder-05-mcp-server/.github/workflows/builder-05-mcp.yml',
    'templates/builder-08-deploy/.github/workflows/builder-08-deploy.yml'
  ]) {
    const text = readFileSync(workflow, 'utf8');
    assert.match(text, /permissions:\n  contents: read/);
    for (const ref of [...text.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1])) {
      assert.match(ref.split('@')[1] || '', /^[0-9a-f]{40}$/);
    }
  }
});

test('lab solutions exist for every new builder lab', () => {
  for (const id of ['bld04-lab', 'bld05-lab', 'bld06-lab', 'bld07-lab', 'bld08-lab']) {
    assert.equal(typeof LAB_SOLUTIONS[id], 'string');
  }
});
