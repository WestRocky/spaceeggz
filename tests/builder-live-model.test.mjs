import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { crc32 } from 'node:zlib';
import { BUILDER_CI_GATES, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';

const HEAD_SHA = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const GATE = BUILDER_CI_GATES['builder-live'];
const LIVE_IDS = GATE.requiredIds;
const PINNED_DIGEST = 'a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67';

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

function evidenceJson(overrides = {}) {
  return JSON.stringify({
    modelTag: 'qwen2.5:0.5b-instruct',
    modelDigest: PINNED_DIGEST,
    runtime: 'ollama',
    runtimeVersion: '0.40.26',
    callCount: 8,
    ...overrides
  });
}

function mockLiveFetch({
  workflowText = readFileSync('templates/builder-live-model/.github/workflows/builder-live-model.yml', 'utf8'),
  artifacts = [
    { id: 11, name: 'eval-results', expired: false },
    { id: 12, name: 'model-evidence', expired: false }
  ],
  zipBytes = storedZip('eval-results.xml', junitXml(LIVE_IDS)),
  evidenceBytes = storedZip('model-evidence.json', evidenceJson()),
  extraEntries = [],
  implementation = 'learner live-model implementation\n'
} = {}) {
  return async (url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer ghs_readonly');
    const href = String(url);
    if (href.endsWith('/repos/octocat/Hello-World')) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
    }
    const tree = templateTreeResponse(GATE, href, { extraEntries });
    if (tree) return tree;
    if (href.includes('/contents/.github/workflows/builder-live-model.yml')) {
      return new Response(JSON.stringify(githubContents(workflowText)), { status: 200 });
    }
    if (href.includes('/contents/agent.py')) {
      return new Response(JSON.stringify(githubContents(implementation)), { status: 200 });
    }
    const pinned = pinnedTemplateText(GATE, href);
    if (pinned != null) {
      return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
    }
    if (href.includes('/actions/runs/77/artifacts')) {
      return new Response(JSON.stringify({ artifacts }), { status: 200 });
    }
    if (href.includes('/actions/artifacts/11/zip')) {
      return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
    }
    if (href.includes('/actions/artifacts/12/zip')) {
      return new Response(evidenceBytes, { status: 200, headers: { 'content-length': String(evidenceBytes.length) } });
    }
    if (href.includes('/actions/runs/77')) {
      return new Response(JSON.stringify({
        path: '.github/workflows/builder-live-model.yml',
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

async function verifyLive(fetchImpl) {
  return verifyBuilderCiRun(
    { lessonId: 'builder-live', runUrl: 'https://github.com/octocat/Hello-World/actions/runs/77' },
    { GITHUB_TOKEN: 'ghs_readonly', GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    fetchImpl
  );
}

test('BUILDER-LIVE gate pins workflow, tests, digest, and exact required IDs', () => {
  assert.equal(GATE.workflow, '.github/workflows/builder-live-model.yml');
  assert.equal(GATE.exactTests, 8);
  assert.equal(GATE.requiredIds.length, 8);
  assert.equal(GATE.modelDigest, PINNED_DIGEST);
  assert.equal(GATE.evidenceArtifact, 'model-evidence');
  const workflow = readFileSync(GATE.templatePath, 'utf8');
  const digest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', GATE.templatePath], { encoding: 'utf8' });
  assert.equal(digest.stdout.trim(), GATE.workflowSha256);
  assert.match(workflow, /permissions:\n  contents: read/);
  assert.match(workflow, /sha256sum -c -/);
  assert.match(workflow, /af4d3fd9162092b20626fcf1c28903d45fffe4b32a58a10343121467122a802d/);
  assert.match(workflow, new RegExp(PINNED_DIGEST));
  assert.doesNotMatch(workflow, /secrets\./);
  assert.doesNotMatch(workflow, /workflow_dispatch:[\s\S]*inputs:/);
  for (const ref of [...workflow.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1])) {
    assert.match(ref.split('@')[1] || '', /^[0-9a-f]{40}$/);
  }
  for (const file of GATE.pinnedFiles) {
    const fileDigest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', file.templatePath], { encoding: 'utf8' });
    assert.equal(fileDigest.stdout.trim(), file.sha256, file.path);
  }
});

test('BUILDER-LIVE verification accepts a mocked public successful run with matching evidence', async () => {
  const result = await verifyLive(mockLiveFetch());
  assert.equal(result.ok, true, result.error);
  assert.equal(result.verified, true);
  assert.equal(result.tests, 8);
  assert.equal(result.lessonId, 'builder-live');
});

test('BUILDER-LIVE verification rejects a wrong model digest', async () => {
  const result = await verifyLive(mockLiveFetch({
    evidenceBytes: storedZip('model-evidence.json', evidenceJson({ modelDigest: 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff' }))
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /digest/);
});

test('BUILDER-LIVE verification rejects missing evidence', async () => {
  const result = await verifyLive(mockLiveFetch({
    artifacts: [{ id: 11, name: 'eval-results', expired: false }]
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /model-evidence/);
});

test('BUILDER-LIVE verification rejects an edited workflow', async () => {
  const result = await verifyLive(mockLiveFetch({
    workflowText: 'name: fake\njobs:\n  evals:\n    steps:\n      - run: echo 8 passed\n'
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
});

test('BUILDER-LIVE verification rejects extra files', async () => {
  const result = await verifyLive(mockLiveFetch({
    extraEntries: [{ path: 'helper.py', mode: '100644', type: 'blob', sha: 'cccccccccccccccccccccccccccccccccccccccc' }]
  }));
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /outside the template layout/);
});

test('BUILDER-LIVE verification rejects the shipped starter and a missing token fails closed', async () => {
  const starter = await verifyLive(mockLiveFetch({
    implementation: readFileSync('templates/builder-live-model/agent.py', 'utf8')
  }));
  assert.equal(starter.ok, false);
  assert.equal(starter.status, 422);
  const missing = await verifyBuilderCiRun(
    { lessonId: 'builder-live', runUrl: 'https://github.com/octocat/Hello-World/actions/runs/77' },
    { GRADER_DISPATCH_TOKEN: 'dispatch-should-never-be-used' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    async () => {
      throw new Error('GitHub should not be called without GITHUB_TOKEN');
    }
  );
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 503);
});

test('BUILDER-LIVE starter fails closed and required tests stay intact', () => {
  const check = spawnSync('python3', ['scripts/check_required_tests.py'], {
    cwd: 'templates/builder-live-model',
    encoding: 'utf8'
  });
  assert.equal(check.status, 0, check.stderr);
  const py = spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, "templates/builder-live-model"); import agent; agent.run("Look up item ZX-19.", {})'], { encoding: 'utf8' });
  assert.notEqual(py.status, 0, 'unchanged BUILDER-LIVE starter must fail');
  assert.match(py.stderr, /NotImplementedError/);
});
