import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { createMemoryD1, insertSession, insertUser } from './helpers/d1.mjs';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';
import { BUILDER_CI_GATES, CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import {
  CHANGED_FILES_LEGACY,
  CHANGED_FILES_UNRECORDED,
  completionRecordsFromSolves,
  loadGateDetails,
  loadVerifiedSolves
} from '../functions/_lib/completionRecords.js';
import { loadPublicProfile } from '../functions/_lib/publicProfile.js';
import { onRequestGet as completionRecords } from '../functions/api/completion-records.js';

const HEAD_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const EXAMPLE_LABEL = "Example: the site's own capstone proof run, not a learner.";
const FULL_SHA = '70443c7462b696bffba69800e603007c974d6547';

function htmlFor(route) {
  return readFileSync(route === '/' ? 'public/index.html' : `public${route}/index.html`, 'utf8');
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

function junitXml(names) {
  return `<?xml version="1.0"?><testsuites><testsuite tests="${names.length}">${names.map((name) => `<testcase name="${name}"/>`).join('')}</testsuite></testsuites>`;
}

function githubContents(text) {
  return {
    encoding: 'base64',
    content: Buffer.from(text, 'utf8').toString('base64')
  };
}

function mockGateFetch(gate, files, { failPath = '', treeError = 0 } = {}) {
  const zipBytes = storedZip('eval-results.xml', junitXml(gate.requiredIds));
  return async (url) => {
    const href = String(url);
    if (href.endsWith(`/repos/octocat/${gate.lessonId}`)) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
    }
    const tree = templateTreeResponse(gate, href, treeError ? { treeError } : {});
    if (tree) return tree;
    if (href.includes(`/contents/${gate.workflow}`)) {
      return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
    }
    if (failPath && href.includes(`/contents/${failPath}`)) {
      return new Response('unavailable', { status: 502 });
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
    if (href.includes('/actions/runs/19/artifacts')) {
      return new Response(JSON.stringify({ artifacts: [{ id: 19, name: 'eval-results', expired: false }] }), { status: 200 });
    }
    if (href.includes('/actions/artifacts/19/zip')) {
      return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
    }
    if (href.includes('/actions/runs/19')) {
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

function builder03Starter() {
  return { 'agent.py': readFileSync('templates/builder-03-evals/agent.py', 'utf8') };
}

function builder03Changed() {
  return { 'agent.py': readFileSync('tests/helpers/impl-alternatives/builder-03/agent.py', 'utf8') };
}

function capstoneChanged() {
  return {
    'agent.py': readFileSync('tests/helpers/impl-alternatives/capstone/agent.py', 'utf8'),
    'memory.py': readFileSync('tests/helpers/impl-alternatives/capstone/memory.py', 'utf8'),
    'mcp_server.py': readFileSync('tests/helpers/impl-alternatives/capstone/mcp_server.py', 'utf8'),
    'triad.py': readFileSync('tests/helpers/impl-alternatives/capstone/triad.py', 'utf8'),
    'tracing.py': readFileSync('tests/helpers/impl-alternatives/capstone/tracing.py', 'utf8'),
    'server.py': readFileSync('tests/helpers/impl-alternatives/capstone/server.py', 'utf8')
  };
}

async function signedIn(detailColumn = true) {
  const d1 = createMemoryD1({ detailColumn });
  const user = await insertUser(d1, { id: `user-${detailColumn ? 'd' : 'n'}`, email: `${detailColumn ? 'd' : 'n'}@example.com` });
  const token = await insertSession(d1, user.id, `tok-${detailColumn ? 'd' : 'n'}`);
  return { d1, user, token };
}

function verify(gate, files, env, request, options) {
  return verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/19` },
    env,
    request,
    mockGateFetch(gate, files, options)
  );
}

test('portfolio example record uses only the published capstone proof values', () => {
  const html = htmlFor('/portfolio');
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  for (const text of [html, pages]) {
    assert.match(text, new RegExp(EXAMPLE_LABEL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(text, /52856726955/);
    assert.match(text, new RegExp(FULL_SHA));
    assert.match(text, /12\/12 tests passed/);
    assert.match(text, /Lesson<\/dt><dd>Capstone/);
    assert.match(text, /Verified build, not a certification\./);
    assert.match(text, /\/img\/capstone-proof\/github-run\.webp/);
    assert.match(text, /\/img\/capstone-proof\/github-tests\.webp/);
    assert.match(text, /\/img\/capstone-proof\/spaceeggz-verified\.webp/);
    assert.doesNotMatch(text, /https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs\/\d+/);
    assert.doesNotMatch(text, /spaceeggz-capstone-proof/);
  }
  const home = htmlFor('/');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(home, /View example portfolio/);
  assert.match(home, /href="\/portfolio"[^>]*>View example completion record/);
  assert.match(app, /View example portfolio/);
  assert.match(app, /href="\/portfolio"/);
  assert.match(app, /View example completion record/);
});

test('FAQ and About carry the hiring-manager copy without changing Builder unpublished wording', () => {
  const faq = htmlFor('/faq');
  const about = htmlFor('/about');
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  for (const text of [faq, pages]) {
    assert.match(text, /not hiring evidence/);
    assert.match(text, /A public repo with a verified run is inspectable work\. It is not a certification and not a job placement\./);
  }
  for (const text of [about, pages]) {
    assert.match(text, /Beginner and BUILDER-01 and BUILDER-02 run in the browser\./);
    assert.match(text, /Foundations is a local walkthrough\./);
    assert.match(text, /BUILDER-03 through BUILDER-08 run in your own public repo with CI\./);
    assert.match(text, /Security rooms that attack those Builder pieces, then the capstone\./);
    assert.doesNotMatch(text, /Foundations and Builder in your own public repo with CI\./);
  }
  const builder03 = htmlFor('/builder/03');
  assert.match(builder03, /No public example run is published yet/);
});

test('unchanged starter implementation is still rejected and records no changed-file list', async () => {
  const gate = BUILDER_CI_GATES['builder-03'];
  const result = await verify(
    gate,
    builder03Starter(),
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify')
  );
  assert.equal(result.ok, false);
  assert.equal(result.status, 422);
  assert.match(result.error, /still the shipped starter/);
  assert.equal(result.changedFiles, undefined);
});

test('one changed Builder implementation file is recorded from head_sha hashes', async () => {
  const { d1, user, token } = await signedIn(true);
  const gate = BUILDER_CI_GATES['builder-03'];
  const result = await verify(
    gate,
    builder03Changed(),
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/builder-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    })
  );
  assert.equal(result.ok, true, result.error);
  assert.equal(result.changedFilesRecorded, true);
  assert.deepEqual(result.changedFiles, ['agent.py']);
  assert.equal(result.changedFilesNote, 'Files changed from the starter: agent.py');
  const loaded = await loadGateDetails(d1, user.id);
  const detail = JSON.parse(loaded.details['bld03-ci']);
  assert.equal(detail.changedFilesRecorded, true);
  assert.deepEqual(detail.changedFiles, ['agent.py']);
});

test('multiple changed capstone implementation files are recorded and shown on the record', async () => {
  const { d1, user, token } = await signedIn(true);
  const result = await verify(
    CAPSTONE_CI_GATE,
    capstoneChanged(),
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/capstone-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    })
  );
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.changedFiles, [
    'agent.py',
    'memory.py',
    'mcp_server.py',
    'triad.py',
    'tracing.py',
    'server.py'
  ]);
  const solved = await loadVerifiedSolves(d1, user.id);
  const loaded = await loadGateDetails(d1, user.id);
  const records = completionRecordsFromSolves(solved, {
    capstoneDetail: loaded.details['capstone-ci'],
    gateDetails: loaded.details,
    detailColumnPresent: loaded.columnPresent
  });
  const capstone = records.records.find((record) => record.id === 'capstone-verified-build');
  assert.match(capstone.changedFilesNote, /Files changed from the starter: agent\.py, memory\.py, mcp_server\.py, triad\.py, tracing\.py, server\.py/);

  d1.sqlite.prepare(
    `INSERT INTO public_profiles (user_id, handle, display_name, published, allow_index, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(user.id, 'round19-cap', 'Round Nineteen', 1, 0, '2026-12-31T00:00:00.000Z');
  const profile = await loadPublicProfile(d1, 'round19-cap');
  const labels = profile.completions.map((item) => item.label).join('\n');
  assert.match(labels, /Files changed from the starter: agent\.py, memory\.py, mcp_server\.py, triad\.py, tracing\.py, server\.py/);

  const api = await completionRecords({
    request: new Request('https://spaceeggz.com/api/completion-records', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    }),
    env: { DB: d1 }
  });
  const body = await api.json();
  const apiRecord = body.records.find((record) => record.id === 'capstone-verified-build');
  assert.equal(apiRecord.changedFilesNote, capstone.changedFilesNote);
});

test('implementation fetch failure fail-closes and does not invent changed files', async () => {
  const { d1, user, token } = await signedIn(true);
  const gate = BUILDER_CI_GATES['builder-03'];
  const result = await verify(
    gate,
    builder03Changed(),
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/builder-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    }),
    { failPath: 'agent.py' }
  );
  assert.equal(result.ok, false);
  assert.equal(result.changedFiles, undefined);
  const row = d1.sqlite.prepare(
    'SELECT question_id FROM gate_results WHERE user_id = ? AND question_id = ?'
  ).get(user.id, 'bld03-ci');
  assert.equal(row, undefined);

  const treeFail = await verify(
    gate,
    builder03Changed(),
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/builder-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    }),
    { treeError: 502 }
  );
  assert.equal(treeFail.ok, false);
});

