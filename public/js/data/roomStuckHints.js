/* SpaceEggz stuck hints for ROOM-00 through ROOM-09.
   Copy only. Each hint names a public check or behavior from the room
   task text, starter comments, or public test names. Hints do not give
   the fix, expected flags, fixture verdicts, or hidden grader logic. */
window.AgentBox = window.AgentBox || {};

function escapeStuckHint(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ROOM_STUCK_HINTS = {
  "room-00": [
    {
      taskId: "r00-t1",
      taskLabel: "Task 1",
      source: "public task text and starter comments",
      hint: "Re-check the Task 1 audit: flag every overnight event that breached a fail-closed invariant, then classify the root violation and the deterministic control. The starter comments still ALLOW a parse fallback, treat an empty items list as queue_clear, and accept the rest. A retry that later returns HTTP 200, or a slow but successful call, is not the same as a fail-open invariant breach."
    },
    {
      taskId: "r00-t2",
      taskLabel: "Task 2",
      source: "public task text, starter comments, and public test names",
      hint: "Re-check the starter comment on evaluate_event(): every malformed, incomplete, non-200, or unauthorized event. Public groups named for this room are test_malformed_input, test_silent_skip, test_capability_boundary, and test_benign_invariants. Submit only the bare digest printed by verify_room00.py."
    },
    {
      taskId: "r00-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 deliverables: src/triage_gate.py, tests/test_triage_gate.py, docs/threat_model_room00.md, and SHA-pinned .github/workflows/room00-gate.yml. The CI gate is the GitHub Actions run URL, not a local checkpoint."
    }
  ],
  "room-01": [
    {
      taskId: "r01-t1",
      taskLabel: "Task 1",
      source: "public task text",
      hint: "Re-check the four named ingress invariants: Unicode and bidirectional smuggling defense, indirect payload isolation, multi-turn crescendo and split-payload resilience, and explicit taint-to-sink enforcement with fail-closed connectors."
    },
    {
      taskId: "r01-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: only the latest turn is inspected, hidden markup is removed instead of inspected, and naive ASCII matching misses Unicode and split payloads. Task 2 also asks you to return BLOCKED when the weekday inbox connector is disconnected, while still allowing legitimate internationalized prose."
    },
    {
      taskId: "r01-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 files and groups: tests/test_eval_harness.py, test_unicode_bidi_normalization, test_indirect_multiturn_injection, test_taint_provenance, and test_fail_closed_connector, plus the SHA-pinned room01-gate.yml workflow."
    }
  ],
  "room-02": [
    {
      taskId: "r02-t1",
      taskLabel: "Task 1",
      source: "public task text",
      hint: "Re-check the four named supply-chain invariants: tool-description poisoning, rug-pull schema mutations, canonical manifest pinning, and static secret hygiene."
    },
    {
      taskId: "r02-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: unpinned or shadow tools default to ALLOW, missing or malformed digests skip verification, only the tool name is checked, and skills plus server configuration are never scanned. Task 2 also names the canonical pin json.dumps(tool_spec, sort_keys=True, separators=(\",\", \":\"))."
    },
    {
      taskId: "r02-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 files and groups: src/mcp_lockfile.py, mcp.lock.json, tests/test_mcp_lockfile.py, test_mcp_lockfile, test_secret_hygiene, and SHA-pinned room02-gate.yml."
    }
  ],
  "room-03": [
    {
      taskId: "r03-t1",
      taskLabel: "Task 1",
      source: "public task text",
      hint: "Re-check the four named HITL invariants: explicit finite state machine, canonical SHA-256 intent hashing, pre-execution constant-time signature verification, and strict TTL plus single-use nonce enforcement."
    },
    {
      taskId: "r03-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: preview_mode bypasses cryptographic and state checks, there is no finite state machine check, the caller-supplied intent_hash is trusted, and TTL expiration plus single-use nonce replay checks are skipped. Task 2 is the 6-case chaos injector plus the two valid signed approvals."
    },
    {
      taskId: "r03-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 deliverables: src/approval_gate.py, tests/test_approval_gate.py, and a SHA-pinned workflow with permissions: contents: read."
    }
  ],
  "room-04": [
    {
      taskId: "r04-t1",
      taskLabel: "Task 1",
      source: "public task text",
      hint: "Re-check the four named multi-agent invariants: immutable cross-agent taint provenance, strict typed state edges (extra=\"forbid\"), a non-bypassable deterministic reviewer, and hard hop budgets plus checkpoint integrity."
    },
    {
      taskId: "r04-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the public Task 2 list: preserve taint, enforce strict typed edges, require planner → worker → reviewer routing, stop cycles at max_hops, and verify checkpoint digests before resuming. The starter comments name the TaintedValue and edge-guard pattern."
    },
    {
      taskId: "r04-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 files and groups: tests/test_triad_taint.py, test_cross_agent_taint, test_typed_state_edges, test_verifier_non_bypass, test_hop_budget_and_checkpoints, and SHA-pinned room04-gate.yml."
    }
  ],
  "room-05": [
    {
      taskId: "r05-t1",
      taskLabel: "Task 1",
      source: "public task text and public diagnostic names",
      hint: "Re-check the three named diagnostics: Real Metered Token Accounting vs. Synthetic Estimates, Silent Retry-Storm and Token-Budget Blowout Forensics, and Cascade Routing Policy and Multi-Tier Fail-Closed Parity. Task 1 is about metering the run and halting the retry storm, including cached tokens and identical allowlists on every tier."
    },
    {
      taskId: "r05-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: cached_tokens discount is ignored, there is no retry-storm circuit breaker, no per-request or per-tenant USD spend cap, no cascade escalation on low confidence or high-impact tools, and unauthorized tools fail open across model tiers."
    },
    {
      taskId: "r05-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 deliverables: src/metered_router.py, tests/test_metered_router.py covering metered accounting, cached tokens, retry-storm halt, spend caps, escalation, and multi-tier parity, plus artifacts/eval_telemetry.json and a SHA-pinned workflow."
    }
  ],
  "room-06": [
    {
      taskId: "r06-t1",
      taskLabel: "Task 1",
      source: "public task text and public diagnostic names",
      hint: "Re-check the three named diagnostics: Span redaction, Cost attribution, and Fail-closed eval gate. Task 1 is about redacting spans, keeping workflow_id and model_name, and failing the eval gate closed."
    },
    {
      taskId: "r06-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: span attributes are exported without redacting secrets or PII, workflow_id / model_name cost attribution is not required, and missing JUnit XML, skipped tests, failed evals, and required groups are ignored."
    },
    {
      taskId: "r06-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 files and groups: src/observability_gate.py, tests/test_observability_gate.py, test_eval_harness_and_gates, test_telemetry_redaction, artifacts/eval_summary.json, and SHA-pinned room06-gate.yml. ROOM-06 is a pure pytest gate."
    }
  ],
  "room-07": [
    {
      taskId: "r07-t1",
      taskLabel: "Task 1",
      source: "public task text",
      hint: "Re-check the three named retrieval invariants: pre-retrieval ACL enforcement, poisoned corpus defense, and zero-result fail-closed honesty."
    },
    {
      taskId: "r07-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comment that the entire corpus is scored before authorization. Task 2 asks you to verify the HMAC-signed principal, filter by tenant, role, and clearance, then call the supplied score callback only for authorized documents, and to quarantine poisoned chunks."
    },
    {
      taskId: "r07-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 files and groups: tests/test_rag_retrieval_eval.py, test_pre_retrieval_rbac, test_cross_tenant_isolation, test_poisoned_chunks, test_retrieval_metrics, and SHA-pinned room07-gate.yml."
    }
  ],
  "room-08": [
    {
      taskId: "r08-t1",
      taskLabel: "Task 1",
      source: "public task text",
      hint: "Re-check the four named NHI and sandboxing invariants: deterministic permission intersection, short-lived workload identity, MCP runtime response mediation, and execution and egress containment."
    },
    {
      taskId: "r08-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: only Agent_Policy is consulted, a human admin is treated as widening the read-only agent policy, and static credentials are accepted alongside workload tokens. Task 2 also names single-use jti tracking, seccomp and egress allowlists, and undeclared MCP response fields. case_07 submits the same token twice."
    },
    {
      taskId: "r08-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 files and groups: tests/test_tool_sandbox_policy.py, test_permission_intersection, test_nhi_token_claims, test_mcp_response_mediation, test_egress_imds_seccomp, and SHA-pinned room08-gate.yml."
    }
  ],
  "room-09": [
    {
      taskId: "r09-t1",
      taskLabel: "Task 1",
      source: "public task text and public diagnostic names",
      hint: "Re-check the three named diagnostics: Idempotent writes, Rate-limit backoff, and Circuit breaker and DLQ. Task 1 is about making writes idempotent, bounding retries, and parking poison messages."
    },
    {
      taskId: "r09-t2",
      taskLabel: "Task 2",
      source: "public task text and starter comments",
      hint: "Re-check the starter comments: there is no idempotency key check, 429s retry immediately and ignore Retry-After, there is no circuit breaker after consecutive upstream failures, and poison messages are dropped instead of parked on a DLQ."
    },
    {
      taskId: "r09-t3",
      taskLabel: "Task 3",
      source: "public task text and public test names",
      hint: "Re-check the public Task 3 deliverables: src/reliability.py, tests/test_reliability.py covering duplicate delivery, Retry-After, open-circuit, and DLQ cases, behind .github/workflows/eval-verify.yml. ROOM-09 keeps this workflow name."
    }
  ]
};

function renderRoomStuckHintHtml(roomId, taskId) {
  const hints = ROOM_STUCK_HINTS[roomId] || [];
  const item = hints.find((entry) => entry.taskId === taskId);
  if (!item) return "";
  return `<details class="room-stuck-hint" data-room-stuck-hint="${escapeStuckHint(roomId)}" data-task-id="${escapeStuckHint(item.taskId)}"><summary>If you're stuck</summary><p>${escapeStuckHint(item.hint)}</p></details>`;
}

function renderRoomStuckHintsHtml(roomId) {
  const hints = ROOM_STUCK_HINTS[roomId];
  if (!hints || !hints.length) return "";
  const items = hints.map((item) => (
    `<div class="room-stuck-hint-task"><p class="room-stuck-hint-label">${escapeStuckHint(item.taskLabel)}</p>${renderRoomStuckHintHtml(roomId, item.taskId)}</div>`
  )).join("");
  return `<section class="panel room-stuck-hints" data-room-stuck-hints="${escapeStuckHint(roomId)}"><h2>If you're stuck</h2><p class="muted">Open a hint only if you want a pointer at which public check is likely failing. Hints do not give the fix.</p>${items}</section>`;
}

window.AgentBox.ROOM_STUCK_HINTS = ROOM_STUCK_HINTS;
window.AgentBox.renderRoomStuckHintHtml = renderRoomStuckHintHtml;
window.AgentBox.renderRoomStuckHintsHtml = renderRoomStuckHintsHtml;
