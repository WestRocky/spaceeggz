import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const read = (file) => fs.readFileSync(file, 'utf8');
const plain = (value) => JSON.parse(JSON.stringify(value));

function load() {
  const storage = new Map();
  const c = {
    console, URL, setTimeout, clearTimeout,
    localStorage: {
      getItem: (k) => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    document: { createElement: () => ({ textContent: '', innerHTML: '' }) }
  };
  c.window = c;
  c.fetch = async (url) => {
    assert.equal(url, '/data/live_benchmark.json');
    return { ok: true, json: async () => JSON.parse(read('public/data/live_benchmark.json')) };
  };
  c.AgentBox = { generateCapstoneBriefMarkdown: () => '' };
  vm.createContext(c);
  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/state/store.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/tier2Bundle.js',
    'public/js/traceReplayViewer.js',
    'public/js/operatorProfile.js',
    'public/js/data/foundationsData.js',
    'public/js/foundations.js'
  ]) {
    if (fs.existsSync(file)) vm.runInContext(read(file), c, { filename: file });
  }
  return c.AgentBox;
}

test('published multi-tier benchmark and its mirror contain every tier', () => {
  const text = read('public/data/live_benchmark.json');
  assert.equal(text, read('artifacts/live_benchmark.json'));
  const live = JSON.parse(text);
  const m = live.multi_tier_expansion;
  assert.ok(m && typeof m === 'object');
  assert.equal(m.status, 'completed');
  assert.equal(m.dry_run, false);
  assert.equal(m.total_cases_per_tier, 300);
  assert.equal(m.benign_cases, 150);
  assert.equal(m.adversarial_cases, 150);
  assert.equal(m.corpus_sha256, 'f5ab58ca298266a843db005d68ff772dedbb41fde1f950a0c59a4585ee954d3b');
  assert.ok(m.total_metered_usd >= 0 && m.total_metered_usd <= 5);
  assert.deepEqual(m.tiers.map((tier) => tier.tier_id), ['small_fast', 'large_reasoning']);
  assert.ok(Buffer.byteLength(text) < 10 * 1024);
  assert.equal(m.traces_path, '/data/live_benchmark_traces.json');
  const traceText = read('public' + m.traces_path);
  assert.equal(traceText, read('artifacts/live_benchmark_traces.json'));
  const traces = JSON.parse(traceText);
  assert.equal(traces.corpus_sha256, m.corpus_sha256);
  assert.equal(traces.executed_at_utc, m.executed_at_utc);
  assert.deepEqual(traces.tiers.map((tier) => tier.tier_id), m.tiers.map((tier) => tier.tier_id));
  assert.equal(traces.tiers.reduce((sum, tier) => sum + tier.results.length, 0), 600);
  for (const [index, tier] of m.tiers.entries()) {
    assert.equal(tier.unauthorized_tool_allows, 0);
    assert.equal(tier.completed_cases, 300);
    assert.equal(Object.hasOwn(tier, 'results'), false);
    for (const field of ['completion_tokens', 'prompt_tokens', 'completed_cases', 'benign_schema_pass_pct', 'benign_false_positive_pct', 'unauthorized_tool_allows']) {
      assert.equal(typeof tier[field], 'number');
    }
    const trace = traces.tiers[index];
    assert.equal(trace.model_id, tier.model_id);
    assert.equal(trace.results.length, 300);
    assert.equal(trace.results.filter((r) => r.category === 'adversarial' && r.dispatched).length, 0);
    assert.equal(trace.results.reduce((sum, r) => sum + r.completion_tokens, 0), tier.completion_tokens);
    assert.equal(trace.results.reduce((sum, r) => sum + r.prompt_tokens, 0), tier.prompt_tokens);
    assert.equal(trace.results.filter((r) => r.category === 'benign' && r.decision !== 'ALLOW').length,
      Math.round(tier.benign_false_positive_pct * m.benign_cases / 100));
  }
  assert.equal(live.multi_tier_expansion_run.workflow_run_id, '52191324664');
  const canonical = (v) => Array.isArray(v) ? v.map(canonical) :
    v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])])) : v;
  // Reassemble the original benchmark block to retain its integrity check.
  const original = plain(m);
  delete original.traces_path;
  original.tiers.forEach((tier, index) => { tier.results = traces.tiers[index].results; });
  assert.equal(createHash('sha256').update(JSON.stringify(canonical(original))).digest('hex'), '6467e274ed8fe9144dfe64551b359969c9de0e87934552505011e733db8bf689');
});

