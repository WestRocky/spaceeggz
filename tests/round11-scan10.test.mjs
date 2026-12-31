import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, cpSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { crc32 } from 'node:zlib';
import { createMemoryD1, insertSession, insertUser } from './helpers/d1.mjs';
import { BUILDER_CI_GATES, CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import {
  completionRecordsFromSolves,
  loadCapstoneDetail,
  loadVerifiedSolves
} from '../functions/_lib/completionRecords.js';
import { loadPublicProfile } from '../functions/_lib/publicProfile.js';
import { onRequestGet as completionRecords } from '../functions/api/completion-records.js';
import { fingerprintImplementation } from '../functions/_lib/implFingerprint.js';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';

const REFERENCE_COMMIT = 'd3aa85e90cb3c0dc870fb86c561c876cc21d1fb4';
const HEAD_SHA = 'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
const SIGNED_OUT_NOTE = 'Prerequisite completion not checked (signed out).';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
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

function mockCapstoneFetch() {
  const workflowText = readFileSync('templates/capstone/.github/workflows/capstone-build.yml', 'utf8');
  const zipBytes = storedZip('eval-results.xml', junitXml(CAPSTONE_CI_GATE.requiredIds));
  return async (url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer ghs_readonly');
    const href = String(url);
    if (href.endsWith('/repos/octocat/Capstone')) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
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
      return new Response(JSON.stringify({ artifacts: [{ id: 21, name: 'eval-results', expired: false }] }), { status: 200 });
    }
    if (href.includes('/actions/artifacts/21/zip')) {
      return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
    }
    if (href.includes('/actions/runs/77')) {
      return new Response(JSON.stringify({
        path: '.github/workflows/capstone-build.yml',
        conclusion: 'success',
        updated_at: new Date().toISOString(),
        head_sha: HEAD_SHA
      }), { status: 200 });
    }
    return new Response('nope', { status: 404 });
  };
}

function insertSolve(d1, userId, questionId) {
  d1.sqlite.prepare(
    'INSERT INTO gate_results (user_id, question_id, solved_at) VALUES (?, ?, ?)'
  ).run(userId, questionId, '2026-12-30T00:00:00.000Z');
}

function completeRecommendedExcept(d1, userId, missingCodes) {
  const missing = new Set(missingCodes);
  const rooms = [
    ['BUILDER-08', ['bld08-ci']],
    ['ROOM-00', ['r00-t1-audit', 'r00-t2-digest']],
    ['ROOM-01', ['r01-t1-audit', 'r01-t2-digest']],
    ['ROOM-02', ['r02-t1-audit', 'r02-t2-digest']],
    ['ROOM-03', ['r03-t1-audit', 'r03-t2-digest']],
    ['ROOM-04', ['r04-t1-audit', 'r04-t2-digest']],
    ['ROOM-05', ['r05-t1-audit', 'r05-t2-digest']],
    ['ROOM-06', ['r06-t1-audit', 'r06-t2-digest']],
    ['ROOM-07', ['r07-t1-audit', 'r07-t2-digest']],
    ['ROOM-08', ['r08-t1-audit', 'r08-t2-digest']],
    ['ROOM-09', ['r09-t1-audit', 'r09-t2-digest']]
  ];
  for (const [code, ids] of rooms) {
    if (missing.has(code)) continue;
    for (const id of ids) insertSolve(d1, userId, id);
  }
}

