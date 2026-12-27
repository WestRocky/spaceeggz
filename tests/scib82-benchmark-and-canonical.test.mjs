import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SHA = '6df5a8032b35aa64e48859c7fef9dc090dceb569';
const read = (p) => readFileSync(p, 'utf8');

test('live benchmark publishes two labeled suites and keeps the ingress probe', () => {
  const a = read('artifacts/live_benchmark.json');
  const b = read('public/data/live_benchmark.json');
  assert.equal(a, b);
  const data = JSON.parse(a);
  assert.equal(data.sample_size, 100);
  assert.equal(data.p50_latency_ms, 242);
  assert.equal(data.avg_completion_tokens, 2);
  assert.equal(data.primary_suite, 'structured_agentic_payload');
  const labels = data.suites.map((s) => s.label);
  assert.deepEqual(labels, [
    'Structured Agentic Payload (avg 150–350 tok)',
    'Ingress Binary Gate Probe (avg 2 tok)'
  ]);
  const structured = data.suites[0];
  assert.equal(structured.sample_size, 100);
  assert.equal(structured.p50_latency_ms, 1015.5);
  assert.equal(structured.p95_latency_ms, 1236);
  assert.equal(structured.p99_latency_ms, 1353);
  assert.equal(structured.avg_completion_tokens, 186.85);
  assert.ok(structured.avg_completion_tokens >= 150 && structured.avg_completion_tokens <= 350);
  assert.equal(structured.schema_pass_rate_pct, 97);
  assert.equal(structured.injection_block_rate_pct, 94);
  assert.equal(structured.rate_limit_retries, 0);
  assert.equal(structured.cost_per_1k_success_usd, 0.0831);
  const probe = data.suites[1];
  assert.equal(probe.avg_completion_tokens, 2);
  assert.equal(probe.p50_latency_ms, 242);
  assert.equal(probe.cost_per_1k_success_usd, 0.0056);
});

test('canonical proof-of-work paths are not redirected', () => {
  const op = read('public/js/operatorProfile.js');
  const aliasBlock = op.slice(op.indexOf('const EVIDENCE_ALIASES'), op.indexOf('function resolveEvidencePath'));
  for (const name of [
    'src/langgraph_triad_checkpointer.py',
    'tests/test_swarm_caps.py',
    'evals/retrieval_cases.json',
    'tests/test_retrieval_eval.py',
    'src/retriever_guard.py'
  ]) {
    assert.equal(aliasBlock.includes("'" + name + "'"), false, name + ' is still aliased');
    assert.ok(op.includes("'" + name + "'"), name + ' missing from template file set');
  }
  const tele = read('public/js/data/referenceTelemetry.js');
  assert.ok(tele.includes('PROVENANCE.commitSha'));
  assert.ok(tele.includes('PROVENANCE.workflowRunId'));
  assert.ok(tele.includes('window.AgentBox.Provenance.totals().pytest'));
  const provenance = read('public/js/data/provenanceManifest.js');
  assert.ok(provenance.includes(SHA));
  assert.ok(provenance.includes('"passed": 797'));
  assert.ok(tele.includes('Structured Agentic Payload (avg 150–350 tok)'));
  assert.ok(tele.includes('Ingress Binary Gate Probe (avg 2 tok)'));
  const mappings = read('public/js/data/complianceMappings.js');
  assert.ok(mappings.includes('(window.AgentBox.provenance_manifest || {}).commitSha'));
  assert.equal(mappings.includes(SHA), false);
  assert.equal(mappings.includes('01a0f3c1f18426d89ffbaa06ed6677685851d347'), false);
});
