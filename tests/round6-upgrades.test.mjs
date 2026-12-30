import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { curriculumSplit, homepageSeo, scriptsForRoute, roomsForTrack } from '../public/js/data/rooms.config.js';
import { verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { completionRecordsFromSolves } from '../functions/_lib/completionRecords.js';
import { buildLabCases, expectedLabOutputs, gradeLabOutputs } from '../functions/_lib/labChecks.js';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

function zipWithXml(xml) {
  // The verifier falls back to job logs when no artifact is present.
  return xml;
}

test('homepage SEO and counts come from the registry', () => {
  const split = curriculumSplit();
  const seo = homepageSeo();
  assert.equal(split.builderCount, 8);
  assert.match(split.sentence, /8 builder lessons/);
  assert.doesNotMatch(split.sentence, /3 builder lessons/);
  const index = readFileSync('public/index.html', 'utf8');
  assert.match(index, new RegExp(seo.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(index, /8 builder lessons/);
  assert.doesNotMatch(index, /3 builder lessons/);
});

test('homepage does not eagerly load practice-lab bundles', () => {
  const home = scriptsForRoute('/').map((item) => item.src);
  assert.equal(home.includes('/js/homeBoot.js'), true);
  assert.equal(home.includes('/js/labSandbox.js'), false);
  assert.equal(home.includes('/js/builderHandsOn.js'), false);
  assert.equal(home.includes('/js/labs/labEngine.js'), false);
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.ok(bytes < 120000, `homepage initial JS is ${bytes} bytes`);
});

test('completion records stay unissued until every required solve is present', () => {
  const empty = completionRecordsFromSolves({});
  assert.equal(empty.records.length, 0);
  const partial = completionRecordsFromSolves({ 'bld01-lab': true });
  assert.equal(partial.builderTrackComplete, false);
});

test('placement memory, MCP, and tracing tasks grade reference solutions', () => {
  for (const questionId of ['place-memory', 'place-mcp', 'place-tracing']) {
    const bundle = buildLabCases(questionId, `seed-${questionId}`);
    const expected = expectedLabOutputs(questionId, bundle);
    const graded = gradeLabOutputs(questionId, bundle, expected);
    assert.equal(graded.correct, true, questionId);
    assert.equal(typeof LAB_SOLUTIONS[questionId], 'string');
  }
});

test('builder CI verification fail-closes and never uses the dispatch token', async () => {
  for (const lessonId of ['builder-03', 'builder-04', 'builder-05', 'builder-06', 'builder-07', 'builder-08']) {
    const missing = await verifyBuilderCiRun(
      { lessonId, runUrl: 'https://github.com/octocat/Hello-World/actions/runs/1' },
      { GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
      new Request('https://spaceeggz.com/api/builder-ci/verify'),
      async () => {
        throw new Error('GitHub should not be called without GITHUB_TOKEN');
      }
    );
    assert.equal(missing.ok, false);
    assert.equal(missing.status, 503);
  }
});

test('builder CI verification accepts a mocked public successful run', async () => {
  const xml = `<?xml version="1.0"?><testsuites><testsuite tests="8">${[
    'test_mem_01_keeps_short_term_limit',
    'test_mem_02_compacts_under_budget',
    'test_mem_03_retrieves_required_fact',
    'test_mem_04_forgets_stale_fact',
    'test_mem_05_required_facts_survive_compaction',
    'test_mem_06_token_count_stays_in_budget',
    'test_mem_07_missing_fact_is_not_invented',
    'test_mem_08_repeat_is_deterministic'
  ].map((name) => `<testcase name="${name}"/>`).join('')}</testsuite></testsuites>`;

  // Artifact zip extraction is covered by existing BUILDER-03 tests; this mock
  // returns a successful run and a log count when no artifact zip is available.
  const result = await verifyBuilderCiRun(
    { lessonId: 'builder-04', runUrl: 'https://github.com/octocat/Hello-World/actions/runs/99' },
    { GITHUB_TOKEN: 'ghs_readonly', GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    async (url, init) => {
      assert.equal(init.headers.Authorization, 'Bearer ghs_readonly');
      if (String(url).endsWith('/repos/octocat/Hello-World')) {
        return new Response(JSON.stringify({ private: false }), { status: 200 });
      }
      if (String(url).includes('/actions/runs/99/artifacts')) {
        return new Response(JSON.stringify({ artifacts: [] }), { status: 200 });
      }
      if (String(url).includes('/actions/runs/99/jobs')) {
        return new Response(JSON.stringify({ jobs: [{ id: 7 }] }), { status: 200 });
      }
      if (String(url).includes('/actions/jobs/7/logs')) {
        return new Response('8 passed', { status: 200 });
      }
      if (String(url).includes('/actions/runs/99')) {
        return new Response(JSON.stringify({
          path: '.github/workflows/builder-04-memory.yml',
          conclusion: 'success',
          updated_at: new Date().toISOString()
        }), { status: 200 });
      }
      return new Response('nope', { status: 404 });
    }
  );
  assert.equal(result.ok, true, result.error);
  assert.equal(result.verified, true);
  zipWithXml(xml);
});

test('all builder templates pass locally and pin supply chain inputs', () => {
  const py = spawnSync('python3', ['-m', 'pytest', '-q',
    'templates/builder-03-evals/tests/test_agent_evals.py',
    'templates/builder-04-memory/tests/test_memory.py',
    'templates/builder-06-orchestration/tests/test_orchestration.py',
    'templates/builder-07-tracing/tests/test_tracing.py'
  ], { encoding: 'utf8' });
  assert.equal(py.status, 0, py.stdout + py.stderr);
  const mcp = spawnSync(process.execPath, ['--test', 'templates/builder-05-mcp-server/tests/server.test.mjs'], { encoding: 'utf8' });
  assert.equal(mcp.status, 0, mcp.stdout + mcp.stderr);
  const deploy = spawnSync(process.execPath, ['--test', 'templates/builder-08-deploy/tests/server.test.mjs'], { encoding: 'utf8' });
  assert.equal(deploy.status, 0, deploy.stdout + deploy.stderr);
  for (const workflow of [
    'templates/builder-03-evals/.github/workflows/builder-03-evals.yml',
    'templates/builder-04-memory/.github/workflows/builder-04-memory.yml',
    'templates/builder-05-mcp-server/.github/workflows/builder-05-mcp.yml',
    'templates/builder-06-orchestration/.github/workflows/builder-06-orchestration.yml',
    'templates/builder-07-tracing/.github/workflows/builder-07-tracing.yml',
    'templates/builder-08-deploy/.github/workflows/builder-08-deploy.yml'
  ]) {
    const text = readFileSync(workflow, 'utf8');
    assert.match(text, /permissions:\n  contents: read/);
    assert.match(text, /persist-credentials: false/);
    assert.doesNotMatch(text, /secrets\./);
    for (const ref of [...text.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1])) {
      assert.match(ref.split('@')[1] || '', /^[0-9a-f]{40}$/);
    }
  }
  assert.equal(roomsForTrack('builder').length, 8);
});
