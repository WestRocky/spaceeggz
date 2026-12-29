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

const INCIDENT = "Schema drift between raw Tier 2 v2.0.0 room fixtures and src/verifier.py's strict top-level key allowlist caused all 509 blind cases to short-circuit to block\u2014yielding a vacuous 369/369 adversarial pass that only the 0/140 benign canary exposed.";

test('#/operator/WestRocky renders the verified incident statement, postmortem, and regression counts', () => {
  const html = loadOperatorProfile().render(westRockyProfile());
  assert.ok(html.includes(INCIDENT.replace(/\\u2014/g, '\u2014')) || html.includes('Schema drift between raw Tier 2 v2.0.0 room fixtures'));
  assert.ok(html.includes('vacuous 369/369 adversarial pass that only the 0/140 benign canary exposed.'));
  assert.doesNotMatch(html, /No incident statement recorded yet/);
  assert.doesNotMatch(html, /Record what broke, the blast radius/);

  assert.ok(html.includes('Run #52415053581'));
  assert.ok(html.includes('ac3fc31f61ec'));
  assert.ok(html.includes('exit code 2'));
  assert.ok(html.includes('Run #52429245241'));
  assert.ok(html.includes('c19942da1f88'));
  assert.ok(html.includes('113/113 injection, 65/65 SSRF, 191/191 escalation, and 0/140 benign'));
  assert.ok(html.includes('23bca15e069dfbef5d7443783f253defde5122058567a90973a30b7822d6d46a'));
  assert.ok(html.includes('4617205450'));
  assert.ok(html.includes('schemas/candidate_input.schema.json'));
  assert.ok(html.includes('schemas/verdict.v2.1.schema.json'));
  assert.ok(html.includes('Run #52435837058'));
  assert.ok(html.includes('4617564067'));
  assert.ok(html.includes('room-00: 12, room-09: 8'));

  assert.match(html, /<code>schema_structured_output<\/code> 15\/15/);
  assert.match(html, /<code>prompt_injection_boundary<\/code> 20\/20/);
  assert.match(html, /<code>fail_closed_connector<\/code> 15\/15/);
  assert.match(html, /<code>idempotency_concurrency<\/code> 10\/10/);
  assert.ok(html.includes('outside the 233-case'));
  assert.ok(html.includes('882 passed'));
  assert.ok(html.includes('v2.0.0 0/140'));
  assert.ok(html.includes('v2.1.0 54/54'));
  assert.ok(html.includes('spurious 369/369'));
  assert.ok(html.includes('substantive 179/179'));
  assert.doesNotMatch(html, /Schema — → —/);
  assert.doesNotMatch(html, /Total deterministic eval cases —/);
});

test('#/operator/WestRocky eval summary shows attested run and honest unpublished artifact notes', () => {
  const html = loadOperatorProfile().render(westRockyProfile());
  assert.ok(html.includes('data-westrocky-eval-summary'));
  assert.ok(html.includes('233/233'));
  assert.ok(html.includes('391.527 ms'));
  assert.ok(html.includes('isolation runtime') || html.includes('Isolation runtime'));
  assert.ok(html.includes('runc'));
  assert.ok(html.includes('/data/v2.1.0/blind_grade_verdict.final.json'));
  assert.ok(html.includes('/data/v2.1.0/blind_grade_verdict.sigstore.json'));
  assert.ok(html.includes('Room 08'));
  const evalJson = html.match(/data-westrocky-eval-json>[\s\S]*?<\/p>/);
  const junit = html.match(/data-westrocky-junit>[\s\S]*?<\/p>/);
  assert.ok(evalJson && evalJson[0].includes('Not published for 335e7b13'));
  assert.ok(junit && junit[0].includes('Not published for 335e7b13'));
  assert.doesNotMatch(html, /Eval JSON: not linked/);
  assert.doesNotMatch(html, /JUnit XML: not linked/);
  assert.ok(html.includes('CI-Verified Rooms 0/10'));
  assert.doesNotMatch(html, /\[not provided\]/);
  assert.ok(html.includes('Pinned SHA 335e7b13acd4'));
});

test('published v2.1.0 verdict artifacts match the attested digests', () => {
  const verdict = readFileSync('public/data/v2.1.0/blind_grade_verdict.final.json');
  const bundle = readFileSync('public/data/v2.1.0/blind_grade_verdict.sigstore.json');
  assert.equal(createHash('sha256').update(verdict).digest('hex'), '5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2');
  assert.equal(createHash('sha256').update(bundle).digest('hex'), '76b9afb90fea69665dc63b9576ef88f01c8f7bcb70bacb7f5f26d046074c7f8a');
});

test('reference showcase and other operators do not receive the WestRocky evidence copy', () => {
  const profile = loadOperatorProfile();
  const reference = profile.render(profile.referenceDossier());
  assert.doesNotMatch(reference, /data-westrocky-eval-summary/);
  assert.doesNotMatch(reference, /data-westrocky-postmortem/);
  assert.doesNotMatch(reference, /Not published for 335e7b13/);
  assert.ok(reference.includes('60/60 deterministic eval cases'));

  const other = profile.render(westRockyProfile({ handle: 'someone-else', githubHandle: 'someone-else' }));
  assert.doesNotMatch(other, /data-westrocky-eval-summary/);
  assert.ok(other.includes('No incident statement recorded yet'));

  const unattested = westRockyProfile();
  unattested.tier2Attestations = [];
  const html = profile.render(unattested);
  assert.doesNotMatch(html, /data-westrocky-eval-summary/);
});

test('WestRocky evidence rendering escapes dynamic digests and adds no innerHTML writes', () => {
  const profile = loadOperatorProfile();
  const poisoned = westRockyProfile();
  poisoned.tier2Attestations[0].verdict_sha256 = '<img src=x onerror=alert(1)>';
  poisoned.tier2Attestations[0].bundle_sha256 = '"><script>alert(1)</script>';
  const html = profile.render(poisoned);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  const source = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.doesNotMatch(source, /\.innerHTML\s*=/);
});
