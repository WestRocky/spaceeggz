import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';

function read(path) {
  return readFileSync(path, 'utf8');
}

test('RFC 9116 security.txt exists with Canonical, Policy, Contact, and valid future Expires', () => {
  const path = 'public/.well-known/security.txt';
  assert.equal(existsSync(path), true, 'public/.well-known/security.txt must exist');
  const txt = read(path);
  assert.match(txt, /^Contact: https:\/\/github\.com\/WestRocky\/spaceeggz\/security\/advisories\/new$/m);
  assert.match(txt, /^Contact: mailto:security@spaceeggz\.com$/m);
  assert.match(txt, /^Canonical: https:\/\/spaceeggz\.com\/\.well-known\/security\.txt$/m);
  assert.match(txt, /^Policy: https:\/\/github\.com\/WestRocky\/spaceeggz\/blob\/main\/SECURITY\.md$/m);
  assert.match(txt, /^Preferred-Languages: en$/m);
  const expMatch = txt.match(/^Expires: (.+)$/m);
  assert.ok(expMatch, 'Expires field present');
  const expiresMs = Date.parse(expMatch[1]);
  assert.ok(Number.isFinite(expiresMs), 'Expires is valid ISO-8601 date');
  assert.ok(expiresMs > Date.now(), 'Expires is in the future');
});

test('#/operator/reference splits Tier 1B and Tier 2 trust boundaries honestly and contains zero Lab 08 strings', () => {
  const op = read('public/js/operatorProfile.js');
  const mappings = read('public/js/data/complianceMappings.js');
  assert.doesNotMatch(op, /Zero-Trust Reviewer Reproducibility \(No Trust in <code>WestRocky<\/code> Required\)/);
  assert.match(op, /Tier 1B — Zero Trust in <code>WestRocky<\/code> \(Public Artifact Verification\)/);
  assert.match(op, /Tier 2 — Pinned Private-Oracle Provenance \(Tamper-Evident Blind Grading\)/);
  assert.match(op, /Explicit Security Trade-Off:/);
  assert.equal(mappings.includes('Lab 08'), false, 'complianceMappings.js should not contain Lab 08');
  assert.ok(mappings.includes('ROOM-08'), 'complianceMappings.js should use ROOM-08');
});

test('/data/live_benchmark.json stays under 10 KB and clarifies unsplit CI artifact SHA-256', () => {
  const bytes = statSync('public/data/live_benchmark.json').size;
  assert.ok(bytes < 10 * 1024, `expected < 10 KB, got ${bytes} bytes`);
  const lb = JSON.parse(read('public/data/live_benchmark.json'));
  assert.equal(lb.multi_tier_expansion_run.ci_artifact_sha256, lb.multi_tier_expansion_run.signed_report_sha256);
  assert.match(lb.multi_tier_expansion_run.ci_artifact_note, /unsplit GitHub Actions artifact/i);
  assert.match(lb.multi_tier_expansion_run.ci_artifact_note, /live_benchmark_traces\.json/);
  assert.equal(lb.multi_tier_expansion.corpus_sha256, 'f5ab58ca298266a843db005d68ff772dedbb41fde1f950a0c59a4585ee954d3b');
});

