import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { BUILDER_CI_GATES } from '../functions/_lib/builderCiVerify.js';
import { fingerprintImplementation } from '../functions/_lib/implFingerprint.js';
import { assertReferenceText } from './helpers/referenceCommits.mjs';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

test('BUILDER-07 contract, tests, and walkthrough require per-span latencyMs', () => {
  const readme = readFileSync('templates/builder-07-tracing/README.md', 'utf8');
  const suite = readFileSync('templates/builder-07-tracing/tests/test_tracing.py', 'utf8');
  const walk = readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8');
  const page = htmlFor('/builder/07');
  assert.match(readme, /latencyMs/);
  assert.match(readme, /injected clock/);
  assert.match(suite, /test_trace_09_spans_report_latency/);
  assert.match(suite, /test_trace_10_root_latency_covers_children/);
  assert.match(suite, /SequenceClock/);
  assert.doesNotMatch(suite, /time\.time|perf_counter|datetime/);
  assert.match(walk, /latencyMs/);
  assert.match(page, /latencyMs/);
  assert.equal(BUILDER_CI_GATES['builder-07'].exactTests, 10);
  assert.equal(BUILDER_CI_GATES['builder-07'].requiredIds.includes('test_trace_09_spans_report_latency'), true);
});

test('BUILDER-07 starter still fails and the latency reference passes then stays copy-rejected', async () => {
  const starter = spawnSync('python3', ['-m', 'pytest', '-q', 'templates/builder-07-tracing/tests/test_tracing.py'], { encoding: 'utf8' });
  assert.notEqual(starter.status, 0);
  const reference = assertReferenceText('templates/builder-07-tracing/tracing.py');
  assert.match(reference, /latencyMs/);
  assert.equal(await fingerprintImplementation('tracing.py', reference), BUILDER_CI_GATES['builder-07'].implementationFiles[0].referenceFingerprint);
  const starterText = readFileSync('templates/builder-07-tracing/tracing.py', 'utf8');
  assert.match(starterText, /NotImplementedError/);
  assert.equal(starterText.includes('latencyMs'), true);
});

test('BUILDER-03 harness reports a baseline regression without an LLM judge', () => {
  const readme = readFileSync('templates/builder-03-evals/README.md', 'utf8');
  const suite = readFileSync('templates/builder-03-evals/tests/test_agent_evals.py', 'utf8');
  const harness = readFileSync('templates/builder-03-evals/evals.py', 'utf8');
  const baseline = JSON.parse(readFileSync('templates/builder-03-evals/baseline_results.json', 'utf8'));
  assert.match(readme, /regression/);
  assert.match(readme, /baseline_results\.json/);
  assert.match(suite, /test_eval_21_reports_regression_against_baseline/);
  assert.match(harness, /compare_to_baseline/);
  assert.doesNotMatch(harness, /openai|anthropic|llm.?judge|gpt-/i);
  assert.equal(baseline.results.length, 20);
  assert.equal(baseline.results.every((row) => row.ok === true), true);
  assert.equal(BUILDER_CI_GATES['builder-03'].exactTests, 21);
  assert.equal(BUILDER_CI_GATES['builder-03'].layoutFiles.includes('baseline_results.json'), true);
});

test('honest scope notes land on BUILDER-02, BUILDER-08, and the learning path', () => {
  const builder02 = htmlFor('/builder/02');
  const builder08 = htmlFor('/builder/08');
  const path = htmlFor('/learning-path');
  assert.match(builder02, /teaching ranker \(BM25 \+ small hashed embedding\)/);
  assert.match(builder02, /production retrieval uses a real embedding model and a vector index, which this lesson does not cover/);
  assert.match(builder08, /This is a single container; it does not cover secrets management, multiple instances, or rollback/);
  assert.match(path, /Not in this path: streaming, latency budgets beyond the BUILDER-07 basics, production vector search, multi-instance deploy/);
});