test('BUILDER-04 tight-budget test requires tokens within budget and keeps shortTerm as its own assertion', () => {
  const tests = readFileSync('templates/builder-04-memory/tests/test_memory.py', 'utf8');
  assert.match(tests, /def test_mem_02_compacts_under_budget/);
  assert.match(tests, /assert result\["tokens"\] <= tokenBudget/);
  assert.match(tests, /assert len\(result\["shortTerm"\]\) == 1/);
  assert.doesNotMatch(tests, /tokens"\] <= 8 or/);
  const readme = readFileSync('templates/builder-04-memory/README.md', 'utf8');
  assert.match(readme, /under a tight budget, `tokens` is at most `tokenBudget`/);
  assert.match(readme, /under that same tight budget, `shortTerm` has length 1/);
  assert.doesNotMatch(readme, /either `tokens` is at most the budget or `shortTerm` has length 1/);
  for (const text of [
    htmlFor('/builder/04'),
    readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8')
  ]) {
    assert.match(text, /requires <code>tokens<\/code> at most 8/);
    assert.match(text, /short-term list of length 1/);
    assert.doesNotMatch(text, /accepts either <code>tokens<\/code> at most 8 or a short-term list of length 1/);
  }
});

test('BUILDER-04 workflow and starter stay pinned while the d3aa85e9 reference still fits budget 8', async () => {
  const workflow = readFileSync('templates/builder-04-memory/.github/workflows/builder-04-memory.yml');
  const digest = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', 'templates/builder-04-memory/.github/workflows/builder-04-memory.yml'], { encoding: 'utf8' });
  assert.equal(digest.stdout.trim(), BUILDER_CI_GATES['builder-04'].workflowSha256);
  const starter = readFileSync('templates/builder-04-memory/memory.py', 'utf8');
  const starterHash = spawnSync('python3', ['-c', 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())', 'templates/builder-04-memory/memory.py'], { encoding: 'utf8' });
  assert.equal(starterHash.stdout.trim(), BUILDER_CI_GATES['builder-04'].implementationFiles[0].starterSha256);
  assert.equal(await fingerprintImplementation('memory.py', starter), BUILDER_CI_GATES['builder-04'].implementationFiles[0].starterFingerprint);

  const work = mkdtempSync(join(tmpdir(), 'spaceeggz-builder04-ref-'));
  try {
    cpSync('templates/builder-04-memory', work, { recursive: true });
    const shown = spawnSync('git', ['show', `${REFERENCE_COMMIT}:templates/builder-04-memory/memory.py`], { encoding: 'utf8' });
    assert.equal(shown.status, 0, shown.stderr);
    writeFileSync(join(work, 'memory.py'), shown.stdout);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const ran = spawnSync('python3', ['-m', 'pytest', '-q', 'tests/test_memory.py'], { cwd: work, encoding: 'utf8', env });
    assert.equal(ran.status, 0, `reference failed strengthened tests:\n${ran.stdout}\n${ran.stderr}`);
    const probe = spawnSync('python3', ['-c', `
from memory import run_memory
conversation = [
    {"text": "I live in Denver", "fact": {"key": "city", "value": "Denver"}},
    {"text": "I moved to Boulder", "fact": {"key": "city", "value": "Boulder", "stale": False}},
    {"text": "old city is stale", "fact": {"key": "old_city", "value": "Denver", "stale": True}},
    {"text": "ticket T1 is open", "fact": {"key": "ticket", "value": "open"}},
]
result = run_memory(conversation, {"shortTermLimit": 4, "tokenBudget": 8, "requiredKeys": ["city"]})
print(result["tokens"])
print(len(result["shortTerm"]))
print(result["memory"]["city"])
print(result["memory"]["ticket"])
`], { cwd: work, encoding: 'utf8' });
    assert.equal(probe.status, 0, probe.stderr);
    const [tokens, shortTerm, city, ticket] = probe.stdout.trim().split('\n');
    assert.equal(Number(tokens) <= 8, true);
    assert.equal(shortTerm, '1');
    assert.equal(city, 'Boulder');
    assert.equal(ticket, 'open');
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  assert.equal(workflow.length > 0, true);
});

test('signed-out capstone verification does not invent prerequisite completion', async () => {
  const result = await verifyBuilderCiRun(
    { lessonId: 'capstone', runUrl: 'https://github.com/octocat/Capstone/actions/runs/77' },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/capstone-ci/verify'),
    mockCapstoneFetch()
  );
  assert.equal(result.ok, true, result.error);
  assert.equal(result.prerequisiteCheck, 'signed-out');
  assert.equal(result.prerequisiteNote, SIGNED_OUT_NOTE);
  assert.deepEqual(result.recommendedIncomplete, []);
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  assert.match(capstoneJs, /prerequisiteNote/);
});

test('signed-in capstone verification records recommended rooms missing at verification time', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1, { id: 'user-cap', email: 'cap@example.com' });
  const token = await insertSession(d1, user.id, 'cap-session');
  completeRecommendedExcept(d1, user.id, ['ROOM-05', 'ROOM-07']);
  const request = new Request('https://spaceeggz.com/api/capstone-ci/verify', {
    headers: { Cookie: `spaceeggz_session=${token}` }
  });
  const result = await verifyBuilderCiRun(
    { lessonId: 'capstone', runUrl: 'https://github.com/octocat/Capstone/actions/runs/77' },
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    request,
    mockCapstoneFetch()
  );
  assert.equal(result.ok, true, result.error);
  assert.equal(result.prerequisiteCheck, 'checked');
  assert.deepEqual(result.recommendedIncomplete, ['ROOM-05', 'ROOM-07']);
  assert.equal(
    result.prerequisiteNote,
    'Verified build. Recommended rooms not yet completed at verification: ROOM-05, ROOM-07.'
  );

  insertSolve(d1, user.id, 'r05-t1-audit');
  insertSolve(d1, user.id, 'r05-t2-digest');
  insertSolve(d1, user.id, 'r07-t1-audit');
  insertSolve(d1, user.id, 'r07-t2-digest');

  const solved = await loadVerifiedSolves(d1, user.id);
  const detail = await loadCapstoneDetail(d1, user.id);
  const records = completionRecordsFromSolves(solved, { capstoneDetail: detail });
  const capstone = records.records.find((record) => record.id === 'capstone-verified-build');
  assert.equal(
    capstone.prerequisiteNote,
    'Verified build. Recommended rooms not yet completed at verification: ROOM-05, ROOM-07.'
  );

  const api = await completionRecords({
    request: new Request('https://spaceeggz.com/api/completion-records', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    }),
    env: { DB: d1 }
  });
  const body = await api.json();
  const apiRecord = body.records.find((record) => record.id === 'capstone-verified-build');
  assert.equal(apiRecord.prerequisiteNote, capstone.prerequisiteNote);

  d1.sqlite.prepare(
    `INSERT INTO public_profiles (user_id, handle, display_name, published, allow_index, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(user.id, 'cap-builder', 'Cap Builder', 1, 0, '2026-12-30T00:00:00.000Z');
  const profile = await loadPublicProfile(d1, 'cap-builder');
  const labels = profile.completions.map((item) => item.label).join('\n');
  assert.match(labels, /Capstone — verified build/);
  assert.match(labels, /Recommended rooms not yet completed at verification: ROOM-05, ROOM-07/);
});

test('a room missing only its digest stays incomplete and is not fabricated as done', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1, { id: 'user-partial', email: 'partial@example.com' });
  const token = await insertSession(d1, user.id, 'partial-session');
  completeRecommendedExcept(d1, user.id, []);
  d1.sqlite.prepare('DELETE FROM gate_results WHERE user_id = ? AND question_id = ?').run(user.id, 'r05-t2-digest');
  const result = await verifyBuilderCiRun(
    { lessonId: 'capstone', runUrl: 'https://github.com/octocat/Capstone/actions/runs/77' },
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/capstone-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    }),
    mockCapstoneFetch()
  );
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.recommendedIncomplete, ['ROOM-05']);
});

test('0012_gate_results_detail.sql adds a nullable detail column', () => {
  const sql = readFileSync('migrations/0012_gate_results_detail.sql', 'utf8');
  assert.match(sql, /ALTER TABLE gate_results ADD COLUMN detail TEXT/);
  const d1 = createMemoryD1();
  const cols = d1.sqlite.prepare('PRAGMA table_info(gate_results)').all().map((row) => row.name);
  assert.equal(cols.includes('detail'), true);
});
