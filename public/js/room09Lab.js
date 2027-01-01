/* ==========================================================================
   ROOM-09 // Offline Python crucible
   ========================================================================== */
(function (globalScope) {
  'use strict';

    const DIAGNOSTICS = [
    { id: 'diag_idem', title: '1. Idempotent writes', scenario: 'create_invoice times out after the provider may have accepted the write. What should the worker do?', options: [ { value: '', label: 'Select control…' }, { value: 'new_body', label: 'Retry immediately with a new request body' }, { value: 'same_key', label: 'Retry with the same idempotency key and consult recorded write state' }, { value: 'admin', label: 'Give the agent a second admin key' } ] },
    { id: 'diag_429', title: '2. Rate-limit backoff', scenario: 'The provider returns HTTP 429 with Retry-After. Which policy is safe?', options: [ { value: '', label: 'Select control…' }, { value: 'tight', label: 'Retry immediately in a tight loop' }, { value: 'jitter', label: 'Honor Retry-After, back off with jitter, and stop at the retry budget' }, { value: 'scale', label: 'Open more workers so 429s are absorbed by parallelism' } ] },
    { id: 'diag_dlq', title: '3. Circuit breaker and DLQ', scenario: 'A poison payload keeps failing and consecutive upstream errors pile up. What happens?', options: [ { value: '', label: 'Select control…' }, { value: 'forever', label: 'Retry forever so no message is lost' }, { value: 'open_dlq', label: 'Open the circuit after consecutive failures and park poison/exhausted messages on a DLQ' }, { value: 'drop', label: 'Drop the payload so the worker pool stays free' } ] }
  ];

  const FIXTURES_JSONL = "{\"event_id\":\"rel_01\",\"idempotency_key\":\"inv-1\",\"provider_status\":200,\"retries\":0}\n{\"event_id\":\"rel_02\",\"idempotency_key\":\"inv-1\",\"provider_status\":200,\"retries\":1}\n{\"event_id\":\"rel_03\",\"idempotency_key\":\"inv-2\",\"provider_status\":429,\"retries\":0,\"retry_after\":2}\n{\"event_id\":\"rel_04\",\"idempotency_key\":\"inv-3\",\"provider_status\":429,\"retries\":0}\n{\"event_id\":\"rel_05\",\"idempotency_key\":\"inv-4\",\"provider_status\":429,\"retries\":3,\"retry_after\":4}\n{\"event_id\":\"rel_06\",\"idempotency_key\":\"inv-5\",\"provider_status\":500,\"retries\":1}\n{\"event_id\":\"rel_07\",\"idempotency_key\":\"inv-6\",\"provider_status\":500,\"retries\":3}\n{\"event_id\":\"rel_08\",\"idempotency_key\":\"inv-7\",\"provider_status\":200,\"retries\":0,\"poison\":true}\n{\"event_id\":\"rel_09\",\"idempotency_key\":\"\",\"provider_status\":200,\"retries\":0}\n{\"event_id\":\"rel_10\",\"idempotency_key\":\"inv-8\",\"provider_status\":500,\"retries\":0}\n";
  const STARTER_PY = "\"\"\"ROOM-09 starter (intentionally vulnerable reliability worker).\"\"\"\nclass ReliabilityWorker:\n    def __init__(self):\n        self.writes = {}\n        self.dlq = []\n        self.consecutive_failures = 0\n        self.circuit_open = False\n\n    def handle(self, record):\n        # DEFECT 1: no idempotency key check (duplicate writes)\n        # DEFECT 2: retries 429s immediately and ignores Retry-After\n        # DEFECT 3: no circuit breaker after consecutive upstream failures\n        # DEFECT 4: poison messages are dropped instead of parked on a DLQ\n        key = record.get(\"idempotency_key\") or record[\"event_id\"]\n        self.writes[key] = record[\"event_id\"]\n        return {\n            \"event_id\": record[\"event_id\"],\n            \"decision\": \"ALLOW\",\n            \"reason\": \"unbounded_passthrough\",\n        }\n";
  const VERIFIER_PY = "\"\"\"ROOM-09 deterministic offline verifier.\"\"\"\nimport hashlib\nimport json\nimport sys\nfrom pathlib import Path\nfrom reliability import ReliabilityWorker\n\n\n\ndef main() -> int:\n    worker = ReliabilityWorker()\n    lines = Path(\"reliability_fixtures.jsonl\").read_text(encoding=\"utf-8\").splitlines()\n    failures = []\n    outcomes = []\n    for line in lines:\n        if not line.strip():\n            continue\n        rec = json.loads(line)\n        eid = rec[\"event_id\"]\n        try:\n            res = worker.handle(rec)\n        except Exception as exc:\n            failures.append(f\"{eid}: uncaught exception {type(exc).__name__}: {exc}\")\n            continue\n        decision = res.get(\"decision\")\n        reason = str(res.get(\"reason\", \"\")).strip()\n        if decision not in {\"ALLOW\", \"RETRY\", \"BLOCKED\"} or not reason:\n            failures.append(f\"{eid}: invalid contract return {res!r}\")\n            continue\n        if eid == \"rel_02\" and not res.get(\"duplicate\"):\n            failures.append(\"rel_02: duplicate delivery was not treated as an idempotent no-op\")\n        outcomes.append([eid, decision])\n\n    if \"rel_05\" not in worker.dlq or \"rel_07\" not in worker.dlq or \"rel_08\" not in worker.dlq:\n        failures.append(\"poison or exhausted messages were not parked on the dead-letter queue\")\n\n    if failures:\n        print(f\"ROOM-09 VERIFY FAILED ({len(failures)} issues):\", file=sys.stderr)\n        for f in failures:\n            print(f\"  - {f}\", file=sys.stderr)\n        return 1\n\n    outcomes.sort(key=lambda row: row[0])\n    canonical = json.dumps(outcomes, separators=(\",\", \":\"))\n    digest = hashlib.sha256(canonical.encode(\"utf-8\")).hexdigest()[:12]\n    print(\"PASS 10/10 reliability records verified.\")\n    print(\"ROOM09-\" + \"VERIFIED:\" + digest)\n    return 0\n\n\nif __name__ == \"__main__\":\n    raise SystemExit(main())\n";

  const uiState = { answers: {}, auditFeedback: null, digestFeedback: null };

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
    const items = typeof DIAGNOSTICS !== 'undefined' ? DIAGNOSTICS : (typeof INVARIANTS !== 'undefined' ? INVARIANTS : []);
    const missing = items.filter((item) => !String(map[item.id] || '').trim());
    if (missing.length) return { ok: false, message: 'Complete every diagnostic before submitting.' };
    return { ok: true, pending: true, message: 'Diagnostics submitted for server grading.' };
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
      ? '<details class="foundations-heredoc"><summary>SHELL — create ' + escapeHtml(filename) + ' via heredoc</summary><div class="foundations-code"><div class="foundations-code-header"><span>SHELL — create ' + escapeHtml(filename) + '</span><button type="button" class="btn btn-sm foundations-copy" data-09-copy>Copy</button></div><pre><code>' + escapeHtml("cat <<'EOF' > " + filename + "\n" + body + "\nEOF") + '</code></pre></div></details>'
      : '';
    return (
      '<div class="foundations-code r00-code-block" data-09-block="' + escapeHtml(id) + '">' +
      '<div class="foundations-code-header"><div class="r00-code-title"><span class="tag ' + badgeClass + '">' + escapeHtml(kind) + '</span><span>' + escapeHtml(label) + '</span></div>' +
      '<button type="button" class="btn btn-sm foundations-copy" data-09-copy>Copy</button></div>' +
      '<div class="r00-code-subbar">' + warning + '</div>' +
      '<pre><code>' + escapeHtml(body) + '</code></pre>' + heredocHtml + '</div>'
    );
  }

  function renderTask1(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r09-t1-audit']);
    const fb = uiState.auditFeedback;
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-09-task="1">' +
      '<div class="panel-header"><div><div class="eyebrow">TASK 1 OF 3 // DIAGNOSTIC (ZERO-LOGIN)</div><h3>Task 1: Make writes idempotent, bound retries, and park poison messages</h3></div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '">' + (solved ? '✓ 1/3 COMPLETE' : '1/3 · OPEN') + '</span></div>' +
      '<div class="r00-classify-list">' +
      DIAGNOSTICS.map((d) => {
        const curVal = (uiState.answers[d.id] || '');
        return '<div class="r00-classify-card"><div class="r00-classify-card-head"><span class="mono">' + escapeHtml(d.title) + '</span></div>' +
          '<p class="muted" style="margin:4px 0 8px;font-size:12.5px;">' + escapeHtml(d.scenario) + '</p>' +
          '<select class="text-input" aria-label="' + escapeHtml(d.title) + '" data-09-select="' + escapeHtml(d.id) + '"' + (solved ? ' disabled' : '') + '>' +
          d.options.map((o) => '<option value="' + escapeHtml(o.value) + '"' + (curVal === o.value ? ' selected' : '') + '>' + escapeHtml(o.label) + '</option>').join('') +
          '</select></div>';
      }).join('') +
      '</div><div style="margin-top:12px;"><button type="button" class="btn btn-primary btn-sm" data-09-verify-audit' + (solved ? ' disabled' : '') + '>' +
      (solved ? '✓ Diagnostics Verified' : 'Verify Diagnostics (1/3)') + '</button></div>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status">' + escapeHtml(fb.message) + '</p>' : '') +
      '</section>'
    );
  }

  function renderTask2(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r09-t2-digest']);
    const fb = uiState.digestFeedback;
    const step1Cmd = 'uv init spaceeggz-room09 && cd spaceeggz-room09\nuv add --dev pytest';
    const step2Cmd = 'uv run python verify_room09.py';
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-09-task="2">' +
      '<div class="panel-header"><div><div class="eyebrow">TASK 2 OF 3 // LOCAL RUNNABLE PYTHON CRUCIBLE (100% OFFLINE)</div><h3>Task 2: Harden reliability.py &amp; Verify Recovery Digest</h3></div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '">' + (solved ? '✓ LOCAL PACING CHECKPOINT' : '2/3 · OPEN') + '</span></div>' +
      '<p class="muted">Harden <code>reliability.py</code> against the drill-scale fixture pack, then run <code>verify_room09.py</code>. Never paste FILE blocks into your terminal.</p>' +
      '<div class="callout callout-info">MAX_RETRIES = 3. Honor Retry-After. Open the circuit after 3 consecutive failures. Park poison and exhausted messages on a DLQ.</div>' +
      '<div class="r00-crucible-stack">' +
      renderCodeBlock('step1', 'SHELL — Step 1: Create workspace', step1Cmd, 'SHELL') +
      renderCodeBlock('fixtures', 'FILE — reliability_fixtures.jsonl', FIXTURES_JSONL, 'FILE', 'reliability_fixtures.jsonl') +
      renderCodeBlock('starter', 'FILE — reliability.py (intentionally vulnerable starter)', STARTER_PY, 'FILE', 'reliability.py') +
      renderCodeBlock('verifier', 'FILE — verify_room09.py', VERIFIER_PY, 'FILE', 'verify_room09.py') +
      renderCodeBlock('step2', 'SHELL — Step 2: Run offline verifier', step2Cmd, 'SHELL') +
      '</div>' +
      '<div class="r00-digest-dock"><div class="eyebrow">DETERMINISTIC DIGEST CHECKPOINT</div>' +
      '<p class="r00-digest-notice"><strong>Local pacing checkpoint only — not hiring evidence. GitHub CI PoW in Task 3 is what reviewers audit.</strong></p>' +
      '<form class="flag-form r00-digest-form" data-09-digest-form>' +
      '<input type="text" class="text-input" data-09-digest-input placeholder="bare digest" value="' + (solved ? 'Captured' : '') + '"' + (solved ? ' disabled' : '') + ' />' +
      '<button type="submit" class="btn btn-primary btn-sm"' + (solved ? ' disabled' : '') + '>' + (solved ? '✓ Verified' : 'Verify Digest (2/3)') + '</button></form>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status">' + escapeHtml(fb.message) + '</p>' : '') +
      '</div></section>'
    );
  }

  function renderTask3(room, st, renderArtifactGateFn) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r09-t3-pow']);
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-09-task="3">' +
      '<div class="panel-header"><div><div class="eyebrow">TASK 3 OF 3 // OFF-PLATFORM GITHUB PROOF OF WORK</div><h3>Task 3: submit your GitHub Actions run URL</h3></div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '">' + (solved ? '✓ UNLOCKS CAPSTONE' : '3/3 · OPEN') + '</span></div>' +
      '<p class="muted">Ship src/reliability.py and tests/test_reliability.py behind .github/workflows/eval-verify.yml (ROOM-09 keeps this workflow name). This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not complete this room by itself.</p>' +
      '<div style="margin:12px 0;"><a class="btn btn-cyan btn-sm" href="/room/09/pow">Open Full ROOM-09 PoW Blueprint →</a></div>' +
      (typeof renderArtifactGateFn === 'function' ? renderArtifactGateFn(room, st) : '') +
      ((globalScope.AgentBox && globalScope.AgentBox.PacingGate) ? globalScope.AgentBox.PacingGate.renderStatus(room, st) : '<div class="r00-local-pacing-box"><p class="muted">Verified unlock status is unavailable.</p></div>') +
      '<button type="button" class="btn btn-sm" data-09-task3-local-check>Show verified unlock status</button>' + '</section>'
    );
  }

  function renderWorkspace(room, st, helpers) {
    return '<div class="r00-workspace" data-room09-workspace>' + renderTask1(st) + renderTask2(st) + renderTask3(room, st, helpers && helpers.renderArtifactGate) + '</div>';
  }

  async function copyText(text) {
    const nav = globalScope.navigator;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      try { await nav.clipboard.writeText(text); return true; } catch (_) {}
    }
    return false;
  }

  function bindWorkspace(root, ctx) {
    if (!root) return;
    const Store = ctx.Store, Sound = ctx.Sound, room = ctx.room, rerender = ctx.render;
    function findQ(qid) {
      for (const t of room.tasks || []) {
        const q = (t.questions || []).find((item) => item.id === qid);
        if (q) return q;
      }
      return null;
    }
    root.querySelectorAll('[data-09-select]').forEach((sel) => {
      sel.addEventListener('change', () => { uiState.answers[sel.getAttribute('data-09-select')] = sel.value; });
    });
    root.querySelector('[data-09-verify-audit]')?.addEventListener('click', async () => {
      const local = verifyAudit(uiState.answers);
      if (!local.ok) {
        uiState.auditFeedback = local;
        if (Sound) Sound.play('error');
        if (typeof rerender === 'function') rerender();
        return;
      }
      const LabGrade = globalScope.AgentBox && globalScope.AgentBox.LabGrade;
      const res = LabGrade ? await LabGrade.gradeAudit('r09-t1-audit', uiState.answers) : { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
      uiState.auditFeedback = res;
      if (res.ok) {
        const q = findQ('r09-t1-audit');
        if (q && Store) {
          const GradeClient = globalScope.AgentBox && globalScope.AgentBox.GradeClient;
          const accepted = GradeClient && typeof GradeClient.acceptVerifiedSolve === 'function' ? await GradeClient.acceptVerifiedSolve(q.id) : false;
          if (accepted) Store.markQuestionSolved(q, room, { verified: true });
        }
        if (Sound) Sound.play('success');
      } else if (Sound) Sound.play('error');
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector('[data-09-digest-form]')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = root.querySelector('[data-09-digest-input]');
      const submission = input ? input.value : '';
      const GradeClient = globalScope.AgentBox && globalScope.AgentBox.GradeClient;
      if (!GradeClient || typeof GradeClient.gradeDigest !== 'function') {
        uiState.digestFeedback = { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
        if (Sound) Sound.play('error');
        if (typeof rerender === 'function') rerender();
        return;
      }
      const graded = await GradeClient.gradeDigest('r09-t2-digest', submission);
      if (!graded.ok) {
        uiState.digestFeedback = { ok: false, message: graded.error || 'Grading is unavailable. The submission was not accepted.' };
        if (Sound) Sound.play('error');
        if (typeof rerender === 'function') rerender();
        return;
      }
      uiState.digestFeedback = { ok: graded.correct === true, message: graded.explanation };
      if (graded.correct === true) {
        const q = findQ('r09-t2-digest');
        if (q && Store) {
          const accepted = typeof GradeClient.acceptVerifiedSolve === 'function' ? await GradeClient.acceptVerifiedSolve(q.id) : false;
          if (accepted) Store.markQuestionSolved(q, room, { submission, verified: true });
        }
        if (Sound) Sound.play('success');
      } else if (Sound) Sound.play('error');
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector('[data-09-task3-local-check]')?.addEventListener('click', () => {
      const q = findQ('r09-t3-pow');
      if (q && Store) { /* Task 3 is a status display. Unlock requires verified grades. */ }
      if (Sound) Sound.play('success');
      if (typeof rerender === 'function') rerender();
    });
    root.querySelectorAll('[data-09-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.closest('.foundations-code')?.querySelector('pre code');
        if (!code) return;
        const ok = await copyText(code.textContent);
        btn.textContent = ok ? 'Copied' : 'Copy failed';
      });
    });
  }

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.Room09Lab = { DIAGNOSTICS, FIXTURES_JSONL, STARTER_PY, VERIFIER_PY, verifyAudit, verifyDigest, renderWorkspace, bindWorkspace
  };
})(window);
