import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

function loadBrowserBundle() {
  const sandbox = {
    window: { AgentBox: {} },
    console,
    URL,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Set,
    Map,
    document: {
      createElement: () => ({ textContent: '', innerHTML: '' })
    }
  };
  sandbox.window.window = sandbox.window;
  sandbox.globalThis = sandbox.window;
  vm.createContext(sandbox);
  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/data/codexEntries.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/capstoneData.js',
    'public/js/capstoneHelpers.js',
    'public/js/copyGuard.js',
    'public/js/operatorProfile.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return sandbox.window.AgentBox;
}

test('P0 Layout: Study Bot drawer overlays below 1440px and never shrinks topbar', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.doesNotMatch(css, /body\.study-bot-open \.app-shell/);
  assert.match(css, /@media \(min-width: 1440px\)\s*\{[\s\S]*?body\.study-bot-open \.main-content\s*\{[\s\S]*?padding-right:\s*min\(400px, 100vw\)/);
  assert.match(css, /@media \(max-width: 1200px\) and \(min-width: 961px\)/);
});

test('P0 Layout: Dossier pow-table and compliance-table allow clean wrapping without clipping pills', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.pow-table\s*\{[\s\S]*?min-width:\s*0;/);
  assert.match(css, /\.pow-status-badge\s*\{[\s\S]*?flex-shrink:\s*0;[\s\S]*?white-space:\s*nowrap;/);
  assert.match(css, /\.compliance-table\s*\{[\s\S]*?min-width:\s*0;[\s\S]*?table-layout:\s*fixed;/);
  assert.match(css, /\.room-progress-meta\s*\{[\s\S]*?gap:\s*12px;/);
  assert.match(css, /\.room-progress-count\s*\{[\s\S]*?white-space:\s*nowrap;/);
  assert.match(css, /\.capstone-starter-card \.tag\s*\{[\s\S]*?white-space:\s*nowrap;/);
});

test('Credibility & Links: Footer reads Public Dossier, Dossier uses View Capstone Spec & semantic GitHub links', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /<a href="\/operator\/reference">Example portfolio<\/a>/);
  assert.doesNotMatch(html, /Verified PoW \/ Dossier/);

  const AB = loadBrowserBundle();
  const refHtml = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  assert.match(refHtml, />Verified CI Run<\/a>/);
  assert.doesNotMatch(refHtml, />Open Live Demo<\/a>/);
  assert.match(refHtml, />WestRocky\/agentbox-capstone-template<\/a>/);
  assert.doesNotMatch(refHtml, />https:\/\/github\.com\/WestRocky\/agentbox-capstone-template<\/a>/);
  assert.match(refHtml, /CONTROL MAPPING &amp; ARCHITECTURAL ALIGNMENT TARGETS/);
  assert.match(refHtml, /Control Mapping &amp; Architectural Alignment Targets only/);
});

test('Codex: all 20 Operator Codex cards have authentic code snippets and zero prose duplicates', () => {
  const AB = loadBrowserBundle();
  const entries = AB.CODEX_ENTRIES || [];
  assert.equal(entries.length, 20);
  for (const entry of entries) {
    assert.notEqual(
      entry.goodPattern.trim(),
      entry.rule.trim(),
      `Codex entry ${entry.id} must not duplicate prose rule in goodPattern`
    );
    const lines = entry.goodPattern.split('\n').filter((l) => l.trim().length > 0);
    assert.ok(lines.length >= 3 && lines.length <= 60, `Codex entry ${entry.id} should be 3-60 lines, got ${lines.length}`);
  }
});

test('Tone & De-Gamification: Study Bot placeholder, Capstone heading/pill, Room 08 Principal copy, austere tiers, no internal lore', () => {
  const indexHtml = readFileSync('public/index.html', 'utf8');
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  const appJs = readFileSync('public/js/app.js', 'utf8');
  const labJs = readFileSync('public/js/labs/labEngine.js', 'utf8');
  const pbJs = readFileSync('public/js/data/playbookData.js', 'utf8');
  const AB = loadBrowserBundle();

  assert.match(indexHtml, /placeholder="Ask about evals or CI gates\.\.\."/);
  assert.doesNotMatch(indexHtml, /Ask a beginner question/);

  assert.match(capstoneJs, /<h2>Design-doc prompts \(optional framing only\)<\/h2>/);
  assert.doesNotMatch(capstoneJs, /Beginner starter examples/);

  const domains = (AB.CAPSTONE.starters || []).map((s) => s.domain);
  assert.ok(domains.includes('SMB / Finance'));
  assert.ok(!domains.some((d) => /Small Business \/ Personal Finance/i.test(d)));

  // Austere engineering tiers & zero spiderweb emoji
  const rankNames = (AB.DATA.ranks || []).map((r) => r.name);
  assert.deepEqual(Array.from(rankNames), [
    'Observer',
    'Operator I',
    'Systems Builder',
    'Systems Architect',
    'Reliability Engineer',
    'Principal Agent Engineer'
  ]);
  assert.doesNotMatch(pbJs, /🕸/);

  // Room 08 Principal trade-offs
  assert.match(pbJs, /seccomp\/AppArmor/);
  assert.match(labJs, /seccomp\/AppArmor/);
  assert.match(labJs, /DNS-rebinding TOCTOU/);

  // Zero unexplained internal lore in UI
  for (const forbidden of [
    /GROK BOT SILENT-SKIP/i,
    /7-Day Dead Rule/i,
    /Copy Chief of Staff Update/i,
    /Sunday 10-Minute Review/i,
    />PAGE 7</
  ]) {
    assert.doesNotMatch(appJs, forbidden, `app.js should not contain ${forbidden}`);
  }

  // Personal study pacing notices present in Ops Tracker and Badges & Codex
  assert.match(appJs, /data-personal-pacing-notice/);
  assert.match(appJs, /data-codex-local-notice/);
});
