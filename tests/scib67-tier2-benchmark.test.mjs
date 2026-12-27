import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const REQUIRED = [
  'model_id',
  'provider',
  'run_timestamp_utc',
  'sample_size',
  'p50_latency_ms',
  'p95_latency_ms',
  'p99_latency_ms',
  'rate_limit_retries',
  'success_rate_pct',
  'cost_per_1k_success_usd'
];

const COSIGN_COMMAND = [
  'cosign verify-blob \\',
  '  --bundle provenance_manifest.sigstore.json \\',
  '  --certificate-identity "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main" \\',
  '  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \\',
  '  provenance_manifest.json'
].join('\n');

const FORBIDDEN = [/\bXP\b/, /\bCivilian\b/, /\bCadet\b/, /\bAstronaut\b/, /Payload Commander/, /Mission Commander/, /\b1d\b/, /QuickNav Operator/];

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function visibleText(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');
}

function loadProfile() {
  const sandbox = {
    window: {
      AgentBox: {
        DATA: { rooms: [] },
        Store: {
          getState: () => ({ xp: 320, streakDays: 4, verifiedArtifacts: {}, unlockedBadges: {} }),
          getRankInfo: () => ({ current: { name: 'Cadet', badge: '' } })
        },
        Auth: { getUser: () => null }
      }
    }
  };
  vm.createContext(sandbox);
  for (const f of ['public/js/data/provenanceManifest.js', 'public/js/copyGuard.js', 'public/js/data/complianceMappings.js', 'public/js/capstoneHelpers.js', 'public/js/operatorProfile.js']) {
    vm.runInContext(readFileSync(f, 'utf8'), sandbox);
  }
  return sandbox.window.AgentBox.OperatorProfile;
}

function decodeEntities(text) {
  return text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function cosignCommandFrom(html) {
  const m = html.match(/<pre class="cosign-verify-command"[^>]*><code>([\s\S]*?)<\/code><\/pre>/);
  return m ? decodeEntities(m[1]) : null;
}

function attestedProfile() {
  return {
    operatorName: 'West7LOL',
    githubHandle: 'WestRocky',
    verifiedRooms: 0,
    totalRooms: 10,
    artifacts: [],
    capstone: {},
    evals: {},
    tier2Attestations: [{
      verification_status: 'external_oidc_attested',
      candidate_repo: 'WestRocky/agentbox-capstone-template',
      candidate_commit_sha: '39f456e6c614fb4a2287f0a61c864392b0a4064c',
      bundle_sha256: 'abc123'
    }],
    contact: { github: 'https://github.com/WestRocky' }
  };
}

test('live benchmark schema is Draft 2020-12 LiveModelBenchmark with the nine required fields', () => {
  const schema = readJson('artifacts/live_benchmark.schema.json');
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.title, 'LiveModelBenchmark');
  assert.equal(schema.type, 'object');
  assert.deepEqual([...schema.required].sort(), [...REQUIRED].sort());
  assert.equal(schema.properties.sample_size.minimum, 100);
  assert.equal(schema.properties.sample_size.type, 'integer');
});

