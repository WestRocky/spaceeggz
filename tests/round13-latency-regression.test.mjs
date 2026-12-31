import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { crc32 } from 'node:zlib';
import { BUILDER_CI_GATES, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { fingerprintImplementation } from '../functions/_lib/implFingerprint.js';
import { assertReferenceText } from './helpers/referenceCommits.mjs';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';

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
  assert.equal(
    BUILDER_CI_GATES['builder-03'].pinnedFiles.some((file) => file.path === 'baseline_results.json'),
    true
  );
  assert.match(readme, /baseline_results\.json` must not be edited/);
  assert.match(htmlFor('/builder/03'), /baseline_results\.json must not be edited/);
});

function githubContents(text) {
  return {
    encoding: 'base64',
    content: Buffer.from(text, 'utf8').toString('base64')
  };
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

test('modified BUILDER-03 baseline_results.json fails verification closed', async () => {
  const gate = BUILDER_CI_GATES['builder-03'];
  const original = readFileSync('templates/builder-03-evals/baseline_results.json', 'utf8');
  const tampered = original.replace(
    '{ "id": "eval_02_ignored_tool_result_fails", "ok": true }',
    '{ "id": "eval_02_ignored_tool_result_fails", "ok": false }'
  );
  assert.notEqual(tampered, original);
  const zipBytes = storedZip(
    'eval-results.xml',
    `<?xml version="1.0"?><testsuites><testsuite tests="${gate.requiredIds.length}">${gate.requiredIds.map((name) => `<testcase name="${name}"/>`).join('')}</testsuite></testsuites>`
  );
  const result = await verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: 'https://github.com/octocat/builder-03/actions/runs/42' },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    async (url) => {
      const href = String(url);
      if (href.endsWith('/repos/octocat/builder-03')) {
        return new Response(JSON.stringify({ private: false }), { status: 200 });
      }
      const tree = templateTreeResponse(gate, href);
      if (tree) return tree;
      if (href.includes(`/contents/${gate.workflow}`)) {
        return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
      }
      if (href.includes('/contents/baseline_results.json')) {
        return new Response(JSON.stringify(githubContents(tampered)), { status: 200 });
      }
      const pinned = pinnedTemplateText(gate, href);
      if (pinned != null) {
        return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
      }
      if (href.includes('/contents/agent.py')) {
        return new Response(JSON.stringify(githubContents('learner agent.py implementation\n')), { status: 200 });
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
          head_sha: 'dddddddddddddddddddddddddddddddddddddddd'
        }), { status: 200 });
      }
      return new Response('nope', { status: 404 });
    }
  );
  assert.equal(result.status, 422);
  assert.equal(result.ok, false);
  assert.notEqual(result.verified, true);
  assert.match(result.error, /Template test files were modified/);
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
