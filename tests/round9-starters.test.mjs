import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { BUILDER_CI_GATES, CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';

const REFERENCE_COMMIT = 'd3aa85e90cb3c0dc870fb86c561c876cc21d1fb4';
const HEAD_SHA = 'cccccccccccccccccccccccccccccccccccccccc';

const STARTERS = [
  {
    lessonId: 'builder-03',
    gate: BUILDER_CI_GATES['builder-03'],
    command: ['python3', '-m', 'pytest', '-q', 'templates/builder-03-evals/tests/test_agent_evals.py'],
    files: { 'agent.py': 'templates/builder-03-evals/agent.py' }
  },
  {
    lessonId: 'builder-04',
    gate: BUILDER_CI_GATES['builder-04'],
    command: ['python3', '-m', 'pytest', '-q', 'templates/builder-04-memory/tests/test_memory.py'],
    files: { 'memory.py': 'templates/builder-04-memory/memory.py' }
  },
  {
    lessonId: 'builder-05',
    gate: BUILDER_CI_GATES['builder-05'],
    command: [process.execPath, '--test', 'templates/builder-05-mcp-server/tests/server.test.mjs'],
    files: { 'server.mjs': 'templates/builder-05-mcp-server/server.mjs' }
  },
  {
    lessonId: 'builder-06',
    gate: BUILDER_CI_GATES['builder-06'],
    command: ['python3', '-m', 'pytest', '-q', 'templates/builder-06-orchestration/tests/test_orchestration.py'],
    files: { 'triad.py': 'templates/builder-06-orchestration/triad.py' }
  },
  {
    lessonId: 'builder-07',
    gate: BUILDER_CI_GATES['builder-07'],
    command: ['python3', '-m', 'pytest', '-q', 'templates/builder-07-tracing/tests/test_tracing.py'],
    files: { 'tracing.py': 'templates/builder-07-tracing/tracing.py' }
  },
  {
    lessonId: 'builder-08',
    gate: BUILDER_CI_GATES['builder-08'],
    command: [process.execPath, '--test', 'templates/builder-08-deploy/tests/server.test.mjs'],
    files: { 'server.mjs': 'templates/builder-08-deploy/server.mjs' }
  },
  {
    lessonId: 'capstone',
    gate: CAPSTONE_CI_GATE,
    command: ['python3', '-m', 'pytest', '-q', 'templates/capstone/tests/test_capstone.py'],
    files: {
      'agent.py': 'templates/capstone/agent.py',
      'memory.py': 'templates/capstone/memory.py',
      'mcp_server.py': 'templates/capstone/mcp_server.py',
      'triad.py': 'templates/capstone/triad.py',
      'tracing.py': 'templates/capstone/tracing.py',
      'server.py': 'templates/capstone/server.py'
    }
  }
];

function sha256(text) {
  return createHash('sha256').update(text).digest('hex');
}

function githubContents(text) {
  return {
    encoding: 'base64',
    content: Buffer.from(text, 'utf8').toString('base64')
  };
}

function referenceText(relPath) {
  const shown = spawnSync('git', ['show', `${REFERENCE_COMMIT}:${relPath}`], { encoding: 'utf8' });
  assert.equal(shown.status, 0, shown.stderr);
  return shown.stdout;
}

test('each shipped starter fails its required suite and is not the reference implementation', () => {
  for (const starter of STARTERS) {
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(starter.command[0], starter.command.slice(1), { encoding: 'utf8', env });
    assert.notEqual(result.status, 0, `${starter.lessonId} starter unexpectedly passed`);
    for (const file of starter.gate.implementationFiles) {
      const current = readFileSync(starter.files[file.path], 'utf8');
      assert.equal(sha256(current), file.starterSha256, `${starter.lessonId} ${file.path} starter hash drift`);
      assert.notEqual(sha256(current), file.referenceSha256, `${starter.lessonId} ${file.path} is still the reference`);
      assert.match(current, /STARTER|NotImplementedError|STARTER:/);
      const reference = referenceText(starter.files[file.path]);
      assert.equal(sha256(reference), file.referenceSha256, `${starter.lessonId} ${file.path} reference hash drift`);
      assert.notEqual(current, reference);
    }
  }
});

function mockVerifyFetch(gate, files) {
  return async (url) => {
    const href = String(url);
    if (href.endsWith(`/repos/octocat/${gate.lessonId}`)) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
    }
    const tree = templateTreeResponse(gate, href);
    if (tree) return tree;
    if (href.includes(`/contents/${gate.workflow}`)) {
      return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
    }
    for (const [path, text] of Object.entries(files)) {
      if (href.includes(`/contents/${path}`)) {
        return new Response(JSON.stringify(githubContents(text)), { status: 200 });
      }
    }
    const pinned = pinnedTemplateText(gate, href);
    if (pinned != null) {
      return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
    }
    if (href.includes('/actions/runs/55/artifacts') || href.includes('/actions/artifacts/')) {
      throw new Error('implementation defense must fail before artifact download');
    }
    if (href.includes('/actions/runs/55')) {
      return new Response(JSON.stringify({
        path: gate.workflow,
        conclusion: 'success',
        updated_at: new Date().toISOString(),
        head_sha: HEAD_SHA
      }), { status: 200 });
    }
    return new Response('nope', { status: 404 });
  };
}

async function verify(gate, files) {
  return verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/55` },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    mockVerifyFetch(gate, files)
  );
}

test('verifier rejects unchanged starter files and known reference hashes', async () => {
  for (const starter of STARTERS) {
    const starterFiles = {};
    const referenceFiles = {};
    for (const file of starter.gate.implementationFiles) {
      starterFiles[file.path] = readFileSync(starter.files[file.path], 'utf8');
      referenceFiles[file.path] = referenceText(starter.files[file.path]);
    }
    const starterResult = await verify(starter.gate, starterFiles);
    assert.equal(starterResult.status, 422, starter.lessonId);
    assert.match(starterResult.error, /shipped starter/);
    const referenceResult = await verify(starter.gate, referenceFiles);
    assert.equal(referenceResult.status, 422, starter.lessonId);
    assert.match(referenceResult.error, /known reference/);
  }
});

test('verifier fail-closes when a learner implementation file is missing', async () => {
  const gate = BUILDER_CI_GATES['builder-04'];
  const result = await verify(gate, {});
  assert.equal(result.status, 422);
  assert.match(result.error, /not found at the run head SHA/);
});