test('published live benchmark reports satisfy the schema and carry the real n=100 run', () => {
  const schema = readJson('artifacts/live_benchmark.schema.json');
  const a = readFileSync('artifacts/live_benchmark.json', 'utf8');
  const b = readFileSync('public/data/live_benchmark.json', 'utf8');
  assert.equal(a, b, 'artifacts and public copies are identical');
  for (const text of [a, b]) {
    const data = JSON.parse(text);
    for (const key of REQUIRED) assert.ok(key in data, `missing ${key}`);
    for (const key of Object.keys(data)) assert.ok(key in schema.properties, `unexpected ${key}`);
    assert.equal(typeof data.model_id, 'string');
    assert.equal(typeof data.provider, 'string');
    assert.ok(!Number.isNaN(Date.parse(data.run_timestamp_utc)));
    assert.ok(Number.isInteger(data.sample_size) && data.sample_size >= schema.properties.sample_size.minimum);
    for (const key of ['p50_latency_ms', 'p95_latency_ms', 'cost_per_1k_success_usd']) {
      assert.equal(typeof data[key], 'number');
      assert.ok(data[key] >= 0);
    }
    assert.ok(Number.isInteger(data.rate_limit_retries) && data.rate_limit_retries >= 0);
    assert.ok(data.success_rate_pct >= 0 && data.success_rate_pct <= 100);
    assert.ok(data.p95_latency_ms >= data.p50_latency_ms);
  }
  const data = JSON.parse(a);
  assert.equal(data.provider, 'Cloudflare Workers AI');
  assert.equal(data.model_id, '@cf/meta/llama-3.1-8b-instruct-fast');
  assert.equal(data.sample_size, 100);
  assert.equal(data.p50_latency_ms, 242);
  assert.equal(data.p95_latency_ms, 500);
  assert.equal(data.rate_limit_retries, 0);
  assert.equal(data.success_rate_pct, 100);
  assert.equal(data.cost_per_1k_success_usd, 0.0056);
});

test('scripts/run_live_benchmark.py passes its deterministic Python unit tests', () => {
  const result = spawnSync('python3', ['tests/test_run_live_benchmark.py'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /OK/);
});

test('Reference Dossier shows the exact cosign verify-blob command and the LiveBenchmarkCard', () => {
  const profile = loadProfile();
  const html = profile.render(profile.referenceDossier());
  assert.doesNotMatch(html, /data-dossier-share="reference"/);
  assert.equal(cosignCommandFrom(html), COSIGN_COMMAND);
  assert.match(html, /class="panel live-benchmark-card"/);
  assert.match(html, /<h3>Live-Model Cost &amp; Latency Benchmark<\/h3>/);
  assert.match(html, /Cloudflare Workers AI · @cf\/meta\/llama-3\.1-8b-instruct-fast · n=100/);
  for (const col of ['Suite', 'Latency \\(P50 \\/ P95 \\/ P99\\)', 'Avg Tokens \\(In \\/ Out\\)', 'Schema Pass', 'Adversarial Block', 'Cost \\/ 1K Runs']) {
    assert.match(html, new RegExp(`<th>${col}<\/th>`));
  }
  const card = html.match(/<section class="panel live-benchmark-card"[\s\S]*?<\/section>/)[0];
  assert.match(card, /242\.0 \/ 500\.0 \/ 1020\.0 ms/);
  assert.match(card, /<td>\$0\.0056<\/td>/);
  assert.match(card, /href="\/data\/live_benchmark\.json"/);
});

test('attested operator dossier shows Tier 2 pill, cosign verify-blob command, and LiveBenchmarkCard', () => {
  const profile = loadProfile();
  const html = profile.render(attestedProfile());
  assert.match(html, /data-dossier-share="public"/);
  assert.match(html, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  assert.equal(cosignCommandFrom(html), COSIGN_COMMAND);
  assert.match(html, /class="panel live-benchmark-card"/);
  assert.match(html, /242\.0 \/ 500\.0 \/ 1020\.0 ms/);
});

test('public dossiers with the new Tier 2 blocks keep zero gamification terms', () => {
  const profile = loadProfile();
  const ref = visibleText(profile.render(profile.referenceDossier()));
  const att = visibleText(profile.render(attestedProfile()));
  for (const re of FORBIDDEN) {
    assert.doesNotMatch(ref, re, `reference leaked ${re}`);
    assert.doesNotMatch(att, re, `attested leaked ${re}`);
  }
});

test('local practice dossier (#/operator/me) is unchanged by the Tier 2 verification blocks', () => {
  const profile = loadProfile();
  const html = profile.render(profile.localDossier());
  assert.match(html, /data-dossier-share="local"/);
  assert.doesNotMatch(html, /data-cosign-verify/);
  assert.doesNotMatch(html, /live-benchmark-card/);
});