test('#/room/01/pow through #/room/09/pow are accessible in read-only preview mode while room task locks remain enforced', () => {
  const storage = new Map();
  const mainEl = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
  const locationObj = { hash: '', pathname: '/learning-path', search: '' };
  const ctx = {
    window: {
      AgentBox: {},
      location: locationObj,
      addEventListener: () => {},
      scrollTo: () => {},
      history: {
        replaceState: (_s, _t, url) => { locationObj.pathname = String(url).split('?')[0]; locationObj.hash = ''; },
        pushState: (_s, _t, url) => { locationObj.pathname = String(url).split('?')[0]; locationObj.hash = ''; }
      },
      localStorage: {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => { storage.set(k, String(v)); },
        removeItem: (k) => { storage.delete(k); },
        clear: () => { storage.clear(); }
      },
      sessionStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
      },
      fetch: async () => ({ ok: true, json: async () => ({}) })
    },
    document: {
      title: '',
      body: { dataset: {}, classList: { toggle: () => {}, add: () => {}, remove: () => {} } },
      getElementById: (id) => (id === 'main-content' ? mainEl : null),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    history: null,
    location: locationObj,
    localStorage: null,
    sessionStorage: null,
    console,
    setTimeout,
    clearTimeout,
    URLSearchParams
  };
  ctx.history = ctx.window.history;
  ctx.localStorage = ctx.window.localStorage;
  ctx.sessionStorage = ctx.window.sessionStorage;
  vm.createContext(ctx);
  for (const script of [
    'public/js/data/playbookData.js',
    'public/js/data/powBlueprints.js',
    'public/js/state/store.js',
    'public/js/powBlueprint.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(read(script), ctx, { filename: script });
  }
  const AB = ctx.window.AgentBox;
  for (let i = 1; i <= 9; i++) {
    const id = `room-0${i}`;
    const path = `/room/0${i}/pow`;
    AB.App.openPow(id);
    assert.equal(locationObj.pathname, path, `openPow(${id}) should stay on ${path}`);
    assert.ok(mainEl.innerHTML.includes(`data-pow-readonly-banner="${id}"`), `${id} PoW should render read-only banner`);

    AB.App.openRoom(id);
    assert.equal(locationObj.pathname, `/room/${id.slice(-2)}`, `openRoom(${id}) must open a read-only preview`);
    assert.ok(mainEl.innerHTML.includes(`data-room-preview-banner="${id}"`), `${id} preview banner`);
  }
});

test('#/room/00 contains zero # DEFECT 1 / # DEFECT 2 spoiler comments and realistic naive handler', () => {
  const r00 = read('public/js/room00Lab.js');
  assert.equal(r00.includes('# DEFECT 1'), false);
  assert.equal(r00.includes('# DEFECT 2'), false);
  assert.equal(r00.includes('# DEFECT 3'), false);
  assert.equal(r00.includes('# Fallback on malformed model output'), false);
});

test('#/field-manual includes --pids-limit, non-root user, and microVM isolation guidance (Firecracker / gVisor)', () => {
  const codex = read('public/js/data/codexEntries.js');
  assert.ok(codex.includes('--pids-limit=64'));
  assert.ok(codex.includes('--user 65532:65532'));
  assert.ok(codex.includes('--tmpfs /tmp:rw,noexec,nosuid,size=64m'));
  assert.ok(codex.includes('Firecracker'));
  assert.ok(codex.includes('gVisor'));
  assert.ok(codex.includes('auxiliary hygiene only') || codex.includes('Auxiliary delimiter hygiene only'));
});

test('Sign In modal includes Forgot password? control and inline recovery guidance; Study Bot has privacy notice', () => {
  const html = read('public/index.html');
  assert.ok(html.includes('id="auth-forgot-btn"'));
  assert.ok(html.includes('Forgot password?'));
  assert.ok(html.includes('id="auth-recovery-panel"'));
  assert.ok(html.includes('data-study-bot-privacy'));
  assert.equal(html.includes('Start free'), false);
  assert.equal(html.includes('FREE HANDS-ON LABS'), false);
});

test('public/_redirects does not rewrite /.well-known/security.txt to SPA index.html', () => {
  const redirects = read('public/_redirects');
  assert.doesNotMatch(redirects, /^\/\*\s+\/index\.html/m, 'No catch-all SPA rewrite shadowing /.well-known/security.txt');
  assert.doesNotMatch(redirects, /security\.txt/i);
});

test('#/field-manual eliminates gethostbyname SSRF, unsalted PII sha256, mutable Docker tags, naive Retry-After, and invalid stdlib logging', () => {
  const codex = read('public/js/data/codexEntries.js');
  assert.equal(codex.includes('socket.gethostbyname'), false, 'must not use socket.gethostbyname');
  assert.doesNotMatch(codex, /scrub_span_attributes[\s\S]{0,220}k:\s*hashlib\.sha256\(/, 'must not use unsalted hashlib.sha256 for PII');
  assert.equal(codex.includes('agent-sandbox:pinned'), false, 'must not use mutable :pinned tag');
  assert.ok(codex.includes('socket.getaddrinfo'), 'must resolve IPv4 and IPv6 via getaddrinfo');
  assert.ok(codex.includes('ipv4_mapped'), 'must check IPv4-mapped IPv6 addresses');
  assert.ok(codex.includes('allow_redirects=False'), 'must disable unvalidated redirects');
  assert.ok(codex.includes('hmac.new(kms_key'), 'must use keyed HMAC with KMS key for PII correlation');
  assert.ok(codex.includes('@sha256:'), 'must pin container image by immutable digest');
  assert.ok(codex.includes('parsedate_to_datetime'), 'must parse RFC 7231 HTTP-date Retry-After');
  assert.ok(codex.includes('502') && codex.includes('503') && codex.includes('504'), 'must cover 502/503/504 transient statuses');
  assert.doesNotMatch(codex, /log\.warning\([^)]*error=type\(exc\)/, 'must not pass non-stdlib error= kwarg to log.warning');
  assert.ok(codex.includes('extra={\\"error\\": type(exc).__name__}'), 'must pass valid stdlib extra={} to log.warning');
});

test('#/operator/reference aligns OpenTelemetry FedRAMP citation to ROOM-05 and removes skill extraction lab wording', () => {
  const mappings = read('public/js/data/complianceMappings.js');
  assert.equal(mappings.includes('skill extraction lab'), false);
  assert.equal(mappings.includes('Room 06 OpenTelemetry or Langfuse spans'), false);
  assert.ok(mappings.includes('ROOM-05 (src/metered_router.py) and ROOM-06 (src/observability_gate.py) OpenTelemetry or Langfuse spans'));
});

test('#/command-hq contains zero personal Gmail input and zero FREE HANDS-ON LABS strings', () => {
  const app = read('public/js/app.js');
  const html = read('public/index.html');
  assert.equal(app.includes('personal Gmail input'), false);
  assert.equal(app.includes('FREE HANDS-ON LABS'), false);
  assert.equal(html.includes('FREE HANDS-ON LABS'), false);
  assert.equal(app.includes('SpaceEggz labs, reference harnesses'), false);
});

test('#/capstone Stage 3 documents How to Trigger Tier 2 Blind Grading workflow and offline cosign verification', () => {
  const cap = read('public/js/capstone.js');
  assert.ok(cap.includes('How to Trigger Tier 2 Blind Grading'));
  assert.ok(cap.includes('/api/attestation/external'));
  assert.ok(cap.includes('blind_grade_verdict.json'));
  assert.ok(cap.includes('blind_grade_verdict.sigstore.json'));
  assert.ok(cap.includes('cosign verify-blob'));
  assert.equal(cap.includes('docker pull ghcr.io/westrocky/spaceeggz-grader'), false);
});

test('#/field-manual uses getattr(ip, "ipv4_mapped", None) (no bare ip.ipv4_mapped) and executes Python snippet tests', () => {
  const codex = read('public/js/data/codexEntries.js');
  assert.equal(codex.includes('ip.ipv4_mapped'), false, 'must not use bare ip.ipv4_mapped');
  assert.ok(codex.includes('getattr(ip, \\"ipv4_mapped\\", None) or ip') || codex.includes('getattr(ip, "ipv4_mapped", None) or ip'));
  assert.ok(codex.includes('tzinfo is None'));
  assert.ok(codex.includes('retry_exhausted'));
  const out = execFileSync('python3', ['-m', 'unittest', 'tests/test_field_manual_snippets.py'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.ok(typeof out === 'string');
});

test('#/operator/reference Compliance Crosswalk reconciles ROOM-05/ROOM-06, seccomp proof, LLM03, and ROOM-02', () => {
  const mappings = read('public/js/data/complianceMappings.js');
  assert.equal(mappings.includes('not ingested yet'), false);
  assert.equal(mappings.includes('does not ingest live seccomp'), false);
  assert.equal(mappings.includes('skill extraction room'), false);
  assert.equal(mappings.includes('eval-verify.yml and .github/workflows/agent-evals.yml'), false);
  assert.ok(mappings.includes('sandbox_kernel_proof.json (7e1411db2232)'));
  assert.ok(mappings.includes('ROOM-02 MCP lockfiles & secret-hygiene gate'));
  const r5Idx = mappings.indexOf('"ROOM-05": [');
  const r6Idx = mappings.indexOf('"ROOM-06": [');
  const r7Idx = mappings.indexOf('"ROOM-07": [');
  assert.ok(r5Idx > 0 && r6Idx > r5Idx && r7Idx > r6Idx);
  const r5Block = mappings.slice(r5Idx, r6Idx);
  const r6Block = mappings.slice(r6Idx, r7Idx);
  assert.ok(r5Block.includes('src/metered_router.py'));
  assert.ok(r5Block.includes('tests/test_metered_router.py'));
  assert.equal(mappings.includes('labs/room-05/src/otel_harness.py'), false);
  assert.equal(mappings.includes('labs/room-05/src/budget_breaker.py'), false);
  assert.equal(mappings.includes('tests/test_room05_otel_eval.py'), false);
  assert.equal(mappings.includes('public/js/data/labArtifacts.js'), false);
  assert.ok(r6Block.includes('src/observability_gate.py'));
  assert.ok(r6Block.includes('tests/test_observability_gate.py'));
  assert.ok(r6Block.includes('.github/workflows/room06-gate.yml'));
});

test('#/terms contains zero user-facing "site or labs" wording', () => {
  const app = read('public/js/app.js');
  assert.equal(app.includes('site or labs'), false);
  assert.ok(app.includes('site or rooms'));
});

test('all PoW blueprints (ROOM-00 through ROOM-09) match workflow filenames between tree and receipt schema and include upgraded threat-model requirements', () => {
  const powSrc = read('public/js/data/powBlueprints.js');
  const sandbox = { window: { AgentBox: { provenance_manifest: { commitSha: '6df5a80', workflowRunUrl: 'https://example.com', workflowRunId: '52163383061' } } } };
  vm.runInNewContext(powSrc, sandbox);
  const bp = sandbox.window.AgentBox.POW_BLUEPRINTS;
  assert.equal(bp.roomIds.length, 10);
  for (const roomId of bp.roomIds) {
    const spec = bp.blueprintFor(roomId);
    const treeWorkflow = spec.tree.map((l) => l.trim()).find((l) => l.startsWith('.github/workflows/'));
    assert.ok(treeWorkflow, `${roomId} must declare a .github/workflows/*.yml in tree`);
    assert.equal(
      spec.sampleReceipt.payload.workflow_hash,
      `<sha256 of ${treeWorkflow} at head_sha>`,
      `${roomId} receipt workflow_hash must match tree workflow verbatim`
    );
  }
  const r1 = JSON.stringify(bp.blueprintFor('room-01'));
  assert.ok(r1.includes('non-ASCII UTF-8 business prose'));
  assert.ok(r1.includes('indirect tool-output'));
  const r4 = JSON.stringify(bp.blueprintFor('room-04'));
  assert.ok(r4.includes('cross-tenant thread_id forgery/replay isolation'));
  const r8 = JSON.stringify(bp.blueprintFor('room-08'));
  assert.ok(r8.includes('Firecracker') && r8.includes('gVisor') && r8.includes('Kata'));

  // ROOM-06 PoW contract vs sample receipt reconciliation
  const r6 = bp.blueprintFor('room-06');
  assert.equal(r6.sampleReceipt.payload.workflow_hash, '<sha256 of .github/workflows/room06-gate.yml at head_sha>');
  assert.equal(r6.sampleReceipt.payload.gate_script_hash, null);
  assert.deepEqual(Array.from(r6.sampleReceipt.payload.required_groups), ['test_eval_harness_and_gates', 'test_telemetry_redaction']);
  assert.equal(JSON.stringify(r6).includes('scripts/enforce_eval_gate.py'), false);
  assert.equal(JSON.stringify(r6).includes('eval-verify.yml'), false);

  // Principal-level threat-model refinements on ROOM-02, 03, 05, 07
  const r2 = JSON.stringify(bp.blueprintFor('room-02'));
  assert.ok(r2.includes('tools/call') && r2.includes('Base64'));
  const r3 = JSON.stringify(bp.blueprintFor('room-03'));
  assert.ok(r3.includes('TOCTOU resource-state precondition binding') && r3.includes('jti/nonce') && r3.includes('append-only log anchoring'));
  const r5 = JSON.stringify(bp.blueprintFor('room-05'));
  assert.ok(r5.includes('max_tokens') && r5.includes('fan-out caps') && r5.includes('per-tool-class quotas'));
  const r7 = JSON.stringify(bp.blueprintFor('room-07'));
  assert.ok(r7.includes('post-retrieval source-of-truth ACL re-check') && r7.includes('room07_sanitizer.py') && r7.includes('BM25 IDF'));
});

test('production audit polish: zero agentbox-labs, stackable CI-Verified Artifacts hint, and empty #/capstone badges', () => {
  const app = read('public/js/app.js');
  const capData = read('public/js/data/capstoneData.js');
  const profile = read('public/js/operatorProfile.js');
  assert.equal(app.includes('agentbox-labs'), false);
  assert.equal(capData.includes('agentbox-labs'), false);
  assert.ok(app.includes('agentbox-operator'));
  assert.ok(profile.includes(`<p class="table-scroll-hint table-scroll-hint-stackable">Scroll horizontally →</p>' + window.AgentBox.Provenance.renderTable()`));

  // Render empty #/capstone and verify Stage 2 = NOT STARTED, Stage 4 = AWAITING INPUTS (never EXPORT READY)
  const capSrc = read('public/js/capstone.js');
  const sandbox = {
    window: {
      AgentBox: {
        CAPSTONE: null,
        DATA: { rooms: [] },
        Store: { getRoomProgress: () => ({ complete: false }) },
        Auth: { getUser: () => null },
        Provenance: { renderVerificationNote: () => '' }
      }
    },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    localStorage: { getItem: () => null, setItem: () => {} }
  };
  vm.createContext(sandbox);
  vm.runInContext(capData, sandbox);
  vm.runInContext(capSrc, sandbox);
  const html = sandbox.window.AgentBox.Capstone.render();
  assert.ok(html.includes('NOT STARTED'), 'empty Stage 2 milestones must show NOT STARTED');
  assert.equal(html.includes('>IN PROGRESS<'), false, 'empty Stage 2 milestones must not show IN PROGRESS');
  assert.ok(html.includes('AWAITING INPUTS'), 'empty Stage 4 must show AWAITING INPUTS');
  assert.equal(html.includes('EXPORT READY'), false, 'empty Stage 4 must not render EXPORT READY');
});
