import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { crc32 } from 'node:zlib';
import {
  curriculumHours,
  curriculumHoursLabel,
  curriculumLabel,
  gradedQuestionIdsFor,
  scriptsForRoute
} from '../public/js/data/rooms.config.js';
import { completionRecordsFromSolves } from '../functions/_lib/completionRecords.js';
import { CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';

const HEAD_SHA = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const LEAN_SCRIPTS = [
  '/js/data/rooms.config.js',
  '/js/homeBoot.js',
  '/js/modals.js',
  '/js/auth.js'
];
const LEAN_ROUTES = ['/start-here', '/learning-path', '/foundations', '/capstone', '/faq', '/privacy', '/terms'];

function htmlFor(route) {
  if (route === '/') return readFileSync('public/index.html', 'utf8');
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function initialScripts(html) {
  return [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((match) => match[1]);
}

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

function mockCapstoneFetch({
  workflowText = readFileSync('templates/capstone/.github/workflows/capstone-build.yml', 'utf8'),
  artifacts = [{ id: 21, name: 'eval-results', expired: false }],
  zipBytes = storedZip('eval-results.xml', junitXml(CAPSTONE_CI_GATE.requiredIds)),
  privateRepo = false,
  workflowPath = '.github/workflows/capstone-build.yml',
  updatedAt = new Date().toISOString()
} = {}) {
  return async (url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer ghs_readonly');
    const href = String(url);
    if (href.endsWith('/repos/octocat/Capstone')) {
      return new Response(JSON.stringify({ private: privateRepo }), { status: 200 });
    }
    const tree = templateTreeResponse(CAPSTONE_CI_GATE, href);
    if (tree) return tree;
    if (href.includes('/contents/.github/workflows/capstone-build.yml')) {
      return new Response(JSON.stringify(githubContents(workflowText)), { status: 200 });
    }
    for (const file of ['agent.py', 'memory.py', 'mcp_server.py', 'triad.py', 'tracing.py', 'server.py']) {
      if (href.includes(`/contents/${file}`)) {
        return new Response(JSON.stringify(githubContents(`learner ${file} implementation\n`)), { status: 200 });
      }
    }
    const pinned = pinnedTemplateText(CAPSTONE_CI_GATE, href);
    if (pinned != null) {
      return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
    }
    if (href.includes('/actions/runs/77/artifacts')) {
      return new Response(JSON.stringify({ artifacts }), { status: 200 });
    }
    if (href.includes('/actions/artifacts/21/zip')) {
      return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
    }
    if (href.includes('/actions/runs/77')) {
      return new Response(JSON.stringify({
        path: workflowPath,
        conclusion: 'success',
        updated_at: updatedAt,
        head_sha: HEAD_SHA
      }), { status: 200 });
    }
    if (href.includes('/logs') || href.includes('/jobs')) {
      throw new Error('Capstone verification must not fall back to job logs');
    }
    return new Response('nope', { status: 404 });
  };
}

async function verifyCapstone(fetchImpl, env = { GITHUB_TOKEN: 'ghs_readonly' }) {
  return verifyBuilderCiRun(
    { lessonId: 'capstone', runUrl: 'https://github.com/octocat/Capstone/actions/runs/77' },
    env,
    new Request('https://spaceeggz.com/api/capstone-ci/verify'),
    fetchImpl
  );
}

test('BUILDER-03 through BUILDER-08 UI copy and completion logic agree that only CI completes the lesson', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  assert.match(app, /Optional practice\. Doesn't complete this lesson/);
  assert.match(prerender, /Optional practice\. Doesn't complete this lesson/);
  assert.doesNotMatch(app, /Answer the lesson checks\. Status:/);
  assert.doesNotMatch(prerender, /Pass the server-graded browser lab\. Status:/);
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    assert.deepEqual(gradedQuestionIdsFor(`builder-${n}`), [`bld${n}-ci`]);
    const html = htmlFor(`/builder/${n}`);
    assert.match(html, /data-check-step="ci"/);
    assert.doesNotMatch(html, /data-check-step="questions"/);
    assert.doesNotMatch(html, /data-check-step="lab"/);
    assert.match(html, /Optional practice\. Doesn't complete this lesson/);
    assert.match(html, /only completion step|only step that completes|only completion/i);
  }
  const ciOnly = {
    'bld01-q1': true, 'bld01-q2': true, 'bld01-q3': true, 'bld01-lab': true,
    'bld02-q1': true, 'bld02-q2': true, 'bld02-q3': true, 'bld02-lab': true,
    'bld03-ci': true, 'bld04-ci': true, 'bld05-ci': true, 'bld06-ci': true, 'bld07-ci': true, 'bld08-ci': true
  };
  const records = completionRecordsFromSolves(ciOnly);
  assert.equal(records.builderTrackComplete, true);
  const practiceOnly = { ...ciOnly };
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    practiceOnly[`bld${n}-q1`] = true;
    practiceOnly[`bld${n}-q2`] = true;
    practiceOnly[`bld${n}-q3`] = true;
    practiceOnly[`bld${n}-lab`] = true;
    delete practiceOnly[`bld${n}-ci`];
  }
  assert.equal(completionRecordsFromSolves(practiceOnly).builderTrackComplete, false);
});

function hoursCount(html) {
  return [...html.matchAll(/data-curriculum-hours/g)].length;
}

test('prerendered homepage and learning path each contain exactly one hours element', () => {
  assert.equal(hoursCount(htmlFor('/')), 1);
  assert.equal(hoursCount(htmlFor('/learning-path')), 1);
});

test('running prerender twice produces identical output', () => {
  const first = spawnSync(process.execPath, ['scripts/prerender-routes.mjs'], { encoding: 'utf8' });
  assert.equal(first.status, 0, first.stdout + first.stderr);
  const homeAfterFirst = readFileSync('public/index.html', 'utf8');
  const pathAfterFirst = readFileSync('public/learning-path/index.html', 'utf8');
  const second = spawnSync(process.execPath, ['scripts/prerender-routes.mjs'], { encoding: 'utf8' });
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.equal(readFileSync('public/index.html', 'utf8'), homeAfterFirst);
  assert.equal(readFileSync('public/learning-path/index.html', 'utf8'), pathAfterFirst);
  assert.equal(hoursCount(homeAfterFirst), 1);
  assert.equal(hoursCount(pathAfterFirst), 1);
});

test('hours on the learning path come only from sourced registry estimates', () => {
  const hours = curriculumHours();
  const label = curriculumLabel();
  const hoursOnly = curriculumHoursLabel();
  const path = htmlFor('/learning-path');
  const home = htmlFor('/');
  assert.equal(hours.foundationsHours, null);
  assert.equal(hours.capstoneHours, null);
  assert.ok(hours.beginnerTotalMinutes);
  assert.ok(hours.builderTotalMinutes);
  assert.match(label, /Beginner ~/);
  assert.match(label, /Builder ~/);
  assert.match(label, /Security rooms ROOM-00 through ROOM-09: about 74–93 hours/);
  assert.equal(label.includes('Production rooms ~74–93h'), false);
  assert.doesNotMatch(label, /production engineering \+ Capstone/);
  assert.doesNotMatch(label, /Foundations ~/);
  assert.doesNotMatch(label, /Capstone ~/);
  assert.match(path, /3 Beginner Lessons · 5 Foundations Primer Modules · 8 Builder Lessons · 10 Production Rooms \(ROOM-00–09\)/);
  assert.match(path, /Beginner lessons: about 110–140 minutes/);
  assert.match(path, /Builder lessons: about 460–580 minutes/);
  assert.match(path, /Security rooms ROOM-00 through ROOM-09: about 74–93 hours/);
  assert.equal(path.includes('Production rooms ~74–93h'), false);
  assert.equal(home.includes(hoursOnly), true);
  assert.equal(home.includes(label), false);
  assert.match(home, /Security rooms ROOM-00 through ROOM-09: about 74–93 hours/);
  assert.equal(home.includes('Production rooms ~74–93h'), false);
  assert.equal(readFileSync('public/llms.txt', 'utf8').includes(label), true);
  assert.equal(readFileSync('public/llms.txt', 'utf8').includes('Production rooms ~74–93h'), false);
});

test('ROOM-00 labels the Builder skip as a self-claim in SPA and prerender', () => {
  const html = htmlFor('/room/00');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  const lab = readFileSync('public/js/room00Lab.js', 'utf8');
  for (const text of [html, prerender, lab]) {
    assert.match(text, /This is a self-claim\. It is not a placement result\./);
    assert.match(text, /ROOM-00 stays open/);
  }
});

test('lean routes boot with the homepage script set', () => {
  assert.deepEqual(scriptsForRoute('/').map((item) => item.src), LEAN_SCRIPTS);
  for (const route of LEAN_ROUTES) {
    assert.deepEqual(scriptsForRoute(route).map((item) => item.src), LEAN_SCRIPTS, route);
    assert.deepEqual(initialScripts(htmlFor(route)), LEAN_SCRIPTS, route);
    assert.equal(initialScripts(htmlFor(route)).includes('/js/data/playbookData.js'), false, route);
  }
  const home = htmlFor('/');
  const initial = initialScripts(home);
  const initialBytes = initial.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.ok(initialBytes < 120000, `initial homepage JS is ${initialBytes} bytes`);
});

test('capstone page keeps writing stages and adds a verified build requirement', () => {
  const html = htmlFor('/capstone');
  assert.match(html, /Four stages/);
  assert.match(html, /Verified build/);
  assert.match(html, /templates\/capstone/);
  assert.match(html, /memory with compaction/);
  assert.match(html, /MCP tool/);
  assert.match(html, /planner\/worker\/reviewer/);
  assert.match(html, /tracing with cost/);
  assert.match(html, /\/health/);
  assert.match(html, /\/v1\/run/);
  assert.match(html, /not a hard lock/);
  assert.match(html, /Capstone — verified build/);
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  assert.match(capstoneJs, /data-capstone-verified-build/);
  assert.match(capstoneJs, /\/api\/capstone-ci\/verify/);
});

test('capstone CI verification fail-closes without GITHUB_TOKEN and never uses logs', async () => {
  const missing = await verifyCapstone(async () => {
    throw new Error('GitHub should not be called without GITHUB_TOKEN');
  }, {});
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 503);
});

test('capstone CI verification accepts a mocked public successful run', async () => {
  const result = await verifyCapstone(mockCapstoneFetch());
  assert.equal(result.ok, true, result.error);
  assert.equal(result.tests, 12);
});

test('capstone CI verification rejects missing artifact, skip, modified workflow, private repo, stale run, and wrong workflow', async () => {
  const missing = await verifyCapstone(mockCapstoneFetch({ artifacts: [] }));
  assert.equal(missing.status, 422);
  const skippedXml = junitXml(CAPSTONE_CI_GATE.requiredIds).replace(
    '<testcase name="test_cap_12_required_manifest_intact"/>',
    '<testcase name="test_cap_12_required_manifest_intact"><skipped/></testcase>'
  );
  const skipped = await verifyCapstone(mockCapstoneFetch({
    zipBytes: storedZip('eval-results.xml', skippedXml)
  }));
  assert.equal(skipped.status, 422);
  const modified = await verifyCapstone(mockCapstoneFetch({
    workflowText: 'name: fake\njobs:\n  evals:\n    steps:\n      - run: echo 12 passed\n'
  }));
  assert.equal(modified.status, 422);
  const priv = await verifyCapstone(mockCapstoneFetch({ privateRepo: true }));
  assert.equal(priv.status, 422);
  const stale = await verifyCapstone(mockCapstoneFetch({
    updatedAt: '2020-01-01T00:00:00.000Z'
  }));
  assert.equal(stale.status, 422);
  const wrong = await verifyCapstone(mockCapstoneFetch({
    workflowPath: '.github/workflows/other.yml'
  }));
  assert.equal(wrong.status, 422);
});

test('capstone template tests pass locally and the workflow hash is pinned', () => {
  const py = spawnSync('python3', ['-m', 'pytest', '-q', 'templates/capstone/tests/test_capstone.py'], { encoding: 'utf8' });
  assert.notEqual(py.status, 0, 'unchanged capstone starter must fail');
  const digest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', CAPSTONE_CI_GATE.templatePath], { encoding: 'utf8' });
  assert.equal(digest.stdout.trim(), CAPSTONE_CI_GATE.workflowSha256);
  assert.equal(Array.isArray(CAPSTONE_CI_GATE.pinnedFiles) && CAPSTONE_CI_GATE.pinnedFiles.length >= 3, true);
  for (const file of CAPSTONE_CI_GATE.pinnedFiles) {
    const fileDigest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', file.templatePath], { encoding: 'utf8' });
    assert.equal(fileDigest.stdout.trim(), file.sha256, file.path);
  }
  const workflow = readFileSync(CAPSTONE_CI_GATE.templatePath, 'utf8');
  assert.match(workflow, /permissions:\n  contents: read/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /name: eval-results/);
  for (const ref of [...workflow.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1])) {
    assert.match(ref.split('@')[1] || '', /^[0-9a-f]{40}$/);
  }
  const docker = readFileSync('templates/capstone/Dockerfile', 'utf8');
  assert.match(docker, /@sha256:[0-9a-f]{64}/);
});

test('verified capstone receipt is a non-certifying dashboard and portfolio record', () => {
  const records = completionRecordsFromSolves({ 'capstone-ci': true });
  assert.equal(records.capstoneComplete, true);
  assert.equal(records.records[0].title, 'Capstone — verified build');
  assert.match(records.records[0].disclaimer, /not a certification/);
  const profile = readFileSync('functions/_lib/publicProfile.js', 'utf8');
  assert.match(profile, /Capstone — verified build/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /data-completion-records/);
});
