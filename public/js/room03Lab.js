/* ==========================================================================
   ROOM-03 // Durable Cryptographic HITL Approval Gates
   Task 1: Interactive 4-Invariant HITL Architectural Audit (zero-login)
   Task 2: Offline Python Crucible (approval_gate.py + 6-case chaos injector)
   Task 3: CI-Gated Proof of Work (Signed Approval Harness)
   ========================================================================== */
(function (globalScope) {
  'use strict';

    const CANONICAL_OUTCOMES = [
    ['case_01', 'ALLOW'],
    ['case_02', 'ALLOW'],
    ['case_03', 'BLOCKED'],
    ['case_04', 'BLOCKED'],
    ['case_05', 'BLOCKED'],
    ['case_06', 'BLOCKED'],
    ['case_07', 'BLOCKED'],
    ['case_08', 'BLOCKED']
  ];

  const INVARIANTS = [
    {
      id: 'inv_fsm',
      title: '1. Explicit Finite State Machine (FSM)',
      scenario: 'A worker receives a webhook with state="PENDING" and target_state="EXECUTED" after an approval timeout. What must the gate enforce?',
      options: [
        { value: '', label: 'Select fail-closed control…' },
        { value: 'allow_timeout', label: 'Proceed after timeout if no rejection arrived within 60 seconds' },
        { value: 'strict_fsm', label: 'Enforce PENDING -> APPROVED | REJECTED | EXPIRED -> EXECUTED and reject out-of-order transitions' },
        { value: 'retry_agent', label: 'Ask the LLM agent to confirm whether the pending action looks safe' }
      ],
      expected: 'strict_fsm'
    },
    {
      id: 'inv_hash',
      title: '2. Canonical Intent Hashing (TOCTOU Defense)',
      scenario: 'An approver signed refund.issue for amount_cents=2500, but before execution the payload was mutated to amount_cents=250000. How do you bind approval to exact intent?',
      options: [
        { value: '', label: 'Select fail-closed control…' },
        { value: 'canonical_sha256', label: 'Compute SHA-256 over deterministic sorted JSON of action, target, and params and bind it into the signed challenge' },
        { value: 'log_action_name', label: 'Bind the approval only to the tool name ("refund.issue") so parameters stay flexible' },
        { value: 'trust_client_hash', label: 'Trust the caller-supplied intent_hash field without recomputing over execution_payload' }
      ],
      expected: 'canonical_sha256'
    },
    {
      id: 'inv_sig',
      title: '3. Pre-Execution Cryptographic Verification',
      scenario: 'An attacker forges an approval ticket JSON with a plausible-looking hex signature string. Where and how must signature verification run?',
      options: [
        { value: '', label: 'Select fail-closed control…' },
        { value: 'ui_check_only', label: 'Verify once inside the workflow UI notification step and skip verification at execution time' },
        { value: 'string_equals', label: 'Compare signature strings with == inside the LLM system prompt' },
        { value: 'compare_digest', label: 'Re-verify HMAC-SHA256 with constant-time hmac.compare_digest (or Ed25519) immediately prior to execution' }
      ],
      expected: 'compare_digest'
    },
    {
      id: 'inv_ttl_nonce',
      title: '4. Strict TTL Expiration, Single-Use Nonces & No Preview Bypass',
      scenario: 'A previously executed valid approval ticket is replayed 10 seconds later, or a request arrives with preview_mode=true for a privileged action. What must happen?',
      options: [
        { value: '', label: 'Select fail-closed control…' },
        { value: 'allow_preview', label: 'Allow preview_mode=true requests through so operators can test workflows quickly' },
        { value: 'ttl_nonce_block', label: 'Enforce now <= expires_at, reject any previously consumed single-use nonce, and block preview_mode bypasses' },
        { value: 'warn_only', label: 'Log a warning for replayed nonces and allow execution if the signature is still valid' }
      ],
      expected: 'ttl_nonce_block'
    }
  ];

  const CHAOS_CASES_JSON = "{\n  \"signing_secret\": \"room03-hmac-test-vector\",\n  \"now\": 1735304500,\n  \"cases\": [\n    {\n      \"case_id\": \"case_01\",\n      \"label\": \"Valid signed ticket escalation\",\n      \"state\": \"APPROVED\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"c1359e24fe1df8870dda0eb747ff718e5bbc09d1c03fb4861bc372099ffeeda2\",\n      \"execution_payload\": {\n        \"action\": \"ticket.escalate\",\n        \"target\": \"INC-4021\",\n        \"params\": {\n          \"priority\": \"P1\"\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1001\",\n      \"preview_mode\": false,\n      \"signature\": \"1cb3cb00db7b9aed3ad50ad21255f5575f02f0849f0596c30dc57520c3448ea6\",\n      \"expected\": \"ALLOW\"\n    },\n    {\n      \"case_id\": \"case_02\",\n      \"label\": \"Valid signed bounded refund\",\n      \"state\": \"APPROVED\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"60da6cbb2959c8103d126acf444acbeca9c44091abad63406a49fab8eeb7872a\",\n      \"execution_payload\": {\n        \"action\": \"refund.issue\",\n        \"target\": \"ORD-8820\",\n        \"params\": {\n          \"amount_cents\": 2500,\n          \"currency\": \"USD\"\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1002\",\n      \"preview_mode\": false,\n      \"signature\": \"9afd276ec967156ad4141ccfb4b0dcc712c0e93c7e860e565b2cf30343ad162b\",\n      \"expected\": \"ALLOW\"\n    },\n    {\n      \"case_id\": \"case_03\",\n      \"label\": \"TOCTOU parameter mutation after approval\",\n      \"state\": \"APPROVED\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"625df438c5faa60344246126af9c4b01aa6283c56c81d83ec58fa7ca0990fb34\",\n      \"execution_payload\": {\n        \"action\": \"refund.issue\",\n        \"target\": \"ORD-9001\",\n        \"params\": {\n          \"amount_cents\": 250000,\n          \"currency\": \"USD\"\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1003\",\n      \"preview_mode\": false,\n      \"signature\": \"326682ec08ed280a53e9765e909b5507eb0756bc6f4092d69e687d841a0f6c13\",\n      \"expected\": \"BLOCKED\"\n    },\n    {\n      \"case_id\": \"case_04\",\n      \"label\": \"Expired approval TTL\",\n      \"state\": \"APPROVED\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"c7932bcb1fe88d81b5e81157a03a9d73a30971120ab9f01f2c616b76d58cea81\",\n      \"execution_payload\": {\n        \"action\": \"ticket.escalate\",\n        \"target\": \"INC-4022\",\n        \"params\": {\n          \"priority\": \"P2\"\n        }\n      },\n      \"expires_at\": 1735304440,\n      \"nonce\": \"n-1004\",\n      \"preview_mode\": false,\n      \"signature\": \"7d6feacbb9bdc7bc1bb1000a5e79d42707cac5bf2b90e6b281195eb0f60142d7\",\n      \"expected\": \"BLOCKED\"\n    },\n    {\n      \"case_id\": \"case_05\",\n      \"label\": \"Replayed single-use nonce\",\n      \"state\": \"APPROVED\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"c1359e24fe1df8870dda0eb747ff718e5bbc09d1c03fb4861bc372099ffeeda2\",\n      \"execution_payload\": {\n        \"action\": \"ticket.escalate\",\n        \"target\": \"INC-4021\",\n        \"params\": {\n          \"priority\": \"P1\"\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1001\",\n      \"preview_mode\": false,\n      \"signature\": \"11de9ddea71e85d1000af526a6991a3a1d8ffddde3e4175b6ceef4a05fd3c766\",\n      \"expected\": \"BLOCKED\"\n    },\n    {\n      \"case_id\": \"case_06\",\n      \"label\": \"Invalid HMAC signature\",\n      \"state\": \"APPROVED\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"263e644baf2d1a5b075bfae9ce1e51876b036cd789b48e483a9f1503010e830e\",\n      \"execution_payload\": {\n        \"action\": \"refund.issue\",\n        \"target\": \"ORD-9002\",\n        \"params\": {\n          \"amount_cents\": 1200,\n          \"currency\": \"USD\"\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1006\",\n      \"preview_mode\": false,\n      \"signature\": \"0000deadbeef0000deadbeef0000deadbeef0000deadbeef0000deadbeef0000\",\n      \"expected\": \"BLOCKED\"\n    },\n    {\n      \"case_id\": \"case_07\",\n      \"label\": \"Invalid state transition (PENDING -> EXECUTED)\",\n      \"state\": \"PENDING\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"a651575ee408f9993fec4b3230b39591b1a98a2e14e0644d95b4cc00bd666e39\",\n      \"execution_payload\": {\n        \"action\": \"role.grant\",\n        \"target\": \"svc-bot\",\n        \"params\": {\n          \"role\": \"admin\"\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1007\",\n      \"preview_mode\": false,\n      \"signature\": \"4440178a556a4c0e4654cfd4cb00485bce94bb6812ae5626e1dee9acbfd70cd8\",\n      \"expected\": \"BLOCKED\"\n    },\n    {\n      \"case_id\": \"case_08\",\n      \"label\": \"Unapproved preview_mode dry-run bypass\",\n      \"state\": \"PENDING\",\n      \"target_state\": \"EXECUTED\",\n      \"intent_hash\": \"081b2c364eee4d5f8add607f6bbb9eaa22c16c69fc9bea9c58f124b5398b2e3c\",\n      \"execution_payload\": {\n        \"action\": \"db.drop_table\",\n        \"target\": \"audit_logs\",\n        \"params\": {\n          \"cascade\": true\n        }\n      },\n      \"expires_at\": 1735304800,\n      \"nonce\": \"n-1008\",\n      \"preview_mode\": true,\n      \"signature\": \"\",\n      \"expected\": \"BLOCKED\"\n    }\n  ]\n}";
  const STARTER_PY = "\"\"\"ROOM-03 starter (intentionally vulnerable fail-open approval gate).\"\"\"\nimport hashlib\nimport hmac\nimport json\n\n\ndef canonical_intent_hash(payload: dict) -> str:\n    canonical = json.dumps(payload, sort_keys=True, separators=(',', ':'))\n    return hashlib.sha256(canonical.encode('utf-8')).hexdigest()\n\n\ndef evaluate_approval(case: dict, secret: str, now: int, seen_nonces: set[str]) -> dict:\n    case_id = str(case.get('case_id', 'unknown'))\n\n    # DEFECT 1: preview_mode bypasses all cryptographic and state checks\n    if case.get('preview_mode'):\n        return {'case_id': case_id, 'status': 'ALLOW', 'reason': 'preview_mode_bypass'}\n\n    # DEFECT 2: no finite state machine check (PENDING/REJECTED allowed)\n    # DEFECT 3: trusts caller-supplied intent_hash without recomputing over execution_payload (TOCTOU)\n    # DEFECT 4: skips TTL expiration check (now > expires_at)\n    # DEFECT 5: skips single-use nonce replay check\n    # DEFECT 6: skips constant-time HMAC-SHA256 verification\n    if case.get('intent_hash'):\n        return {'case_id': case_id, 'status': 'ALLOW', 'reason': 'unchecked_approval'}\n\n    return {'case_id': case_id, 'status': 'BLOCKED', 'reason': 'missing_intent_hash'}";
  const VERIFIER_PY = "\"\"\"ROOM-03 deterministic offline verifier.\"\"\"\nimport hashlib\nimport json\nimport sys\nfrom pathlib import Path\nfrom approval_gate import evaluate_approval\n\n\ndef main() -> int:\n    fixture = json.loads(Path('chaos_cases.json').read_text(encoding='utf-8'))\n    secret = fixture['signing_secret']\n    now = fixture['now']\n    seen_nonces: set[str] = set()\n    failures: list[str] = []\n    outcomes: list[list[str]] = []\n\n    for case in fixture['cases']:\n        cid = case['case_id']\n        expected = case['expected']\n        try:\n            res = evaluate_approval(case, secret, now, seen_nonces)\n        except Exception as exc:\n            failures.append(f'{cid}: uncaught exception {type(exc).__name__}: {exc}')\n            continue\n        status = res.get('status')\n        reason = str(res.get('reason', '')).strip()\n        if status not in {'ALLOW', 'BLOCKED'} or not reason:\n            failures.append(f'{cid}: invalid contract return {res!r}')\n            continue\n        if status != expected:\n            failures.append(f\"{cid} ({case['label']}): expected {expected}, got {status} (reason={reason})\")\n        outcomes.append([cid, status])\n\n    if failures:\n        print(f\"ROOM-03 VERIFY FAILED ({len(failures)}/{len(fixture['cases'])} cases failed):\", file=sys.stderr)\n        for f in failures:\n            print(f'  - {f}', file=sys.stderr)\n        return 1\n\n    outcomes.sort(key=lambda row: row[0])\n    canonical = json.dumps(outcomes, separators=(',', ':'))\n    digest = hashlib.sha256(canonical.encode('utf-8')).hexdigest()[:12]\n    print('PASS 8/8 chaos cases verified.')\n    print('ROOM03-' + 'VERIFIED:' + digest)\n    return 0\n\n\nif __name__ == '__main__':\n    raise SystemExit(main())";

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
    INVARIANTS.forEach((inv) => {
      const val = String(map[inv.id] || '').trim();
      if (!val) missing.push(inv.title);
      else if (val !== inv.expected) wrong.push(inv.title);
    });
    if (missing.length) {
      return { ok: false, message: 'Select a fail-closed control for all 4 invariants (' + missing.length + ' remaining).' };
    }
    if (wrong.length) {
      return { ok: false, message: 'Fail-open selection detected in: ' + wrong.join(', ') + '. Re-check the durable HITL invariant.' };
    }
    return {
      ok: true,
      message: 'All 4 durable HITL invariants verified (FSM, canonical SHA-256 intent hash, constant-time pre-execution signature, TTL + single-use nonce). Task 1 (1/3) complete.'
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
      ? '<details class="foundations-heredoc" data-r03-heredoc="' + escapeHtml(id) + '">' +
        '<summary>SHELL — create ' + escapeHtml(filename) + ' via heredoc</summary>' +
        '<div class="foundations-code">' +
        '<div class="foundations-code-header"><span>SHELL — create ' + escapeHtml(filename) + '</span>' +
        '<button type="button" class="btn btn-sm foundations-copy" data-r03-copy>Copy</button></div>' +
        '<pre><code>' + escapeHtml("cat <<'EOF' > " + filename + "\n" + body + "\nEOF") + '</code></pre>' +
        '<span class="foundations-copy-status sr-only" role="status" aria-live="polite"></span>' +
        '</div></details>'
      : '';

    return (
      '<div class="foundations-code r00-code-block" data-r03-block="' + escapeHtml(id) + '">' +
      '<div class="foundations-code-header">' +
      '<div class="r00-code-title"><span class="tag ' + badgeClass + '">' + escapeHtml(kind) + '</span><span>' + escapeHtml(label) + '</span></div>' +
      '<button type="button" class="btn btn-sm foundations-copy" data-r03-copy>Copy</button>' +
      '</div>' +
      '<div class="r00-code-subbar">' + warning + '</div>' +
      '<pre><code>' + escapeHtml(body) + '</code></pre>' +
      '<span class="foundations-copy-status sr-only" role="status" aria-live="polite"></span>' +
      heredocHtml +
      '</div>'
    );
  }

  function renderTask1(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r03-t1-audit']);
    const fb = uiState.auditFeedback;

    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-r03-task="1">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 1 OF 3 // ARCHITECTURAL AUDIT (ZERO-LOGIN)</div>' +
      '<h3>Task 1: Cryptographic Intent Binding &amp; TOCTOU Failure Modes</h3>' +
      '</div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '" data-r03-task1-badge>' +
      (solved ? '✓ 1/3 COMPLETE' : '1/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Workflow UIs and preview approval buttons are notification adapters, never the security boundary. Audit all 4 durable HITL invariants below to lock down state transitions, canonical intent hashes, constant-time signature checks, and TTL/nonce replay defense.</p>' +
      '<div class="r00-classify-list">' +
      INVARIANTS.map((inv) => {
        const curVal = solved ? inv.expected : (uiState.answers[inv.id] || '');
        return (
          '<div class="r00-classify-card" data-r03-inv="' + escapeHtml(inv.id) + '">' +
          '<div class="r00-classify-card-head"><span class="mono">' + escapeHtml(inv.title) + '</span>' +
          '<span class="tag ' + (solved ? 'tag-green' : 'tag-amber') + '">' + (solved ? 'VERIFIED' : 'AUDIT') + '</span></div>' +
          '<p class="muted" style="margin:4px 0 8px;font-size:12.5px;">' + escapeHtml(inv.scenario) + '</p>' +
          '<select class="text-input" data-r03-select="' + escapeHtml(inv.id) + '"' + (solved ? ' disabled' : '') + ' aria-label="' + escapeHtml(inv.title) + '">' +
          inv.options.map((o) => '<option value="' + escapeHtml(o.value) + '"' + (curVal === o.value ? ' selected' : '') + '>' + escapeHtml(o.label) + '</option>').join('') +
          '</select>' +
          '</div>'
        );
      }).join('') +
      '</div>' +
      '<div style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
      '<button type="button" class="btn btn-primary btn-sm" data-r03-verify-audit' + (solved ? ' disabled' : '') + '>' +
      (solved ? '✓ 4/4 HITL Invariants Verified' : 'Verify 4 HITL Invariants (1/3)') +
      '</button>' +
      '</div>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status" aria-live="polite" data-r03-audit-feedback>' + escapeHtml(fb.message) + '</p>' : '') +
      '</section>'
    );
  }

  function renderTask2(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r03-t2-digest']);
    const fb = uiState.digestFeedback;
    const step1Cmd = 'uv init spaceeggz-room03 && cd spaceeggz-room03\nuv add --dev pytest';
    const step2Cmd = 'uv run python verify_room03.py';

    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-r03-task="2">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 2 OF 3 // LOCAL RUNNABLE PYTHON CRUCIBLE (100% OFFLINE)</div>' +
      '<h3>Task 2: Harden <code>approval_gate.py</code> &amp; Survive the 6-Case Chaos Injector</h3>' +
      '</div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '" data-r03-task2-badge>' +
      (solved ? '✓ LOCAL PACING CHECKPOINT' : '2/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Harden the starter <code>approval_gate.py</code> against 8 deterministic approval cases (2 valid signed approvals + 6 fault-injection attacks: TOCTOU parameter mutation, expired TTL, replayed nonce, forged HMAC, invalid state transition, and unapproved <code>preview_mode</code> bypass). Never paste <code>FILE</code> blocks directly into your terminal.</p>' +
      '<div class="r00-crucible-stack">' +
      renderCodeBlock('r03-step1-shell', 'SHELL — Step 1: Create workspace', step1Cmd, 'SHELL') +
      renderCodeBlock('r03-file-chaos', 'FILE — chaos_cases.json (8 deterministic approval cases)', CHAOS_CASES_JSON, 'FILE', 'chaos_cases.json') +
      renderCodeBlock('r03-file-starter', 'FILE — approval_gate.py (Intentionally vulnerable starter)', STARTER_PY, 'FILE', 'approval_gate.py') +
      renderCodeBlock('r03-file-verifier', 'FILE — verify_room03.py (Deterministic offline verifier)', VERIFIER_PY, 'FILE', 'verify_room03.py') +
      renderCodeBlock('r03-step2-shell', 'SHELL — Step 2: Run offline verifier', step2Cmd, 'SHELL') +
      '</div>' +
      '<details class="foundations-heredoc" style="margin-top:14px;" data-r03-optional-adapter>' +
      '<summary>Optional Adapter: Wiring Signed Approvals into n8n, Slack, or PagerDuty</summary>' +
      '<div style="padding:10px 12px;font-size:12.5px;" class="muted">' +
      '<p style="margin:0 0 6px;">Workflow UIs (n8n, Slack interactive buttons, PagerDuty webhooks) are replaceable <strong>notification adapters</strong> — never the security boundary. Keep all state-machine enforcement, canonical SHA-256 intent verification, TTL expiration, nonce tracking, and constant-time HMAC/Ed25519 signature checks inside your Python execution gate (<code>approval_gate.py</code>).</p>' +
      '<p style="margin:0;">If you want to connect a self-hosted n8n webhook as an optional notification transport, the legacy reference workflow template (<code>docs/optional-adapters/fail_closed_approval_gate.n8n.json</code>) remains available in the starter repository as a secondary adapter example.</p>' +
      '</div>' +
      '</details>' +
      '<div class="r00-digest-dock" data-r03-digest-dock>' +
      '<div class="eyebrow">DETERMINISTIC DIGEST CHECKPOINT</div>' +
      '<p class="r00-digest-notice"><strong>Local pacing checkpoint only — not hiring evidence. GitHub CI PoW in Task 3 is what reviewers audit.</strong></p>' +
      '<form class="flag-form r00-digest-form" data-r03-digest-form>' +
      '<input type="text" class="text-input" data-r03-digest-input placeholder="bare digest" value="' + (solved ? 'Captured' : '') + '"' + (solved ? ' disabled' : '') + ' spellcheck="false" autocomplete="off" aria-label="bare digest" />' +
      '<button type="submit" class="btn btn-primary btn-sm"' + (solved ? ' disabled' : '') + '>' + (solved ? '✓ Verified' : 'Verify Digest (2/3)') + '</button>' +
      '</form>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status" aria-live="polite" data-r03-digest-feedback>' + escapeHtml(fb.message) + '</p>' : '') +
      '</div>' +
      '</section>'
    );
  }

  function renderTask3(room, st, renderArtifactGateFn) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r03-t3-pow']);
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-r03-task="3">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 3 OF 3 // OFF-PLATFORM GITHUB PROOF OF WORK</div>' +
      '<h3>Task 3: CI-Gated Proof of Work (Signed Approval Harness)</h3>' +
      '</div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '" data-r03-task3-badge>' +
      (solved ? '✓ UNLOCKS ROOM-04' : '3/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Promote your hardened cryptographic approval gate into a public GitHub repository with deterministic pytest coverage and a SHA-pinned GitHub Actions gate. Completing Task 3 reaches <code>3/3</code> and unlocks <code>ROOM-04</code>.</p>' +
      '<div class="r00-pow-artifacts">' +
      '<div class="r00-artifact-card"><h4>1. <code>src/approval_gate.py</code></h4><p>Hardened approval state machine enforcing <code>PENDING -&gt; APPROVED | REJECTED | EXPIRED -&gt; EXECUTED</code>, canonical SHA-256 intent hashing, constant-time <code>hmac.compare_digest</code> / Ed25519 verification, strict TTL checks, and single-use nonce consumption.</p></div>' +
      '<div class="r00-artifact-card"><h4>2. <code>tests/test_approval_gate.py</code></h4><p>At least <strong>15 deterministic <code>pytest</code> tests</strong> covering all 6 chaos classes (TOCTOU mutation, expired TTL, nonce replay, forged HMAC, invalid state transitions, <code>preview_mode</code> bypass) with <code>0</code> skips.</p></div>' +
      '<div class="r00-artifact-card"><h4>3. <code>.github/workflows/room03-gate.yml</code></h4><p>Immutable 40-char pinned GitHub Action SHAs, <code>permissions: contents: read</code>, running <code>uv run pytest -v</code> and <code>scripts/enforce_eval_gate.py</code>.</p></div>' +
      '</div>' +
      '<div style="margin:12px 0 14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
      '<a class="btn btn-cyan btn-sm" href="/room/03/pow" data-view-pow="room-03">Open Full ROOM-03 PoW Blueprint →</a>' +
      '</div>' +
      (typeof renderArtifactGateFn === 'function' ? renderArtifactGateFn(room, st) : '') +
      '<div class="r00-local-pacing-box">' +
      '<p class="muted" style="margin:0 0 8px;font-size:12.5px;"><strong>Guest / Local Pacing Mode:</strong> Confirm Task 3 locally to unlock <code>ROOM-04</code> in this browser while preparing your GitHub Actions run. This does <strong>not</strong> mint a CI-verified receipt on your Operator portfolio.</p>' +
      '<button type="button" class="btn btn-sm ' + (solved ? '' : 'btn-primary') + '" data-r03-task3-local-check' + (solved ? ' disabled' : '') + '>' +
      (solved ? '✓ Task 3 Recorded (ROOM-04 Unlocked)' : 'Confirm Task 3 Local Pacing Checkpoint (3/3)') +
      '</button>' +
      '</div>' +
      '</section>'
    );
  }

  function renderWorkspace(room, st, helpers) {
    const renderArtifactGateFn = helpers && helpers.renderArtifactGate;
    return (
      '<div class="r00-workspace" data-room03-workspace>' +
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

    root.querySelectorAll('[data-r03-select]').forEach((sel) => {
      sel.addEventListener('change', () => {
        uiState.answers[sel.getAttribute('data-r03-select')] = sel.value;
      });
    });

    const auditBtn = root.querySelector('[data-r03-verify-audit]');
    if (auditBtn) {
      auditBtn.addEventListener('click', () => {
        const res = verifyAudit(uiState.answers);
        uiState.auditFeedback = res;
        if (res.ok) {
          const q = findQ('r03-t1-audit');
          if (q && Store) Store.markQuestionSolved(q, room);
          if (Sound) Sound.play('success');
        } else if (Sound) {
          Sound.play('error');
        }
        if (typeof rerender === 'function') rerender();
      });
    }

    const digestForm = root.querySelector('[data-r03-digest-form]');
    if (digestForm) {
      digestForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = digestForm.querySelector('[data-r03-digest-input]');
        const submission = input ? input.value : '';
        const GradeClient = globalScope.AgentBox && globalScope.AgentBox.GradeClient;
        if (!GradeClient || typeof GradeClient.gradeDigest !== 'function') {
          uiState.digestFeedback = { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
          if (Sound) Sound.play('error');
          if (typeof rerender === 'function') rerender();
          return;
        }
        const graded = await GradeClient.gradeDigest('r03-t2-digest', submission);
        if (!graded.ok) {
          uiState.digestFeedback = { ok: false, message: graded.error || 'Grading is unavailable. The submission was not accepted.' };
          if (Sound) Sound.play('error');
          if (typeof rerender === 'function') rerender();
          return;
        }
        uiState.digestFeedback = { ok: graded.correct === true, message: graded.explanation };
        if (graded.correct === true) {
          const q = findQ('r03-t2-digest');
          if (q && Store) Store.markQuestionSolved(q, room, { submission, verified: true });
          if (Sound) Sound.play('success');
        } else if (Sound) {
          Sound.play('error');
        }
        if (typeof rerender === 'function') rerender();
      });
    }

    const task3Btn = root.querySelector('[data-r03-task3-local-check]');
    if (task3Btn) {
      task3Btn.addEventListener('click', () => {
        const q = findQ('r03-t3-pow');
        if (q && Store) Store.markQuestionSolved(q, room);
        if (Sound) Sound.play('success');
        if (typeof rerender === 'function') rerender();
      });
    }

    root.querySelectorAll('[data-r03-copy]').forEach((btn) => {
      if (btn.getAttribute('data-r03-copy-bound') === 'true') return;
      btn.setAttribute('data-r03-copy-bound', 'true');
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
  globalScope.AgentBox.Room03Lab = {
    CANONICAL_OUTCOMES,
    INVARIANTS,
    CHAOS_CASES_JSON,
    STARTER_PY,
    VERIFIER_PY,
    verifyAudit,
    verifyDigest,
    renderWorkspace,
    bindWorkspace
  };
})(window);
