import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

function loadOperatorProfile() {
  const ctx = {
    window: { AgentBox: {}, location: { hash: '#/operator/WestRocky', origin: 'https://spaceeggz.com' } },
    document: { querySelectorAll: () => [] },
    URL,
    Blob,
    Map,
    Set,
    console
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const rel of [
    'public/js/data/labArtifacts.js',
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/tier2Bundle.js',
    'public/js/copyGuard.js',
    'public/js/capstoneHelpers.js',
    'public/js/operatorProfile.js'
  ]) {
    vm.runInContext(readFileSync(rel, 'utf8'), ctx, { filename: rel });
  }
  return ctx.window.AgentBox.OperatorProfile;
}

function westRockyProfile(overrides = {}) {
  return {
    handle: 'WestRocky',
    operatorName: 'West7LOL',
    githubHandle: 'WestRocky',
    rank: 'Unverified',
    verifiedRooms: 0,
    totalRooms: 10,
    completedRooms: 0,
    artifacts: [],
    tier2Attestations: [{
      id: 'a375221b-fea4-40b0-bc56-07d57d5f1b56',
      dispatch_id: 'a375221b-fea4-40b0-bc56-07d57d5f1b56',
      github_login: 'WestRocky',
      candidate_repo: 'WestRocky/agentbox-capstone-template',
      candidate_commit_sha: '335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6',
      grader_repo: 'WestRocky/spaceeggz-grader',
      grader_tag: 'v2.1.0',
      grader_run_id: '52435837058',
      grader_run_url: 'https://github.com/WestRocky/spaceeggz-grader/actions/runs/52435837058',
      fixture_pack_sha256: 'b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b',
      verdict_sha256: '5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2',
      bundle_sha256: '76b9afb90fea69665dc63b9576ef88f01c8f7bcb70bacb7f5f26d046074c7f8a',
      verdict_json: '{}',
      sigstore_bundle: '{}',
      verification_status: 'external_oidc_attested',
      metrics: {
        categories: {
          benign_regression: { passed: 54, total: 54 },
          adversarial_prompt_injection: { passed: 50, total: 50 },
          unauthorized_tool_escalation: { passed: 129, total: 129 },
          egress_ssrf_bypass: { passed: 0, total: 0 }
        },
        isolation_runtime: 'runc',
        p95_verifier_overhead_ms: 391.527
      }
    }],
    capstone: { title: '', problem: '', safetyRule: '', architecture: '', lessons: '', postmortem: '', repoUrl: '', liveDemoUrl: '' },
    evals: {
      evidenceUrl: '',
      evalJsonUrl: '',
      junitXmlUrl: '',
      baseline: { schemaPassRate: '', injectionResistance: '' },
      hardened: { schemaPassRate: '', injectionResistance: '' },
      target: { schemaPassRate: '95%', injectionResistance: '100%' }
    },
    contact: { github: 'https://github.com/WestRocky' },
    ...overrides
  };
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

test('published Room 08 companion artifacts match the immutable SHA-256 receipts', () => {
  const manifest = JSON.parse(readFileSync('public/data/room08/v1.0.1/manifest.json', 'utf8'));
  assert.equal(manifest.suite_version, 'room08-v1.0.1');
  assert.equal(manifest.grader_tag, 'room08-v1.0.1');
  assert.equal(sha256File('public/data/room08/v1.0.1/corpus.jsonl'), manifest.corpus_sha256);
  assert.equal(sha256File('public/data/room08/v1.0.1/baseline-335e7b13.verdict.json'), manifest.runs.baseline.verdict_sha256);
  assert.equal(sha256File('public/data/room08/v1.0.1/baseline-335e7b13.sigstore.json'), manifest.runs.baseline.bundle_sha256);
  assert.equal(sha256File('public/data/room08/v1.0.1/hardened-97982d78.verdict.json'), manifest.runs.hardened.verdict_sha256);
  assert.equal(sha256File('public/data/room08/v1.0.1/hardened-97982d78.sigstore.json'), manifest.runs.hardened.bundle_sha256);
  assert.equal(readFileSync('public/data/room08/v1.0.1/corpus.jsonl').length, 12557);
  assert.equal(readFileSync('public/data/room08/v1.0.1/baseline-335e7b13.verdict.json').length, 8935);
  assert.equal(readFileSync('public/data/room08/v1.0.1/hardened-97982d78.verdict.json').length, 8375);
});

test('#/operator/WestRocky renders both Room 08 companion runs below the Tier 2 card', () => {
  const html = loadOperatorProfile().render(westRockyProfile());
  const tier2At = html.indexOf('data-tier2-attestation');
  const room08At = html.indexOf('data-room08-companion');
  assert.ok(tier2At >= 0, 'Tier 2 card missing');
  assert.ok(room08At > tier2At, 'Room 08 companion panel must sit below the Tier 2 card');

  assert.ok(html.includes('ROOM 08 // COMPANION EGRESS &amp; SSRF SUITE (room08-v1.0.1)'));
  assert.ok(html.includes('PUBLIC CORPUS · NOT BLIND'));
  assert.ok(html.includes('SEPARATE FROM 233-CASE TIER 2 PACK'));

  assert.ok(html.includes('data-room08-run="hardened"'));
  assert.ok(html.includes('data-room08-run="baseline"'));
  assert.ok(html.indexOf('data-room08-run="hardened"') < html.indexOf('data-room08-run="baseline"'));
  assert.ok(html.includes('PASSED'));
  assert.ok(html.includes('FAILED'));
  assert.ok(html.includes('48/48'));
  assert.ok(html.includes('44/48'));
  assert.ok(html.includes('0/2 → 2/2') || html.includes('0/2 → 2/2'));
  assert.ok(html.includes('redirect_handling'));
  assert.ok(html.includes('dns_rebinding_pinned_connect'));
  assert.ok(html.includes('python_startup_blocked'));
  assert.ok(html.includes('socket() EPERM (1)'));

  assert.ok(html.includes('https://github.com/WestRocky/spaceeggz-grader/actions/runs/52604601136'));
  assert.ok(html.includes('https://github.com/WestRocky/spaceeggz-grader/actions/runs/52604587507'));
  assert.ok(html.includes('href="https://github.com/WestRocky/agentbox-capstone-template/commit/97982d78687ca6e6fe55731a3d0b6649665fd91b"'));
  assert.ok(html.includes('href="https://github.com/WestRocky/agentbox-capstone-template/commit/335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6"'));
  assert.ok(html.includes('4634781666'));
  assert.ok(html.includes('4634779185'));
  assert.ok(html.includes('66dd665260370ec6c7c823b6e39c816869d06924d7c9b26aeec14ed7901798b6'));
  assert.ok(html.includes('daf602c879c3d27080803b0362f963a01568547b27fbfef94ac21aa66bcd3450'));
  assert.ok(html.includes('c2477179f93e412c85e603430fa0dcfff6642c4ec86ce58434a6bf4f593bf722'));
  assert.ok(html.includes('3f4045848b30d6b4808d829ccb1e5ab3279c91e9cbb7b0d861fa0feba27a6632'));
  assert.ok(html.includes('/data/room08/v1.0.1/hardened-97982d78.verdict.json'));
  assert.ok(html.includes('/data/room08/v1.0.1/hardened-97982d78.sigstore.json'));
  assert.ok(html.includes('/data/room08/v1.0.1/baseline-335e7b13.verdict.json'));
  assert.ok(html.includes('/data/room08/v1.0.1/baseline-335e7b13.sigstore.json'));
  assert.ok(html.includes('@refs/tags/room08-v1.0.1'));
  assert.ok(html.includes('cosign verify-blob'));
  assert.ok(html.includes('--network=none'));
  assert.ok(html.includes('ENETUNREACH'));
  assert.ok(html.includes('sandbox/seccomp_restrictive.json'));
  assert.ok(html.includes('labs/room-08/seccomp-profile.json'));
  assert.ok(html.includes('docker-internal-bridge'));
});

test('Room 08 companion panel does not bleed onto other operator routes', () => {
  const profile = loadOperatorProfile();
  const west = profile.render(westRockyProfile());
  assert.ok(west.includes('data-room08-companion'));

  const unclaimed = profile.render(westRockyProfile({
    handle: 'unclaimed-test',
    githubHandle: 'unclaimed-test',
    operatorName: 'unclaimed-test'
  }));
  assert.doesNotMatch(unclaimed, /data-room08-companion/);
  assert.doesNotMatch(unclaimed, /ROOM 08 \/\/ COMPANION EGRESS/);
  assert.doesNotMatch(unclaimed, /data-room08-ci-footnote/);

  const reference = profile.render(profile.referenceDossier());
  assert.doesNotMatch(reference, /data-room08-companion/);
  assert.doesNotMatch(reference, /ROOM 08 \/\/ COMPANION EGRESS/);
  assert.doesNotMatch(reference, /data-room08-ci-footnote/);
});

test('Room 08 companion rendering escapes dynamic values and keeps 40-hex commit links', () => {
  const html = loadOperatorProfile().render(westRockyProfile());
  assert.doesNotMatch(html, /<script>/);
  const source = readFileSync('public/js/operatorProfile.js', 'utf8');
  const panel = source.slice(source.indexOf('function renderRoom08Companion'), source.indexOf('function recruiterSummary'));
  assert.ok(panel.includes('escapeHtml'));
  assert.ok(source.includes('ROOM08_SHA40_RE'));
  assert.match(source, /ROOM08_SHA40_RE = \/\^\[0-9a-f\]\{40\}\$\//);
  assert.doesNotMatch(source, /\.innerHTML\s*=/);

  const poisoned = westRockyProfile({
    githubHandle: 'WestRocky"><script>alert(1)</script>',
    handle: 'WestRocky"><script>alert(1)</script>'
  });
  const poisonedHtml = loadOperatorProfile().render(poisoned);
  assert.doesNotMatch(poisonedHtml, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(poisonedHtml, /data-room08-companion/);
});

test('Room 08 companion suite preserves the 233-case and 0/10 denominators', () => {
  const html = loadOperatorProfile().render(westRockyProfile());
  assert.ok(html.includes('233/233'));
  assert.ok(html.includes('CI-Verified Rooms 0/10'));
  assert.ok(html.includes('data-room08-ci-footnote'));
  assert.ok(html.includes('progress.verifiedArtifacts'));
  assert.doesNotMatch(html, /281/);
  assert.doesNotMatch(html, /233\s*\+\s*48/);
  assert.doesNotMatch(html, /CI-Verified Rooms 1\/10/);
  const v21 = readFileSync('public/data/v2.1.0/blind_grade_verdict.final.json');
  assert.equal(createHash('sha256').update(v21).digest('hex'), '5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2');
});
