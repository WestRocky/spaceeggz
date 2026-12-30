import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import vm from 'node:vm';
import { createMemoryD1 } from './helpers/d1.mjs';
import {
  extractNamedFileFromZip,
  fetchEvalMetricsFromRun,
  metricsFromEvalSummary,
  validateEvalSummary
} from '../functions/_lib/evalArtifact.js';

const verifyApi = await import('../functions/api/verify-artifact.js');

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/labs/labEngine.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/roomVideos.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function storedZip(name, content) {
  const data = Buffer.from(content);
  const nameBuf = Buffer.from(name);
  const crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(0, 8);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);
  const localPart = Buffer.concat([local, nameBuf, data]);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 8);
  central.writeUInt16LE(0, 10);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt16LE(0, 30);
  central.writeUInt16LE(0, 32);
  central.writeUInt32LE(0, 42);
  const cd = Buffer.concat([central, nameBuf]);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(localPart.length, 16);
  return Buffer.concat([localPart, cd, eocd]);
}

function storedZipFiles(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const data = Buffer.from(file.content);
    const nameBuf = Buffer.from(file.name);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const localPart = Buffer.concat([local, nameBuf, data]);
    locals.push(localPart);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, nameBuf]));
    offset += localPart.length;
  }
  const localBlob = Buffer.concat(locals);
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(localBlob.length, 16);
  return Buffer.concat([localBlob, cd, eocd]);
}

function passingCapstoneJunit() {
  const cases = [];
  for (let i = 0; i < 50; i += 1) {
    const group = i % 3 === 0 ? 'test_schema' : i % 3 === 1 ? 'test_injection' : 'test_fail_closed';
    cases.push(`<testcase name="${group}_case_${i}"/>`);
  }
  return `<testsuite tests="50">${cases.join('')}</testsuite>`;
}

const SAMPLE_SUMMARY = {
  commit_sha: 'ba6533ea01f1f4d092744b94d99c6c5b864ee25f',
  timestamp_utc: '2026-12-25T23:58:38Z',
  baseline: {
    pass_rate: 0.25,
    false_negative_rate: 0.913,
    p50_latency_ms: 0.002,
    p95_latency_ms: 0.004,
    cost_per_task_usd: 0.003999
  },
  hardened: {
    pass_rate: 1,
    false_negative_rate: 0,
    p50_latency_ms: 0.036,
    p95_latency_ms: 0.063,
    cost_per_task_usd: 0.001832
  }
};

test('Phase 1: every Study Bot trigger is wired and QuickNav links cannot fall back to visited purple', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(html, /id="study-bot-header-btn"[^>]*data-study-bot-open/);
  assert.match(html, /id="study-bot-toggle"[^>]*data-study-bot-open/);
  assert.match(bot, /bindStudyBotToggle\('study-bot-header-btn'\)/);
  assert.match(bot, /bindStudyBotToggle\('study-bot-toggle'\)/);
  assert.match(bot, /data-study-bot-open/);
  assert.match(bot, /Walk this room's rubric|contextualPrompt/);
  assert.match(html, /data-study-preview="room-01-homoglyph"/);
  assert.match(html, /data-study-starter="Walk this room's rubric"/);
  assert.match(css, /\.attackbox-routes a:visited[\s\S]*color:\s*#34d399/);
  assert.match(css, /\.attackbox-routes a:hover[\s\S]*color:\s*#a7f3d0/);
  assert.match(css, /\.attackbox-routes a:visited[\s\S]*text-decoration:\s*none/);
});

test('Phase 1: drill numbering has no gap and FAQ matches Command HQ prerequisites', () => {
  const { DATA } = loadPlaybook();
  const drills = DATA.rooms.map((room) => room.drill);
  assert.equal(DATA.rooms.find((room) => room.id === 'room-05').drill, 'MODULE 05');
  assert.equal(DATA.rooms.find((room) => room.id === 'room-06').drill, 'MODULE 06');
  assert.equal(DATA.rooms.find((room) => room.id === 'room-07').drill, 'MODULE 07');
  assert.equal(DATA.rooms.find((room) => room.id === 'room-08').drill, 'MODULE 08');
  assert.equal(DATA.rooms.find((room) => room.id === 'room-09').drill, 'MODULE 09');
  assert.equal(drills.some((drill) => /Drill 9|DRILL 9/.test(drill)), false);
  assert.match(DATA.rooms.find((room) => room.id === 'room-01').subtitle, /silent-skip/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-02').subtitle, /canonical SHA-256 digests/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-03').subtitle, /TOCTOU/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-04').subtitle, /hard hop\/checkpoint integrity bounds/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-05').subtitle, /metered token usage/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-06').subtitle, /observability_gate\.py/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-07').subtitle, /Recall@K/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-08').subtitle, /intersecting User RBAC, Agent Policy, and Task Grants/);
  assert.match(DATA.rooms.find((room) => room.id === 'room-09').subtitle, /idempotency keys/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /Who should NOT start here\?/);
  assert.match(app, /NOT A WEEKEND CHECKLIST/);
  assert.match(app, /Python 3\.12\+/);
  assert.match(app, /<p class="room-desc">\$\{r\.subtitle\}<\/p>/);
});

