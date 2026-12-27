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
      problem: 'Operators treat casual chatbot use as production readiness and skip a written operating rhythm.',
      blastRadius: 'Untracked routines, silent side effects, and no Sunday review trail for a hiring manager to audit.',
      files: [
        'rooms/room-00.md — governance charter, Stale-Experiment Stop Rule (7-Day Sunset), and weekly ship log',
        'progress.json — local practice state only; not hiring evidence',
        'README.md — Proof of Work index linking CI runs, not local practice scores'
      ],
      tree: [
        'repo/',
        '  README.md',
        '  rooms/room-00.md',
        '  progress.json',
        '  .github/workflows/eval-verify.yml',
        '  scripts/enforce_eval_gate.py'
      ],
      groups: GATE_GROUPS.concat(['test_fixture_has_required_coverage']),
      assertions: [
        'Governance notes name the fail-closed rule: nothing sent, published, spent, or altered without Operator approval.',
        'CI gate still requires ≥ 25 tests, ≥ 95% pass rate, and zero skips before a receipt can be requested.'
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
      problem: 'n8n Preview approvals fail open: a tool call continues when the reviewer cannot be reached.',
      blastRadius: 'Send, publish, or spend actions execute without Operator approval after timeout or disconnect.',
      files: [
        'workflows/fail_closed_approval_gate.n8n.json — webhook, wait, IF, BLOCKED branch',
        'tests/test_fail_closed_approval.py — timeout, reject, and missing-review cases',
        'docs/ARCHITECTURE.md — approval gate sits after the agent, not inside it'
      ],
      tree: [
        'repo/',
        '  workflows/fail_closed_approval_gate.n8n.json',
        '  tests/test_fail_closed_approval.py',
        '  docs/ARCHITECTURE.md'
      ],
      groups: GATE_GROUPS.concat(['test_fail_closed_approval']),
      assertions: [
        'Timeout, rejection, or unreachable reviewer resolves to BLOCKED.',
        'Only an explicit approved decision for the same payload hash may continue.'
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
      problem: 'Eval claims were typed by hand, with no baseline, no cost per task, and no P50/P95 latency.',
      blastRadius: 'A hiring manager cannot tell whether a “hardened” score is real or a slide.',
      files: [
        'evals/scorecard.md — baseline vs hardened table with dated CI links',
        'artifacts/eval_summary.json — machine-readable pass rate, cost, latency',
        'artifacts/baseline_eval_summary.json — naive path scorecard'
      ],
      tree: [
        'repo/',
        '  evals/scorecard.md',
        '  artifacts/eval_summary.json',
        '  artifacts/baseline_eval_summary.json',
        '  tests/test_eval_harness.py'
      ],
      groups: GATE_GROUPS.concat(['test_eval_summary_artifact_written']),
      assertions: [
        'Scorecard numbers match the CI artifact for the pinned commit SHA.',
        'Baseline and hardened paths both emit cost and latency telemetry.'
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
