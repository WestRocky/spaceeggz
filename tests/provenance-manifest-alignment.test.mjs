import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const read = (file) => fs.readFileSync(file, 'utf8');
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function load() {
  const c = { console, URL, AgentBox: { generateCapstoneBriefMarkdown: () => '' } };
  c.window = c;
  vm.createContext(c);
  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/data/tier2Bundle.js',
    'public/js/traceReplayViewer.js',
    'public/js/operatorProfile.js'
  ]) {
    if (fs.existsSync(file)) vm.runInContext(read(file), c, { filename: file });
  }
  return c.AgentBox;
}

const EXPECTED = {
  'ROOM-00': ['161301325145', 15, 43, '9790e6f7d827'],
  'ROOM-01': ['161301324798', 338, 483, '336648c3001f'],
  'ROOM-02': ['161301324977', 31, 86, '1029901114ce'],
  'ROOM-03': ['161301324999', 134, 308, 'f69436916026'],
  'ROOM-04': ['161301325073', 34, 113, '797db686abe7'],
  'ROOM-05': ['161301325102', 43, 163, '6192584084d1'],
  'ROOM-06': ['161301324865', 54, 124, '687c06116d87'],
  'ROOM-07': ['161301325048', 36, 110, '42c468487b89'],
  'ROOM-08': ['161301324966', 70, 155, '7a905be6cdea'],
  'ROOM-09': ['161301325005', 34, 141, '0bdaa1d8b8b9'],
  'CAPSTONE': ['161301325104', 797, 1753, '4e3a8e0845e4']
};

test('canonical provenance rows match main run 52163383061 at 6df5a80', () => {
  const AB = load();
  const m = AB.provenance_manifest;
  assert.equal(m.workflowRunId, '52163383061');
  assert.equal(m.commitSha, '6df5a8032b35aa64e48859c7fef9dc090dceb569');
  assert.equal(m.workflowRunUrl, 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061');
  assert.equal(m.artifacts.length, 11);
  for (const row of m.artifacts) {
    const expected = EXPECTED[row.artifactId];
    assert.ok(expected, row.artifactId);
    assert.deepEqual([row.jobId, row.tests, row.assertions, row.sha256.slice(0, 12)], expected);
    assert.equal(row.passed, row.tests);
    assert.equal(row.runId, '52163383061');
    assert.equal(row.commitSha, m.commitSha);
  }
  const signed = JSON.parse(read('public/data/provenance_manifest.json'));
  assert.equal(signed.workflow_run_id, '52163383061');
  assert.equal(signed.commit_sha, m.commitSha);
  assert.equal(hash('public/data/provenance_manifest.json'), m.signedManifestSha256);
  const room8 = m.artifacts.find((row) => row.artifactId === 'ROOM-08');
  assert.equal(room8.sandboxKernelProof.url, '/data/sandbox_kernel_proof.json');
  assert.equal(room8.sandboxKernelProof.status, 'PASS');
  assert.equal(room8.sandboxKernelProof.sha256, hash('public/data/sandbox_kernel_proof.json'));
  assert.match(room8.sandboxKernelProof.sha256, /^7e1411db2232/);
  assert.equal(AB.Provenance.renderTable().includes('sandbox_kernel_proof.json'), true);
});

test('per-room total is computed from ROOM-00 through ROOM-09 and is distinct from the Capstone suite', () => {
  const AB = load();
  const rooms = AB.provenance_manifest.artifacts.filter((row) => row.artifactId !== 'CAPSTONE');
  const perRoomTests = rooms.reduce((sum, row) => sum + row.tests, 0);
  const perRoomAssertions = rooms.reduce((sum, row) => sum + row.assertions, 0);
  assert.equal(rooms.length, 10);
  assert.equal(perRoomTests, 15 + 338 + 31 + 134 + 34 + 43 + 54 + 36 + 70 + 34);
  assert.equal(perRoomTests, 789);
  assert.equal(perRoomAssertions, 1726);
  assert.notEqual(perRoomTests, 934);
  const totals = AB.Provenance.totals();
  assert.equal(totals.perRoomTests, perRoomTests);
  assert.equal(totals.perRoomAssertions, perRoomAssertions);
  assert.equal(totals.tests, 797);
  assert.equal(totals.assertions, 1753);
  const note = AB.Provenance.renderTotals();
  assert.match(note, /789 per-room tests across ROOM-00–ROOM-09 \(1,726 assertions\) vs\. 797 Capstone full-suite tests \(1,753 static assertions\)/);
  assert.doesNotMatch(note, /934/);
  const html = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  assert.ok(html.includes(note));
});

test('telemetry consumers read run metadata from the shared provenance manifest', () => {
  const AB = load();
  const m = AB.provenance_manifest;
  assert.equal(AB.REFERENCE_TELEMETRY.commitSha, m.commitSha);
  assert.equal(AB.REFERENCE_TELEMETRY.workflowRunId, m.workflowRunId);
  assert.equal(AB.REFERENCE_TELEMETRY.workflowRunUrl, m.workflowRunUrl);
  assert.equal(AB.REFERENCE_TELEMETRY.cosignProvenanceJobUrl, m.signingJobUrl);
  assert.equal(AB.REFERENCE_TELEMETRY.comparison.pytest, '797/797');
  const html = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  assert.ok(html.includes(m.workflowRunUrl));
  assert.ok(html.includes('git checkout ' + m.commitSha));
  assert.ok(html.includes('# Signed main run ' + m.workflowRunId + ' at commit ' + m.commitSha));
  assert.ok(html.includes('cosign verify-blob'));
  const mappings = JSON.stringify(AB.COMPLIANCE_MAPPINGS);
  assert.ok(mappings.includes(m.workflowRunUrl) || mappings.includes(m.workflowRunId));
  assert.ok(mappings.includes(m.commitSha));
});

test('provenance displays contain no stale Sprint 4 run, commit, or test-count references', () => {
  const files = [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/powBlueprints.js',
    'public/js/app.js',
    'public/js/operatorProfile.js',
    'public/js/capstone.js',
    'public/data/provenance_manifest.json'
  ];
  const stale = [/\b525\/525\b/, /\b525-test\b/, /: 525\b/, /\b986\b/, /06e855e/, /52158138738/, /\b934\b/];
  for (const file of files) {
    const source = read(file);
    for (const pattern of stale) {
      assert.doesNotMatch(source, pattern, file + ' contains ' + pattern);
    }
  }
  const AB = load();
  const rendered = AB.Provenance.renderTotals() + AB.Provenance.renderTable() + AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  for (const pattern of stale) assert.doesNotMatch(rendered, pattern);
  assert.match(rendered, /52163383061/);
  assert.match(rendered, /6df5a80/);
});