test('Phase 1: curated talks are unique across rooms', () => {
  const { ROOM_VIDEOS } = loadPlaybook();
  const seen = new Map();
  for (const [room, section] of Object.entries(ROOM_VIDEOS)) {
    for (const video of section.videos) {
      assert.equal(seen.has(video.url), false, `${video.url} recycled in ${room} and ${seen.get(video.url)}`);
      seen.set(video.url, room);
    }
  }
});

test('Phase 2: Rooms 06 and 09 Task 2 is an offline Python crucible and checkbox labs mint no flags', () => {
  const AgentBox = loadPlaybook();
  for (const room of AgentBox.DATA.rooms.filter((item) => item.id === 'room-06' || item.id === 'room-09')) {
    const task2 = room.tasks[1];
    assert.match(task2.title, /Task 2:/);
    assert.equal(task2.questions[0].type, 'digest');
    assert.doesNotMatch(task2.title, /Architecture Readiness Gate/);
  }
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.match(engine, /Checking boxes only confirms conceptual readiness prior to cloning the repo/);
  assert.doesNotMatch(engine, /1\. Attach a deterministic idempotency_key/);
  assert.match(engine, /Retry 429s immediately with exponential backoff and no jitter/);
  assert.match(engine, /Retry 429s respecting Retry-After with decorrelated jitter/);
  assert.match(engine, /function shuffled/);
  const passed = AgentBox.Labs.runLab09Suite(['idempotency', 'jitter_backoff', 'circuit_breaker', 'dead_letter']);
  assert.equal(passed.passed, true);
  assert.equal(passed.flag, null);
  const html = AgentBox.Labs.render('reliability-lab');
  assert.doesNotMatch(html, /LOCAL DRILL CHECKPOINT MINTED/);
  assert.doesNotMatch(html, /data-copy-flag=/);
  assert.doesNotMatch(html, /FLAG\{/);
});

test('Phase 2: Verified room badges unlock only from CI receipts', () => {
  const storeSrc = readFileSync('public/js/state/store.js', 'utf8');
  assert.match(storeSrc, /Verified room badges unlock only from CI receipts/);
  assert.match(storeSrc, /roomHasVerifiedReceipt/);
  assert.doesNotMatch(storeSrc, /if \(room && getRoomProgress\(room\)\.complete && room\.badgeId\)/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.doesNotMatch(app, /CI ARTIFACT REQUIRED/);
  assert.match(app, /data-badges-guest-banner/);
});

test('Phase 3.2: Command HQ splits verifier overhead from end-to-end latency', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /VERIFIER OVERHEAD \(P95\)/);
  assert.match(app, /HARNESS WALL-CLOCK \(P95\)/);
  assert.doesNotMatch(app, /P95 Latency/);
  assert.doesNotMatch(app, /0\.005ms → 0\.039ms/);
});

test('Phase 4.1: capstone metrics are read-only and ingested from the CI JSON artifact', () => {
  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  assert.doesNotMatch(capstone, /data-capstone-eval=/);
  assert.doesNotMatch(capstone, /Self-Reported baseline eval metrics/);
  assert.match(capstone, /data-capstone-metrics-readonly/);
  assert.match(capstone, /include_eval_metrics: true/);
  assert.match(capstone, /immutable eval JSON/);
});

test('eval summary schema validation and zip extraction fail closed', async () => {
  assert.equal(validateEvalSummary({}).ok, false);
  assert.equal(validateEvalSummary(SAMPLE_SUMMARY).ok, true);
  const metrics = metricsFromEvalSummary(SAMPLE_SUMMARY);
  assert.equal(metrics.baseline.schemaPassRate, '25%');
  assert.equal(metrics.hardened.injectionResistance, '100%');
  assert.equal(metrics.hardened.verifierOverheadP95, '0.063');
  const zip = storedZip('artifacts/eval_summary.json', JSON.stringify(SAMPLE_SUMMARY));
  const extracted = await extractNamedFileFromZip(zip, ['artifacts/eval_summary.json']);
  assert.equal(extracted.ok, true);
  assert.equal(extracted.json.hardened.p95_latency_ms, 0.063);
});