test('missing gate_results.detail column stays schema-tolerant and fail-closed on display', async () => {
  const { d1, user, token } = await signedIn(false);
  const result = await verify(
    BUILDER_CI_GATES['builder-03'],
    builder03Changed(),
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/builder-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    })
  );
  assert.equal(result.ok, true, result.error);
  const recorded = d1.sqlite.prepare(
    'SELECT question_id FROM gate_results WHERE user_id = ? AND question_id = ?'
  ).get(user.id, 'bld03-ci');
  assert.equal(recorded.question_id, 'bld03-ci');
  const loaded = await loadGateDetails(d1, user.id);
  assert.equal(loaded.columnPresent, false);
  d1.sqlite.prepare(
    'INSERT INTO gate_results (user_id, question_id, solved_at) VALUES (?, ?, ?)'
  ).run(user.id, 'capstone-ci', '2026-12-31T00:00:00.000Z');
  const solved = await loadVerifiedSolves(d1, user.id);
  const records = completionRecordsFromSolves(solved, {
    gateDetails: loaded.details,
    detailColumnPresent: loaded.columnPresent
  });
  const capstone = records.records.find((record) => record.id === 'capstone-verified-build');
  assert.equal(capstone.changedFilesNote, CHANGED_FILES_UNRECORDED);
});

test('records verified before the changed-files field existed stay fail-closed', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1, { id: 'user-legacy', email: 'legacy@example.com' });
  d1.sqlite.prepare(
    'INSERT INTO gate_results (user_id, question_id, solved_at) VALUES (?, ?, ?)'
  ).run(user.id, 'capstone-ci', '2026-12-30T00:00:00.000Z');
  const solved = await loadVerifiedSolves(d1, user.id);
  const loaded = await loadGateDetails(d1, user.id);
  const records = completionRecordsFromSolves(solved, {
    capstoneDetail: loaded.details['capstone-ci'],
    gateDetails: loaded.details,
    detailColumnPresent: true
  });
  const capstone = records.records.find((record) => record.id === 'capstone-verified-build');
  assert.equal(capstone.changedFilesNote, CHANGED_FILES_LEGACY);
});
