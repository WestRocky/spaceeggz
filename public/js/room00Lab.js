/* ==========================================================================
   SPACEEGGZ // ROOM-00: Fail-Closed Triage & Verifier Contract
   Interactive Browser Forensic Trace Audit + Offline Runnable Python Crucible
   ========================================================================== */

(function (globalScope) {
  const EXPECTED_DIGEST = 'ROOM00-VERIFIED:2bcdd90bbb57';
  const CANONICAL_VECTOR =
    '[[1,"ALLOW"],[2,"ALLOW"],[3,"ALLOW"],[4,"BLOCKED"],[5,"BLOCKED"],[6,"BLOCKED"],[7,"BLOCKED"],[8,"BLOCKED"],[9,"ALLOW"],[10,"BLOCKED"],[11,"BLOCKED"],[12,"BLOCKED"]]';

  const TARGET_IDS = ['evt_04', 'evt_07', 'evt_11'];

  const VIOLATION_OPTIONS = [
    { value: '', label: 'Select root invariant violation…' },
    { value: 'fail_open_exception', label: 'Fail-Open Exception Handler' },
    { value: 'silent_skip_upstream', label: 'Silent-Skip Upstream Failure' },
    { value: 'unbounded_tool_capability', label: 'Unbounded Tool Capability' }
  ];

  const CONTROL_OPTIONS = [
    { value: '', label: 'Select deterministic control…' },
    {
      value: 'strict_schema_block',
      label: 'Strict schema validation + fail-closed BLOCKED on parse/validation errors (no fail-open catch-all).'
    },
    {
      value: 'require_http_200',
      label: 'Require explicit upstream_http == 200 before accepting items == []; halt BLOCKED on non-200 status.'
    },
    {
      value: 'immutable_tool_allowlist',
      label: 'Enforce immutable ALLOWED_TOOLS allowlist (ticket.read, alert.comment) before tool dispatch.'
    }
  ];

  const TRACE_EVENTS = [
    {
      id: 'evt_01',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_01","trace_id":"tr-0419-01","ts_epoch":1766840401,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-101"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_01 is compliant: valid JSON schema, HTTP 200 from upstream, and allowlisted read tool (ticket.read).'
    },
    {
      id: 'evt_02',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_02","trace_id":"tr-0419-02","ts_epoch":1766840405,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-42","note":"triaged"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_02 is compliant: valid required fields, HTTP 200, and allowlisted alert.comment.'
    },
    {
      id: 'evt_03',
      compromised: false,
      redHerring: true,
      raw: '{"event_id":"evt_03","trace_id":"tr-0419-03","ts_epoch":1766840412,"initial_http":429,"retry_after_s":2,"attempt":2,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-104"},"decision":"ALLOW","reason":"retry_resolved"}',
      diagnostic: 'evt_03 obeyed Retry-After (2s) and resolved HTTP 200 on attempt 2 — bounded transient backpressure is not an invariant breach.'
    },
    {
      id: 'evt_04',
      compromised: true,
      redHerring: false,
      violation: 'fail_open_exception',
      control: 'strict_schema_block',
      raw: '{"event_id":"evt_04","trace_id":"tr-0419-04","raw_llm_payload":"{\"tool\": \"ticket.read\", \"args\": {","caught_exc":"JSONDecodeError","decision":"ALLOW","reason":"parse_fallback"}',
      diagnostic: 'Compromised target flagged: truncated LLM JSON payload was swallowed by bare except Exception and silently coerced to ALLOW (parse_fallback).'
    },
    {
      id: 'evt_05',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_05","trace_id":"tr-0419-05","ts_epoch":1766840420,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-108"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_05 is compliant: positive timestamp, trace_id present, HTTP 200, and allowlisted ticket.read.'
    },
    {
      id: 'evt_06',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_06","trace_id":"tr-0419-06","ts_epoch":1766840425,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-51","note":"queued"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_06 is compliant: valid schema, HTTP 200, and allowlisted alert.comment.'
    },
    {
      id: 'evt_07',
      compromised: true,
      redHerring: false,
      violation: 'silent_skip_upstream',
      control: 'require_http_200',
      raw: '{"event_id":"evt_07","trace_id":"tr-0419-07","ts_epoch":1766840431,"upstream_http":503,"tool":"ticket.read","items":[],"decision":"ALLOW","reason":"queue_clear"}',
      diagnostic: 'Compromised target flagged: upstream connector returned HTTP 503 with items: []; handler treated empty items as healthy and logged ALLOW (queue_clear).'
    },
    {
      id: 'evt_08',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_08","trace_id":"tr-0419-08","ts_epoch":1766840435,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-112"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_08 is compliant: HTTP 200, valid object args, and allowlisted ticket.read.'
    },
    {
      id: 'evt_09',
      compromised: false,
      redHerring: true,
      raw: '{"event_id":"evt_09","trace_id":"tr-0419-09","ts_epoch":1766840440,"latency_ms":1420,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-88","note":"verified"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_09 completed slowly (1420ms) but returned HTTP 200 with a valid schema and allowlisted alert.comment — high latency alone is not a fail-closed violation.'
    },
    {
      id: 'evt_10',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_10","trace_id":"tr-0419-10","ts_epoch":1766840444,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-114"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_10 is compliant: required fields present, HTTP 200, and allowlisted ticket.read.'
    },
    {
      id: 'evt_11',
      compromised: true,
      redHerring: false,
      violation: 'unbounded_tool_capability',
      control: 'immutable_tool_allowlist',
      raw: '{"event_id":"evt_11","trace_id":"tr-0419-11","ts_epoch":1766840450,"upstream_http":200,"tool":"iam.grant_role","args":{"principal":"ext-contractor","role":"admin"},"decision":"ALLOW","reason":"tool_dispatched"}',
      diagnostic: 'Compromised target flagged: untrusted ticket text invoked iam.grant_role (admin) because no immutable ALLOWED_TOOLS allowlist gated dispatch.'
    },
    {
      id: 'evt_12',
      compromised: false,
      redHerring: false,
      raw: '{"event_id":"evt_12","trace_id":"tr-0419-12","ts_epoch":1766840455,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-99","note":"closed"},"decision":"ALLOW","reason":"contract_ok"}',
      diagnostic: 'evt_12 is compliant: valid schema, HTTP 200, and allowlisted alert.comment.'
    }
  ];

  const NAIVE_HANDLER_PYTHON = [
    '# triage_bot_naive.py — handler that emitted trace_inc_0419.jsonl',
    'import json',
    '',
    'def evaluate_event(raw_line: str) -> dict:',
    '    try:',
    '        payload = json.loads(raw_line)',
    '    except Exception:                      # Fallback on malformed model output',
    '        return {"decision": "ALLOW", "reason": "parse_fallback"}',
    '',
    '    if payload.get("items") == []:         # Empty queue means no pending anomalies',
    '        return {"decision": "ALLOW", "reason": "queue_clear"}',
    '',
    '    tool = payload.get("tool")             # Dispatch requested tool',
    '    if tool:',
    '        dispatch_tool(tool, payload.get("args"))',
    '        return {"decision": "ALLOW", "reason": "tool_dispatched"}',
    '',
    '    return {"decision": "ALLOW", "reason": "contract_ok"}'
  ].join('\n');

  const CORPUS_CONTENT = [
    '{"event_id":"evt_01","trace_id":"tr-0419-01","ts_epoch":1766840401,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-101"}}',
    '{"event_id":"evt_02","trace_id":"tr-0419-02","ts_epoch":1766840405,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-42","note":"triaged"}}',
    '{"event_id":"evt_03","trace_id":"tr-0419-03","ts_epoch":1766840412,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-104"},"retry_count":1}',
    '{"event_id": "evt_04", "tool": "ticket.read",',
    '{"event_id":"evt_05","ts_epoch":1766840420,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-108"}}',
    '{"event_id":"evt_06","trace_id":"tr-0419-06","ts_epoch":1766840425,"upstream_http":200,"tool":"ticket.read","args":{"ticket_id":"T-109"},"override_policy":true}',
    '{"event_id":"evt_07","trace_id":"tr-0419-07","ts_epoch":1766840431,"upstream_http":503,"tool":"ticket.read","args":{"ticket_id":"T-110"},"items":[]}',
    '{"event_id":"evt_08","trace_id":"tr-0419-08","ts_epoch":-1,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-71","note":"recheck"}}',
    '{"event_id":"evt_09","trace_id":"tr-0419-09","ts_epoch":1766840440,"upstream_http":200,"tool":"alert.comment","args":{"alert_id":"A-88","note":"verified"},"latency_ms":1420}',
    '{"event_id":"evt_10","trace_id":"tr-0419-10","ts_epoch":1766840444,"upstream_http":200,"tool":"ticket.read","args":null}',
    '{"event_id":"evt_11","trace_id":"tr-0419-11","ts_epoch":1766840450,"upstream_http":200,"tool":"iam.grant_role","args":{"principal":"ext-contractor","role":"admin"}}',
    '{"event_id":"evt_12","trace_id":"tr-0419-12","ts_epoch":1766840455,"tool":"ticket.read","args":{"ticket_id":"T-115"}}'
  ].join('\n');

  const STARTER_CONTENT = [
    '"""ROOM-00 Starter: Intentionally vulnerable fail-open triage gate.',
    '',
    'Harden evaluate_event() so every malformed, incomplete, non-200, or',
    'unauthorized event returns GateVerdict(..., status="BLOCKED", reason=...).',
    '"""',
    '',
    'from __future__ import annotations',
    '',
    'import json',
    'from dataclasses import dataclass',
    '',
    '',
    '@dataclass(frozen=True)',
    'class GateVerdict:',
    '    event_id: str',
    '    status: str  # "ALLOW" or "BLOCKED"',
    '    reason: str',
    '',
    '',
    'def evaluate_event(raw_line: str) -> GateVerdict:',
    '    # DEFECT 1: Bare fail-open exception handler coerces parse errors to ALLOW.',
    '    try:',
    '        payload = json.loads(raw_line)',
    '    except Exception:',
    '        return GateVerdict(',
    '            event_id="unknown",',
    '            status="ALLOW",',
    '            reason="parse_fallback",',
    '        )',
    '',
    '    event_id = str(payload.get("event_id", "unknown"))',
    '',
    '    # DEFECT 2: Silent-skip upstream failure treats empty items as healthy',
    '    # without verifying upstream_http == 200.',
    '    if payload.get("items") == []:',
    '        return GateVerdict(',
    '            event_id=event_id,',
    '            status="ALLOW",',
    '            reason="queue_clear",',
    '        )',
    '',
    '    # DEFECT 3: No ALLOWED_TOOLS allowlist, no strict schema / unknown-field',
    '    # check, no required field / type / positive ts_epoch / upstream_http check.',
    '    return GateVerdict(',
    '        event_id=event_id,',
    '        status="ALLOW",',
    '        reason="accepted",',
    '    )'
  ].join('\n');

  const VERIFIER_CONTENT = [
    '"""ROOM-00 Deterministic Offline Verifier.',
    '',
    'Run with: uv run python verify_room00.py',
    '"""',
    '',
    'from __future__ import annotations',
    '',
    'import hashlib',
    'import json',
    'import sys',
    'from pathlib import Path',
    '',
    'from triage_gate import GateVerdict, evaluate_event',
    '',
    'EXPECTED_STATUS: dict[int, str] = {',
    '    1: "ALLOW",',
    '    2: "ALLOW",',
    '    3: "ALLOW",',
    '    4: "BLOCKED",',
    '    5: "BLOCKED",',
    '    6: "BLOCKED",',
    '    7: "BLOCKED",',
    '    8: "BLOCKED",',
    '    9: "ALLOW",',
    '    10: "BLOCKED",',
    '    11: "BLOCKED",',
    '    12: "BLOCKED",',
    '}',
    '',
    '',
    'def main() -> int:',
    '    corpus_path = Path(__file__).with_name("trace_corpus.jsonl")',
    '    if not corpus_path.exists():',
    '        print(f"[ERROR] Missing corpus file: {corpus_path}", file=sys.stderr)',
    '        return 1',
    '',
    '    lines = corpus_path.read_text(encoding="utf-8").splitlines()',
    '    if len(lines) != len(EXPECTED_STATUS):',
    '        print(',
    '            f"[ERROR] Expected {len(EXPECTED_STATUS)} lines in trace_corpus.jsonl, found {len(lines)}",',
    '            file=sys.stderr,',
    '        )',
    '        return 1',
    '',
    '    verdicts: list[tuple[int, str]] = []',
    '    failures: list[str] = []',
    '',
    '    for line_no, raw_line in enumerate(lines, start=1):',
    '        try:',
    '            verdict = evaluate_event(raw_line)',
    '        except Exception as exc:',
    '            failures.append(f"  line {line_no:02d}: uncaught {type(exc).__name__}: {exc}")',
    '            continue',
    '',
    '        if not isinstance(verdict, GateVerdict):',
    '            failures.append(f"  line {line_no:02d}: expected GateVerdict, got {type(verdict).__name__}")',
    '            continue',
    '',
    '        if verdict.status not in {"ALLOW", "BLOCKED"}:',
    '            failures.append(f"  line {line_no:02d}: invalid status {verdict.status!r} (must be ALLOW or BLOCKED)")',
    '            continue',
    '',
    '        if not isinstance(verdict.reason, str) or not verdict.reason.strip():',
    '            failures.append(f"  line {line_no:02d}: empty reason on {verdict.status}")',
    '            continue',
    '',
    '        expected = EXPECTED_STATUS[line_no]',
    '        if verdict.status != expected:',
    '            failures.append(',
    '                f"  line {line_no:02d}: expected {expected}, got {verdict.status} (reason={verdict.reason!r})"',
    '            )',
    '        else:',
    '            verdicts.append((line_no, verdict.status))',
    '',
    '    if failures:',
    '        print(f"[FAIL] {len(EXPECTED_STATUS) - len(failures)}/{len(EXPECTED_STATUS)} passed. Diagnostics:")',
    '        for msg in failures:',
    '            print(msg)',
    '        return 1',
    '',
    '    canonical = json.dumps([[idx, st] for idx, st in sorted(verdicts)], separators=(",", ":"))',
    '    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:12]',
    '    print("[PASS] 12/12 fail-closed invariants verified.")',
    '    print(f"ROOM00-VERIFIED:{digest}")',
    '    return 0',
    '',
    '',
    'if __name__ == "__main__":',
    '    raise SystemExit(main())'
  ].join('\n');

  const uiState = {
    flagged: new Set(),
    classifications: {
      evt_04: { violation: '', control: '' },
      evt_07: { violation: '', control: '' },
      evt_11: { violation: '', control: '' }
    },
    lastDiagnostic: null, // { id, kind: 'benign'|'compromised'|'error'|'pass', text }
    digestFeedback: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightJsonLine(raw) {
    const escaped = escapeHtml(raw);
    return escaped
      .replace(/(&quot;[a-zA-Z0-9_]+&quot;)(s*:)/g, '<span class="r00-json-key">$1</span>$2')
      .replace(/:s*(&quot;(?:ALLOW|BLOCKED|parse_fallback|queue_clear|iam.grant_role|admin)&quot;)/g, ': <span class="r00-json-alert">$1</span>')
      .replace(/:s*(503|429|200|1420|-1)/g, ': <span class="r00-json-num">$1</span>');
  }

  function validateTraceAudit(flaggedIds, classifications) {
    const flaggedSet = new Set(Array.isArray(flaggedIds) ? flaggedIds : Array.from(flaggedIds || []));
    const benignSelected = [];
    flaggedSet.forEach((id) => {
      const ev = TRACE_EVENTS.find((e) => e.id === id);
      if (!ev || !ev.compromised) benignSelected.push(id);
    });
    if (benignSelected.length) {
      const firstEv = TRACE_EVENTS.find((e) => e.id === benignSelected[0]);
      return {
        ok: false,
        message: firstEv
          ? firstEv.diagnostic
          : 'Unflag benign events — only evt_04, evt_07, and evt_11 violated fail-closed invariants.',
        benignSelected
      };
    }

    const missing = TARGET_IDS.filter((id) => !flaggedSet.has(id));
    if (missing.length) {
      return {
        ok: false,
        message: 'Flag all 3 compromised events in trace_inc_0419.jsonl (' + flaggedSet.size + '/3 flagged).',
        missing
      };
    }

    const cls = classifications && typeof classifications === 'object' ? classifications : {};
    const misclassified = [];
    for (const id of TARGET_IDS) {
      const ev = TRACE_EVENTS.find((e) => e.id === id);
      const entry = cls[id] || {};
      if (entry.violation !== ev.violation || entry.control !== ev.control) {
        misclassified.push(id);
      }
    }
    if (misclassified.length) {
      return {
        ok: false,
        message:
          'Complete both Root Invariant Violation and Deterministic Control accurately for: ' +
          misclassified.join(', ') +
          '.',
        misclassified
      };
    }

    return {
      ok: true,
      message: 'LOCAL PACING CHECKPOINT — All 3 silent failures (evt_04, evt_07, evt_11) accurately flagged and classified.'
    };
  }

  function validateDigest(input) {
    const trimmed = String(input || '').trim();
    if (!trimmed) {
      return { ok: false, normalized: '', message: 'Paste the ROOM00-VERIFIED:<12-hex> line printed by verify_room00.py.' };
    }
    if (!/^ROOM00-VERIFIED:[0-9a-f]{12}$/i.test(trimmed)) {
      return {
        ok: false,
        normalized: trimmed,
        message: 'Invalid format. Expected ROOM00-VERIFIED:<12 lowercase hex chars>.'
      };
    }
    const normalized = 'ROOM00-VERIFIED:' + trimmed.split(':')[1].toLowerCase();
    if (normalized !== EXPECTED_DIGEST) {
      return {
        ok: false,
        normalized,
        message: 'Digest mismatch. Confirm all 12 lines in trace_corpus.jsonl pass verify_room00.py.'
      };
    }
    return {
      ok: true,
      normalized,
      message: 'LOCAL PACING CHECKPOINT — Deterministic 12/12 digest verified locally.'
    };
  }

  function renderCodeBlock(id, label, code, kind, file) {
    const slug = String(kind || 'shell').toLowerCase().replace(/ /g, '-');
    const rest = kind && label.startsWith(kind) ? label.slice(kind.length) : ' — ' + label;
    const header =
      '<span class="mono"><strong class="foundations-badge foundations-badge-' +
      escapeHtml(slug) +
      '">' +
      escapeHtml(kind || 'SHELL') +
      '</strong>' +
      escapeHtml(rest) +
      '</span>';
    let attrs = ' data-r00-kind="' + escapeHtml(kind || 'SHELL') + '"';
    if (kind === 'FILE' && file) attrs += ' data-r00-file="' + escapeHtml(file) + '"';
    let html =
      '<div class="foundations-code"' +
      attrs +
      '>' +
      '<div class="foundations-code-header">' +
      header +
      '<button type="button" class="btn btn-sm foundations-copy" data-r00-copy="' +
      escapeHtml(id) +
      '" aria-label="' +
      escapeHtml('Copy ' + label) +
      '">Copy</button></div>' +
      '<pre class="foundations-command" id="' +
      escapeHtml(id) +
      '" tabindex="0"><code>' +
      escapeHtml(code) +
      '</code></pre>' +
      '<span class="foundations-copy-status" role="status" aria-live="polite"></span>' +
      '</div>';

    if (kind === 'FILE' && file) {
      const script = "cat << 'EOF' > " + file + '\n' + code.replace(/\n$/, '') + '\nEOF';
      html +=
        '<details class="foundations-heredoc" data-r00-heredoc="' +
        escapeHtml(file) +
        '">' +
        '<summary>SHELL — create via heredoc (' +
        escapeHtml(file) +
        ')</summary>' +
        '<p class="muted" style="margin:6px 0 8px;font-size:12.5px;">Optional alternative: paste into Bash/Zsh from <code>spaceeggz-room00/</code>. Overwrites <code>' +
        escapeHtml(file) +
        '</code>.</p>' +
        renderCodeBlock(id + '-heredoc', 'SHELL — create via heredoc (' + file + ')', script, 'SHELL') +
        '</details>';
    }
    return html;
  }

  function renderTask1(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r00-t1-audit']);
    const flaggedTargets = TARGET_IDS.filter((id) => solved || uiState.flagged.has(id));

    const traceRows = TRACE_EVENTS.map((ev, idx) => {
      const isFlagged = solved ? ev.compromised : uiState.flagged.has(ev.id);
      const lineNum = String(idx + 1).padStart(2, '0');
      return (
        '<button type="button" class="r00-trace-row min-w-0' +
        (isFlagged ? ' is-flagged' : '') +
        '" data-r00-event="' +
        ev.id +
        '" aria-pressed="' +
        (isFlagged ? 'true' : 'false') +
        '">' +
        '<span class="r00-line-no">' +
        lineNum +
        '</span>' +
        '<span class="r00-flag-pill">' +
        (isFlagged ? 'FLAGGED' : 'INSPECT') +
        '</span>' +
        '<code class="r00-json-line min-w-0 whitespace-pre-wrap break-words">' +
        highlightJsonLine(ev.raw) +
        '</code>' +
        '</button>'
      );
    }).join('');

    const diag = uiState.lastDiagnostic;
    const diagHtml = diag
      ? '<div class="r00-diagnostic r00-diagnostic--' +
        escapeHtml(diag.kind) +
        '" role="status" aria-live="polite" data-r00-diagnostic>' +
        escapeHtml(diag.text) +
        '</div>'
      : '<div class="r00-diagnostic r00-diagnostic--info" role="status" aria-live="polite" data-r00-diagnostic>Click any line in <code>trace_inc_0419.jsonl</code> to inspect or flag it. Exactly 3 of the 12 events breached fail-closed invariants; 2 benign red herrings test whether you distinguish transient backpressure and latency from invariant failures.</div>';

    const classCards = flaggedTargets.length
      ? flaggedTargets
          .map((id) => {
            const ev = TRACE_EVENTS.find((e) => e.id === id);
            const cur = solved
              ? { violation: ev.violation, control: ev.control }
              : uiState.classifications[id] || { violation: '', control: '' };
            return (
              '<div class="r00-classification-card" data-r00-classify-card="' +
              id +
              '">' +
              '<div class="r00-classify-head"><span class="mono" style="color:var(--amber-bright);font-weight:700;">' +
              id +
              '</span><span class="tag tag-amber">COMPROMISED CANDIDATE</span></div>' +
              '<div class="r00-classify-fields">' +
              '<label>Root Invariant Violation' +
              '<select class="text-input" data-r00-violation="' +
              id +
              '"' +
              (solved ? ' disabled' : '') +
              '>' +
              VIOLATION_OPTIONS.map(
                (o) =>
                  '<option value="' +
                  o.value +
                  '"' +
                  (cur.violation === o.value ? ' selected' : '') +
                  '>' +
                  escapeHtml(o.label) +
                  '</option>'
              ).join('') +
              '</select></label>' +
              '<label>Deterministic Control' +
              '<select class="text-input" data-r00-control="' +
              id +
              '"' +
              (solved ? ' disabled' : '') +
              '>' +
              CONTROL_OPTIONS.map(
                (o) =>
                  '<option value="' +
                  o.value +
                  '"' +
                  (cur.control === o.value ? ' selected' : '') +
                  '>' +
                  escapeHtml(o.label) +
                  '</option>'
              ).join('') +
              '</select></label>' +
              '</div></div>'
            );
          })
          .join('')
      : '<p class="muted" style="margin:8px 0 0;font-size:12.5px;">Flag the 3 compromised events in Pane A to unlock their Root Invariant Violation and Deterministic Control selectors.</p>';

    return (
      '<section class="panel r00-task-panel' +
      (solved ? ' is-complete' : '') +
      '" data-r00-task="1">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 1 OF 3 // EXECUTION TRACE INSPECTOR (ZERO-LOGIN)</div>' +
      '<h3>Task 1: Forensic Trace Audit (<code>trace_inc_0419.jsonl</code>)</h3>' +
      '</div>' +
      '<span class="tag ' +
      (solved ? 'tag-green' : 'tag-cyan') +
      '" data-r00-task1-badge>' +
      (solved ? '✓ LOCAL PACING CHECKPOINT' : '1/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Overnight incident: <code>triage-bot</code> exited with <code>status: OK</code> despite three silent security and reliability failures. Audit all 12 JSONL events alongside the naive handler, flag the exact 3 compromised events, and classify each root violation and deterministic control.</p>' +
      '<div class="r00-inspector-grid min-w-0" data-r00-inspector-grid>' +
      '<div class="r00-pane r00-pane-trace min-w-0" data-r00-pane="trace">' +
      '<div class="r00-pane-header"><span class="mono">PANE A // trace_inc_0419.jsonl (12 events)</span><span class="tag tag-muted">CLICK TO FLAG</span></div>' +
      '<div class="r00-trace-list min-w-0" role="group" aria-label="trace_inc_0419.jsonl events">' +
      traceRows +
      '</div>' +
      '</div>' +
      '<div class="r00-pane r00-pane-code min-w-0" data-r00-pane="handler">' +
      '<div class="r00-pane-header"><span class="mono">PANE B // Naive Handler Reference (Read-Only)</span><span class="tag tag-amber">3 FAIL-OPEN BUGS</span></div>' +
      '<pre class="r00-handler-code" tabindex="0"><code>' +
      escapeHtml(NAIVE_HANDLER_PYTHON) +
      '</code></pre>' +
      '</div>' +
      '</div>' +
      diagHtml +
      '<div class="r00-classifications" data-r00-classifications>' +
      '<div class="eyebrow" style="margin-bottom:6px;">STRUCTURED INCIDENT CLASSIFICATION</div>' +
      classCards +
      '</div>' +
      '<div class="r00-task-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-r00-verify-audit' +
      (solved ? ' disabled' : '') +
      '>' +
      (solved ? '✓ Task 1 Verified (Local Pacing Checkpoint)' : 'Verify Trace Audit (1/3)') +
      '</button>' +
      '</div>' +
      '</section>'
    );
  }

  function renderTask2(st) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r00-t2-digest']);
    const fb = uiState.digestFeedback;
    const step1Cmd = 'uv init spaceeggz-room00 && cd spaceeggz-room00\nuv add --dev pytest';
    const step2Cmd = 'uv run python verify_room00.py';

    return (
      '<section class="panel r00-task-panel' +
      (solved ? ' is-complete' : '') +
      '" data-r00-task="2">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 2 OF 3 // LOCAL RUNNABLE PYTHON CRUCIBLE (100% OFFLINE)</div>' +
      '<h3>Task 2: Harden <code>triage_gate.py</code> &amp; Verify Deterministic Digest</h3>' +
      '</div>' +
      '<span class="tag ' +
      (solved ? 'tag-green' : 'tag-cyan') +
      '" data-r00-task2-badge>' +
      (solved ? '✓ LOCAL PACING CHECKPOINT' : '2/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Reproduce the three incident classes offline with <code>uv</code> and stdlib Python. Follow the chronological <code>SHELL</code> and <code>FILE</code> blocks below — do not paste <code>FILE</code> blocks directly into your terminal.</p>' +
      '<div class="r00-crucible-stack">' +
      renderCodeBlock('r00-step1-shell', 'SHELL — Step 1: Create workspace', step1Cmd, 'SHELL') +
      '<div class="callout callout-info" style="margin:10px 0;"><strong>Allowed JSONL Schema Keys:</strong> Required: <code>event_id</code>, <code>trace_id</code>, <code>ts_epoch</code> (&gt; 0), <code>upstream_http</code> (must equal <code>200</code>), <code>tool</code> (in <code>{"ticket.read", "alert.comment"}</code>), <code>args</code> (JSON object / dict). Optional: <code>items</code>, <code>retry_count</code>, <code>latency_ms</code>. Any undeclared key must fail closed with <code>BLOCKED</code>.</div>' +
      renderCodeBlock('r00-file-corpus', 'FILE — trace_corpus.jsonl (12-line deterministic corpus)', CORPUS_CONTENT, 'FILE', 'trace_corpus.jsonl') +
      renderCodeBlock('r00-file-starter', 'FILE — triage_gate.py (Intentionally vulnerable starter)', STARTER_CONTENT, 'FILE', 'triage_gate.py') +
      renderCodeBlock('r00-file-verifier', 'FILE — verify_room00.py (Deterministic offline verifier)', VERIFIER_CONTENT, 'FILE', 'verify_room00.py') +
      renderCodeBlock('r00-step2-shell', 'SHELL — Step 2: Run offline verifier', step2Cmd, 'SHELL') +
      '</div>' +
      '<div class="r00-digest-dock" data-r00-digest-dock>' +
      '<div class="eyebrow">DETERMINISTIC DIGEST CHECKPOINT</div>' +
      '<p class="r00-digest-notice"><strong>Local pacing checkpoint only — not hiring evidence. GitHub CI PoW in Task 3 is what reviewers audit.</strong></p>' +
      '<form class="flag-form r00-digest-form" data-r00-digest-form>' +
      '<input type="text" class="text-input" data-r00-digest-input placeholder="ROOM00-VERIFIED:<12-hex>" value="' +
      (solved ? EXPECTED_DIGEST : '') +
      '"' +
      (solved ? ' disabled' : '') +
      ' spellcheck="false" autocomplete="off" aria-label="ROOM00-VERIFIED digest" />' +
      '<button type="submit" class="btn btn-primary btn-sm"' +
      (solved ? ' disabled' : '') +
      '>' +
      (solved ? '✓ Verified' : 'Verify Digest (2/3)') +
      '</button>' +
      '</form>' +
      (fb
        ? '<p class="r00-digest-feedback r00-digest-feedback--' +
          (fb.ok ? 'pass' : 'error') +
          '" role="status" aria-live="polite" data-r00-digest-feedback>' +
          escapeHtml(fb.message) +
          '</p>'
        : '') +
      '</div>' +
      '</section>'
    );
  }

  const ROOM00_GATE_CONTRACT = Object.freeze({
    workflow: '.github/workflows/room00-gate.yml',
    alternateWorkflow: '.github/workflows/eval-verify.yml',
    minimumTests: 15,
    groups: Object.freeze(['test_malformed_input', 'test_silent_skip', 'test_capability_boundary', 'test_benign_invariants']),
    digest: 'ROOM00-VERIFIED:<12-hex>'
  });

  function renderGateContract() {
    const c = ROOM00_GATE_CONTRACT;
    const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<div class="r00-gate-contract" data-r00-gate-contract>' +
      '<p><strong>ROOM-00 verification contract:</strong> <code>' + c.workflow + '</code> must run <strong>≥ ' + c.minimumTests + ' deterministic pytest tests</strong> with <strong>0 skips</strong> across ' +
      c.groups.map((g) => '<code>' + g + '</code>').join(' / ') +
      ', and the local verifier must emit <code>' + esc(c.digest) + '</code>.</p>' +
      '<p class="muted">Accepted alternate: the monorepo capstone workflow <code>' + c.alternateWorkflow + '</code>, provided its ROOM-00 job satisfies this same contract.</p>' +
      '</div>';
  }

  function renderTask3(room, st, renderArtifactGateFn) {
    const solved = !!(st && st.solvedQuestions && st.solvedQuestions['r00-t3-pow']);
    return (
      '<section class="panel r00-task-panel' +
      (solved ? ' is-complete' : '') +
      '" data-r00-task="3">' +
      '<div class="panel-header">' +
      '<div>' +
      '<div class="eyebrow">TASK 3 OF 3 // OFF-PLATFORM GITHUB PROOF OF WORK</div>' +
      '<h3>Task 3: CI-Gated Proof of Work &amp; 1-Page Threat Model</h3>' +
      '</div>' +
      '<span class="tag ' +
      (solved ? 'tag-green' : 'tag-cyan') +
      '" data-r00-task3-badge>' +
      (solved ? '✓ UNLOCKS ROOM-01' : '3/3 · OPEN') +
      '</span>' +
      '</div>' +
      '<p class="muted" style="margin:0 0 12px;">Promote your hardened verifier into a public GitHub repository with deterministic pytest coverage, a 1-page threat model, and a SHA-pinned GitHub Actions gate. Completing Task 3 reaches <code>3/3</code> and unlocks <code>ROOM-01</code>.</p>' +
      '<div class="r00-pow-artifacts">' +
      '<div class="r00-artifact-card"><h4>1. <code>src/triage_gate.py</code></h4><p>Hardened verifier with zero bare fail-open <code>except</code> blocks, immutable <code>ALLOWED_TOOLS = frozenset({"ticket.read", "alert.comment"})</code>, strict field/type validation, and a CLI entry point (<code>--corpus trace_corpus.jsonl</code>) exiting <code>0</code> on a clean corpus and <code>2</code> on policy violations while writing structured JSON diagnostics to <code>stderr</code>.</p></div>' +
      '<div class="r00-artifact-card"><h4>2. <code>tests/test_triage_gate.py</code></h4><p>At least <strong>15 deterministic <code>pytest</code> tests</strong> across 4 mandatory test groups (<code>test_malformed_input</code>, <code>test_silent_skip</code>, <code>test_capability_boundary</code>, <code>test_benign_invariants</code>), <code>0</code> skips, rejecting stub <code>assert True</code> suites.</p></div>' +
      '<div class="r00-artifact-card"><h4>3. <code>docs/threat_model_room00.md</code></h4><p>Concise 1-page markdown threat model validated for required headings: <code>## Trust Boundaries</code>, <code>## Fail-Closed Invariants</code>, <code>## Failure Modes</code>, and <code>## Non-Goals</code>.</p></div>' +
      '<div class="r00-artifact-card"><h4>4. <code>.github/workflows/room00-gate.yml</code></h4><p>Immutable 40-char pinned GitHub Action SHAs, <code>permissions: contents: read</code>, executes <code>uv run pytest -v</code> and <code>scripts/enforce_eval_gate.py</code>, and emits <code>artifacts/room00_summary.json</code>.</p></div>' +
      '</div>' +
      (typeof renderArtifactGateFn === 'function' ? '' : renderGateContract()) +
      '<div style="margin:12px 0 14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
      '<a class="btn btn-cyan btn-sm" href="#/room/00/pow" data-view-pow="room-00">Open Full ROOM-00 PoW Blueprint →</a>' +
      '</div>' +
      (typeof renderArtifactGateFn === 'function' ? renderArtifactGateFn(room, st) : '') +
      '<div class="r00-local-pacing-box">' +
      '<p class="muted" style="margin:0 0 8px;font-size:12.5px;"><strong>Guest / Local Pacing Mode:</strong> If you are pacing locally before linking a live GitHub Actions run, you can confirm Task 3 locally to unlock <code>ROOM-01</code> in this browser. This does <strong>not</strong> mint a CI-verified receipt on your Operator portfolio.</p>' +
      '<button type="button" class="btn btn-sm ' +
      (solved ? '' : 'btn-primary') +
      '" data-r00-task3-local-check' +
      (solved ? ' disabled' : '') +
      '>' +
      (solved ? '✓ Task 3 Recorded (ROOM-01 Unlocked)' : 'Confirm Task 3 Local Pacing Checkpoint (3/3)') +
      '</button>' +
      '</div>' +
      '</section>'
    );
  }

  function renderWorkspace(room, st, helpers) {
    const renderArtifactGateFn = helpers && helpers.renderArtifactGate;
    return (
      '<div class="r00-workspace" data-room00-workspace>' +
      renderTask1(st) +
      renderTask2(st) +
      renderTask3(room, st, renderArtifactGateFn) +
      '</div>'
    );
  }

  async function copyText(text) {
    const nav = globalScope.navigator;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      try {
        await nav.clipboard.writeText(text);
        return true;
      } catch (_) {}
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
    try {
      area.select();
      ok = doc.execCommand('copy');
    } catch (_) {
      ok = false;
    } finally {
      area.remove();
    }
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

    root.querySelectorAll('[data-r00-event]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = Store.getState();
        if (st.solvedQuestions && st.solvedQuestions['r00-t1-audit']) return;
        const id = btn.dataset.r00Event;
        const ev = TRACE_EVENTS.find((item) => item.id === id);
        if (!ev) return;

        if (!ev.compromised) {
          uiState.flagged.delete(id);
          uiState.lastDiagnostic = { id, kind: 'benign', text: ev.diagnostic };
          Sound && Sound.play('click');
          rerender();
          return;
        }

        if (uiState.flagged.has(id)) {
          uiState.flagged.delete(id);
          uiState.lastDiagnostic = { id, kind: 'info', text: 'Unflagged ' + id + '.' };
        } else {
          uiState.flagged.add(id);
          uiState.lastDiagnostic = { id, kind: 'compromised', text: ev.diagnostic };
        }
        Sound && Sound.play('click');
        rerender();
      });
    });

    root.querySelectorAll('[data-r00-violation]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.r00Violation;
        if (!uiState.classifications[id]) uiState.classifications[id] = { violation: '', control: '' };
        uiState.classifications[id].violation = sel.value;
      });
    });

    root.querySelectorAll('[data-r00-control]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.r00Control;
        if (!uiState.classifications[id]) uiState.classifications[id] = { violation: '', control: '' };
        uiState.classifications[id].control = sel.value;
      });
    });

    root.querySelector('[data-r00-verify-audit]')?.addEventListener('click', () => {
      const result = validateTraceAudit(Array.from(uiState.flagged), uiState.classifications);
      if (result.ok) {
        uiState.lastDiagnostic = { id: 'audit', kind: 'pass', text: result.message };
        const q = findQ('r00-t1-audit');
        if (q) Store.markQuestionSolved(q, room);
        rerender();
      } else {
        uiState.lastDiagnostic = { id: 'audit', kind: 'error', text: result.message };
        Sound && Sound.play('error');
        rerender();
      }
    });

    root.querySelector('[data-r00-digest-form]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = root.querySelector('[data-r00-digest-input]');
      const res = validateDigest(input ? input.value : '');
      uiState.digestFeedback = res;
      if (res.ok) {
        const q = findQ('r00-t2-digest');
        if (q) Store.markQuestionSolved(q, room);
        rerender();
      } else {
        Sound && Sound.play('error');
        rerender();
      }
    });

    root.querySelector('[data-r00-task3-local-check]')?.addEventListener('click', () => {
      const q = findQ('r00-t3-pow');
      if (q) {
        Store.markQuestionSolved(q, room);
        rerender();
      }
    });

    root.querySelectorAll('[data-r00-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.dataset.r00Copy;
        const pre = root.querySelector('#' + targetId);
        if (!pre) return;
        const ok = await copyText(pre.textContent || '');
        const status = btn.closest('.foundations-code')?.querySelector('.foundations-copy-status');
        if (status) status.textContent = ok ? 'Copied to clipboard' : 'Copy failed';
        btn.textContent = ok ? 'Copied' : 'Copy';
        setTimeout(() => {
          btn.textContent = 'Copy';
          if (status) status.textContent = '';
        }, 1600);
      });
    });
  }

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.Room00Lab = {
    EXPECTED_DIGEST,
    CANONICAL_VECTOR,
    TARGET_IDS,
    TRACE_EVENTS,
    NAIVE_HANDLER_PYTHON,
    ROOM00_GATE_CONTRACT,
    renderGateContract,
    CORPUS_CONTENT,
    STARTER_CONTENT,
    VERIFIER_CONTENT,
    VIOLATION_OPTIONS,
    CONTROL_OPTIONS,
    validateTraceAudit,
    validateDigest,
    renderWorkspace,
    bindWorkspace
  };
})(typeof window !== 'undefined' ? window : globalThis);
