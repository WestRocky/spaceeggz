import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';
import { BUILDER_CI_GATES, CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import {
  repoAllowlistSentence,
  capstoneRecordPrereqSentence,
  foundationsPytestBackSentence
} from '../public/js/data/rooms.config.js';

const HEAD_SHA = 'dddddddddddddddddddddddddddddddddddddddd';

const GATES = [
  BUILDER_CI_GATES['builder-03'],
  BUILDER_CI_GATES['builder-04'],
  BUILDER_CI_GATES['builder-05'],
  BUILDER_CI_GATES['builder-06'],
  BUILDER_CI_GATES['builder-07'],
  BUILDER_CI_GATES['builder-08'],
  CAPSTONE_CI_GATE
];

const README_FILES = [
  'templates/builder-03-evals/README.md',
  'templates/builder-04-memory/README.md',
  'templates/builder-05-mcp-server/README.md',
  'templates/builder-06-orchestration/README.md',
  'templates/builder-07-tracing/README.md',
  'templates/builder-08-deploy/README.md',
  'templates/capstone/README.md'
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

function junitXml(names) {
  return `<?xml version="1.0"?><testsuites><testsuite tests="${names.length}">${names.map((name) => `<testcase name="${name}"/>`).join('')}</testsuite></testsuites>`;
}

function githubContents(text) {
  return {
    encoding: 'base64',
    content: Buffer.from(text, 'utf8').toString('base64')
  };
}

function blob(path, mode = '100644', type = 'blob') {
  return { path, mode, type, sha: 'cccccccccccccccccccccccccccccccccccccccc' };
}

function mockGateFetch(gate, extra = {}) {
  const zipBytes = storedZip('eval-results.xml', junitXml(gate.requiredIds));
  return async (url) => {
    const href = String(url);
    if (href.endsWith(`/repos/octocat/${gate.lessonId}`)) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
    }
    const tree = templateTreeResponse(gate, href, extra);
    if (tree) return tree;
    if (href.includes(`/contents/${gate.workflow}`)) {
      return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
    }
    const pinned = pinnedTemplateText(gate, href);
    if (pinned != null) {
      return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
    }
    for (const file of gate.implementationFiles) {
      if (href.includes(`/contents/${file.path}`)) {
        return new Response(JSON.stringify(githubContents(`learner ${file.path} implementation\n`)), { status: 200 });
      }
    }
    if (href.includes('/actions/runs/42/artifacts')) {
      return new Response(JSON.stringify({ artifacts: [{ id: 7, name: 'eval-results', expired: false }] }), { status: 200 });
    }
    if (href.includes('/actions/artifacts/7/zip')) {
      return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
    }
    if (href.includes('/actions/runs/42')) {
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

async function verifyGate(gate, fetchImpl) {
  return verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/42` },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    fetchImpl
  );
}

function assertFailClosed(result, label) {
  assert.equal(result.ok, false, label);
  assert.notEqual(result.verified, true, label);
  assert.equal(result.status, 422, `${label}: ${result.error || result.status}`);
}

test('setup.cfg, tox.ini, usercustomize.py, .npmrc, node_modules, nested conftest, and helper modules fail closed', async () => {
  const cases = [
    { name: 'setup.cfg', extra: { extraEntries: [blob('setup.cfg')] } },
    { name: 'tox.ini', extra: { extraEntries: [blob('tox.ini')] } },
    { name: 'usercustomize.py', extra: { extraEntries: [blob('usercustomize.py')] } },
    { name: '.npmrc', extra: { extraEntries: [blob('.npmrc')] } },
    { name: 'node_modules', extra: { extraEntries: [blob('node_modules/leftpad/index.js')] } },
    { name: 'nested conftest', extra: { extraEntries: [blob('subdir/conftest.py')] } },
    { name: 'extra py helper', extra: { extraEntries: [blob('helpers.py')] } },
    { name: 'extra mjs helper', extra: { extraEntries: [blob('helpers.mjs')] } }
  ];
  for (const gate of GATES) {
    for (const item of cases) {
      const result = await verifyGate(gate, mockGateFetch(gate, item.extra));
      assertFailClosed(result, `${gate.lessonId} ${item.name}`);
    }
  }
});

test('allowlist sentence is present on capstone and BUILDER-03 through BUILDER-08 pages and sources', () => {
  const pages = ['/capstone', '/builder/03', '/builder/04', '/builder/05', '/builder/06', '/builder/07', '/builder/08'];
  for (const route of pages) {
    const html = readFileSync(`public${route}/index.html`, 'utf8');
    assert.equal(html.includes(repoAllowlistSentence), true, route);
  }
  for (const file of [
    'scripts/prerender-routes.mjs',
    'public/js/builderHandsOn.js',
    'public/js/capstone.js',
    'public/js/app.js',
    'public/js/appLite.js',
    'public/js/data/rooms.config.js'
  ]) {
    assert.match(readFileSync(file, 'utf8'), /repoAllowlistSentence|data-repo-allowlist/);
  }
  for (const file of README_FILES) {
    const text = readFileSync(file, 'utf8');
    assert.match(text, /fail verification with a 422/);
    assert.match(text, /conftest\.py/);
    assert.match(text, /pytest\.ini/);
    assert.match(text, /pyproject\.toml/);
    assert.match(text, /setup\.cfg/);
    assert.match(text, /tox\.ini/);
    assert.match(text, /usercustomize\.py/);
    assert.match(text, /\.npmrc/);
    assert.match(text, /node_modules/);
    assert.match(text, /symlinks/);
    assert.match(text, /submodules/);
    assert.match(text, /existing implementation file/);
  }
});

test('capstone record copy names incomplete recommended rooms and the signed-out prerequisite string', () => {
  const html = readFileSync('public/capstone/index.html', 'utf8');
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  for (const text of [html.replaceAll('&quot;', '"'), capstoneJs, capstoneRecordPrereqSentence]) {
    assert.match(text, /BUILDER-08, ROOM-00 through ROOM-09/);
    assert.match(text, /Verified build\. Recommended rooms not yet completed at verification:/);
    assert.match(text, /Prerequisite completion not checked \(signed out\)\./);
  }
  assert.match(prerender, /capstoneRecordPrereqSentence/);
  assert.match(html, /data-capstone-record-prereq/);
});

test('BUILDER-01 says Foundations is ungraded and points a failed first pytest run back to Foundations', () => {
  const html = readFileSync('public/builder/01/index.html', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  for (const text of [html, app, appLite]) {
    assert.match(text, /Foundations is ungraded/);
    assert.match(text, /first local pytest run in BUILDER-03 fails/);
    assert.match(text, /Foundations walkthrough/);
    assert.match(text, /href="\/foundations"/);
  }
  assert.match(foundationsPytestBackSentence, /Foundations is ungraded/);
  assert.match(foundationsPytestBackSentence, /first local pytest run in BUILDER-03 fails/);
  assert.match(foundationsPytestBackSentence, /Foundations walkthrough/);
  assert.match(prerender, /foundationsPytestBackSentence/);
  assert.match(prerender, /href="\/foundations"/);
  assert.match(html, /href="\/foundations"/);
  assert.doesNotMatch(readFileSync('public/foundations/index.html', 'utf8'), /Foundations is graded/);
});
