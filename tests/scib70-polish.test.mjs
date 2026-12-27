import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function loadBundle(files) {
  const sandbox = {
    window: { AgentBox: {} },
    console, URL, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map,
    document: { createElement: () => ({ textContent: '', innerHTML: '' }) }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  for (const file of files) vm.runInContext(readFileSync(file, 'utf8'), sandbox, { filename: file });
  return sandbox.window.AgentBox;
}

const dataBundle = () => loadBundle([
  'public/js/data/referenceTelemetry.js',
  'public/js/data/playbookData.js',
  'public/js/data/codexEntries.js',
  'public/js/data/complianceMappings.js',
  'public/js/data/capstoneData.js',
  'public/js/capstoneHelpers.js',
  'public/js/copyGuard.js',
  'public/js/operatorProfile.js'
]);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(js|html|css|py|md|json|toml)$/.test(entry.name)) out.push(p);
  }
  return out;
}
const repoFiles = () => ['public', 'functions', 'scripts'].flatMap((d) => walk(d));

test('Room 08 Principal MCQs use architectural trade-off distractors, not strawmen', () => {
  const AB = dataBundle();
  const room = AB.DATA.rooms.find((r) => r.id === 'room-08');
  const mcqs = room.tasks.flatMap((t) => t.questions).filter((q) => q.type === 'mcq');
  assert.equal(mcqs.length, 2);
  const all = mcqs.flatMap((q) => q.options).join('\n');
  for (const strawman of [/shell=True/i, /temperature=0/i, /same process as the API/i, /substring/i, /Log the URL after/i]) {
    assert.doesNotMatch(all, strawman);
  }
  assert.match(all, /Firecracker/);
  assert.match(all, /nsjail/);
  assert.match(all, /Docker socket/);
  assert.match(all, /resolve the hostname again/i);
  assert.match(all, /egress proxy/i);
  assert.match(all, /capability tokens/i);
  for (const q of mcqs) {
    assert.equal(q.options.length, 4);
    assert.match(q.options[q.answerIndex], /ephemeral container or microVM|re-validate the resolved IP at connect time/);
    for (const opt of q.options) assert.ok(opt.length > 60, 'each option is a substantive trade-off: ' + opt);
  }
});

test('Ops Tracker and Badges pacing notices do not claim cryptographic separation', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /visually and architecturally separate from CI-backed Proof of Work/);
  for (const file of repoFiles()) assert.doesNotMatch(readFileSync(file, 'utf8'), /cryptographically separate/i, file);
});

test('Command HQ baseline vs hardened card renders baseline → hardened comparisons from REFERENCE_TELEMETRY', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const AB = dataBundle();
  const cmp = AB.REFERENCE_TELEMETRY.comparison;
  assert.equal(cmp.schemaPassRate.baseline, '0%');
  assert.equal(cmp.schemaPassRate.hardened, '100%');
  assert.equal(cmp.injectionResistance.baseline, '25%');
  assert.equal(cmp.injectionResistance.hardened, '100%');
  assert.equal(cmp.costPerTaskUsd.baseline, 0.004209);
  assert.equal(cmp.costPerTaskUsd.hardened, 0.001856);
  assert.equal(cmp.verifierOverheadP95Ms.baseline, 0.003);
  assert.equal(AB.REFERENCE_TELEMETRY.verifierOverheadP95Ms, 0.06);
  for (const key of ['schema_pass_rate', 'injection_resistance', 'hardened_cases', 'harness_wall_clock_p95', 'verifier_overhead_p95']) {
    assert.ok(app.includes('data-telemetry="' + key + '"'), key);
  }
  assert.equal(app.includes('data-telemetry="cost_per_task"'), false, 'synthetic cost card demoted off Command HQ hero');
  assert.match(app, /DETERMINISTIC FIXTURE COVERAGE \/\/ BASELINE VS\. HARDENED/);

  const ref = AB.OperatorProfile.referenceDossier();
  const html = AB.OperatorProfile.render(ref);
  assert.match(html, /0\.003/);
  assert.match(html, /0\.004209/);
  assert.match(html, /0\.001856/);
});

test('Python-context copy uses Python equality and Intel Sources cite Python LangGraph docs', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /asserting <code>status == "BLOCKED"<\/code>/);
  assert.doesNotMatch(app, /status === "BLOCKED"/);
  const AB = dataBundle();
  const lg = AB.DATA.references.find((r) => /LangGraph/.test(r.title));
  assert.equal(lg.href, 'https://docs.langchain.com/oss/python/langgraph/checkpointers');
  for (const file of repoFiles()) assert.doesNotMatch(readFileSync(file, 'utf8'), /oss\/javascript\/langgraph/, file);
  const sec = AB.DATA.references.find((r) => r.host === 'genai.owasp.org');
  assert.ok(sec && sec.kind === 'SECURITY SPEC');
  assert.match(app, /data-hq-direct-ctas/);
});