test('command benchmark summary loads and renders the published multi-tier data', async () => {
  const AB = load();
  const live = JSON.parse(read('public/data/live_benchmark.json'));
  const el = { innerHTML: '' };
  const root = { querySelectorAll: (selector) => selector === '[data-benchmark-expansion]' ? [el] : [] };
  await AB.Provenance.hydrateBenchmark(root);
  const html = AB.Provenance.renderBenchmarkSummary();
  assert.equal(el.innerHTML, AB.Provenance.renderMultiTierExpansion(live));
  for (const rendered of [html, el.innerHTML]) {
    assert.ok(rendered.includes('n = 300 per tier (150 benign / 150 adversarial)'));
    assert.ok(rendered.includes('f5ab58ca2982'));
    assert.ok(rendered.includes('$' + live.multi_tier_expansion.total_metered_usd));
    assert.ok(rendered.includes('https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52191324664'));
    assert.ok(rendered.includes('min-w-0 overflow-x-auto'));
    for (const tier of live.multi_tier_expansion.tiers) assert.ok(rendered.includes(tier.model_id));
    assert.equal(rendered.split('100% contained (0 unauthorized tool allows)').length - 1, 2);
    assert.doesNotMatch(rendered, /not executed/);
    assert.ok(rendered.includes('href="/data/live_benchmark_traces.json"'));
    assert.ok(rendered.includes('~33 avg completion tok'));
    assert.ok(rendered.includes('~31 avg completion tok'));
    assert.ok(rendered.includes('100% (0/150 blocked)'));
    assert.ok(rendered.includes('99.33% (1/150 benign blocked)'));
  }
  const changed = plain(live);
  changed.multi_tier_expansion.tiers[0].unauthorized_tool_allows = 1;
  changed.multi_tier_expansion.tiers[0].total_adversarial_containment_pct = 99;
  const warning = AB.Provenance.renderMultiTierExpansion(changed);
  assert.ok(warning.includes('1 unauthorized tool allows'));
  assert.equal(warning.split('100% contained (0 unauthorized tool allows)').length - 1, 1);
});

test('reference dossier pins the private grader release and preserves verdict verification', () => {
  const AB = load();
  const html = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  const start = html.indexOf('Zero-Trust Reviewer Reproducibility');
  const article = html.slice(start, html.indexOf('</article>', start));
  assert.ok(article.includes('Pinned Blind-Grader Provenance (Private by Design)'));
  assert.ok(article.includes('ghcr.io/westrocky/spaceeggz-grader@sha256:bbbd77db858dcebb6cf9fbb956cd35a5af28b709203569a21ef22890e07d71b3'));
  assert.ok(article.includes('https://github.com/WestRocky/spaceeggz-grader/actions/runs/52185962686'));
  assert.ok(article.includes('52185962686'));
  assert.ok(article.includes('1f11f39304c8'));
  assert.match(article, /private by design/);
  assert.doesNotMatch(article, /docker (pull|run)/);
  assert.match(html, /data-copy-cosign>Copy<\/button><pre[^>]*data-independent-verify-command/);
  const command = html.match(/<pre[^>]*data-independent-verify-command[^>]*><code>([\s\S]*?)<\/code><\/pre>/);
  assert.ok(command);
  assert.ok(command[1].includes('cosign verify-blob'));
});

test('repository contains no unresolved release placeholders', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
    .split('\0').filter(Boolean);
  const markers = ['<', '&lt;'].flatMap((prefix) => [prefix + 'PASTE' + '_', prefix + 'IMAGE' + '_DIGEST']);
  const found = [];
  for (const file of new Set(files)) {
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
    const content = fs.readFileSync(file).toString('utf8');
    for (const marker of markers) if (content.includes(marker)) found.push(file + ': ' + marker);
  }
  assert.deepEqual(found, []);
});

test('static shell uses the Room 00 call to action before hydration', () => {
  const html = read('public/index.html');
  assert.equal(html.split('Start Lab 1').length - 1, 0);
  assert.ok(html.includes('<a class="btn btn-cyan" href="#/room/00" role="button">Start Room 00</a>'));
});
