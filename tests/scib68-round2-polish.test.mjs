import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

function walkFiles(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

function loadAppContext({ hash = '#/command-hq', signedIn = false } = {}) {
  const makeEl = (id) => ({
    id,
    innerHTML: '',
    textContent: '',
    hidden: false,
    style: {},
    dataset: {},
    attrs: {},
    classList: {
      set: new Set(),
      toggle(cls, force) {
        if (force === undefined) {
          if (this.set.has(cls)) this.set.delete(cls); else this.set.add(cls);
        } else if (force) this.set.add(cls); else this.set.delete(cls);
      },
      add(cls) { this.set.add(cls); },
      remove(cls) { this.set.delete(cls); },
      contains(cls) { return this.set.has(cls); }
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    removeAttribute(k) { delete this.attrs[k]; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    addEventListener() {}
  });

  const viewRoot = makeEl('view-root');
  const pills = [makeEl('streak-pill'), makeEl('rank-pill')];
  const brandSubs = [makeEl('brand-sub')];
  const body = makeEl('body');
  const storage = {};

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: (k) => storage[k] || null,
      setItem: (k, v) => { storage[k] = String(v); }
    },
    window: {
      AgentBox: {
        Sound: { play() {} },
        Auth: { getUser: () => (signedIn ? { displayName: 'West', handle: 'WestRocky' } : null) },
        generateCapstoneBriefMarkdown: () => ''
      },
      location: { hash },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {}
    },
    document: {
      body,
      addEventListener() {},
      getElementById: (id) => (id === 'main-content' || id === 'view-root' ? viewRoot : makeEl(id)),
      querySelectorAll: (sel) => {
        if (sel.includes('streak-pill')) return pills;
        if (sel.includes('brand-sub')) return brandSubs;
        return [];
      },
      querySelector: () => null
    },
    history: { replaceState() {} }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  sandbox.window.localStorage = sandbox.localStorage;
  vm.createContext(sandbox);

  for (const file of [
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/playbookData.js',
    'public/js/data/badges.js',
    'public/js/data/codexEntries.js',
    'public/js/data/complianceMappings.js',
    'public/js/state/store.js',
    'public/js/labs/labEngine.js',
    'public/js/operatorProfile.js',
    'public/js/room02Lab.js',
    'public/js/room07Lab.js',
    'public/js/room08Lab.js',
    'public/js/roomPhase.js',
    'public/js/utils/viewMode.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox);
  }
  return { sandbox, viewRoot, pills, brandSubs, body, AgentBox: sandbox.window.AgentBox };
}

test('Fix 1: Command HQ and Reference Dossier render identical live-model latency from REFERENCE_TELEMETRY', () => {
  const { AgentBox, viewRoot } = loadAppContext({ hash: '#/command-hq' });
  const tele = AgentBox.REFERENCE_TELEMETRY;
  assert.equal(tele.workflowRunId, '52163383061');
  assert.equal(tele.liveBenchmark.recorded, true);
  assert.equal(tele.liveBenchmark.p95LatencyMs, 500.0);

  AgentBox.App.navigate('dashboard');
  const hqHtml = viewRoot.innerHTML;
  assert.match(hqHtml, /data-telemetry="live_model_e2e_p95"[\s\S]*?P50 242 · P95 500 · P99 1020 ms/);
  assert.ok(hqHtml.includes('Cloudflare Workers AI · @cf/meta/llama-3.1-8b-instruct-fast · n=100'));
  assert.doesNotMatch(hqHtml, /Pending live API benchmark run/);
  assert.doesNotMatch(hqHtml, /Not recorded/);

  const refHtml = AgentBox.OperatorProfile.render(AgentBox.OperatorProfile.referenceDossier());
  assert.match(refHtml, /242\.0 \/ 500\.0 \/ 1020\.0 ms/);
  assert.match(refHtml, /<td>\$0\.0056<\/td>/);
});

test('Fix 2: 5194074759 typo does not appear anywhere in the repository', () => {
  const files = walkFiles('.');
  const hits = [];
  for (const file of files) {
    if (file.endsWith('scib68-round2-polish.test.mjs')) continue;
    const text = readFileSync(file, 'utf8');
    if (text.includes('5194074759')) hits.push(file);
  }
  assert.deepEqual(hits, []);
});

test('Fix 3: cosign verify-blob is collapsed on #/operator/reference and open on attested dossiers', () => {
  const { AgentBox } = loadAppContext();
  const refHtml = AgentBox.OperatorProfile.render(AgentBox.OperatorProfile.referenceDossier());
  assert.match(refHtml, /data-cosign-state="live"/);
  assert.doesNotMatch(refHtml, /<details class="planned-tier2-spec"\s+open/);
  assert.match(refHtml, /Live Keyless OIDC \/ Sigstore Cosign Provenance/);
  assert.match(refHtml, /Tier 2 — Pinned Private-Oracle Provenance \(Tamper-Evident Blind Grading\)/);

  const attested = {
    ...AgentBox.OperatorProfile.referenceDossier(),
    showcase: false,
    shareability: 'public',
    tier2Attestations: [{
      verification_status: 'external_oidc_attested',
      verdict: 'PASS',
      bundle_verified: true,
      oidc_verified: true,
      cosign_verified: true,
      rekor_log_index: '4594276782',
      candidate_repo: 'WestRocky/agentbox-capstone-template',
      candidate_commit_sha: '39f456e6c614fb4a2287f0a61c864392b0a4064c',
      grader_run_url: 'https://github.com/WestRocky/spaceeggz-grader/actions/runs/9'
    }]
  };
  const attHtml = AgentBox.OperatorProfile.render(attested);
  assert.doesNotMatch(attHtml, /class="planned-tier2-spec"/);
  assert.match(attHtml, /<h2>Live Keyless OIDC \/ Sigstore Cosign Provenance<\/h2>/);
});

test('Fix 4: unauthenticated visitors do not see streak/rank/XP pills or 1% OPS on any route', () => {
  for (const hash of ['#/command-hq', '#/rooms', '#/badges', '#/capstone', '#/operator/reference']) {
    const guest = loadAppContext({ hash, signedIn: false });
    guest.AgentBox.App.refreshHud();
    for (const pill of guest.pills) assert.equal(pill.hidden, true, 'guest pill hidden on ' + hash);
    for (const sub of guest.brandSubs) assert.equal(sub.hidden, true, 'guest 1% OPS hidden on ' + hash);
  }
});

test('Fix 5: Skip to Phase 2 targets #phase-2-crucible with 88px scroll-margin-top', () => {
  const { AgentBox, viewRoot } = loadAppContext({ hash: '#/room/08' });
  const solvedAll = {}; for (const r of AgentBox.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; AgentBox.Store.hydrate({ solvedQuestions: solvedAll });
  AgentBox.App.openRoom('room-08');
  const html = viewRoot.innerHTML;
  assert.match(html, /<button type="button" class="phase-jump-link" data-phase-jump="phase-2-crucible"/);
  assert.match(html, /id="phase-2-crucible"/);
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /#phase-2-crucible,\s*\.room-phase-pow \{\s*scroll-margin-top:\s*88px;\s*\}/);
});

test('Fix 6 & 7: Room 08 reward contract is unified and distractors use realistic failure modes', () => {
  const { AgentBox, viewRoot } = loadAppContext({ hash: '#/room/08' });
  const solvedAll = {}; for (const r of AgentBox.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; AgentBox.Store.hydrate({ solvedQuestions: solvedAll });
  AgentBox.App.openRoom('room-08');
  const html = viewRoot.innerHTML;
  const contract = 'Local reward contract:</strong> The Phase 1 Pre-Flight Design Review confirms conceptual readiness only. It does <strong>not</strong> mint <code>DRILL-CHECKPOINT{...}</code> or <code>VERIFIED</code> hiring credentials. Real <code>VERIFIED</code> Proof of Work requires a passing GitHub Actions run executing <code>scripts/enforce_eval_gate.py</code>.';
  const count = html.split(contract).length - 1;
  assert.equal(count, 1, 'Verified Artifact Gate states the exact unified contract');
  assert.match(html, /Local pacing checkpoint only — not hiring evidence/);
  assert.match(html, /Check the hostname once and let the HTTP client resolve DNS again and follow any redirect/);
  assert.match(html, /pin the connection to the validated DNS result|pin the connection to a validated address/);
  assert.doesNotMatch(html, /Allow egress to 169\.254\.169\.254 for instance metadata discovery/);
  assert.doesNotMatch(html, /On the operator laptop over SSH using the production deploy key/);
});

test('Fix 8: Top nav nowrap, Capstone Stage 1 single numbering, Reference badge, PoW table keep-all, and Study Bot guest PoW explanation', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.topbar \{[\s\S]*?flex-wrap:\s*nowrap;[\s\S]*?white-space:\s*nowrap;/);
  assert.match(css, /@media \(max-width: 960px\) \{[\s\S]*?flex-wrap:\s*wrap;/);
  assert.match(css, /\.pow-table \.pow-path-cell[\s\S]*?word-break:\s*keep-all;[\s\S]*?overflow-wrap:\s*normal;/);

  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  assert.match(capstone, /<ol class="capstone-stage-steps">\s*<li><strong>Brief &amp; Starters<\/strong>/);
  assert.doesNotMatch(capstone, /<li><strong>1\. Brief &amp; Starters<\/strong>/);

  const { AgentBox } = loadAppContext();
  const refHtml = AgentBox.OperatorProfile.render(AgentBox.OperatorProfile.referenceDossier());
  assert.match(refHtml, /REFERENCE SHOWCASE \/\/ EXAMPLE PORTFOLIO/);
  assert.doesNotMatch(refHtml, /REFERENCE SAMPLE — 0 VERIFIED/);

  const studyBot = readFileSync('public/js/studyBot.js', 'utf8');
  assert.match(studyBot, /'how does github proof of work work\?':/);
  assert.match(studyBot, /matchPublicStarter/);
});
