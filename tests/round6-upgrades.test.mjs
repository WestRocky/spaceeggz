import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { crc32 } from 'node:zlib';
import { curriculumSplit, homepageSeo, scriptsForRoute, roomsForTrack, renderPrivacyPolicyList } from '../public/js/data/rooms.config.js';
import { BUILDER_CI_GATES, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';
import { completionRecordsFromSolves } from '../functions/_lib/completionRecords.js';
import { buildLabCases, expectedLabOutputs, gradeLabOutputs } from '../functions/_lib/labChecks.js';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

const HEAD_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const BUILDER_04_IDS = [
  'test_mem_01_keeps_short_term_limit',
  'test_mem_02_compacts_under_budget',
  'test_mem_03_retrieves_required_fact',
  'test_mem_04_forgets_stale_fact',
  'test_mem_05_required_facts_survive_compaction',
  'test_mem_06_token_count_stays_in_budget',
  'test_mem_07_missing_fact_is_not_invented',
  'test_mem_08_repeat_is_deterministic'
];

function storedZip(name, content) {
  const data = Buffer.from(content);
  const nameBuf = Buffer.from(name);
  const crc = crc32(data) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  const localPart = Buffer.concat([local, nameBuf, data]);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  const cd = Buffer.concat([central, nameBuf]);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(localPart.length, 16);
  return Buffer.concat([localPart, cd, eocd]);
}

function junitXml(names, extras = '') {
  return `<?xml version="1.0"?><testsuites><testsuite tests="${names.length}">${names.map((name) => `<testcase name="${name}"/>`).join('')}${extras}</testsuite></testsuites>`;
}

function githubContents(text) {
  return {
    encoding: 'base64',
    content: Buffer.from(text, 'utf8').toString('base64')
  };
}

function mockBuilder04Fetch({
  workflowText = readFileSync('templates/builder-04-memory/.github/workflows/builder-04-memory.yml', 'utf8'),
  artifacts = [{ id: 11, name: 'eval-results', expired: false }],
  zipBytes = storedZip('eval-results.xml', junitXml(BUILDER_04_IDS)),
  artifactName = 'eval-results'
} = {}) {
  return async (url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer ghs_readonly');
    const href = String(url);
    if (href.endsWith('/repos/octocat/Hello-World')) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
    }
    const tree = templateTreeResponse(BUILDER_CI_GATES['builder-04'], href);
    if (tree) return tree;
    if (href.includes('/contents/.github/workflows/builder-04-memory.yml')) {
      return new Response(JSON.stringify(githubContents(workflowText)), { status: 200 });
    }
    if (href.includes('/contents/memory.py')) {
      return new Response(JSON.stringify(githubContents('learner memory implementation\n')), { status: 200 });
    }
    const pinned = pinnedTemplateText(BUILDER_CI_GATES['builder-04'], href);
    if (pinned != null) {
      return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
    }
    if (href.includes('/actions/runs/99/artifacts')) {
      return new Response(JSON.stringify({
        artifacts: artifacts.map((item) => ({ ...item, name: item.name || artifactName }))
      }), { status: 200 });
    }
    if (href.includes('/actions/artifacts/11/zip')) {
      return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
    }
    if (href.includes('/actions/runs/99')) {
      return new Response(JSON.stringify({
        path: '.github/workflows/builder-04-memory.yml',
        conclusion: 'success',
        updated_at: new Date().toISOString(),
        head_sha: HEAD_SHA
      }), { status: 200 });
    }
    if (href.includes('/logs') || href.includes('/jobs')) {
      throw new Error('Builder CI verification must not fall back to job logs');
    }
    return new Response('nope', { status: 404 });
  };
}

