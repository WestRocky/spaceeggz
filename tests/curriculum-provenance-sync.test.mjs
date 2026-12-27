import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { parseModule } from '../scripts/ingest-provenance-manifest.mjs';

const read = (f) => fs.readFileSync(f);
const hash = (b) => createHash('sha256').update(b).digest('hex');

test('signed main provenance includes cryptographic ROOM-03 evidence and ROOM-08 kernel proof', () => {
  const { data } = parseModule(read('public/js/data/provenanceManifest.js').toString());
  const signed = JSON.parse(read('public/data/provenance_manifest.json'));
  assert.equal(signed.workflow_ref, 'refs/heads/main');
  for (const row of data.artifacts) {
    const subject = signed.subjects.room_matrix_artifacts[row.roomKey];
    if (subject.primary_evidence) {
      assert.deepEqual(row.primaryEvidence.map(({ path, sha256 }) => ({ path, sha256 })), subject.primary_evidence);
      for (const entry of row.primaryEvidence) {
        assert.equal(entry.url, 'https://github.com/' + data.repository + '/blob/' + data.commitSha + '/' + entry.path);
      }
    }
  }
  const room3 = data.artifacts.find((r) => r.roomKey === 'room-03');
  assert.deepEqual(room3.primaryEvidence.map((e) => e.path), [
    'src/approval_gate.py', 'tests/test_approval_gate.py', 'tests/test_fail_closed_approval.py'
  ]);
  assert.doesNotMatch(JSON.stringify(room3), /\.n8n\.json/);

  const room8 = data.artifacts.find((r) => r.roomKey === 'room-08');
  const bytes = read('public/data/sandbox_kernel_proof.json');
  const proof = JSON.parse(bytes);
  const recorded = signed.subjects.room_matrix_artifacts['room-08'].files['sandbox_kernel_proof.json'];
  assert.equal(hash(bytes), recorded.sha256);
  assert.equal(bytes.length, recorded.bytes);
  assert.equal(room8.sandboxKernelProof.sha256, recorded.sha256);
  assert.equal(room8.sandboxKernelProof.status, 'PASS');
  assert.deepEqual(room8.sandboxKernelProof.checks, proof.checks);
  assert.equal(proof.checks.non_root.euid, 65534);
});
