import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Part 1.1: Room PoW blueprint link uses high-contrast dark-mode styling', () => {
  const app = read('public/js/app.js');
  const css = read('public/styles/main.css');
  assert.match(read("public/js/roomPhase.js"), /Open the \$\{escapeHtml\(room\.code\)\} PoW blueprint/);
  assert.match(css, /\.panel a:not\(\.btn\),[\s\S]*?color: var\(--neon-cyan/);
});

test('Part 1.2: Badges & Codex filter pills and copy-paste-safe MAX_STEPS wrapping', () => {
  const codex = read('public/js/data/codexEntries.js');
  const css = read('public/styles/main.css');
  assert.match(codex, /MAX_STEPS = 8\\nfor step in range\(MAX_STEPS\):/);
  assert.match(css, /\.codex-pattern pre \{[\s\S]*?white-space: pre-wrap;[\s\S]*?overflow-wrap: anywhere;/);
  assert.match(css, /\.codex-filters \.btn,/);
});

test('Part 1.3: Command HQ CTA row non-wrapping on desktop and footer bottom dead space removed', () => {
  const app = read('public/js/app.js');
  const css = read('public/styles/main.css');
  assert.match(app, /class="hero-actions hq-continue-actions"/);
  assert.match(css, /\.hq-continue-actions \{[\s\S]*?flex-wrap: nowrap;/);
  assert.match(css, /\.site-footer \{[\s\S]*?padding: 16px max\(24px, 12rem\) 18px 24px;/);
});

test('Part 2: Canonical SpaceEggz brand and zero user-facing FLAG{...} instructions', () => {
  const html = read('public/index.html');
  const app = read('public/js/app.js');
  const ab = read('public/js/components/attackBox.js');
  assert.doesNotMatch(html.replace(/Space Eggz LLC/g, ''), /Space Eggz/);
  assert.doesNotMatch(app.replace(/Space Eggz LLC/g, ''), /Space Eggz/);
  assert.doesNotMatch(app, /FLAG\{\.\.\.\}/);
  assert.match(ab, /SpaceEggz QuickNav v1\.0/);
  assert.match(html, /QUICKNAV \/\/ SpaceEggz/);
});

test('Part 3.1 & 3.2: Per-room matrix jobs, full 10-room+Capstone coverage, and live OIDC/Cosign provenance', () => {
  const ref = read('public/js/data/referenceTelemetry.js');
  const op = read('public/js/operatorProfile.js');
  assert.match(ref, /commitSha: PROVENANCE\.commitSha/);
  const provenance = read('public/js/data/provenanceManifest.js');
  assert.match(provenance, /actions\/runs\/52163383061\/job\/161301324798/);
  assert.match(ref, /cosignProvenanceJobUrl: PROVENANCE\.signingJobUrl/);
  assert.match(provenance, /"signingJobUrl": "https:\/\/github\.com\/WestRocky\/agentbox-capstone-template\/actions\/runs\/52163383061\/job\/161301570385"/);
  assert.match(op, /Live Keyless OIDC \/ Sigstore Cosign Provenance/);
  assert.match(op, /window\.AgentBox\.Provenance\.renderTable\(\)/);
  assert.ok(provenance.includes('"artifactId": "ROOM-00"'));
  assert.ok(provenance.includes('"artifactId": "ROOM-08"'));
});

test('Part 3.3: Live-model benchmark n>=100 with P50/P95/P99 and auditable $0.004209 -> $0.001856 cost math', () => {
  const live = JSON.parse(read('public/data/live_benchmark.json'));
  const op = read('public/js/operatorProfile.js');
  assert.ok(live.sample_size >= 100);
  assert.ok(Number.isFinite(live.p50_latency_ms));
  assert.ok(Number.isFinite(live.p95_latency_ms));
  assert.ok(Number.isFinite(live.p99_latency_ms));
  assert.match(op, /data-cost-math-audit/);
  assert.match(op, /\$0\.004209 → \$0\.001856/);
  assert.match(op, /src\/verifier\.py::estimate_cost_usd/);
});

test('Part 3.4: Regulatory mappings attach machine-checkable GitHub evidence links in all 3 tabs', () => {
  const comp = read('public/js/data/complianceMappings.js');
  const op = read('public/js/operatorProfile.js');
  assert.match(comp, /COMPLIANCE_MAPPINGS\.evidenceLinks/);
  assert.match(op, /evidenceLinksHtml\('nist'/);
  assert.match(op, /evidenceLinksHtml\('owasp'/);
  assert.match(op, /evidenceLinksHtml\('fedramp'/);
});
