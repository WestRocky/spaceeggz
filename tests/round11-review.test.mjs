import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { createMemoryD1, insertSession, insertUser } from './helpers/d1.mjs';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';
import { BUILDER_CI_GATES, CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { onRequestGet as completionRecords } from '../functions/api/completion-records.js';
import { loadPublicProfile } from '../functions/_lib/publicProfile.js';

const HEAD_SHA = 'ffffffffffffffffffffffffffffffffffffffff';
const TAMPER_MESSAGE = 'Template test files were modified. Restore them from the template.';
const UNCHECKED_NOTE = 'Prerequisite completion not checked.';

const GATES = [
  BUILDER_CI_GATES['builder-03'],
  BUILDER_CI_GATES['builder-04'],
  BUILDER_CI_GATES['builder-05'],
  BUILDER_CI_GATES['builder-06'],
  BUILDER_CI_GATES['builder-07'],
  BUILDER_CI_GATES['builder-08'],
  CAPSTONE_CI_GATE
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

function mockGateFetch(gate, { tamperPath = '', tamperText = '' } = {}) {
  const zipBytes = storedZip('eval-results.xml', junitXml(gate.requiredIds));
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
    if (tamperPath && href.includes(`/contents/${tamperPath}`)) {
      return new Response(JSON.stringify(githubContents(tamperText)), { status: 200 });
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

async function verifyGate(gate, fetchImpl, env = { GITHUB_TOKEN: 'ghs_readonly' }, request = new Request('https://spaceeggz.com/api/builder-ci/verify')) {
  return verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/42` },
    env,
    request,
    fetchImpl
  );
}

function tamperedTestText(gate) {
  const testFile = gate.pinnedFiles.find((file) => file.path.startsWith('tests/'));
  const original = readFileSync(testFile.templatePath, 'utf8');
  if (original.includes('assert ')) {
    return { path: testFile.path, text: original.replace('assert ', 'assert True or ') };
  }
  return { path: testFile.path, text: `${original}\n// tampered assertion\n` };
}

async function signedInFixture({ detailColumn }) {
  const d1 = createMemoryD1({ detailColumn });
  const user = await insertUser(d1, { id: `user-${detailColumn ? 'detail' : 'nodetail'}`, email: `${detailColumn ? 'detail' : 'nodetail'}@example.com` });
  const token = await insertSession(d1, user.id, `token-${detailColumn ? 'detail' : 'nodetail'}`);
  d1.sqlite.prepare(
    'INSERT INTO gate_results (user_id, question_id, solved_at) VALUES (?, ?, ?)'
  ).run(user.id, 'capstone-ci', '2026-12-30T00:00:00.000Z');
  d1.sqlite.prepare(
    `INSERT INTO public_profiles (user_id, handle, display_name, published, allow_index, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(user.id, detailColumn ? 'detail-user' : 'nodetail-user', 'Schema User', 1, 0, '2026-12-30T00:00:00.000Z');
  return { d1, user, token };
}

for (const detailColumn of [false, true]) {
  test(`signed-in BUILDER-04 and capstone verification work ${detailColumn ? 'with' : 'without'} gate_results.detail`, async () => {
    const { d1, token } = await signedInFixture({ detailColumn });
    const request = new Request('https://spaceeggz.com/api/builder-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    });
    const builder = await verifyGate(
      BUILDER_CI_GATES['builder-04'],
      mockGateFetch(BUILDER_CI_GATES['builder-04']),
      { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
      request
    );
    assert.equal(builder.ok, true, builder.error);
    const capstone = await verifyGate(
      CAPSTONE_CI_GATE,
      mockGateFetch(CAPSTONE_CI_GATE),
      { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
      request
    );
    assert.equal(capstone.ok, true, capstone.error);
    const recorded = d1.sqlite.prepare(
      'SELECT question_id FROM gate_results WHERE user_id = ? AND question_id = ?'
    ).get(`user-${detailColumn ? 'detail' : 'nodetail'}`, 'bld04-ci');
    assert.equal(recorded.question_id, 'bld04-ci');
  });

  test(`completion-records and public profile load ${detailColumn ? 'with' : 'without'} gate_results.detail`, async () => {
    const { d1, token } = await signedInFixture({ detailColumn });
    const api = await completionRecords({
      request: new Request('https://spaceeggz.com/api/completion-records', {
        headers: { Cookie: `spaceeggz_session=${token}` }
      }),
      env: { DB: d1 }
    });
    assert.equal(api.status, 200);
    const body = await api.json();
    assert.equal(body.capstoneComplete, true);
    const profile = await loadPublicProfile(d1, detailColumn ? 'detail-user' : 'nodetail-user');
    assert.equal(profile.handle, detailColumn ? 'detail-user' : 'nodetail-user');
    assert.equal(profile.completions.some((item) => item.id === 'capstone-verified-build'), true);
  });
}

test('signed-in capstone verification fail-closes the prerequisite note when completion lookup errors', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1, { id: 'user-lookup', email: 'lookup@example.com' });
  const token = await insertSession(d1, user.id, 'lookup-token');
  const original = d1.prepare.bind(d1);
  d1.prepare = (sql) => {
    if (String(sql).includes('SELECT question_id FROM gate_results')) {
      return {
        bind() { return this; },
        async all() { throw new Error('completion lookup failed'); },
        async first() { throw new Error('completion lookup failed'); },
        async run() { throw new Error('completion lookup failed'); }
      };
    }
    return original(sql);
  };
  const result = await verifyGate(
    CAPSTONE_CI_GATE,
    mockGateFetch(CAPSTONE_CI_GATE),
    { GITHUB_TOKEN: 'ghs_readonly', DB: d1 },
    new Request('https://spaceeggz.com/api/capstone-ci/verify', {
      headers: { Cookie: `spaceeggz_session=${token}` }
    })
  );
  assert.equal(result.ok, true, result.error);
  assert.equal(result.verified, true);
  assert.equal(result.prerequisiteCheck, 'unchecked');
  assert.equal(result.prerequisiteNote, UNCHECKED_NOTE);
  assert.deepEqual(result.recommendedIncomplete, []);
  assert.equal(result.prerequisiteNote.includes('not checked'), true);
  assert.equal(/recommended rooms not yet completed/i.test(result.prerequisiteNote), false);
});

test('unmodified template tests pass mocked verification for every Builder and capstone gate', async () => {
  for (const gate of GATES) {
    const result = await verifyGate(gate, mockGateFetch(gate));
    assert.equal(result.ok, true, `${gate.lessonId}: ${result.error}`);
  }
});

test('an edited template assertion is rejected for every Builder and capstone gate', async () => {
  for (const gate of GATES) {
    const tamper = tamperedTestText(gate);
    const result = await verifyGate(gate, mockGateFetch(gate, { tamperPath: tamper.path, tamperText: tamper.text }));
    assert.equal(result.status, 422, gate.lessonId);
    assert.equal(result.error, TAMPER_MESSAGE, gate.lessonId);
  }
});

test('a missing template test file fails closed with the restore message', async () => {
  const gate = BUILDER_CI_GATES['builder-04'];
  const result = await verifyGate(gate, async (url) => {
    const href = String(url);
    if (href.includes('/contents/tests/test_memory.py')) {
      return new Response('missing', { status: 404 });
    }
    return mockGateFetch(gate)(url);
  });
  assert.equal(result.status, 422);
  assert.equal(result.error, TAMPER_MESSAGE);
});

function blob(path, mode = '100644', type = 'blob') {
  return { path, mode, type, sha: 'cccccccccccccccccccccccccccccccccccccccc' };
}

function mockGateFetchWithTree(gate, extra) {
  const base = mockGateFetch(gate);
  return async (url) => {
    const href = String(url);
    const tree = templateTreeResponse(gate, href, extra);
    if (tree) return tree;
    return base(url);
  };
}

test('clean template layouts and docs/notes.md pass tree allowlist checks', async () => {
  for (const gate of GATES) {
    const clean = await verifyGate(gate, mockGateFetch(gate));
    assert.equal(clean.ok, true, `${gate.lessonId} clean: ${clean.error}`);
    const docs = await verifyGate(gate, mockGateFetchWithTree(gate, { extraEntries: [blob('docs/notes.md')] }));
    assert.equal(docs.ok, true, `${gate.lessonId} docs: ${docs.error}`);
  }
});

test('added hook files, helper configs, links, and tree failures are rejected for every template', async () => {
  const cases = [
    { name: 'root conftest', extra: { extraEntries: [blob('conftest.py')] } },
    { name: 'tests conftest', extra: { extraEntries: [blob('tests/conftest.py')] } },
    { name: 'pytest.ini', extra: { extraEntries: [blob('pytest.ini')] } },
    { name: 'pyproject.toml', extra: { extraEntries: [blob('pyproject.toml')] } },
    { name: 'sitecustomize', extra: { extraEntries: [blob('sitecustomize.py')] } },
    { name: 'pth', extra: { extraEntries: [blob('evil.pth')] } },
    { name: 'symlink', extra: { extraEntries: [blob('linked.py', '120000')] } },
    { name: 'submodule', extra: { extraEntries: [blob('vendor', '160000', 'commit')] } },
    { name: 'truncated', extra: { treeBody: { truncated: true, tree: [] } } },
    { name: 'tree error', extra: { treeError: 500 } }
  ];
  for (const gate of GATES) {
    for (const item of cases) {
      const result = await verifyGate(gate, mockGateFetchWithTree(gate, item.extra));
      assert.equal(result.status, 422, `${gate.lessonId} ${item.name}`);
    }
    if ((gate.layoutFiles || []).includes('package.json') || gate.lessonId === 'builder-05' || gate.lessonId === 'builder-08' || gate.lessonId === 'builder-04') {
      const extraPkg = await verifyGate(gate, mockGateFetchWithTree(gate, { extraEntries: [blob('tools/package.json')] }));
      assert.equal(extraPkg.status, 422, `${gate.lessonId} extra package.json`);
    } else {
      const extraPkg = await verifyGate(gate, mockGateFetchWithTree(gate, { extraEntries: [blob('package.json')] }));
      assert.equal(extraPkg.status, 422, `${gate.lessonId} extra package.json`);
    }
  }
});

test('starter READMEs say the template test files must stay unmodified', () => {
  for (const file of [
    'templates/builder-04-memory/README.md',
    'templates/builder-05-mcp-server/README.md',
    'templates/builder-06-orchestration/README.md',
    'templates/builder-07-tracing/README.md',
    'templates/builder-08-deploy/README.md',
    'templates/capstone/README.md'
  ]) {
    const text = readFileSync(file, 'utf8');
    assert.match(text, /Run the tests locally\. They are the spec\. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified\./);
    assert.match(text, /Do not add extra Python or JavaScript helper modules/);
  }
  assert.match(
    readFileSync('templates/builder-03-evals/README.md', 'utf8'),
    /Keep the test files, `required_tests.json`, and tamper-check scripts unmodified\./
  );
  assert.match(readFileSync('public/capstone/index.html', 'utf8'), /verified build, not a certification/);
  assert.match(readFileSync('public/js/capstone.js', 'utf8'), /determined learner could still tamper/);
});
