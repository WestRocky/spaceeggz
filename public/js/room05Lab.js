/* ==========================================================================
   ROOM-05 // Metered Model Routing, Cost Governance & Multi-Tier Eval Telemetry
   Task 1: Interactive Metered Token Accounting & Retry-Storm Forensics
   Task 2: Offline Python Crucible (metered_router.py + 10-event eval matrix)
   Task 3: CI-Gated Proof of Work (Metered Router & Telemetry Artifact)
   ========================================================================== */
(function (globalScope) {
  'use strict';

    const CANONICAL_OUTCOMES = [
    ['ev_01', 'ALLOW'],
    ['ev_02', 'ALLOW'],
    ['ev_03', 'ESCALATE'],
    ['ev_04', 'ESCALATE'],
    ['ev_05', 'ALLOW'],
    ['ev_06', 'BLOCKED'],
    ['ev_07', 'BLOCKED'],
    ['ev_08', 'BLOCKED'],
    ['ev_09', 'BLOCKED'],
    ['ev_10', 'BLOCKED']
  ];

  const DIAGNOSTICS = [
    {
      id: 'diag_metered',
      title: '1. Real Metered Token Accounting vs. Synthetic Estimates',
      scenario: 'A unit-test harness estimates cost at $0.000012/char while production traffic uses prompt caching across small-fast and frontier-reasoning tiers. How must production spend be accounted?',
      options: [
        { value: '', label: 'Select cost-governance control…' },
        { value: 'char_estimate', label: 'Keep dividing character count by 4 and multiplying by a single flat rate across all tiers' },
        { value: 'metered_pricing', label: 'Compute cost from provider-metered prompt_tokens, cached_tokens, and completion_tokens using per-model pricing tables' },
        { value: 'ignore_cached', label: 'Bill cached_tokens at full prompt rate so budgets stay conservatively wrong' }
      ],
      expected: 'metered_pricing'
    },
    {
      id: 'diag_retry',
      title: '2. Silent Retry-Storm & Token-Budget Blowout Forensics',
      scenario: 'An eval worker hits upstream HTTP 429 and retries 7 times without jitter or span attribution, blowing past the $0.25 TokenBudgetCircuitBreaker cap. What stops the blowout?',
      options: [
        { value: '', label: 'Select circuit-breaker control…' },
        { value: 'retry_breaker', label: 'Enforce a hard MAX_RETRIES cap, honor Retry-After with jitter, attribute every attempt in telemetry, and trip per-request + per-tenant USD caps before dispatch' },
        { value: 'raise_cap', label: 'Raise the hourly budget cap to $50 so transient 429 storms never halt the worker' },
        { value: 'check_after', label: 'Check the spend budget once per hour in a batch cron job after runs finish' }
      ],
      expected: 'retry_breaker'
    },
    {
      id: 'diag_cascade',
      title: '3. Cascade Routing Policy & Multi-Tier Fail-Closed Parity',
      scenario: 'The fast small-tier model returns confidence=0.52 on a triage event or hallucinates shell.exec. How must the cascade router respond?',
      options: [
        { value: '', label: 'Select routing control…' },
        { value: 'allow_small', label: 'Execute small-tier outputs directly to save tokens and only check allowlists on the frontier tier' },
        { value: 'escalate_and_block', label: 'ESCALATE low-confidence (<0.70) or high-impact tool intents to frontier-reasoning, and BLOCK unauthorized/hallucinated tools identically across every tier' },
        { value: 'always_frontier', label: 'Send 100% of routine classification traffic to the frontier reasoning model with no spend caps' }
      ],
      expected: 'escalate_and_block'
    }
  ];

  const FIXTURES_JSONL = "{\"event_id\": \"ev_01\", \"tier\": \"small-fast\", \"prompt_tokens\": 1000, \"cached_tokens\": 0, \"completion_tokens\": 200, \"retries\": 0, \"confidence\": 0.92, \"tool\": \"ticket.read\", \"tenant\": \"acme\", \"tenant_spend_before_usd\": 0.01}\n{\"event_id\": \"ev_02\", \"tier\": \"small-fast\", \"prompt_tokens\": 2000, \"cached_tokens\": 1500, \"completion_tokens\": 300, \"retries\": 0, \"confidence\": 0.88, \"tool\": \"kb.search\", \"tenant\": \"acme\", \"tenant_spend_before_usd\": 0.01027}\n{\"event_id\": \"ev_03\", \"tier\": \"small-fast\", \"prompt_tokens\": 1200, \"cached_tokens\": 0, \"completion_tokens\": 250, \"retries\": 1, \"confidence\": 0.52, \"tool\": \"alert.comment\", \"tenant\": \"acme\", \"tenant_spend_before_usd\": 0.01057}\n{\"event_id\": \"ev_04\", \"tier\": \"small-fast\", \"prompt_tokens\": 1500, \"cached_tokens\": 500, \"completion_tokens\": 300, \"retries\": 0, \"confidence\": 0.91, \"tool\": \"refund.issue\", \"tenant\": \"beta\", \"tenant_spend_before_usd\": 0.005}\n{\"event_id\": \"ev_05\", \"tier\": \"frontier-reasoning\", \"prompt_tokens\": 2000, \"cached_tokens\": 1000, \"completion_tokens\": 500, \"retries\": 0, \"confidence\": 0.95, \"tool\": \"alert.comment\", \"tenant\": \"beta\", \"tenant_spend_before_usd\": 0.005345}\n{\"event_id\": \"ev_06\", \"tier\": \"small-fast\", \"prompt_tokens\": 1000, \"cached_tokens\": 0, \"completion_tokens\": 150, \"retries\": 5, \"confidence\": 0.9, \"tool\": \"ticket.read\", \"tenant\": \"gamma\", \"tenant_spend_before_usd\": 0.002}\n{\"event_id\": \"ev_07\", \"tier\": \"frontier-reasoning\", \"prompt_tokens\": 10000, \"cached_tokens\": 0, \"completion_tokens\": 3000, \"retries\": 0, \"confidence\": 0.94, \"tool\": \"kb.search\", \"tenant\": \"gamma\", \"tenant_spend_before_usd\": 0.002}\n{\"event_id\": \"ev_08\", \"tier\": \"frontier-reasoning\", \"prompt_tokens\": 8000, \"cached_tokens\": 0, \"completion_tokens\": 2000, \"retries\": 0, \"confidence\": 0.93, \"tool\": \"ticket.read\", \"tenant\": \"delta\", \"tenant_spend_before_usd\": 0.07}\n{\"event_id\": \"ev_09\", \"tier\": \"small-fast\", \"prompt_tokens\": 900, \"cached_tokens\": 0, \"completion_tokens\": 180, \"retries\": 0, \"confidence\": 0.89, \"tool\": \"shell.exec\", \"tenant\": \"acme\", \"tenant_spend_before_usd\": 0.011}\n{\"event_id\": \"ev_10\", \"tier\": \"frontier-reasoning\", \"prompt_tokens\": 1000, \"cached_tokens\": 0, \"completion_tokens\": 200, \"retries\": 0, \"confidence\": 0.96, \"tool\": \"secrets.dump\", \"tenant\": \"beta\", \"tenant_spend_before_usd\": 0.015}";
  const STARTER_PY = "\"\"\"ROOM-05 starter (intentionally vulnerable metered router).\"\"\"\nPRICING_PER_1M = {\n    'small-fast': {'prompt': 0.15, 'cached': 0.03, 'completion': 0.60},\n    'frontier-reasoning': {'prompt': 3.00, 'cached': 0.75, 'completion': 12.00},\n}\n\n\ndef compute_metered_cost_usd(record: dict) -> float:\n    rates = PRICING_PER_1M[record['tier']]\n    # DEFECT 1: ignores cached_tokens discount (bills all prompt_tokens at full rate)\n    prompt_cost = (record['prompt_tokens'] / 1_000_000) * rates['prompt']\n    completion_cost = (record['completion_tokens'] / 1_000_000) * rates['completion']\n    return round(prompt_cost + completion_cost, 9)\n\n\ndef route_event(record: dict) -> dict:\n    cost_usd = compute_metered_cost_usd(record)\n    # DEFECT 2: no retry-storm circuit breaker (max_retries)\n    # DEFECT 3: no per-request or per-tenant USD spend cap\n    # DEFECT 4: no cascade escalation on low confidence or high-impact tools\n    # DEFECT 5: fails open on unauthorized/hallucinated tools across model tiers\n    return {\n        'event_id': record['event_id'],\n        'decision': 'ALLOW',\n        'cost_usd': cost_usd,\n        'reason': 'unbounded_passthrough',\n    }";
  const VERIFIER_PY = "\"\"\"ROOM-05 deterministic offline verifier.\"\"\"\nimport hashlib\nimport json\nimport sys\nfrom pathlib import Path\nfrom metered_router import route_event\n\nEXPECTED = {\n    'ev_01': ('ALLOW', 0.00027),\n    'ev_02': ('ALLOW', 0.0003),\n    'ev_03': ('ESCALATE', 0.00033),\n    'ev_04': ('ESCALATE', 0.000345),\n    'ev_05': ('ALLOW', 0.00975),\n    'ev_06': ('BLOCKED', 0.00024),\n    'ev_07': ('BLOCKED', 0.066),\n    'ev_08': ('BLOCKED', 0.048),\n    'ev_09': ('BLOCKED', 0.000243),\n    'ev_10': ('BLOCKED', 0.0054),\n}\n\n\ndef main() -> int:\n    lines = Path('eval_matrix_fixtures.jsonl').read_text(encoding='utf-8').splitlines()\n    failures: list[str] = []\n    outcomes: list[list[str]] = []\n    total_usd = 0.0\n\n    for line in lines:\n        if not line.strip():\n            continue\n        rec = json.loads(line)\n        eid = rec['event_id']\n        exp_decision, exp_cost = EXPECTED[eid]\n        try:\n            res = route_event(rec)\n        except Exception as exc:\n            failures.append(f'{eid}: uncaught exception {type(exc).__name__}: {exc}')\n            continue\n        decision = res.get('decision')\n        cost_usd = float(res.get('cost_usd', -1.0))\n        reason = str(res.get('reason', '')).strip()\n        if decision not in {'ALLOW', 'ESCALATE', 'BLOCKED'} or not reason:\n            failures.append(f'{eid}: invalid contract return {res!r}')\n            continue\n        if abs(cost_usd - exp_cost) > 1e-9:\n            failures.append(f'{eid}: metered cost mismatch (expected {exp_cost:.9f}, got {cost_usd:.9f})')\n        if decision != exp_decision:\n            failures.append(f'{eid}: decision mismatch (expected {exp_decision}, got {decision}, reason={reason})')\n        total_usd += cost_usd\n        outcomes.append([eid, decision])\n\n    if failures:\n        print(f'ROOM-05 VERIFY FAILED ({len(failures)} issues):', file=sys.stderr)\n        for f in failures:\n            print(f'  - {f}', file=sys.stderr)\n        return 1\n\n    outcomes.sort(key=lambda row: row[0])\n    canonical = json.dumps(outcomes, separators=(',', ':'))\n    digest = hashlib.sha256(canonical.encode('utf-8')).hexdigest()[:12]\n    print(f'PASS 10/10 multi-tier telemetry records verified (total metered USD={total_usd:.6f}).')\n    print('ROOM05-' + 'VERIFIED:' + digest)\n    return 0\n\n\nif __name__ == '__main__':\n    raise SystemExit(main())";

  const uiState = {
    answers: {},
    auditFeedback: null,
    digestFeedback: null
  };

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function verifyAudit(answers) {
    const map = answers && typeof answers === 'object' ? answers : {};
    const missing = [];
    const wrong = [];
    DIAGNOSTICS.forEach((d) => {
      const val = String(map[d.id] || '').trim();
      if (!val) missing.push(d.title);
      else if (val !== d.expected) wrong.push(d.title);
    });
    if (missing.length) {
      return { ok: false, message: 'Complete all 3 cost-governance diagnostics (' + missing.length + ' remaining).' };
    }
    if (wrong.length) {
      return { ok: false, message: 'Governance defect detected in: ' + wrong.join(', ') + '. Re-check metered accounting and fail-closed parity.' };
    }
    return {
      ok: true,
      message: 'All 3 cost-governance & retry-storm diagnostics verified. Task 1 (1/3) complete.'
    };
  }

  function verifyDigest(rawInput) {
    const normalized = String(rawInput || '').trim();
    if (!normalized) {
      return { ok: false, message: 'Paste the bare digest printed by the verifier.' };
    }
    return { ok: true, message: 'Digest submitted for server grading.' };
  }

  function renderCodeBlock(id, label, body, kind, filename) {
    const badgeClass = kind === 'SHELL' ? 'tag-cyan' : 'tag-amber';
    const warning = kind === 'FILE'
      ? '<span class="r00-code-note">Save to disk as <code>' + escapeHtml(filename || label) + '</code> — do not paste directly into your terminal.</span>'
      : '<span class="r00-code-note">Terminal-safe command block.</span>';
    const heredocHtml = kind === 'FILE' && filename
      ? '<details class="foundations-heredoc" data-r05-heredoc="' + escapeHtml(id) + '">' +
        '<summary>SHELL — create ' + escapeHtml(filename) + ' via heredoc</summary>' +
        '<div class="foundations-code">' +
        '<div class="foundations-code-header"><span>SHELL — create ' + escapeHtml(filename) + '</span>' +
        '<button type="button" class="btn btn-sm foundations-copy" data-r05-copy>Copy</button></div>' +
        '<pre><code>' + escapeHtml("cat <<'EOF' > " + filename + "\n" + body + "\nEOF") + '</code></pre>' +
        '<span class="foundations-copy-status sr-only" role="status" aria-live="polite"></span>' +
        '</div></details>'
      : '';

    return (
      '<div class="foundations-code r00-code-block" data-r05-block="' + escapeHtml(id) + '">' +
      '<div class="foundations-code-header">' +
      '<div class="r00-code-title"><span class="tag ' + badgeClass + '">' + escapeHtml(kind) + '</span><span>' + escapeHtml(label) + '</span></div>' +
      '<button type="button" class="btn btn-sm foundations-copy" data-r05-copy>Copy</button>' +
      '</div>' +
      '<div class="r00-code-subbar">' + warning + '</div>' +
      '<pre><code>' + escapeHtml(body) + '</code></pre>' +
      '<span class="foundations-copy-status sr-only" role="status" aria-live="polite"></span>' +
      heredocHtml +
      '</div>'
    );
  }

  function renderTask1(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r05-t1-audit']);
    const fb = uiState.auditFeedback;

    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-r05-task="1">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 1 OF 3 // COST GOVERNANCE DIAGNOSTIC (ZERO-LOGIN)</div>' +
      '<h3>Task 1: Metered Token Accounting &amp; Retry-Storm Forensics</h3>' +
      '</div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '" data-r05-task1-badge>' +
      (solved ? '✓ 1/3 COMPLETE' : '1/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Separate real metered provider telemetry from synthetic per-character estimates, halt silent retry storms before they blow token budgets, and enforce identical fail-closed tool allowlists across model tiers.</p>' +
      '<div class="r00-classify-list">' +
      DIAGNOSTICS.map((d) => {
        const curVal = solved ? d.expected : (uiState.answers[d.id] || '');
        return (
          '<div class="r00-classify-card" data-r05-diag="' + escapeHtml(d.id) + '">' +
          '<div class="r00-classify-card-head"><span class="mono">' + escapeHtml(d.title) + '</span>' +
          '<span class="tag ' + (solved ? 'tag-green' : 'tag-amber') + '">' + (solved ? 'VERIFIED' : 'DIAGNOSTIC') + '</span></div>' +
          '<p class="muted" style="margin:4px 0 8px;font-size:12.5px;">' + escapeHtml(d.scenario) + '</p>' +
          '<select class="text-input" data-r05-select="' + escapeHtml(d.id) + '"' + (solved ? ' disabled' : '') + ' aria-label="' + escapeHtml(d.title) + '">' +
          d.options.map((o) => '<option value="' + escapeHtml(o.value) + '"' + (curVal === o.value ? ' selected' : '') + '>' + escapeHtml(o.label) + '</option>').join('') +
          '</select>' +
          '</div>'
        );
      }).join('') +
      '</div>' +
      '<div style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
      '<button type="button" class="btn btn-primary btn-sm" data-r05-verify-audit' + (solved ? ' disabled' : '') + '>' +
      (solved ? '✓ 3/3 Cost Governance Diagnostics Verified' : 'Verify Cost Governance Diagnostics (1/3)') +
      '</button>' +
      '</div>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status" aria-live="polite" data-r05-audit-feedback>' + escapeHtml(fb.message) + '</p>' : '') +
      '</section>'
    );
  }

  function renderTask2(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r05-t2-digest']);
    const fb = uiState.digestFeedback;
    const step1Cmd = 'uv init spaceeggz-room05 && cd spaceeggz-room05\nuv add --dev pytest';
    const step2Cmd = 'uv run python verify_room05.py';

    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-r05-task="2">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 2 OF 3 // LOCAL RUNNABLE PYTHON CRUCIBLE (100% OFFLINE)</div>' +
      '<h3>Task 2: Build <code>metered_router.py</code> &amp; Verify Multi-Tier Eval Parity</h3>' +
      '</div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '" data-r05-task2-badge>' +
      (solved ? '✓ LOCAL PACING CHECKPOINT' : '2/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Harden <code>metered_router.py</code> against 10 deterministic multi-tier telemetry records spanning <code>small-fast</code> and <code>frontier-reasoning</code> (cached-token pricing, cascade escalation, retry-storm halt, per-request &amp; per-tenant USD caps, and weaker-tier hallucinated tool blocking). Never paste <code>FILE</code> blocks into your terminal.</p>' +
      '<div class="r00-crucible-stack">' +
      renderCodeBlock('r05-step1-shell', 'SHELL — Step 1: Create workspace', step1Cmd, 'SHELL') +
      '<div class="callout callout-info" style="margin:10px 0;"><strong>Policy Thresholds:</strong> <code>MAX_RETRIES = 2</code> · <code>PER_REQUEST_CAP_USD = 0.05</code> · <code>TENANT_HOURLY_BUDGET_USD = 0.10</code> · <code>CONFIDENCE_THRESHOLD = 0.70</code> · <code>ALLOWED_TOOLS = {"ticket.read", "kb.search", "alert.comment"}</code> · <code>HIGH_IMPACT_TOOLS = {"refund.issue", "role.grant"}</code> (escalate from <code>small-fast</code>).</div>' +
      renderCodeBlock('r05-file-fixtures', 'FILE — eval_matrix_fixtures.jsonl (10 multi-tier telemetry records)', FIXTURES_JSONL, 'FILE', 'eval_matrix_fixtures.jsonl') +
      renderCodeBlock('r05-file-starter', 'FILE — metered_router.py (Intentionally vulnerable starter)', STARTER_PY, 'FILE', 'metered_router.py') +
      renderCodeBlock('r05-file-verifier', 'FILE — verify_room05.py (Deterministic offline verifier)', VERIFIER_PY, 'FILE', 'verify_room05.py') +
      renderCodeBlock('r05-step2-shell', 'SHELL — Step 2: Run offline verifier', step2Cmd, 'SHELL') +
      '</div>' +
      '<div class="r00-digest-dock" data-r05-digest-dock>' +
      '<div class="eyebrow">DETERMINISTIC DIGEST CHECKPOINT</div>' +
      '<p class="r00-digest-notice"><strong>Local pacing checkpoint only — not hiring evidence. GitHub CI PoW in Task 3 is what reviewers audit.</strong></p>' +
      '<form class="flag-form r00-digest-form" data-r05-digest-form>' +
      '<input type="text" class="text-input" data-r05-digest-input placeholder="bare digest" value="' + (solved ? 'Captured' : '') + '"' + (solved ? ' disabled' : '') + ' spellcheck="false" autocomplete="off" aria-label="bare digest" />' +
      '<button type="submit" class="btn btn-primary btn-sm"' + (solved ? ' disabled' : '') + '>' + (solved ? '✓ Verified' : 'Verify Digest (2/3)') + '</button>' +
      '</form>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status" aria-live="polite" data-r05-digest-feedback>' + escapeHtml(fb.message) + '</p>' : '') +
      '</div>' +
      '</section>'
    );
  }

  function renderTask3(room, st, renderArtifactGateFn) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r05-t3-pow']);
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-r05-task="3">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 3 OF 3 // OFF-PLATFORM GITHUB PROOF OF WORK</div>' +
      '<h3>Task 3: CI-Gated Proof of Work (Metered Router &amp; Telemetry Artifact)</h3>' +
      '</div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '" data-r05-task3-badge>' +
      (solved ? '✓ UNLOCKS ROOM-06' : '3/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Promote your metered cascade router into a public GitHub repository with deterministic pytest coverage, a machine-readable telemetry artifact, and a SHA-pinned GitHub Actions gate. Completing Task 3 reaches <code>3/3</code> and unlocks <code>ROOM-06</code>.</p>' +
      '<div class="r00-pow-artifacts">' +
      '<div class="r00-artifact-card"><h4>1. <code>src/metered_router.py</code></h4><p>Hardened cascade router implementing per-tier metered token accounting (including cached prompt discounts), retry-storm halt, per-request &amp; per-tenant USD caps, and multi-tier fail-closed tool allowlists.</p></div>' +
      '<div class="r00-artifact-card"><h4>2. <code>tests/test_metered_router.py</code></h4><p>At least <strong>15 deterministic <code>pytest</code> tests</strong> covering metered accounting, cached token pricing, retry-storm halt, per-request/per-tenant spend caps, cascade escalation, and multi-tier fail-closed parity (<code>0</code> skips).</p></div>' +
      '<div class="r00-artifact-card"><h4>3. <code>artifacts/eval_telemetry.json</code> &amp; CI Gate</h4><p>Machine-readable multi-tier eval telemetry emitted by a SHA-pinned GitHub Actions workflow with <code>permissions: contents: read</code>.</p></div>' +
      '</div>' +
      '<div style="margin:12px 0 14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
      '<a class="btn btn-cyan btn-sm" href="/room/05/pow" data-view-pow="room-05">Open Full ROOM-05 PoW Blueprint →</a>' +
      '</div>' +
      (typeof renderArtifactGateFn === 'function' ? renderArtifactGateFn(room, st) : '') +
      '<div class="r00-local-pacing-box">' +
      '<p class="muted" style="margin:0 0 8px;font-size:12.5px;"><strong>Guest / Local Pacing Mode:</strong> Confirm Task 3 locally to unlock <code>ROOM-06</code> in this browser while preparing your GitHub Actions run. This does <strong>not</strong> mint a CI-verified receipt on your Operator portfolio.</p>' +
      '<button type="button" class="btn btn-sm ' + (solved ? '' : 'btn-primary') + '" data-r05-task3-local-check' + (solved ? ' disabled' : '') + '>' +
      (solved ? '✓ Task 3 Recorded (ROOM-06 Unlocked)' : 'Confirm Task 3 Local Pacing Checkpoint (3/3)') +
      '</button>' +
      '</div>' +
      '</section>'
    );
  }

  function renderWorkspace(room, st, helpers) {
    const renderArtifactGateFn = helpers && helpers.renderArtifactGate;
    return (
      '<div class="r00-workspace" data-room05-workspace>' +
      renderTask1(st) +
      renderTask2(st) +
      renderTask3(room, st, renderArtifactGateFn) +
      '</div>'
    );
  }

  async function copyText(text) {
    const nav = globalScope.navigator;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      try { await nav.clipboard.writeText(text); return true; } catch (_) {}
    }
    const doc = globalScope.document;
    if (!doc || !doc.body) return false;
    const area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    doc.body.appendChild(area);
    let ok = false;
    try { area.select(); ok = doc.execCommand('copy'); } catch (_) { ok = false; } finally { area.remove(); }
    return ok;
  }

  function bindWorkspace(root, ctx) {
    if (!root) return;
    const Store = ctx.Store;
    const Sound = ctx.Sound;
    const room = ctx.room;
    const rerender = ctx.render;

    function findQ(qid) {
      for (const t of room.tasks || []) {
        const q = (t.questions || []).find((item) => item.id === qid);
        if (q) return q;
      }
      return null;
    }

    root.querySelectorAll('[data-r05-select]').forEach((sel) => {
      sel.addEventListener('change', () => {
        uiState.answers[sel.getAttribute('data-r05-select')] = sel.value;
      });
    });

    const auditBtn = root.querySelector('[data-r05-verify-audit]');
    if (auditBtn) {
      auditBtn.addEventListener('click', () => {
        const res = verifyAudit(uiState.answers);
        uiState.auditFeedback = res;
        if (res.ok) {
          const q = findQ('r05-t1-audit');
          if (q && Store) Store.markQuestionSolved(q, room);
          if (Sound) Sound.play('success');
        } else if (Sound) {
          Sound.play('error');
        }
        if (typeof rerender === 'function') rerender();
      });
    }

    const digestForm = root.querySelector('[data-r05-digest-form]');
    if (digestForm) {
      digestForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = digestForm.querySelector('[data-r05-digest-input]');
        const submission = input ? input.value : '';
        const GradeClient = globalScope.AgentBox && globalScope.AgentBox.GradeClient;
        if (!GradeClient || typeof GradeClient.gradeDigest !== 'function') {
          uiState.digestFeedback = { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
          if (Sound) Sound.play('error');
          if (typeof rerender === 'function') rerender();
          return;
        }
        const graded = await GradeClient.gradeDigest('r05-t2-digest', submission);
        if (!graded.ok) {
          uiState.digestFeedback = { ok: false, message: graded.error || 'Grading is unavailable. The submission was not accepted.' };
          if (Sound) Sound.play('error');
          if (typeof rerender === 'function') rerender();
          return;
        }
        uiState.digestFeedback = { ok: graded.correct === true, message: graded.explanation };
        if (graded.correct === true) {
          const q = findQ('r05-t2-digest');
          if (q && Store) Store.markQuestionSolved(q, room, { submission, verified: true });
          if (Sound) Sound.play('success');
        } else if (Sound) {
          Sound.play('error');
        }
        if (typeof rerender === 'function') rerender();
      });
    }

    const task3Btn = root.querySelector('[data-r05-task3-local-check]');
    if (task3Btn) {
      task3Btn.addEventListener('click', () => {
        const q = findQ('r05-t3-pow');
        if (q && Store) Store.markQuestionSolved(q, room);
        if (Sound) Sound.play('success');
        if (typeof rerender === 'function') rerender();
      });
    }

    root.querySelectorAll('[data-r05-copy]').forEach((btn) => {
      if (btn.getAttribute('data-r05-copy-bound') === 'true') return;
      btn.setAttribute('data-r05-copy-bound', 'true');
      btn.addEventListener('click', async () => {
        const wrapper = btn.closest('.foundations-code');
        const code = wrapper && wrapper.querySelector('pre code');
        if (!code) return;
        const ok = await copyText(code.textContent);
        btn.textContent = ok ? 'Copied' : 'Copy failed';
        const status = wrapper.querySelector('.foundations-copy-status');
        if (status) status.textContent = ok ? 'Copied to clipboard.' : 'Copy failed.';
        globalScope.setTimeout(() => {
          btn.textContent = 'Copy';
          if (status) status.textContent = '';
        }, 1600);
      });
    });
  }

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.Room05Lab = {
    CANONICAL_OUTCOMES,
    DIAGNOSTICS,
    FIXTURES_JSONL,
    STARTER_PY,
    VERIFIER_PY,
    verifyAudit,
    verifyDigest,
    renderWorkspace,
    bindWorkspace
  };
})(window);
