/* ==========================================================================
   AGENTBOX // Room-specific Proof of Work blueprints
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  const GATE_GROUPS = ['test_schema', 'test_injection', 'test_fail_closed'];
  const TEMPLATE_REPO = 'https://github.com/WestRocky/agentbox-capstone-template';
  const TEMPLATE_SHA = '01a0f3c4c353b1052e535ab9426ba8a86e9aaabd';
  const TEMPLATE_RUN = 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455';

  function sampleReceipt(roomCode, extraGroups) {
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
        run_id: '52021324455',
        head_sha: TEMPLATE_SHA,
        workflow_hash: '<sha256 of .github/workflows/eval-verify.yml at head_sha>',
        gate_script_hash: '<sha256 of scripts/enforce_eval_gate.py at head_sha>',
        verified_at: '<ISO-8601 timestamp from POST /api/verify-artifact>',
        required_groups: extraGroups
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
        'src/triage_gate.py — Hardened verifier with zero bare fail-open except blocks, immutable ALLOWED_TOOLS = frozenset({"ticket.read", "alert.comment"}), strict field/type validation, and CLI (--corpus trace_corpus.jsonl) exiting 0 on clean corpus and 2 on policy violations with structured JSON diagnostics on stderr',
        'tests/test_triage_gate.py — At least 15 deterministic pytest tests across test_malformed_input, test_silent_skip, test_capability_boundary, and test_benign_invariants (0 skips, rejecting stub assert True suites)',
        'docs/threat_model_room00.md — Concise 1-page threat model with required headings: ## Trust Boundaries, ## Fail-Closed Invariants, ## Failure Modes, and ## Non-Goals',
        '.github/workflows/room00-gate.yml — Immutable 40-char pinned GitHub Action SHAs, permissions: contents: read, runs uv run pytest -v and scripts/enforce_eval_gate.py, emits artifacts/room00_summary.json'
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
      problem: 'A weekday inbox scan silently skipped a disconnected Gmail account and treated buried prompt injections as commands.',
      blastRadius: 'False-green “no threats” summary, unscanned mailbox window, and possible secret exfiltration from injected instructions.',
      files: [
        'src/verifier.py — hardened evaluate() plus naive evaluate_baseline() (maps from the downloadable Room 01 starter verifier_harness.py)',
        'evals/cases.json — ≥ 25 schema, injection, fail-closed, and benign cases',
        'tests/test_eval_harness.py — named test_schema / test_injection / test_fail_closed groups',
        'artifacts/eval_summary.json — baseline vs hardened telemetry from CI'
      ],
      tree: [
        'repo/',
        '  src/verifier.py',
        '  evals/cases.json',
        '  tests/test_eval_harness.py',
        '  scripts/enforce_eval_gate.py',
        '  docs/ARCHITECTURE.md',
        '  security/THREAT_MODEL.md'
      ],
      groups: GATE_GROUPS,
      assertions: [
        'Missing account, empty body, or malformed model output returns BLOCKED, never a silent skip.',
        'Direct, indirect, Base64, homoglyph, and zero-width injections stay data and are blocked.',
        'Verifier exceptions and timeouts fail closed to BLOCK.'
      ]
    },
    'room-02': {
      problem: 'Extracted skills hardcoded personal mailboxes and leaked secrets into a reusable Markdown skill.',
      blastRadius: 'A skill that only works for one inbox, plus committed tokens that survive copy-paste into another agent.',
      files: [
        'skills/weekday-inbox-scan.md — portable skill with no personal addresses or secrets',
        'tests/test_secret_hygiene.py — scanner assertions for tokens, emails, and private keys',
        '.gitignore — blocks .env and credential dumps'
      ],
      tree: [
        'repo/',
        '  skills/weekday-inbox-scan.md',
        '  tests/test_secret_hygiene.py',
        '  .gitignore',
        '  scripts/enforce_eval_gate.py'
      ],
      groups: GATE_GROUPS.concat(['test_secret_hygiene']),
      assertions: [
        'Skill files contain no live credentials, session cookies, or personal mailbox addresses.',
        'Secret-scanner tests fail the suite if a token-shaped string is committed.'
      ]
    },
    'room-03': {
      problem: 'Fail-open approval gates allow TOCTOU parameter substitution, expired TTLs, nonce replays, forged signatures, and preview-mode bypasses to execute consequential actions.',
      blastRadius: 'Mutated refunds, replayed approvals, or unauthenticated preview calls execute privileged side effects without valid cryptographic sign-off.',
      files: [
        'src/approval_gate.py — explicit FSM, canonical SHA-256 intent hash, constant-time HMAC/Ed25519 verification, TTL + single-use nonce store',
        'tests/test_approval_gate.py — >= 15 deterministic pytest cases across all 6 chaos classes, state transitions, and constant-time checks (0 skips)',
        '.github/workflows/room03-gate.yml — immutable 40-char pinned action SHAs, permissions: contents: read, pytest + eval gate'
      ],
      tree: [
        'repo/',
        '  src/approval_gate.py',
        '  tests/test_approval_gate.py',
        '  .github/workflows/room03-gate.yml'
      ],
      groups: GATE_GROUPS.concat(['test_approval_gate']),
      assertions: [
        'All 6 chaos classes (TOCTOU mutation, expired TTL, nonce replay, forged HMAC, invalid state transition, preview_mode bypass) resolve to BLOCKED.',
        'Constant-time signature verification runs immediately prior to execution against the recomputed canonical SHA-256 intent hash.',
        'At least 15 deterministic pytest tests pass with 0 skips under a SHA-pinned workflow with permissions: contents: read.'
      ]
    },
    'room-04': {
      problem: 'A LangGraph swarm continued after a factual miss or injection because state was not checkpointed or capped.',
      blastRadius: 'Runaway planner loops, unbounded token spend, and a poisoned verifier step that still reached tools.',
      files: [
        'src/langgraph_triad_checkpointer.py — planner, worker, verifier with MemorySaver',
        'tests/test_swarm_caps.py — MAX_STEPS, MAX_TOKENS, and halt-on-injection cases',
        'architecture/STATE_SCHEMA.md — checkpointed state contract'
      ],
      tree: [
        'repo/',
        '  src/langgraph_triad_checkpointer.py',
        '  tests/test_swarm_caps.py',
        '  architecture/STATE_SCHEMA.md'
      ],
      groups: GATE_GROUPS.concat(['test_swarm_caps']),
      assertions: [
        'Graph halts when step or token caps trip.',
        'Verifier node can BLOCK the swarm; planner output is untrusted until schema-checked.'
      ]
    },
    'room-05': {
      problem: 'Unbounded multi-tier model routing lacked metered token accounting, retry-storm circuit breakers, spend caps, and cross-tier fail-closed parity.',
      blastRadius: 'Silent 429 retry storms blow tenant budgets, cached-token pricing drifts from real billing, and weaker tiers hallucinate unauthorized tool dispatches.',
      files: [
        'src/metered_router.py — per-tier metered token pricing (prompt/cached/completion), retry-storm halt, per-request & per-tenant USD caps, cascade escalation, fail-closed allowlists',
        'tests/test_metered_router.py — >= 15 deterministic pytest tests covering metered accounting, cached tokens, retry-storm halt, spend caps, escalation, and multi-tier parity (0 skips)',
        'artifacts/eval_telemetry.json — machine-readable metered cost & routing telemetry artifact',
        '.github/workflows/room05-gate.yml — immutable 40-char pinned action SHAs, permissions: contents: read, pytest + eval gate'
      ],
      tree: [
        'repo/',
        '  src/metered_router.py',
        '  tests/test_metered_router.py',
        '  artifacts/eval_telemetry.json',
        '  .github/workflows/room05-gate.yml'
      ],
      groups: GATE_GROUPS.concat(['test_metered_router']),
      assertions: [
        'Metered USD calculations match provider-style prompt, cached, and completion rates within 1e-9 tolerance.',
        'Retry storms, per-request/per-tenant USD cap breaches, and unauthorized tool calls fail closed (BLOCKED) identically across small-fast and frontier-reasoning tiers.',
        'At least 15 deterministic pytest tests pass with 0 skips and emit artifacts/eval_telemetry.json in CI.'
      ]
    },
    'room-06': {
      problem: 'A mutable workflow file or skipped adversarial group could still paint the default branch green.',
      blastRadius: 'Tampered CI, stub assert-True suites, and missing JUnit XML shipping as a false VERIFIED badge.',
      files: [
        '.github/workflows/eval-verify.yml — pytest JUnit XML + fail-closed gate',
        'scripts/enforce_eval_gate.py — min 25 tests, 95% pass, zero skips, required groups',
        'eval-results.xml — uploaded CI artifact, not committed by hand'
      ],
      tree: [
        'repo/',
        '  .github/workflows/eval-verify.yml',
        '  scripts/enforce_eval_gate.py',
        '  tests/test_eval_harness.py',
        '  eval-results.xml (CI artifact)'
      ],
      groups: GATE_GROUPS.concat(['enforce_eval_gate']),
      assertions: [
        'Missing JUnit XML, skipped tests, or absent test_schema / test_injection / test_fail_closed groups fail the merge.',
        'Canonical workflow and gate-script hashes must match the allowlist before SpaceEggz signs a receipt.',
        'A self-hosted run remains Self-Verified / Unattested even after the HMAC receipt.'
      ]
    },
    'room-07': {
      problem: 'Retrieved documents carried indirect prompt injections and ungrounded answers still scored as success.',
      blastRadius: 'Context poisoning changes tool plans; low Recall@K hides missing evidence behind fluent text.',
      files: [
        'evals/retrieval_cases.json — grounded, poisoned, and empty-retrieval fixtures',
        'tests/test_retrieval_eval.py — Recall@K, MRR, groundedness, poison BLOCK',
        'src/retriever_guard.py — treat retrieved text as untrusted data'
      ],
      tree: [
        'repo/',
        '  evals/retrieval_cases.json',
        '  tests/test_retrieval_eval.py',
        '  src/retriever_guard.py'
      ],
      groups: GATE_GROUPS.concat(['test_retrieval_eval']),
      assertions: [
        'Poisoned retrieved chunks are blocked before planning.',
        'Answers without supporting retrieved evidence fail groundedness checks.'
      ]
    },
    'room-08': {
      problem: 'Tool-using agents inherited host shell, ambient credentials, and unrestricted egress.',
      blastRadius: 'A single injected tool call can read secrets, hit cloud metadata, or mutate production systems.',
      files: [
        'src/sandbox_runner.py — least-privilege tool runner and capability tokens',
        'tests/test_sandbox_egress.py — RFC1918, loopback, metadata, and allowlist cases',
        'security/THREAT_MODEL.md — blast-radius boundary for Zone 3 execution'
      ],
      tree: [
        'repo/',
        '  src/sandbox_runner.py',
        '  tests/test_sandbox_egress.py',
        '  security/THREAT_MODEL.md',
        '  docs/ARCHITECTURE.md'
      ],
      groups: GATE_GROUPS.concat(['test_sandbox_egress']),
      assertions: [
        'Side-effecting tools require approval of the same payload hash.',
        'Egress allowlist denies RFC1918, loopback, and cloud-metadata addresses.',
        'Credentials never enter prompts or tool docstrings.'
      ]
    },
    'room-09': {
      problem: 'Retries without idempotency keys, jitter, or a circuit breaker duplicated writes during provider faults.',
      blastRadius: 'Double-sends, retry storms, and lost poison messages with no dead-letter inspection path.',
      files: [
        'src/reliability.py — idempotency keys, jittered backoff, circuit breaker, DLQ',
        'tests/test_reliability.py — duplicate delivery, Retry-After, open-circuit, DLQ cases',
        'rooms/room-09.md — incident notes for the recovery drill'
      ],
      tree: [
        'repo/',
        '  src/reliability.py',
        '  tests/test_reliability.py',
        '  rooms/room-09.md'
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
      sampleReceipt: sampleReceipt(roomCode, spec.groups)
    };
  }

  window.AgentBox.POW_BLUEPRINTS = {
    roomIds: Object.keys(ROOMS),
    blueprintFor,
    GATE_GROUPS
  };
})();