async function verifyBuilder04(fetchImpl) {
  return verifyBuilderCiRun(
    { lessonId: 'builder-04', runUrl: 'https://github.com/octocat/Hello-World/actions/runs/99' },
    { GITHUB_TOKEN: 'ghs_readonly', GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    fetchImpl
  );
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

test('beginner classify challenges always mix agent and chat traces', () => {
  for (const questionId of ['b01-lab', 'place-beginner']) {
    for (let i = 0; i < 200; i += 1) {
      const expected = expectedLabOutputs(questionId, buildLabCases(questionId, `${questionId}-mix-${i}`));
      assert.equal(expected.includes('agent'), true, `${questionId} seed ${i} missing agent`);
      assert.equal(expected.includes('chat'), true, `${questionId} seed ${i} missing chat`);
    }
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

test('privacy policy bullets come from one shared source', () => {
  const check = spawnSync(process.execPath, ['scripts/check-privacy-policy-drift.mjs'], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stdout + check.stderr);
  const html = readFileSync('public/privacy/index.html', 'utf8');
  assert.match(html, /Optional public profile:/);
  assert.match(html, /Effective Date:<\/strong> December 30, 2026/);
  assert.equal(html.includes(renderPrivacyPolicyList()), true);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /renderPrivacyPolicyList/);
  assert.doesNotMatch(app, /Public Proof of Work \(PoW\) Artifacts:/);
});

test('builder CI workflow hashes match the pinned templates', () => {
  for (const gate of Object.values(BUILDER_CI_GATES)) {
    const digest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', gate.templatePath], { encoding: 'utf8' });
    assert.equal(digest.status, 0, digest.stderr);
    assert.equal(digest.stdout.trim(), gate.workflowSha256, gate.lessonId);
    assert.equal(gate.exactTests, gate.requiredIds.length);
    assert.equal(Array.isArray(gate.pinnedFiles) && gate.pinnedFiles.length >= 3, true, gate.lessonId);
    for (const file of gate.pinnedFiles) {
      const fileDigest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', file.templatePath], { encoding: 'utf8' });
      assert.equal(fileDigest.status, 0, fileDigest.stderr);
      assert.equal(fileDigest.stdout.trim(), file.sha256, `${gate.lessonId} ${file.path}`);
    }
  }
});

test('builder CI verification accepts a mocked public successful run', async () => {
  const result = await verifyBuilder04(mockBuilder04Fetch());
  assert.equal(result.ok, true, result.error);
  assert.equal(result.verified, true);
  assert.equal(result.tests, 8);
});

test('builder CI verification rejects a missing eval-results artifact', async () => {
  const result = await verifyBuilder04(mockBuilder04Fetch({ artifacts: [] }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
});

test('builder CI verification rejects fake JUnit missing required IDs', async () => {
  const result = await verifyBuilder04(mockBuilder04Fetch({
    zipBytes: storedZip('eval-results.xml', junitXml(['test_mem_01_keeps_short_term_limit', 'fake_pass']))
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
});

test('builder CI verification rejects a skipped test', async () => {
  const xml = junitXml(BUILDER_04_IDS).replace(
    '<testcase name="test_mem_08_repeat_is_deterministic"/>',
    '<testcase name="test_mem_08_repeat_is_deterministic"><skipped/></testcase>'
  );
  const result = await verifyBuilder04(mockBuilder04Fetch({
    zipBytes: storedZip('eval-results.xml', xml)
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
});

test('builder CI verification rejects a modified workflow at head_sha', async () => {
  const result = await verifyBuilder04(mockBuilder04Fetch({
    workflowText: 'name: fake\njobs:\n  evals:\n    steps:\n      - run: echo 8 passed\n'
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
});

test('builder CI verification rejects unparseable, oversized, and misnamed artifacts', async () => {
  const unparseable = await verifyBuilder04(mockBuilder04Fetch({
    zipBytes: storedZip('eval-results.xml', '8 passed')
  }));
  assert.equal(unparseable.status, 422);
  const oversized = await verifyBuilder04(mockBuilder04Fetch({
    zipBytes: storedZip('eval-results.xml', `${junitXml(BUILDER_04_IDS)}${'x'.repeat(1_000_001)}`)
  }));
  assert.equal(oversized.status, 422);
  const misnamed = await verifyBuilder04(mockBuilder04Fetch({
    artifacts: [{ id: 11, name: 'eval-output', expired: false }]
  }));
  assert.equal(misnamed.status, 422);
  const wrongFile = await verifyBuilder04(mockBuilder04Fetch({
    zipBytes: storedZip('results.xml', junitXml(BUILDER_04_IDS))
  }));
  assert.equal(wrongFile.status, 422);
});

test('all builder templates pass locally and pin supply chain inputs', () => {
  const py = spawnSync('python3', ['-m', 'pytest', '-q',
    'templates/builder-03-evals/tests/test_agent_evals.py',
    'templates/builder-04-memory/tests/test_memory.py',
    'templates/builder-06-orchestration/tests/test_orchestration.py',
    'templates/builder-07-tracing/tests/test_tracing.py'
  ], { encoding: 'utf8' });
  assert.notEqual(py.status, 0, 'unchanged builder Python starters must fail');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const mcp = spawnSync(process.execPath, ['--test', 'templates/builder-05-mcp-server/tests/server.test.mjs'], { encoding: 'utf8', env });
  assert.notEqual(mcp.status, 0, 'unchanged builder-05 starter must fail');
  const deploy = spawnSync(process.execPath, ['--test', 'templates/builder-08-deploy/tests/server.test.mjs'], { encoding: 'utf8', env });
  assert.notEqual(deploy.status, 0, 'unchanged builder-08 starter must fail');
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
