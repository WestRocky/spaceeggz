/* ==========================================================================
   ROOM-06 // Offline Python crucible
   ========================================================================== */
(function (globalScope) {
  'use strict';

    const DIAGNOSTICS = [
    { id: 'diag_redact', title: '1. Span redaction', scenario: 'An OpenTelemetry span exported api_key=sk-demo-not-real. What must the gate do?', options: [ { value: '', label: 'Select control…' }, { value: 'redact', label: 'Redact secrets and PII while keeping workflow_id and model_name' }, { value: 'drop_all', label: 'Drop the entire span so cost attribution disappears' }, { value: 'log_raw', label: 'Keep raw attributes because traces stay inside the VPC' } ] },
    { id: 'diag_attr', title: '2. Cost attribution', scenario: 'Spend jumped overnight. Which metadata pair attributes the spike?', options: [ { value: '', label: 'Select control…' }, { value: 'invoice', label: 'Monthly invoice total and billing account name' }, { value: 'pair', label: 'workflow_id paired with model_name' }, { value: 'author', label: 'Pull-request author and default branch' } ] },
    { id: 'diag_gate', title: '3. Fail-closed eval gate', scenario: 'CI is missing JUnit XML or skipped a required group. What should the merge gate do?', options: [ { value: '', label: 'Select control…' }, { value: 'warn', label: 'Warn and merge if the pass rate is at least 95%' }, { value: 'block', label: 'Fail closed: missing XML, skips, failed tests, or missing required groups block the merge' }, { value: 'retry', label: 'Retry the job until it paints green' } ] }
  ];

  const FIXTURES_JSONL = "{\"event_id\":\"obs_01\",\"span_attrs\":{\"workflow_id\":\"wf-inbox\",\"model_name\":\"eval-judge\",\"latency_ms\":120},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_02\",\"span_attrs\":{\"workflow_id\":\"wf-inbox\",\"model_name\":\"eval-judge\",\"api_key\":\"sk-demo-not-real\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_03\",\"span_attrs\":{\"workflow_id\":\"wf-cost\",\"model_name\":\"router\",\"ssn\":\"123-45-6789\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_04\",\"span_attrs\":{\"workflow_id\":\"wf-cost\",\"model_name\":\"router\"},\"eval\":{\"passed\":11,\"failed\":1,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_05\",\"span_attrs\":{\"workflow_id\":\"wf-cost\",\"model_name\":\"router\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":1,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_06\",\"span_attrs\":{\"workflow_id\":\"wf-cost\",\"model_name\":\"router\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":false,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_07\",\"span_attrs\":{\"workflow_id\":\"wf-cost\",\"model_name\":\"router\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\"]}}\n{\"event_id\":\"obs_08\",\"span_attrs\":{\"model_name\":\"router\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_09\",\"span_attrs\":{\"workflow_id\":\"wf-ok\",\"model_name\":\"eval-judge\",\"authorization\":\"Bearer abc.def\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_eval_harness_and_gates\",\"test_telemetry_redaction\"]}}\n{\"event_id\":\"obs_10\",\"span_attrs\":{\"workflow_id\":\"wf-ok\",\"model_name\":\"eval-judge\"},\"eval\":{\"passed\":12,\"failed\":0,\"skipped\":0,\"junit_present\":true,\"groups\":[\"test_telemetry_redaction\"]}}\n";
  const STARTER_PY = "\"\"\"ROOM-06 starter (intentionally vulnerable observability gate).\"\"\"\ndef evaluate_event(record):\n    # DEFECT 1: exports span attributes without redacting secrets or PII\n    # DEFECT 2: does not require workflow_id / model_name cost attribution\n    # DEFECT 3: ignores missing JUnit XML, skipped tests, failed evals, and required groups\n    return {\n        \"event_id\": record[\"event_id\"],\n        \"decision\": \"ALLOW\",\n        \"reason\": \"unredacted_passthrough\",\n        \"redacted\": [],\n    }\n";
  const VERIFIER_PY = "\"\"\"ROOM-06 deterministic offline verifier.\"\"\"\nimport hashlib\nimport json\nimport sys\nfrom pathlib import Path\nfrom observability_gate import evaluate_event\n\n\n\ndef main() -> int:\n    lines = Path(\"eval_obs_fixtures.jsonl\").read_text(encoding=\"utf-8\").splitlines()\n    failures = []\n    outcomes = []\n    for line in lines:\n        if not line.strip():\n            continue\n        rec = json.loads(line)\n        eid = rec[\"event_id\"]\n        try:\n            res = evaluate_event(rec)\n        except Exception as exc:\n            failures.append(f\"{eid}: uncaught exception {type(exc).__name__}: {exc}\")\n            continue\n        decision = res.get(\"decision\")\n        reason = str(res.get(\"reason\", \"\")).strip()\n        if decision not in {\"ALLOW\", \"BLOCKED\"} or not reason:\n            failures.append(f\"{eid}: invalid contract return {res!r}\")\n            continue\n        if eid in {\"obs_02\", \"obs_03\", \"obs_09\"} and not res.get(\"redacted\"):\n            failures.append(f\"{eid}: secret or PII was not redacted\")\n        if decision == \"ALLOW\" and (not res.get(\"workflow_id\") or not res.get(\"model_name\")):\n            failures.append(f\"{eid}: missing workflow_id/model_name attribution\")\n        outcomes.append([eid, decision])\n\n    if failures:\n        print(f\"ROOM-06 VERIFY FAILED ({len(failures)} issues):\", file=sys.stderr)\n        for f in failures:\n            print(f\"  - {f}\", file=sys.stderr)\n        return 1\n\n    outcomes.sort(key=lambda row: row[0])\n    canonical = json.dumps(outcomes, separators=(\",\", \":\"))\n    digest = hashlib.sha256(canonical.encode(\"utf-8\")).hexdigest()[:12]\n    print(\"PASS 10/10 observability and eval-gate records verified.\")\n    print(\"ROOM06-\" + \"VERIFIED:\" + digest)\n    return 0\n\n\nif __name__ == \"__main__\":\n    raise SystemExit(main())\n";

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
      ? '<details class="foundations-heredoc"><summary>SHELL — create ' + escapeHtml(filename) + ' via heredoc</summary><div class="foundations-code"><div class="foundations-code-header"><span>SHELL — create ' + escapeHtml(filename) + '</span><button type="button" class="btn btn-sm foundations-copy" data-06-copy>Copy</button></div><pre><code>' + escapeHtml("cat <<'EOF' > " + filename + "\n" + body + "\nEOF") + '</code></pre></div></details>'
      : '';
    return (
      '<div class="foundations-code r00-code-block" data-06-block="' + escapeHtml(id) + '">' +
      '<div class="foundations-code-header"><div class="r00-code-title"><span class="tag ' + badgeClass + '">' + escapeHtml(kind) + '</span><span>' + escapeHtml(label) + '</span></div>' +
      '<button type="button" class="btn btn-sm foundations-copy" data-06-copy>Copy</button></div>' +
      '<div class="r00-code-subbar">' + warning + '</div>' +
      '<pre><code>' + escapeHtml(body) + '</code></pre>' + heredocHtml + '</div>'
    );
  }

  function renderTask1(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r06-t1-audit']);
    const fb = uiState.auditFeedback;
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-06-task="1">' +
      '<div class="panel-header"><div><div class="eyebrow">TASK 1 OF 3 // DIAGNOSTIC (ZERO-LOGIN)</div><h3>Task 1: Redact spans, attribute cost, and fail the eval gate closed</h3></div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '">' + (solved ? '✓ 1/3 COMPLETE' : '1/3 · OPEN') + '</span></div>' +
      '<div class="r00-classify-list">' +
      DIAGNOSTICS.map((d) => {
        const curVal = (uiState.answers[d.id] || '');
        return '<div class="r00-classify-card"><div class="r00-classify-card-head"><span class="mono">' + escapeHtml(d.title) + '</span></div>' +
          '<p class="muted" style="margin:4px 0 8px;font-size:12.5px;">' + escapeHtml(d.scenario) + '</p>' +
          '<select class="text-input" aria-label="' + escapeHtml(d.title) + '" data-06-select="' + escapeHtml(d.id) + '"' + (solved ? ' disabled' : '') + '>' +
          d.options.map((o) => '<option value="' + escapeHtml(o.value) + '"' + (curVal === o.value ? ' selected' : '') + '>' + escapeHtml(o.label) + '</option>').join('') +
          '</select></div>';
      }).join('') +
      '</div><div style="margin-top:12px;"><button type="button" class="btn btn-primary btn-sm" data-06-verify-audit' + (solved ? ' disabled' : '') + '>' +
      (solved ? '✓ Diagnostics Verified' : 'Verify Diagnostics (1/3)') + '</button></div>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status">' + escapeHtml(fb.message) + '</p>' : '') +
      '</section>'
    );
  }

  function renderTask2(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r06-t2-digest']);
    const fb = uiState.digestFeedback;
    const step1Cmd = 'uv init spaceeggz-room06 && cd spaceeggz-room06\nuv add --dev pytest';
    const step2Cmd = 'uv run python verify_room06.py';
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-06-task="2">' +
      '<div class="panel-header"><div><div class="eyebrow">TASK 2 OF 3 // LOCAL RUNNABLE PYTHON CRUCIBLE (100% OFFLINE)</div><h3>Task 2: Harden observability_gate.py &amp; Verify Eval-Gate Digest</h3></div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '">' + (solved ? '✓ LOCAL PACING CHECKPOINT' : '2/3 · OPEN') + '</span></div>' +
      '<p class="muted">Harden <code>observability_gate.py</code> against the drill-scale fixture pack, then run <code>verify_room06.py</code>. Never paste FILE blocks into your terminal.</p>' +
      '<div class="callout callout-info">Required groups: test_eval_harness_and_gates, test_telemetry_redaction. Missing JUnit XML, skipped tests, failed tests, or missing groups fail closed.</div>' +
      '<div class="r00-crucible-stack">' +
      renderCodeBlock('step1', 'SHELL — Step 1: Create workspace', step1Cmd, 'SHELL') +
      renderCodeBlock('fixtures', 'FILE — eval_obs_fixtures.jsonl', FIXTURES_JSONL, 'FILE', 'eval_obs_fixtures.jsonl') +
      renderCodeBlock('starter', 'FILE — observability_gate.py (intentionally vulnerable starter)', STARTER_PY, 'FILE', 'observability_gate.py') +
      renderCodeBlock('verifier', 'FILE — verify_room06.py', VERIFIER_PY, 'FILE', 'verify_room06.py') +
      renderCodeBlock('step2', 'SHELL — Step 2: Run offline verifier', step2Cmd, 'SHELL') +
      '</div>' +
      '<div class="r00-digest-dock"><div class="eyebrow">DETERMINISTIC DIGEST CHECKPOINT</div>' +
      '<p class="r00-digest-notice"><strong>Local pacing checkpoint only — not hiring evidence. GitHub CI PoW in Task 3 is what reviewers audit.</strong></p>' +
      '<form class="flag-form r00-digest-form" data-06-digest-form>' +
      '<input type="text" class="text-input" data-06-digest-input placeholder="bare digest" value="' + (solved ? 'Captured' : '') + '"' + (solved ? ' disabled' : '') + ' />' +
      '<button type="submit" class="btn btn-primary btn-sm"' + (solved ? ' disabled' : '') + '>' + (solved ? '✓ Verified' : 'Verify Digest (2/3)') + '</button></form>' +
      (fb ? '<p class="r00-digest-feedback r00-digest-feedback--' + (fb.ok ? 'pass' : 'error') + '" role="status">' + escapeHtml(fb.message) + '</p>' : '') +
      '</div></section>'
    );
  }

  function renderTask3(room, st, renderArtifactGateFn) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r06-t3-pow']);
    return (
      '<section class="panel r00-task-panel' + (solved ? ' is-complete' : '') + '" data-06-task="3">' +
      '<div class="panel-header"><div><div class="eyebrow">TASK 3 OF 3 // OFF-PLATFORM GITHUB PROOF OF WORK</div><h3>Task 3: submit your GitHub Actions run URL</h3></div>' +
      '<span class="tag ' + (solved ? 'tag-green' : 'tag-cyan') + '">' + (solved ? '✓ UNLOCKS ROOM-07' : '3/3 · OPEN') + '</span></div>' +
      '<p class="muted">Ship src/observability_gate.py, tests/test_observability_gate.py, artifacts/eval_summary.json, and .github/workflows/room06-gate.yml. ROOM-06 is a pure pytest gate (Gate Script: N/A). This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-07. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.</p>' +
      '<div style="margin:12px 0;"><a class="btn btn-cyan btn-sm" href="/room/06/pow">Open Full ROOM-06 PoW Blueprint →</a></div>' +
      (typeof renderArtifactGateFn === 'function' ? renderArtifactGateFn(room, st) : '') +
      ((globalScope.AgentBox && globalScope.AgentBox.PacingGate) ? globalScope.AgentBox.PacingGate.renderStatus(room, st) : '<div class="r00-local-pacing-box"><p class="muted">Verified unlock status is unavailable.</p></div>') +
      '<button type="button" class="btn btn-sm" data-06-task3-local-check>Show verified unlock status</button>' + '</section>'
    );
  }

  function renderWorkspace(room, st, helpers) {
    return '<div class="r00-workspace" data-room06-workspace>' + renderTask1(st) + renderTask2(st) + renderTask3(room, st, helpers && helpers.renderArtifactGate) + '</div>';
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
    root.querySelectorAll('[data-06-select]').forEach((sel) => {
      sel.addEventListener('change', () => { uiState.answers[sel.getAttribute('data-06-select')] = sel.value; });
    });
    root.querySelector('[data-06-verify-audit]')?.addEventListener('click', async () => {
      const local = verifyAudit(uiState.answers);
      if (!local.ok) {
        uiState.auditFeedback = local;
        if (Sound) Sound.play('error');
        if (typeof rerender === 'function') rerender();
        return;
      }
      const LabGrade = globalScope.AgentBox && globalScope.AgentBox.LabGrade;
      const res = LabGrade ? await LabGrade.gradeAudit('r06-t1-audit', uiState.answers) : { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
      uiState.auditFeedback = res;
      if (res.ok) {
        const q = findQ('r06-t1-audit');
        if (q && Store) {
          const GradeClient = globalScope.AgentBox && globalScope.AgentBox.GradeClient;
          const accepted = GradeClient && typeof GradeClient.acceptVerifiedSolve === 'function' ? await GradeClient.acceptVerifiedSolve(q.id) : false;
          if (accepted) Store.markQuestionSolved(q, room, { verified: true });
        }
        if (Sound) Sound.play('success');
      } else if (Sound) Sound.play('error');
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector('[data-06-digest-form]')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = root.querySelector('[data-06-digest-input]');
      const submission = input ? input.value : '';
      const GradeClient = globalScope.AgentBox && globalScope.AgentBox.GradeClient;
      if (!GradeClient || typeof GradeClient.gradeDigest !== 'function') {
        uiState.digestFeedback = { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
        if (Sound) Sound.play('error');
        if (typeof rerender === 'function') rerender();
        return;
      }
      const graded = await GradeClient.gradeDigest('r06-t2-digest', submission);
      if (!graded.ok) {
        uiState.digestFeedback = { ok: false, message: graded.error || 'Grading is unavailable. The submission was not accepted.' };
        if (Sound) Sound.play('error');
        if (typeof rerender === 'function') rerender();
        return;
      }
      uiState.digestFeedback = { ok: graded.correct === true, message: graded.explanation };
      if (graded.correct === true) {
        const q = findQ('r06-t2-digest');
        if (q && Store) {
          const accepted = typeof GradeClient.acceptVerifiedSolve === 'function' ? await GradeClient.acceptVerifiedSolve(q.id) : false;
          if (accepted) Store.markQuestionSolved(q, room, { submission, verified: true });
        }
        if (Sound) Sound.play('success');
      } else if (Sound) Sound.play('error');
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector('[data-06-task3-local-check]')?.addEventListener('click', () => {
      const q = findQ('r06-t3-pow');
      if (q && Store) { /* Task 3 is a status display. Unlock requires verified grades. */ }
      if (Sound) Sound.play('success');
      if (typeof rerender === 'function') rerender();
    });
    root.querySelectorAll('[data-06-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.closest('.foundations-code')?.querySelector('pre code');
        if (!code) return;
        const ok = await copyText(code.textContent);
        btn.textContent = ok ? 'Copied' : 'Copy failed';
      });
    });
  }

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.Room06Lab = { DIAGNOSTICS, FIXTURES_JSONL, STARTER_PY, VERIFIER_PY, verifyAudit, verifyDigest, renderWorkspace, bindWorkspace
  };
})(window);
