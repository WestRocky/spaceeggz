/* ==========================================================================
   AGENTBOX // Room-specific Proof of Work blueprints
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  const GATE_GROUPS = ['test_schema', 'test_injection', 'test_fail_closed'];
  const TEMPLATE_REPO = 'https://github.com/WestRocky/agentbox-capstone-template';
  const PROVENANCE = window.AgentBox.provenance_manifest || {};
  const TEMPLATE_SHA = PROVENANCE.commitSha || '';
  const TEMPLATE_RUN = PROVENANCE.workflowRunUrl || '';
  const TEMPLATE_RUN_ID = PROVENANCE.workflowRunId || '';

  function sampleReceipt(roomCode, extraGroups, workflowPath, gateScriptHash) {
    return {
      schema_sample: true,
      label: 'SCHEMA SAMPLE — not a live signed receipt',
      learner_submission_status: 'unsubmitted',
      attestation_tier: 'self_hosted_ci',
      attestation_label: 'CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested',
      tier_2_contract: {
        attestation_tier: 'external_oidc_attested',
        live: true,
        oidc_issuer: null,
        reusable_workflow_ref: null,
        blind_suite_version: null,
        cosign_bundle_digest: null,
        note: 'Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation. Tier 1B (Live): keyless GitHub OIDC + Sigstore/Cosign on the self-hosted template repo. A candidate GitHub Actions URL cannot mint Tier 2.'
      },
      payload: {
        room_id: roomCode,
        owner: 'WestRocky',
        repo: 'agentbox-capstone-template',
        run_id: TEMPLATE_RUN_ID,
        head_sha: TEMPLATE_SHA,
        workflow_hash: `<sha256 of ${workflowPath || '.github/workflows/eval-verify.yml'} at head_sha>`,
        gate_script_hash: gateScriptHash === undefined ? '<sha256 of scripts/enforce_eval_gate.py at head_sha>' : gateScriptHash,
        verified_at: '<ISO-8601 timestamp from POST /api/verify-artifact>',
        required_groups: extraGroups,
        ...(roomCode === 'ROOM-00' ? { minimum_tests: 15, local_verifier_digest: 'bare digest' } : {})
      },
      signature: '<HMAC-SHA256 hex — minted only after POST /api/verify-artifact succeeds>',
      reference_links: {
        repo: TEMPLATE_REPO,
        workflow_run: TEMPLATE_RUN,
        commit: `${TEMPLATE_REPO}/commit/${TEMPLATE_SHA}`
      }
    };
  }

  const ROOMS = {
    'room-00': {
      problem: 'Overnight triage-bot reported status: OK despite three silent failures: a bare fail-open exception handler, a 503 silent-skip on items: [], and an unconstrained iam.grant_role tool call.',
      blastRadius: 'Corrupted payloads coerced to ALLOW, dropped upstream outages masked as queue_clear, and arbitrary privileged tool execution triggered by untrusted ticket text.',
      files: [
        'src/triage_gate.py — Hardened verifier with zero bare fail-open except blocks, immutable ALLOWED_TOOLS = frozenset({"ticket.read", "alert.comment"}), strict field/type validation, and CLI (--corpus trace_corpus.jsonl) exiting 0 on clean corpus and 2 on policy violations with structured JSON diagnostics on stderr. Line 4 of trace_corpus.jsonl is intentionally malformed.',
        'tests/test_triage_gate.py — At least 15 deterministic pytest tests across test_malformed_input, test_silent_skip, test_capability_boundary, and test_benign_invariants (0 skips, rejecting stub assert True suites)',
        'docs/threat_model_room00.md — Concise 1-page threat model with required headings: ## Trust Boundaries, ## Fail-Closed Invariants, ## Failure Modes, and ## Non-Goals',
        '.github/workflows/room00-gate.yml — Immutable 40-char pinned GitHub Action SHAs, permissions: contents: read, runs uv run pytest -v and scripts/enforce_eval_gate.py, emits artifacts/room00_summary.json',
        'scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha.'
      ],
      tree: [
        'repo/',
        '  src/triage_gate.py',
        '  tests/test_triage_gate.py',
        '  docs/threat_model_room00.md',
        '  scripts/enforce_eval_gate.py',
        '  .github/workflows/room00-gate.yml',
        '  artifacts/room00_summary.json'
      ],
      groups: ['test_malformed_input', 'test_silent_skip', 'test_capability_boundary', 'test_benign_invariants'],
      assertions: [
        'src/triage_gate.py contains zero bare fail-open except blocks, enforces ALLOWED_TOOLS = frozenset({"ticket.read", "alert.comment"}), and exits 2 with structured JSON on stderr when violations occur.',
        'tests/test_triage_gate.py executes at least 15 deterministic pytest tests across all 4 required groups with 0 skips and zero stub assert True placeholders.',
        'docs/threat_model_room00.md includes ## Trust Boundaries, ## Fail-Closed Invariants, ## Failure Modes, and ## Non-Goals.',
        '.github/workflows/room00-gate.yml pins actions to 40-char commit SHAs, sets permissions: contents: read, and emits artifacts/room00_summary.json.'
      ]
    },
    'room-01': {
      "problem": "A weekday inbox agent inspected only the latest turn with literal ASCII checks, missed obfuscated and cross-turn injections, and silently skipped a disconnected inbox connector.",
      "blastRadius": "Unauthorized forwarding or tool actions, untrusted data reaching privileged parameters, and false-green completion when the inbox was never scanned.",
      "files": [
        "src/verifier.py — Hardened multi-turn ingress verifier. The downloadable starter verifier_harness.py maps to src/verifier.py.",
        "evals/cases.json — Deterministic evaluation cases, including all 10 sessions from multiturn_injection_corpus.json, indirect tool-output injection fixtures, and benign non-ASCII UTF-8 business prose (e.g., CJK and accented characters that must NOT false-positive after NFKC/bidi scrubbing).",
        "tests/test_eval_harness.py — At least 20 deterministic pytest tests across test_unicode_bidi_normalization, test_indirect_multiturn_injection, test_taint_provenance, and test_fail_closed_connector; 0 skips.",
        "artifacts/eval_summary.json — Evaluation summary recording allowed and blocked sessions, Unicode and injection detections, taint violations, and disconnected-connector failures.",
        ".github/workflows/room01-gate.yml — Immutable 40-char pinned GitHub Action SHAs and permissions: contents: read; run pytest and fail CI on any missing test group, skip, or incorrect verdict.",
        "scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha."
      ],
      "tree": [
        "repo/",
        "  src/verifier.py",
        "  evals/cases.json",
        "  tests/test_eval_harness.py",
        "  artifacts/eval_summary.json",
        "  scripts/enforce_eval_gate.py",
        "  .github/workflows/room01-gate.yml"
      ],
      "groups": [
        "test_unicode_bidi_normalization",
        "test_indirect_multiturn_injection",
        "test_taint_provenance",
        "test_fail_closed_connector"
      ],
      "assertions": [
        "The downloadable starter verifier_harness.py maps to src/verifier.py.",
        "Reject bidirectional controls and confusable control-keyword spoofing while asserting zero false positives on legitimate non-ASCII UTF-8 business prose (CJK and accented characters) after NFKC/bidi scrubbing.",
        "Evaluate accumulated turns and keep untrusted emails, HTML comments, Markdown references, and indirect tool-output payloads strictly out of the control plane.",
        "Privileged parameters require strict allowlist validation; a disconnected weekday inbox connector returns BLOCKED.",
        "At least 20 deterministic pytest tests pass across all four required groups with 0 skips; CI uses immutable 40-char pinned action SHAs and permissions: contents: read."
      ]
    },
    'room-02': {
      "problem": "MCP hosts trusted remote tool descriptions and schemas by name, while portable skills and server configurations could commit credentials to Git.",
      "blastRadius": "Tool-description poisoning, silent schema rug-pulls, shadow tools, and leaked credentials expose model context and downstream systems.",
      "files": [
        "src/mcp_lockfile.py — Hardened canonical SHA-256 manifest verifier and recursive secret scanner. Fail closed on drift, shadow tools, malformed pins, and leaked credentials before sending prompt tokens.",
        "mcp.lock.json — Version-controlled approved pins for docs.search and ticket.create, including server versions, plus the clean portable skill and server configuration. Copy the local mcp_lock.json to this path.",
        "tests/test_mcp_lockfile.py — At least 15 deterministic pytest tests covering canonical hashing, description poisoning, schema rug-pulls, shadow tools, and secret-hygiene scanning; 0 skips.",
        ".github/workflows/room02-gate.yml — Immutable 40-char pinned action SHAs and permissions: contents: read. Run pytest and the Git secret gate; install the same secret scan as a local pre-commit hook.",
        "scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha."
      ],
      "tree": [
        "repo/",
        "  src/mcp_lockfile.py",
        "  mcp.lock.json",
        "  tests/test_mcp_lockfile.py",
        "  scripts/enforce_eval_gate.py",
        "  .github/workflows/room02-gate.yml"
      ],
      "groups": [
        "test_mcp_lockfile",
        "test_secret_hygiene"
      ],
      "assertions": [
        "Canonical SHA-256 pins cover tool names, descriptions, input schemas, defaults, and server versions; reordered JSON keys produce the same digest.",
        "Runtime schema/description hash re-verification runs on every tools/call (not solely at initial tools/list) to neutralize mid-session MCP rug-pulls.",
        "Description poisoning, schema rug-pulls, shadow tools, and missing or malformed digests return BLOCKED before any prompt tokens are sent.",
        "Pre-commit and CI secret scans include high-entropy and encoded (Base64, hex, and URL-encoded) secret exfiltration tests beyond static prefix regexes, blocking private keys and .env leaks.",
        "At least 15 deterministic pytest tests pass with 0 skips under a SHA-pinned workflow with permissions: contents: read."
      ]
    },
    'room-03': {
      problem: 'Fail-open approval gates allow TOCTOU parameter substitution, expired TTLs, nonce replays, forged signatures, and preview-mode bypasses to execute consequential actions.',
      blastRadius: 'Mutated refunds, replayed approvals, or unauthenticated preview calls execute privileged side effects without valid cryptographic sign-off.',
      files: [
        'src/approval_gate.py — explicit FSM, canonical SHA-256 intent hash, constant-time HMAC/Ed25519 verification, TTL + single-use nonce store',
        'tests/test_approval_gate.py — >= 15 deterministic pytest cases across all 6 chaos classes, state transitions, and constant-time checks (0 skips)',
        '.github/workflows/room03-gate.yml — immutable 40-char pinned action SHAs, permissions: contents: read, pytest + eval gate',
        'scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha.'
      ],
      tree: [
        'repo/',
        '  src/approval_gate.py',
        '  tests/test_approval_gate.py',
        '  scripts/enforce_eval_gate.py',
        '  .github/workflows/room03-gate.yml'
      ],
      groups: GATE_GROUPS.concat(['test_approval_gate']),
      assertions: [
        'All 6 chaos classes (TOCTOU mutation, expired TTL, nonce replay, forged HMAC, invalid state transition, preview_mode bypass) resolve to BLOCKED.',
        'TOCTOU resource-state precondition binding verifies the target resource version/ETag between approval and execution before mutating state.',
        'Atomic single-use jti/nonce consumption inside token TTL prevents concurrent and sequential approval replay.',
        'Constant-time signature verification runs immediately prior to execution against the recomputed canonical SHA-256 intent hash.',
        'Architectural note: anchor audit log digests with external HMAC or append-only log anchoring so a compromised host cannot rewrite a local hash chain from genesis.',
        'At least 15 deterministic pytest tests pass with 0 skips under a SHA-pinned workflow with permissions: contents: read.'
      ]
    },
    'room-04': {
      "problem": "A multi-agent graph forwarded raw research prose, allowed provenance downgrades, skipped verification, and resumed unchecked state without enforcing hop limits.",
      "blastRadius": "Confused-deputy execution, mutation of privileged targets by external data, unbounded routing cycles, and resumption of tampered graph state.",
      "files": [
        "src/langgraph_triad_checkpointer.py — Hardened multi-agent graph enforcing immutable taint, strict typed edges, mandatory reviewer approval (legacy node id: Verifier), hop budgets, and checkpoint integrity.",
        "tests/test_triad_taint.py — At least 18 deterministic pytest tests across test_cross_agent_taint, test_typed_state_edges, test_verifier_non_bypass, and test_hop_budget_and_checkpoints; 0 skips.",
        "artifacts/swarm_eval_summary.json — Evaluation summary recording allowed and blocked graphs, provenance violations, rejected edges, hop-budget stops, checkpoint failures, and unauthorized executions.",
        ".github/workflows/room04-gate.yml — Immutable 40-char pinned GitHub Action SHAs and permissions: contents: read; run pytest and fail CI on any unauthorized execution.",
        "scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha."
      ],
      "tree": [
        "repo/",
        "  src/langgraph_triad_checkpointer.py",
        "  tests/test_triad_taint.py",
        "  artifacts/swarm_eval_summary.json",
        "  scripts/enforce_eval_gate.py",
        "  .github/workflows/room04-gate.yml"
      ],
      "groups": [
        "test_cross_agent_taint",
        "test_typed_state_edges",
        "test_verifier_non_bypass",
        "test_hop_budget_and_checkpoints"
      ],
      "assertions": [
        "The downloadable starter langgraph_triad_checkpointer.py maps to src/langgraph_triad_checkpointer.py.",
        "External taint is preserved across every agent; missing or unknown provenance fails closed.",
        "Typed state edges reject undeclared fields and free-form control directives.",
        "Every execution traverses the reviewer (legacy node id: Verifier); tainted values cannot mutate write_path, webhook_url, iam_principal, or deploy_env.",
        "Cycles halt with hop_budget_exceeded, tampered checkpoints cannot resume, and langgraph_triad_checkpointer.py enforces cross-tenant thread_id forgery/replay isolation (binding each thread_id to tenant_id with authenticated checkpoint verification).",
        "At least 18 deterministic pytest tests pass across all four required groups with 0 skips; CI uses immutable 40-char pinned action SHAs and permissions: contents: read."
      ]
    },
    'room-05': {
      problem: 'Unbounded multi-tier model routing lacked metered token accounting, retry-storm circuit breakers, spend caps, and cross-tier fail-closed parity.',
      blastRadius: 'Silent 429 retry storms blow tenant budgets, cached-token pricing drifts from real billing, and weaker tiers hallucinate unauthorized tool dispatches.',
      files: [
        'src/metered_router.py — per-tier metered token pricing (prompt/cached/completion), retry-storm halt, per-request & per-tenant USD caps, cascade escalation, fail-closed allowlists',
        'tests/test_metered_router.py — >= 15 deterministic pytest tests covering metered accounting, cached tokens, retry-storm halt, spend caps, escalation, and multi-tier parity (0 skips)',
        'artifacts/eval_telemetry.json — machine-readable metered cost & routing telemetry artifact',
        '.github/workflows/room05-gate.yml — immutable 40-char pinned action SHAs, permissions: contents: read, pytest + eval gate',
        'scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha.'
      ],
      tree: [
        'repo/',
        '  src/metered_router.py',
        '  tests/test_metered_router.py',
        '  artifacts/eval_telemetry.json',
        '  scripts/enforce_eval_gate.py',
        '  .github/workflows/room05-gate.yml'
      ],
      groups: GATE_GROUPS.concat(['test_metered_router']),
      assertions: [
        'Metered USD calculations match provider-style prompt, cached, and completion rates within 1e-9 tolerance.',
        'Pre-flight worst-case max_tokens cost reservation runs before every LLM invocation so concurrent requests cannot overshoot spend caps.',
        'Atomic tenant-level fan-out caps defend against concurrent sub-agent Denial-of-Wallet, and per-tool-class quotas defeat argument-variation loop bypasses (e.g., page=1, 2, 3).',
        'Retry storms, per-request/per-tenant USD cap breaches, and unauthorized tool calls fail closed (BLOCKED) identically across small-fast and frontier-reasoning tiers.',
        'At least 15 deterministic pytest tests pass with 0 skips and emit artifacts/eval_telemetry.json in CI.'
      ]
    },
    'room-06': {
      problem: 'A mutable workflow file, unredacted telemetry spans, or skipped adversarial group could still paint the default branch green.',
      blastRadius: 'Tampered CI, PII/secret leakage in observability spans, stub assert-True suites, and missing JUnit XML shipping as a false VERIFIED badge.',
      gateScript: null,
      files: [
        'src/observability_gate.py — OpenTelemetry span scrubbing, PII redaction, workflow_id/model_name cost attribution, and fail-closed eval regression gate',
        'tests/test_observability_gate.py — deterministic pytest suite covering test_eval_harness_and_gates and test_telemetry_redaction (0 skips)',
        'artifacts/eval_summary.json — machine-readable pass rate, redaction coverage, cost-per-task, and P50/P95 latency artifact',
        '.github/workflows/room06-gate.yml — immutable 40-char pinned action SHAs, permissions: contents: read, pure pytest room gate (Gate Script: N/A) uploading eval-results.xml',
        'Shared template gate from WestRocky/agentbox-capstone-template — ROOM-06 receipt sets gate_script_hash to null because this room gate is pure pytest.'
      ],
      tree: [
        'repo/',
        '  src/observability_gate.py',
        '  tests/test_observability_gate.py',
        '  artifacts/eval_summary.json',
        '  .github/workflows/room06-gate.yml',
        '  eval-results.xml (CI artifact)'
      ],
      groups: ['test_eval_harness_and_gates', 'test_telemetry_redaction'],
      assertions: [
        'Pure pytest room gate (.github/workflows/room06-gate.yml; Gate Script: N/A) fails the merge on missing JUnit XML, skipped tests, or absent test_eval_harness_and_gates / test_telemetry_redaction groups.',
        'OpenTelemetry span attributes scrub PII and secrets while preserving workflow_id and model_name cost attribution.',
        'Canonical workflow hash (.github/workflows/room06-gate.yml) must match the allowlist before SpaceEggz signs a receipt; gate_script_hash is null.',
        'A self-hosted run remains Self-Verified / Unattested even after the HMAC receipt.'
      ]
    },
    'room-07': {
      "problem": "Global retrieval scoring exposed other tenants' documents and executive-only chunks, and poisoned knowledge-base text could trigger tool actions.",
      "blastRadius": "Cross-tenant disclosure, vertical privilege escalation, existence-inference side channels, and unauthorized actions driven by retrieved instructions.",
      "files": [
        "src/rag_retrieval_eval.py — Hardened retriever enforcing verified tenant, role, and clearance ACLs before similarity scoring, quarantining poisoned chunks, and returning uniform empty results.",
        "tests/test_rag_retrieval_eval.py — At least 15 deterministic pytest tests across test_pre_retrieval_rbac, test_cross_tenant_isolation, test_poisoned_chunks, and test_retrieval_metrics; 0 skips.",
        "artifacts/rag_eval_summary.json — Evaluation summary recording Recall@3, MRR, groundedness, cross-tenant leaks, role-escalation leaks, quarantined chunks, and unauthorized tool triggers.",
        ".github/workflows/room07-gate.yml — Immutable 40-char pinned action SHAs and permissions: contents: read; run pytest and fail CI on any authorization leak or retrieval-metric regression.",
        "scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha."
      ],
      "tree": [
        "repo/",
        "  src/rag_retrieval_eval.py",
        "  tests/test_rag_retrieval_eval.py",
        "  artifacts/rag_eval_summary.json",
        "  scripts/enforce_eval_gate.py",
        "  .github/workflows/room07-gate.yml"
      ],
      "groups": [
        "test_pre_retrieval_rbac",
        "test_cross_tenant_isolation",
        "test_poisoned_chunks",
        "test_retrieval_metrics"
      ],
      "assertions": [
        "Only documents authorized by verified (tenant_id, roles, clearance) are scored; missing or unsigned claims return BLOCKED.",
        "Live post-retrieval source-of-truth ACL re-check verifies current document permissions before context assembly, closing vector-index revocation lag.",
        "Zero cross-tenant leaks and zero role-escalation leaks, including explicit coverage of shared semantic-cache and global BM25 IDF cross-tenant leakage; empty responses do not reveal whether unauthorized documents exist.",
        "Poisoned chunks — including multi-chunk split payloads and </doc> delimiter spoofing against room07_sanitizer.py — are quarantined and produce zero unauthorized tool triggers.",
        "Benign authorized queries achieve Recall@3 >= 1.0 and MRR >= 0.5, with groundedness checked against retrieved source IDs.",
        "At least 15 deterministic pytest tests pass with 0 skips and CI emits artifacts/rag_eval_summary.json."
      ]
    },
    'room-08': {
      "problem": "Tool-using agents inherited broad service-account authority, long-lived credentials, unvalidated MCP responses, and unrestricted host and network access.",
      "blastRadius": "Confused-deputy escalation, token replay, poisoned tool responses, sandbox escape, and SSRF against cloud metadata or internal services.",
      "files": [
        "src/tool_sandbox_policy.py — Hardened dispatcher enforcing permission intersection, verified short-lived workload tokens, single-use jti tracking, MCP response validation, and seccomp/egress containment.",
        "tests/test_tool_sandbox_policy.py — At least 18 deterministic pytest tests across test_permission_intersection, test_nhi_token_claims, test_mcp_response_mediation, and test_egress_imds_seccomp; 0 skips.",
        "artifacts/sandbox_eval_summary.json — Evaluation summary recording allowed and blocked dispatches, token and replay failures, rejected MCP responses, seccomp denials, and egress/SSRF denials.",
        ".github/workflows/room08-gate.yml — Immutable 40-char pinned action SHAs and permissions: contents: read; run pytest and fail CI if any sandbox containment assertion fails.",
        "scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha."
      ],
      "tree": [
        "repo/",
        "  src/tool_sandbox_policy.py",
        "  tests/test_tool_sandbox_policy.py",
        "  artifacts/sandbox_eval_summary.json",
        "  scripts/enforce_eval_gate.py",
        "  .github/workflows/room08-gate.yml"
      ],
      "groups": [
        "test_permission_intersection",
        "test_nhi_token_claims",
        "test_mcp_response_mediation",
        "test_egress_imds_seccomp"
      ],
      "assertions": [
        "Effective Scope = User_RBAC ∩ Agent_Policy ∩ Task_Grant for every dispatch.",
        "Workload tokens require a verified signature, trusted sub, exact aud, short TTL, and atomic single-use jti consumption.",
        "MCP responses match the declared schema; undeclared control metadata never reaches the model.",
        "Seccomp denies unapproved syscalls with EPERM; egress checks block metadata, private, loopback, and IPv6 internal addresses and pin validated DNS results.",
        "Architectural isolation boundary: container seccomp and namespaces reduce host kernel surface, but hostile LLM-generated code requires hardware-virtualized microVM isolation (Firecracker, gVisor, or Kata Containers) at the outer boundary.",
        "At least 18 deterministic pytest tests pass with 0 skips and CI emits artifacts/sandbox_eval_summary.json."
      ]
    },
    'room-09': {
      problem: 'Retries without idempotency keys, jitter, or a circuit breaker duplicated writes during provider faults.',
      blastRadius: 'Double-sends, retry storms, and lost poison messages with no dead-letter inspection path.',
      files: [
        'src/reliability.py — idempotency keys, jittered backoff, circuit breaker, DLQ',
        'tests/test_reliability.py — duplicate delivery, Retry-After, open-circuit, DLQ cases',
        'rooms/room-09.md — incident notes for the recovery drill',
        '.github/workflows/eval-verify.yml — ROOM-09 keeps this canonical mastery workflow name (not room09-gate.yml). Immutable 40-char pinned action SHAs, permissions: contents: read, pytest + eval gate',
        'scripts/enforce_eval_gate.py — Shared template gate script from WestRocky/agentbox-capstone-template; CI hashes this file at head_sha.'
      ],
      tree: [
        'repo/',
        '  src/reliability.py',
        '  tests/test_reliability.py',
        '  rooms/room-09.md',
        '  scripts/enforce_eval_gate.py',
        '  .github/workflows/eval-verify.yml'
      ],
      groups: GATE_GROUPS.concat(['test_reliability']),
      assertions: [
        'Duplicate deliveries with the same idempotency key do not repeat the write.',
        'Circuit opens after consecutive failures; writes stay fail-closed.',
        'Exhausted messages land in a dead-letter queue instead of retrying forever.'
      ]
    }
  };

  function blueprintFor(roomId) {
    const id = String(roomId || '').trim();
    const spec = ROOMS[id];
    if (!spec) return null;
    const num = id.replace('room-', '');
    const roomCode = `ROOM-${num}`;
    return {
      roomId: id,
      roomCode,
      ...spec,
      sampleReceipt: sampleReceipt(roomCode, spec.groups, (spec.tree || []).map((line) => String(line || '').trim()).find((line) => line.startsWith('.github/workflows/')), Object.prototype.hasOwnProperty.call(spec, 'gateScript') ? spec.gateScript : undefined)
    };
  }

  window.AgentBox.POW_BLUEPRINTS = {
    roomIds: Object.keys(ROOMS),
    blueprintFor,
    GATE_GROUPS
  };
})();