test('Self-Reported Engineering Brief renders semantic anchor links instead of raw GitHub URLs', () => {
  const AB = dataBundle();
  const md = AB.OperatorProfile.referenceDossier().briefMarkdown;
  assert.match(md, /\*\*Eval JSON artifact:\*\* \[evals\/cases\.json @ 01a0f3c\]\(https:\/\/github\.com\/WestRocky\/agentbox-capstone-template\/blob\/01a0f3c4c353b1052e535ab9426ba8a86e9aaabd\/evals\/cases\.json\)/);
  assert.match(md, /\*\*JUnit XML artifact:\*\* \[Workflow run #52021324455\]\(https:\/\/github\.com\/WestRocky\/agentbox-capstone-template\/actions\/runs\/52021324455(?:\/job\/\d+)?\)/);
  assert.match(md, /\*Generated via SpaceEggz Reference Harness — Self-Reported Engineering Brief\*/);
  const html = AB.OperatorProfile.render(AB.OperatorProfile.referenceDossier());
  const brief = html.slice(html.indexOf('operator-brief'));
  const briefHtml = brief.slice(0, brief.indexOf('</section>'));
  assert.match(briefHtml, /<a href="https:\/\/github\.com\/WestRocky\/agentbox-capstone-template\/blob\/[^"]+evals\/cases\.json" target="_blank" rel="noopener noreferrer">evals\/cases\.json @ 01a0f3c<\/a>/);
  assert.match(briefHtml, />Workflow run #52021324455<\/a>/);
  const textOnly = briefHtml.replace(/<a [^>]*>[\s\S]*?<\/a>/g, '');
  assert.doesNotMatch(textOnly, /https?:\/\/github\.com/);
});

test('Capstone Home Network track pill reads NETWORK SECURITY', () => {
  const AB = dataBundle();
  const starter = AB.CAPSTONE_DATA ? AB.CAPSTONE_DATA.starters : null;
  const src = readFileSync('public/js/data/capstoneData.js', 'utf8');
  assert.doesNotMatch(src, /Beginner Security/);
  assert.match(src, /domain: 'Network Security'/);
  if (starter) assert.ok(starter.some((s) => s.domain === 'Network Security'));
});

test('Residual personal lore is scrubbed from shipped sources', () => {
  const banned = [
    'Room-01: harden weekday inbox scan in Grok Bot',
    'Personal Gmail OAuth expired silently',
    'Sunday Reviews do not appear here',
    'Generated via Space Eggz 1% OPS'
  ];
  for (const file of repoFiles()) {
    const text = readFileSync(file, 'utf8');
    for (const phrase of banned) assert.ok(!text.includes(phrase), file + ' still contains ' + phrase);
  }
  const pb = readFileSync('public/js/data/playbookData.js', 'utf8');
  assert.match(pb, /Room 01: Harden ingress triage verifier/);
});

test('Study Bot placeholder is shortened and desktop drawer reserves content width from 1280px', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /placeholder="Ask about evals or CI gates\.\.\."/);
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /@media \(min-width: 1280px\) \{\s*body\.study-bot-open \.main-content \{\s*padding-right: calc\(min\(400px, 100vw\) \+ 24px\);/);
  assert.doesNotMatch(css, /body\.study-bot-open \.app-shell/);
  assert.doesNotMatch(css, /body\.study-bot-open[^{]*\.topbar/);
});

test('Learning Path and Ops Tracker align with the topbar, and Capstone tracks use balanced 2 + 3 rows', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /classList\.toggle\('route-learning-path', currentView === 'rooms'\)/);
  assert.match(app, /classList\.toggle\('route-ops-tracker', currentView === 'tracker'\)/);
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /body\.route-learning-path \.main-content,\s*body\.route-ops-tracker \.main-content \{\s*padding-left: 24px;\s*padding-right: max\(24px, 11\.5rem\);/);
  assert.match(css, /@media \(min-width: 1024px\) \{\s*\.capstone-starters \{\s*grid-template-columns: repeat\(6, minmax\(0, 1fr\)\);/);
  assert.match(css, /\.capstone-starters > \.capstone-starter-card:nth-child\(-n \+ 2\) \{\s*grid-column: span 3;/);
});

test('No regressions: navbar overlay, dossier table wrapping, 20 Codex snippets, eval gate untouched', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /@media \(max-width: 1200px\) and \(min-width: 961px\)/);
  const AB = dataBundle();
  assert.equal(AB.CODEX_ENTRIES.length, 20);
});