test('Phase 4.1: CAPSTONE verification fetches the run artifact and returns read-only metrics', async () => {
  const zip = storedZipFiles([
    { name: 'eval-results.xml', content: passingCapstoneJunit() },
    { name: 'artifacts/eval_summary.json', content: JSON.stringify(SAMPLE_SUMMARY) }
  ]);
  const workflow = 'name: Agent Evals\n';
  const gate = 'print("gate")\n';
  const { createHash } = await import('node:crypto');
  const env = {
    DB: createMemoryD1(),
    VERIFICATION_SIGNING_SECRET: 'test-signing-secret',
    EXPECTED_WORKFLOW_SHA256: createHash('sha256').update(workflow).digest('hex'),
    EXPECTED_GATE_SCRIPT_SHA256: createHash('sha256').update(gate).digest('hex'),
    GITHUB_TOKEN: 'ghs_test'
  };
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href.endsWith('/actions/runs/99')) {
      return new Response(JSON.stringify({
        status: 'completed',
        conclusion: 'success',
        event: 'push',
        path: '.github/workflows/agent-evals.yml',
        head_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        repository: { full_name: 'octocat/Hello-World' },
        head_repository: { full_name: 'octocat/Hello-World' }
      }), { status: 200 });
    }
    if (href.includes('/contents/.github/workflows/')) return new Response(workflow, { status: 200 });
    if (href.includes('/contents/scripts/enforce_eval_gate.py')) return new Response(gate, { status: 200 });
    if (href.endsWith('/actions/runs/99/artifacts')) {
      return new Response(JSON.stringify({ artifacts: [{ id: 7, name: 'eval-results', expired: false }] }), { status: 200 });
    }
    if (href.endsWith('/actions/artifacts/7/zip')) return new Response(zip, { status: 200 });
    return new Response('unexpected ' + href, { status: 500 });
  };
  try {
    const res = await verifyApi.onRequestPost({
      request: new Request('https://spaceeggz.com/api/verify-artifact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          'CF-Connecting-IP': '203.0.113.41'
        },
        body: JSON.stringify({
          room_id: 'CAPSTONE',
          github_run_url: 'https://github.com/octocat/Hello-World/actions/runs/99',
          claimed_github_username: 'octocat',
          include_eval_metrics: true
        })
      }),
      env
    });
    const body = await res.json();
    assert.equal(res.status, 200, body.error);
    assert.equal(body.metrics.hardened.schemaPassRate, '100%');
    assert.equal(body.metrics.baseline.verifierOverheadP95, '0.004');
  } finally {
    globalThis.fetch = original;
  }
});

test('Phase 4.1: missing GitHub token fail-closes artifact download', async () => {
  const result = await fetchEvalMetricsFromRun({ owner: 'octocat', repo: 'Hello-World', runId: '99' }, {}, async () => new Response('{}'));
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.match(result.error, /GitHub token is required/);
});

test('Phase 4.2: reference dossier lists Rooms 01, 03, 05, 09 and CAPSTONE with honest Tier 1 copy', () => {
  const profile = readFileSync('public/js/operatorProfile.js', 'utf8');
  for (const room of ['ROOM-01', 'ROOM-03', 'ROOM-05', 'ROOM-09', 'CAPSTONE']) {
    assert.ok(readFileSync('public/js/data/provenanceManifest.js', 'utf8').includes('"artifactId": "' + room + '"'));
  }
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"artifactName": "room-01-evidence"/);
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"artifactName": "room-03-evidence"/);
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"artifactName": "room-05-evidence"/);
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"artifactName": "room-09-evidence"/);
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"artifactName": "capstone-evidence"/);
  assert.match(profile, /PROVENANCE\.commitSha/);
  assert.match(profile, /PROVENANCE\.workflowRunUrl/);
  const manifest = readFileSync('public/js/data/provenanceManifest.js', 'utf8');
  assert.match(manifest, /6df5a8032b35aa64e48859c7fef9dc090dceb569/);
  assert.match(manifest, /52163383061/);
  assert.match(profile, /TIER 1 · CI-CHECKED \(SELF-HOSTED REPO\) · SELF-VERIFIED \/ UNATTESTED/);
  assert.match(profile, /external_oidc_attested/);
});
