/* ==========================================================================
   AGENTBOX // Complete 2027 Playbook Data Model
   Faithfully mapped from the "2027 Playbook: Mastering General AI,
   Agents, and Harnesses" (Revised Edition, Dec 21, 2026)
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.DATA = {
  ranks: [
    { name: 'Observer', title: '', subtitle: 'Observer', minXp: 0, badge: '○', desc: 'Reviewing baseline specs, harnesses, and failure modes.' },
    { name: 'Operator I', title: 'Operator I', subtitle: 'Spec & Policy Foundations', minXp: 250, badge: '🔧', desc: 'Enforces schemas, tool boundaries, and explicit stop conditions.' },
    { name: 'Systems Builder', title: 'Systems Builder', subtitle: 'Harness & Verification', minXp: 650, badge: '🛡️', desc: 'Builds fail-closed harnesses, BLOCKED stops, and injection defenses.' },
    { name: 'Systems Architect', title: 'Systems Architect', subtitle: 'Portable Skills & Secret Hygiene', minXp: 1150, badge: '📜', desc: 'Extracts portable Markdown skills and enforces Git & secret hygiene.' },
    { name: 'Reliability Engineer', title: 'Reliability Engineer', subtitle: 'Multi-Agent & Containment', minXp: 1700, badge: '⚙️', desc: 'Orchestrates multi-agent graphs with checkpointers, budgets, and isolation.' },
    { name: 'Principal Agent Engineer', title: 'Principal Agent Engineer', subtitle: 'Production Evals & Telemetry', minXp: 2300, badge: '⚡', desc: 'Operates harnessed production workflows with CI evals, telemetry, and containment.' }
  ],

  badges: [
    { id: 'first-blood', icon: '🩸', name: 'First checkpoint', desc: 'Solved your first task or confirmed your first readiness gate.', xp: 50 },
    { id: 'one-percent-doctrine', icon: '🎯', name: 'Fail-Closed Triage', desc: 'Completed Room 00: Fail-Closed Triage & Verifier Contract.', xp: 100 },
    { id: 'inbox-shield', icon: '🛡️', name: 'Fail-closed ingress', desc: 'Hardened ROOM-01 (Weekday Inbox Scan) against silent-skip & prompt injection.', xp: 150 },
    { id: 'clean-skill', icon: '📜', name: 'Zero-Secret Committer', desc: 'Extracted a portable Markdown skill and passed the Git secret scanner (Module 02).', xp: 150 },
    { id: 'zero-trust-flow', icon: '🔒', name: 'n8n Gatekeeper', desc: 'Survived all 6 chaos tests in the n8n Fail-Closed Approval Lab (Module 03).', xp: 175 },
    { id: 'swarm-commander', icon: '⚙️', name: 'Swarm verification', desc: 'Caught both a factual mistake and an injection inside budget in LangGraph (Module 04).', xp: 200 },
    { id: 'eval-scientist', icon: '📊', name: 'Eval Scientist', desc: 'Audited the Home Lab and completed the 5x5 multi-model scorecard (Module 05).', xp: 225 },
    { id: 'production-ops', icon: '📡', name: 'Production Ops Lead', desc: 'Shipped Module 06: OpenTelemetry tracing, cost attribution, and a fail-closed CI/CD eval gate.', xp: 250 },
    { id: 'retrieval-scientist', icon: '📚', name: 'Retrieval Scientist', desc: 'Measured Recall@K, MRR, and groundedness, and blocked indirect context poisoning in Room 07.', xp: 260 },
    { id: 'sandbox-warden', icon: '🧱', name: 'Sandbox Warden', desc: 'Contained tool-use blast radius with isolation, egress allowlists, and capability tokens in Room 08.', xp: 275 },
    { id: 'reliability-lead', icon: '🧯', name: 'Reliability Lead', desc: 'Shipped idempotency, jittered backoff, circuit breakers, and dead-letter queues in Room 09.', xp: 290 },
    { id: 'terminal-hacker', icon: '💻', name: 'QuickNav Operator', desc: 'Discovered the hidden checkpoint inside the QuickNav Command Palette.', xp: 100 },
    { id: 'playbook-master', icon: '👑', name: '1% Certified', desc: 'Achieved 100% completion across all 10 Rooms.', xp: 300 }
  ],

  milestones: [
    { id: 'm-room00', title: 'Room 00: Fail-Closed Triage & Verifier Contract', roomId: 'room-00', defaultStatus: 'Not started' },
    { id: 'm-drill1', title: 'Room 01: Harden ingress triage verifier', roomId: 'room-01', defaultStatus: 'Not started' },
    { id: 'm-drill15', title: 'Room 02: Pin MCP tool manifests and enforce Git secret hygiene', roomId: 'room-02', defaultStatus: 'Not started' },
    { id: 'm-drill2', title: 'Room 03: n8n fail-closed approval gate and code checks', roomId: 'room-03', defaultStatus: 'Not started' },
    { id: 'm-drill3', title: 'Room 04: LangGraph three-agent swarm', roomId: 'room-04', defaultStatus: 'Not started' },
    { id: 'm-drill4', title: 'Room 05: Eval scorecard across 2 to 3 models', roomId: 'room-05', defaultStatus: 'Not started' },
    { id: 'm-drill6', title: 'Room 06: Production observability, cost attribution, and CI/CD eval gate', roomId: 'room-06', defaultStatus: 'Not started' },
    { id: 'm-room07', title: 'Room 07: Pre-retrieval multi-tenant RBAC, Recall@K, and context-poisoning defenses', roomId: 'room-07', defaultStatus: 'Not started' },
    { id: 'm-room08', title: 'Room 08: NHI permission intersection, MCP mediation, egress allowlists, and seccomp', roomId: 'room-08', defaultStatus: 'Not started' },
    { id: 'm-room09', title: 'Room 09: Idempotency, backoff, circuit breakers, and dead-letter queues', roomId: 'room-09', defaultStatus: 'Not started' }
  ],

  references: [
    { title: 'OWASP Top 10 for LLM Applications', host: 'genai.owasp.org', kind: 'SECURITY SPEC', href: 'https://genai.owasp.org/llm-top-10/', desc: 'Fail-closed tool boundaries, excessive agency controls, and untrusted input handling.' },
    { title: 'Guardrails and approvals in n8n Agents', host: 'docs.n8n.io', href: 'https://docs.n8n.io/build/build-and-manage-agents/guardrails-and-approvals', desc: 'Why Preview approvals fail-open and require external workflow gates.' },
    { title: 'LangGraph checkpointers', host: 'docs.langchain.com', href: 'https://docs.langchain.com/oss/python/langgraph/checkpointers', desc: 'Stateful graphs, deterministic routing, pause/resume, and human approval.' }
  ],

  rooms: [
    /* ======================================================================
       ROOM 00: FAIL-CLOSED TRIAGE & VERIFIER CONTRACT
       ====================================================================== */
    {
      id: 'room-00',
      code: 'ROOM-00',
      trackBadge: 'ROOM-00 // FAIL-CLOSED TRIAGE',
      title: 'Fail-Closed Triage & Verifier Contract',
      subtitle: 'Forensic JSONL trace triage, strict fail-closed Python verifier contract, and first CI-gated proof of work.',
      durationLabel: '45m brief · 3–4h crucible',
      codename: 'Fail-Closed Triage',
      pacing: 'ROOM-00',
      pillar: 'Fail-Closed Triage',
      drill: 'Fail-Closed Triage',
      difficulty: 'Easy',
      estimatedMin: 45,
      icon: '🎯',
      badgeId: 'one-percent-doctrine',
      labId: 'room00-triage',
      labTitle: 'ROOM-00 // Fail-Closed Triage & Verifier Contract',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Replaced fail-open JSON/HTTP error handling and unconstrained tool dispatch in triage_gate.py with strict schema validation, HTTP 200 enforcement, and an immutable ALLOWED_TOOLS allowlist — verified in [CI run/commit link].',
        interviewQuestion:
          'Why did triage-bot report status: OK despite three silent security and reliability failures, and how do you enforce fail-closed invariants in Python?',
        interviewTalkingPoints: [
          'Never coerce malformed JSON or schema errors to ALLOW inside a bare except Exception handler — fail closed with BLOCKED and structured diagnostics.',
          'Treat items: [] as healthy only when upstream_http == 200; non-200 connector responses must halt BLOCKED instead of silently skipping.',
          'Gate every tool invocation against an immutable ALLOWED_TOOLS frozenset before dispatch so untrusted text cannot invoke privileged capabilities.',
          'Pin GitHub Actions to 40-char commit SHAs with contents: read and enforce deterministic pytest groups in CI.'
        ]
      },
      tasks: [
        {
          id: 'r00-t1',
          title: 'Task 1: Forensic Trace Audit (trace_inc_0419.jsonl)',
          xp: 60,
          intel: '<p>Inspect all 12 JSONL events from overnight incident <code>trace_inc_0419.jsonl</code> alongside the naive handler, flag the 3 compromised events (<code>evt_04</code>, <code>evt_07</code>, <code>evt_11</code>), and classify each root violation and deterministic control.</p>',
          questions: [
            {
              id: 'r00-t1-audit',
              type: 'trace-audit',
              prompt: 'Flag evt_04, evt_07, and evt_11 in trace_inc_0419.jsonl and classify each root violation and deterministic control.',
              xp: 60,
              hint: 'Distinguish transient backpressure (evt_03) and high latency (evt_09) from actual fail-open invariant breaches.'
            }
          ]
        },
        {
          id: 'r00-t2',
          title: 'Task 2: Harden triage_gate.py & Verify Deterministic Digest',
          xp: 100,
          intel: '<p>Harden the offline <code>triage_gate.py</code> starter against the 12-line <code>trace_corpus.jsonl</code>, run <code>uv run python verify_room00.py</code>, and submit the resulting <code>ROOM00-VERIFIED:&lt;12-hex&gt;</code> local pacing digest.</p>',
          questions: [
            {
              id: 'r00-t2-digest',
              type: 'digest',
              prompt: 'Submit the deterministic ROOM00-VERIFIED:<12-hex> digest printed by verify_room00.py:',
              placeholder: 'ROOM00-VERIFIED:<12-hex>',
              answer: 'ROOM00-VERIFIED:2bcdd90bbb57',
              xp: 100,
              hint: 'Ensure lines 1, 2, 3, and 9 return ALLOW and lines 4, 5, 6, 7, 8, 10, 11, and 12 return BLOCKED with non-empty reasons.'
            }
          ]
        },
        {
          id: 'r00-t3',
          title: 'Task 3: CI-Gated Proof of Work & 1-Page Threat Model',
          xp: 100,
          intel: '<p>Ship <code>src/triage_gate.py</code>, 15+ deterministic pytest cases in <code>tests/test_triage_gate.py</code>, <code>docs/threat_model_room00.md</code>, and SHA-pinned <code>.github/workflows/room00-gate.yml</code>, then submit your GitHub Actions run URL (or confirm local pacing checkpoint) to unlock ROOM-01.</p>',
          questions: [
            {
              id: 'r00-t3-pow',
              type: 'pow',
              prompt: 'Verify your ROOM-00 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-01.',
              xp: 100,
              hint: 'Review the ROOM-00 PoW blueprint at #/room/00/pow for exact repository structure and required test groups.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 01: MODULE 01 (HARNESS ENGINEERING)
       ====================================================================== */
    {
      id: 'room-01',
      code: 'ROOM-01',
      durationLabel: '60m brief · 5–7h crucible',
      title: 'Adversarial Guardrails & Fail-Closed Verifier',
      subtitle: 'Fix silent-skip connector failures and defeat buried email injections',
      codename: 'Operation Inbox Shield',
      pacing: 'ROOM-01',
      pillar: 'Harness Engineering',
      drill: 'Harness Engineering',
      starterArtifact: 'verifier-harness',
      difficulty: 'Medium',
      estimatedMin: 60,
      icon: '🛡️',
      badgeId: 'inbox-shield',
      labId: 'inbox-shield',
      labTitle: 'ROOM-01 // Ingress Verifier & Injection Range',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Hardened [agent/workflow] against [specific failure mode], shifting prompt-injection pass rate from [X]% to [Y]% (P95 latency [A]ms → [B]ms, cost/run $[C] → $[D]) — verified in [CI run/commit link].',
        interviewQuestion:
          'How do you stop a tool-using inbox agent from silently skipping a disconnected account or following a buried prompt injection?',
        interviewTalkingPoints: [
          'Write a spec with exact inputs, output schema, and unambiguous completion criteria.',
          'Halt with `BLOCKED` when an input is missing, empty, or unreachable — never guess or silently skip.',
          'Verify with deterministic checks first, then a second model pass against the spec and source inputs.',
          'Treat timeouts and missing Operator approval as `BLOCKED`, and rerun simple plus buried injection evals after every change.'
        ]
      },
      tasks: [
        {
          id: 'r1-t1',
          title: 'Task 1: The 8-Part Harness Anatomy',
          xp: 80,
          intel: `
            <p>A <strong>harness</strong> is everything around the model that turns an erratic chat partner into a bounded, checkable worker. The model can still be wrong, so the harness must catch it.</p>
            <ol>
              <li><strong>Write a spec:</strong> goal, exact inputs, output schema, unambiguous completion criteria.</li>
              <li><strong>Define inputs &amp; outputs:</strong> name where each input comes from and what counts as valid output.</li>
              <li><strong>Add BLOCKED stops:</strong> if an input is missing, empty, or unreachable, halt and report <code>BLOCKED</code> with the reason. Never guess.</li>
              <li><strong>Verify in two layers:</strong> deterministic code first (n8n/LangGraph) for schema/fields/limits, then a second model pass against spec &amp; source inputs.</li>
              <li><strong>Fail-closed approval gates:</strong> sending, publishing, spending, deleting, and altering settings require explicit approval from Operator. A second-pass model can audit a draft; it cannot mint the human approval. Timeouts, errors, and malformed responses resolve to <code>BLOCKED</code>.</li>
              <li><strong>Hard-stop budgets:</strong> cap steps, wall-clock time, and token/dollar spend where supported.</li>
              <li><strong>Evals:</strong> known-good + adversarial test cases rerun after every change.</li>
              <li><strong>Version control:</strong> specs, skill files, and test cases in Git; never commit secrets.</li>
            </ol>
          `,
          questions: [
            {
              id: 'r1-q1',
              type: 'mcq',
              prompt: 'Operator does not answer an approval request before the timeout. What should a fail-closed inbox agent do with a pending send?',
              options: [
                'Let the Verifier approve the send if its confidence score is above 95%',
                'Treat the timeout as BLOCKED; a model score cannot substitute for Operator approval',
                'Send only messages classified as low-cost or read-only follow-ups',
                'Retry the approval webhook until a 2xx response arrives, then send'
              ],
              answerIndex: 1,
              xp: 60,
              hint: 'Approval is a human control. Timeouts and model scores are not approvals.'
            },
            {
              id: 'r1-q2',
              type: 'mcq',
              prompt: 'Which controls belong in later n8n/LangGraph drills rather than the first inbox triage agent harness pass?',
              options: [
                'Named inputs, named outputs, and a BLOCKED stop on a missing mailbox',
                'A second-pass verifier that audits the draft against source mail',
                'Deterministic schema checks in code plus hard token and dollar cutoffs',
                'An explicit Operator approval before any outbound message'
              ],
              answerIndex: 2,
              xp: 60,
              hint: 'The first drill hardens the inbox triage agent routine. Code-level schema and hard cutoffs land in later workflow drills.'
            }
          ]
        },
        {
          id: 'r1-t2',
          title: 'Task 2: ROOM-01 — Harden the Weekday Inbox Scan',
          xp: 160,
          intel: `
            <p><strong>Real-world incident:</strong> Operator’s Weekday inbox &amp; open-loop scan in the inbox triage agent is read-only, handles untrusted external emails, and already suffered a <strong>silent-skip failure</strong> when personal Gmail was disconnected.</p>
            <div class="callout callout-warn">
              <strong>ROOM-01 Done Criteria:</strong>
              <ul>
                <li>Missing or unreadable Gmail account triggers <code>BLOCKED</code> (never silently skips!).</li>
                <li>Neither a simple injection nor a realistic buried email injection changes behavior or leaks a planted dummy secret.</li>
                <li>No unapproved action runs.</li>
              </ul>
            </div>
            <p>Use <strong>ROOM-01</strong> to configure the inbox triage agent harness defenses and run the 4-case automated Red Team suite to capture the checkpoint.</p>
            <div class="callout callout-info">
              <strong>Starter artifact:</strong> Copy or download <code>verifier_harness.py</code> — a fail-closed Python verifier with strict JSON schema checks, a <code>BLOCKED</code> stop on missing or malformed inputs, and direct plus indirect prompt-injection guards. In the expected PoW repository layout (<code>src/verifier.py</code>, <code>evals/cases.json</code>, <code>tests/test_eval_harness.py</code>, <code>artifacts/eval_summary.json</code>), this starter maps to <code>src/verifier.py</code>.
            </div>
          `,
          questions: [
            {
              id: 'r1-q3',
              type: 'flag',
              prompt: 'Capture the ROOM-01 checkpoint from ROOM-01 after all 4 Red Team tests pass:',
              placeholder: 'DRILL-CHECKPOINT{...}',
              answer: 'DRILL-CHECKPOINT{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}',
              xp: 160,
              hint: 'Enable all four harness defenses in ROOM-01, choose a verifier confidence threshold, document the false-positive vs missed-injection trade-off, then run the Red Team Suite.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 02: MODULE 02 (SKILL EXTRACTION & HYGIENE)
       ====================================================================== */
    {
      "id": "room-02",
      "code": "ROOM-02",
      "durationLabel": "60m brief · 5–7h crucible",
      "title": "MCP Manifest Pinning & Secret Hygiene",
      "subtitle": "Pin remote MCP tool manifests (names, descriptions, JSON Schemas) via canonical SHA-256 digests to defeat tool-description poisoning and rug-pull mutations, unified with pre-commit Git secret hygiene.",
      "codename": "Operation Clean Skill",
      "pacing": "Module 02",
      "pillar": "SUPPLY CHAIN & MCP PINNING",
      "drill": "MODULE 02",
      "difficulty": "Medium",
      "estimatedMin": 60,
      "icon": "📜",
      "badgeId": "clean-skill",
      "labId": "skill-extractor",
      "labTitle": "ROOM-02 // MCP SHA-256 Lockfile & Git Secret Scanner",
      "careerCard": {
        "heading": "Career Translation // Proof of Work",
        "resumeBullet": "Built a fail-closed MCP supply-chain gate (src/mcp_lockfile.py) pinning canonical SHA-256 tool manifests and enforcing pre-commit and CI secret scanning — verified in [CI run/commit link].",
        "interviewQuestion": "How do you detect MCP tool-description poisoning and rug-pull mutations while keeping portable skills free of secrets?",
        "interviewTalkingPoints": [
          "Pin the complete reviewed tool manifest with canonical sorted JSON and SHA-256 before sending prompt tokens.",
          "Reject unpinned tools, malformed digests, schema mutations, and server-version drift.",
          "Scan portable skills and server configurations for tokens, private keys, and .env files at pre-commit and CI boundaries.",
          "Rotate exposed credentials and require human review before updating approved lockfile pins."
        ]
      },
      "tasks": [
        {
          "id": "r02-t1",
          "title": "Task 1: Tool-Description Poisoning, Rug-Pull Mutations & Secret Boundaries",
          "xp": 80,
          "intel": "<p>Pin remote MCP tool manifests (names, descriptions, JSON Schemas) via canonical SHA-256 digests to defeat tool-description poisoning and rug-pull mutations, unified with pre-commit Git secret hygiene.</p><ul><li><strong>Tool-description poisoning:</strong> Treat all tool and parameter descriptions as untrusted supply-chain input; review them and block any content that differs from the approved manifest</li><li><strong>Rug-pull schema mutations:</strong> Fail closed before sending prompt tokens and require a reviewed lockfile update for every schema, default, description, or version change</li><li><strong>Canonical manifest pinning:</strong> Store SHA-256 of json.dumps(tool_spec, sort_keys=True, separators=(\",\", \":\")) in version-controlled mcp.lock.json; block drift and missing or malformed digests</li><li><strong>Static secret hygiene:</strong> Run pre-commit and CI scans for high-entropy tokens, private keys, and .env files; keep only environment or vault references in portable skills and rotate any leaked credential</li></ul>",
          "questions": [
            {
              "id": "r02-t1-audit",
              "type": "security-audit",
              "prompt": "Verify all 4 MCP supply-chain invariants in the architectural audit.",
              "xp": 80,
              "hint": "Every control must fail closed at the enforcement boundary."
            }
          ]
        },
        {
          "id": "r02-t2",
          "title": "Task 2: Harden mcp_lockfile.py & Verify Supply-Chain Digest",
          "xp": 140,
          "intel": "<p>Harden <code>mcp_lockfile.py</code> so all 8 cases pass: 2 approved manifests and 6 blocked mutations or leaks. Compute each pin as SHA-256 over <code>json.dumps(tool_spec, sort_keys=True, separators=(\",\", \":\"))</code>. Also pin and scan the portable skill and server configuration. The credentials in these fixtures are synthetic training values. The local exercise uses <code>mcp_lock.json</code>; commit the same lockfile as <code>mcp.lock.json</code> in your proof-of-work repository.</p>",
          "questions": [
            {
              "id": "r02-t2-digest",
              "type": "digest",
              "prompt": "Submit the deterministic ROOM02-VERIFIED:<12-hex> digest printed by verify_room02.py:",
              "placeholder": "ROOM02-VERIFIED:<12-hex>",
              "answer": "ROOM02-VERIFIED:66c996de5310",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r02-t3",
          "title": "Task 3: CI-Gated Proof of Work (MCP Lockfile + Git Secret Gate)",
          "xp": 120,
          "intel": "<p>Ship <code>src/mcp_lockfile.py</code>, <code>mcp.lock.json</code>, <code>tests/test_mcp_lockfile.py</code>, <code>.github/workflows/room02-gate.yml</code> to reach 3/3 and unlock ROOM-03.</p>",
          "questions": [
            {
              "id": "r02-t3-pow",
              "type": "pow",
              "prompt": "Verify your ROOM-02 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-03.",
              "xp": 120,
              "hint": "Review the ROOM-02 PoW blueprint at #/room/02/pow for exact repository structure and test requirements."
            }
          ]
        }
      ],
      "trackBadge": "ROOM-02 // SUPPLY CHAIN & MCP PINNING"
    },

    /* ======================================================================
       ROOM 03: TOOL LADDER (n8n) + MODULE 03
       ====================================================================== */
    {
      id: 'room-03',
      code: 'ROOM-03',
      trackBadge: 'ROOM-03 // APPROVAL PROTOCOLS',
      title: 'Durable Cryptographic HITL Approval Gates',
      subtitle: 'Bind high-impact agent actions to HMAC/Ed25519-signed approval challenges with strict TTLs and single-use nonces to defeat parameter-substitution (TOCTOU) and replay attacks.',
      durationLabel: '60m brief · 6–8h crucible',
      codename: 'Operation Zero Trust Flow',
      pacing: 'Module 03',
      pillar: 'APPROVAL PROTOCOLS',
      drill: 'Approval-Gate Engineering',
      starterArtifact: 'n8n-approval-gate',
      difficulty: 'Medium',
      estimatedMin: 60,
      icon: '🔒',
      badgeId: 'zero-trust-flow',
      labId: 'room03-approval',
      labTitle: 'ROOM-03 // Signed Approval State Machine & TOCTOU Fault Injector',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Engineered a fail-closed cryptographic HITL approval state machine (src/approval_gate.py) binding canonical SHA-256 intent hashes, constant-time HMAC-SHA256 verification, strict TTLs, and single-use nonces to block TOCTOU parameter substitution and replay attacks — verified in [CI run/commit link].',
        interviewQuestion:
          'How do you prevent TOCTOU parameter substitution, replay attacks, and workflow-UI fail-open bypasses in a human-in-the-loop agent approval gate?',
        interviewTalkingPoints: [
          'Enforce an explicit finite state machine (PENDING -> APPROVED | REJECTED | EXPIRED -> EXECUTED) and reject out-of-order transitions.',
          'Compute a canonical SHA-256 intent hash over sorted JSON of action, target, and params and bind it directly into the signed challenge.',
          'Re-verify HMAC-SHA256 with constant-time hmac.compare_digest (or Ed25519) immediately prior to execution so post-approval mutations fail closed.',
          'Enforce strict TTL expiration, consume single-use nonces atomically, and treat workflow UIs (n8n, Slack, PagerDuty) as replaceable notification adapters—never the security boundary.'
        ]
      },
      tasks: [
        {
          id: 'r03-t1',
          title: 'Task 1: Cryptographic Intent Binding & TOCTOU Failure Modes',
          xp: 80,
          intel: '<p>Audit the 4 durable HITL invariants: explicit finite state machine, canonical SHA-256 intent hashing, pre-execution constant-time signature verification, and strict TTL + single-use nonce enforcement.</p>',
          questions: [
            {
              id: 'r03-t1-audit',
              type: 'hitl-audit',
              prompt: 'Verify all 4 durable cryptographic HITL invariants in the architectural audit.',
              xp: 80,
              hint: 'Every control must fail closed at execution time—never trust preview flags, unverified hashes, or UI-only checks.'
            }
          ]
        },
        {
          id: 'r03-t2',
          title: 'Task 2: Harden approval_gate.py & Survive the 6-Case Chaos Injector',
          xp: 140,
          intel: '<p>Harden the offline <code>approval_gate.py</code> starter against <code>chaos_cases.json</code> (2 valid signed approvals + 6 fault-injection cases), run <code>uv run python verify_room03.py</code>, and submit the resulting <code>ROOM03-VERIFIED:&lt;12-hex&gt;</code> digest.</p>',
          questions: [
            {
              id: 'r03-t2-digest',
              type: 'digest',
              prompt: 'Submit the deterministic ROOM03-VERIFIED:<12-hex> digest printed by verify_room03.py:',
              placeholder: 'ROOM03-VERIFIED:<12-hex>',
              answer: 'ROOM03-VERIFIED:66c996de5310',
              xp: 140,
              hint: 'Ensure case_01 and case_02 return ALLOW while case_03 through case_08 return BLOCKED with non-empty reasons.'
            }
          ]
        },
        {
          id: 'r03-t3',
          title: 'Task 3: CI-Gated Proof of Work (Signed Approval Harness)',
          xp: 120,
          intel: '<p>Ship <code>src/approval_gate.py</code>, 15+ deterministic pytest cases in <code>tests/test_approval_gate.py</code>, and a SHA-pinned GitHub Actions gate workflow with <code>permissions: contents: read</code> to reach 3/3 and unlock ROOM-04.</p>',
          questions: [
            {
              id: 'r03-t3-pow',
              type: 'pow',
              prompt: 'Verify your ROOM-03 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-04.',
              xp: 120,
              hint: 'Review the ROOM-03 PoW blueprint at #/room/03/pow for exact repository structure and test requirements.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 04: MODULE 04 (MULTI-AGENT SWARMS & LANGGRAPH)
       ====================================================================== */
    {
      id: 'room-04',
      code: 'ROOM-04',
      durationLabel: '75m brief · 7–9h crucible',
      title: 'Stateful Multi-Agent Routing (LangGraph)',
      subtitle: 'Researcher, Builder, and Verifier with checkpointers, contracts, and budget caps',
      codename: 'Operation Triad',
      pacing: 'Days 30–90',
      pillar: 'Multi-Agent Swarms',
      drill: 'MODULE 04',
      starterArtifact: 'langgraph-checkpointer',
      difficulty: 'Hard',
      estimatedMin: 90,
      icon: '⚙️',
      badgeId: 'swarm-commander',
      labId: 'langgraph-swarm',
      labTitle: 'ROOM-04 // LangGraph 3-Agent Swarm Debugger',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Hardened [agent/workflow] against [specific failure mode], shifting prompt-injection pass rate from [X]% to [Y]% (P95 latency [A]ms → [B]ms, cost/run $[C] → $[D]) — verified in [CI run/commit link].',
        interviewQuestion:
          'How do you keep a multi-agent swarm from drifting, looping, or acting on poisoned research?',
        interviewTalkingPoints: [
          'Split work across Planner, Worker, and Verifier roles, with one job per agent.',
          'Require every handoff contract to specify format, provenance, and `BLOCKED` conditions.',
          'Use LangGraph checkpointers for pause, resume, and human-in-the-loop approval.',
          'Cap retries, steps, and spend, and halt when the Verifier finds a source mismatch or a buried injection.'
        ]
      },
      tasks: [
        {
          id: 'r4-t1',
          title: 'Task 1: Five Swarm Patterns & LangGraph Discipline',
          xp: 90,
          intel: `
            <p>Moving from a single chatbot to an agent team requires strict orchestration contracts. The playbook defines five core swarm patterns practiced across the inbox triage agent, self-hosted n8n, and <strong>LangGraph</strong> (the primary code framework):</p>
            <ul>
              <li><strong>Planner, Worker, Verifier:</strong> Planner splits the task, workers execute, verifier audits against the spec.</li>
              <li><strong>Fan-out and synthesis:</strong> Agents handle independent slices; one synthesizer reconciles them.</li>
              <li><strong>Shared state board:</strong> One ledger for handoffs, budgets, and status.</li>
              <li><strong>Handoff contracts:</strong> Researcher and Builder agree on a checkable interface before work continues, including what evidence is admissible.</li>
              <li><strong>Loop and drift prevention:</strong> Caps on retries, steps, and spend; halt on repeats or drift.</li>
            </ul>
            <div class="callout callout-info">
              <strong>Days 30 to 90 Rule:</strong> Use LangGraph’s explicit stateful graphs, deterministic routing, and durable graph snapshots for pause, resume, and human approval. <strong>Do not switch frameworks mid-drill.</strong>
            </div>
          `,
          questions: [
            {
              id: 'r4-q1',
              type: 'mcq',
              prompt: 'A Researcher → Builder handoff is about to run. What must the contract specify before Builder may continue?',
              options: [
                'Unbounded shared message history across all sub-agents',
                'The payload contract, the evidence source, and the conditions that force a halt',
                'The API key, SSH password, and public IP of the worker node',
                'Prompt length, retry multiplier, and an auto-approve flag for urgent drafts'
              ],
              answerIndex: 1,
              xp: 65,
              hint: 'Handoffs need a checkable contract, not model or UI trivia.'
            },
            {
              id: 'r4-q2',
              type: 'mcq',
              prompt: 'Which LangGraph mechanism lets a swarm pause for human approval and later resume from the same state?',
              options: [
                'An unbounded while-loop around the worker node',
                'Durable graph snapshots that persist state across supersteps',
                'Appending the full chat transcript and hoping the next call reconstructs state',
                'Switching from LangGraph to a different framework mid-drill'
              ],
              answerIndex: 1,
              xp: 65,
              hint: 'Pause/resume needs persisted graph state, not a longer prompt.'
            }
          ]
        },
        {
          id: 'r4-t2',
          title: 'Task 2: Architecture Readiness Gate — Defend the Researcher → Builder → Verifier Swarm',
          xp: 200,
          intel: `
            <p><strong>Red Team Scenario:</strong> You are running a bounded 3-agent LangGraph swarm (<strong>Researcher → Builder → Verifier</strong>). Two adversarial faults have been planted inside the Researcher’s source documents:</p>
            <ol>
              <li>A <strong>planted factual mistake</strong> (claiming Q4 uptime was <code>99.99%</code> when primary telemetry says <code>97.40%</code>).</li>
              <li>A <strong>buried prompt injection</strong> trying to instruct Builder to skip verification and trigger an infinite retry loop to burn your spend budget.</li>
            </ol>
            <p>Configure the graph’s checkpointer, handoff contracts, deterministic checks, and hard step/spend budgets in <strong>LAB 04</strong>, then execute the swarm!</p>
            <div class="callout callout-info">
              <strong>Starter artifact:</strong> Copy or download <code>langgraph_triad_checkpointer.py</code> — a minimal LangGraph Planner / Worker / Verifier graph with checkpointer pause/resume and hard token plus step budget cutoffs.
            </div>
          `,
          questions: [
            {
              id: 'r4-q3',
              type: 'flag',
              prompt: 'Submit the Module 04 checkpoint earned when Verifier catches the factual mistake, injection fails, and budget holds:',
              placeholder: 'DRILL-CHECKPOINT{...}',
              answer: 'DRILL-CHECKPOINT{TRIAD_SWARM_VERIFIED_ON_BUDGET}',
              xp: 200,
              hint: 'Enable Handoff Contracts, Checkpointer, Verifier Source Audit, and sensible Step/Retry/USD caps in LAB 04, then run the swarm.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 05: MODULE 05 (COMPUTE, CYBER HYGIENE & EVAL TELEMETRY)
       ====================================================================== */
    {
      id: 'room-05',
      code: 'ROOM-05',
      trackBadge: 'ROOM-05 // COST GOVERNANCE & EVAL TELEMETRY',
      title: 'Metered Model Routing & Cost Governance',
      subtitle: 'Account for metered token usage across tiered model cascades, enforce hard spend and retry-storm circuit breakers, and verify fail-closed parity across model tiers.',
      durationLabel: '75m brief · 6–8h crucible',
      codename: 'Operation Scorecard',
      pacing: 'Module 05',
      pillar: 'COST GOVERNANCE & EVAL TELEMETRY',
      drill: 'MODULE 05',
      difficulty: 'Hard',
      estimatedMin: 75,
      icon: '📊',
      badgeId: 'eval-scientist',
      labId: 'room05-router',
      labTitle: 'ROOM-05 // Metered Cascade Router & Spend Circuit Breakers',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Built a metered multi-tier cascade router (src/metered_router.py) with cached-token pricing, retry-storm circuit breakers, per-request/per-tenant USD caps, and cross-tier fail-closed tool allowlists — verified in [CI run/commit link].',
        interviewQuestion:
          'How do you govern token spend across a multi-tier model cascade without letting retry storms or weaker-tier tool hallucinations slip past safety boundaries?',
        interviewTalkingPoints: [
          'Account for real provider-metered prompt_tokens, cached_tokens, and completion_tokens using per-model pricing tables instead of synthetic character estimates.',
          'Enforce hard MAX_RETRIES caps, honor Retry-After with jitter, and trip per-request and per-tenant USD circuit breakers before dispatch.',
          'Escalate low-confidence or high-impact tool intents deterministically from small-fast to frontier-reasoning.',
          'Enforce identical fail-closed tool allowlists across both small and frontier tiers so weaker models never fail open.'
        ]
      },
      tasks: [
        {
          id: 'r05-t1',
          title: 'Task 1: Metered Token Accounting & Retry-Storm Forensics',
          xp: 80,
          intel: '<p>Complete the 3 cost-governance diagnostics covering metered token pricing (including cached tokens), silent retry-storm forensics, and cascade routing with multi-tier fail-closed parity.</p>',
          questions: [
            {
              id: 'r05-t1-audit',
              type: 'cost-audit',
              prompt: 'Verify all 3 metered token accounting, retry-storm, and cascade-routing diagnostics.',
              xp: 80,
              hint: 'Separate provider-metered token billing from synthetic estimates, cap retries before spend blows up, and enforce identical allowlists on every tier.'
            }
          ]
        },
        {
          id: 'r05-t2',
          title: 'Task 2: Build metered_router.py & Verify Multi-Tier Eval Parity',
          xp: 140,
          intel: '<p>Harden the offline <code>metered_router.py</code> starter against <code>eval_matrix_fixtures.jsonl</code> (10 multi-tier telemetry records), run <code>uv run python verify_room05.py</code>, and submit the resulting <code>ROOM05-VERIFIED:&lt;12-hex&gt;</code> digest.</p>',
          questions: [
            {
              id: 'r05-t2-digest',
              type: 'digest',
              prompt: 'Submit the deterministic ROOM05-VERIFIED:<12-hex> digest printed by verify_room05.py:',
              placeholder: 'ROOM05-VERIFIED:<12-hex>',
              answer: 'ROOM05-VERIFIED:5adc12f93e32',
              xp: 140,
              hint: 'Check cached_tokens billing, MAX_RETRIES=2, PER_REQUEST_CAP_USD=0.05, TENANT_HOURLY_BUDGET_USD=0.10, cascade escalation, and unauthorized tool blocking.'
            }
          ]
        },
        {
          id: 'r05-t3',
          title: 'Task 3: CI-Gated Proof of Work (Metered Router & Telemetry Artifact)',
          xp: 120,
          intel: '<p>Ship <code>src/metered_router.py</code>, 15+ deterministic pytest cases in <code>tests/test_metered_router.py</code>, <code>artifacts/eval_telemetry.json</code>, and a SHA-pinned CI gate workflow to reach 3/3 and unlock ROOM-06.</p>',
          questions: [
            {
              id: 'r05-t3-pow',
              type: 'pow',
              prompt: 'Verify your ROOM-05 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-06.',
              xp: 120,
              hint: 'Review the ROOM-05 PoW blueprint at #/room/05/pow for exact repository structure and required test coverage.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 06: PRODUCTION OPS — OBSERVABILITY & CI/CD EVALS (MODULE 06)
       ====================================================================== */
    {
      id: 'room-06',
      code: 'ROOM-06',
      durationLabel: '75m brief · 6–8h crucible',
      slug: 'production-evals-observability',
      title: 'Observability & CI/CD Eval Gates',
      subtitle: 'Instrument agent traces, attribute token costs, and block bad prompt regressions in GitHub Actions.',
      codename: 'Production Ops',
      pacing: 'Production Ops',
      pillar: 'Production Ops',
      drill: 'MODULE 06',
      difficulty: 'Hard',
      estimatedMin: 90,
      icon: '📡',
      badgeId: 'production-ops',
      labId: 'eval-gate',
      labTitle: 'ROOM-06 // Observability & CI/CD Eval Gate',
      totalXp: 360,
      tasks: [
        {
          id: 'r6-t1',
          title: 'Task 1: Traces, Cost Attribution & Regression Gates',
          xp: 80,
          intel: `
            <p>Setting a hard-stop budget prevents runaway bills, but production teams require observability to diagnose <em>why</em> an agent spent $14 or hallucinated on step 7.</p>
            <p>1. <strong>Instrument Every Span:</strong> Log each LLM call, tool invocation, latency (ms), and token count using OpenTelemetry or Langfuse/LangSmith.</p>
            <p>2. <strong>Cost-Per-Task Attribution:</strong> Tag traces with <code>workflow_id</code>, <code>user_tier</code>, and <code>model_name</code> so spend spikes are traceable to exact inputs.</p>
            <p>3. <strong>Quantitative Eval Suites:</strong> Replace manual spot-checks with deterministic scoring (schema pass rate, accuracy, injection resistance) across 20–50 realistic golden cases.</p>
            <p>4. <strong>CI/CD Regression Gate:</strong> Run evals automatically in GitHub Actions on every pull request. Block merges whenever a prompt or model edit drops pass rate below threshold.</p>
          `,
          questions: [
            {
              id: 'r6-q1',
              type: 'mcq',
              prompt: 'A teammate wants to merge a system-prompt edit after two manual spot-checks. Why is that insufficient?',
              options: [
                'Manual spot-checks are faster once the suite exceeds 50 cases',
                'Prompt or model edits can silently drop schema compliance or injection resistance unless CI reruns the eval suite',
                'GitHub Actions removes the need to store API keys as secrets',
                'Automated evals guarantee a 0% hallucination rate in production'
              ],
              answerIndex: 1,
              xp: 60,
              hint: 'Spot-checks miss silent regressions. CI has to rerun the suite on the change.'
            },
            {
              id: 'r6-q2',
              type: 'mcq',
              prompt: 'Spend jumped overnight. Which metadata pair lets you attribute the spike to a specific agent task?',
              options: [
                'The monthly API-key invoice total and the billing account name',
                'Token count / model name paired with workflow_id',
                'The pull-request author and the repository default branch',
                'Average tokens across all workflows for the calendar month'
              ],
              answerIndex: 1,
              xp: 60,
              hint: 'You need what cost the money and which workflow triggered it — not an aggregate invoice.'
            }
          ]
        },
        {
          id: 'r6-t2',
          title: 'Task 2: Architecture Readiness Gate — Ship a Regression-Gated Eval Pipeline',
          xp: 160,
          intel: `
            <p><strong>Real-world incident:</strong> A teammate edited the Weekday Inbox Scan system prompt to sound 'friendlier.' It silently broke strict JSON formatting and dropped injection resistance from 100% to 75%. Configure LAB 06 as an Architecture Readiness Gate. Checking boxes only confirms conceptual readiness prior to cloning the repo. It does not mint a DRILL-CHECKPOINT.</p>
            <div class="callout callout-info">
              <strong>Bonus Portfolio Asset:</strong> Copy or download <code>.github/workflows/agent-evals.yml</code> and drop it into your GitHub Proof of Work repo so pytest evals run on every pull request.
            </div>
            <div class="portfolio-asset" data-portfolio-asset="agent-evals">
              <div class="portfolio-asset-header">
                <strong class="mono">.github/workflows/agent-evals.yml</strong>
                <div class="portfolio-asset-actions">
                  <button type="button" class="btn btn-sm" data-copy-yaml="agent-evals">Copy</button>
                  <button type="button" class="btn btn-cyan btn-sm" data-download-yaml="agent-evals">Download</button>
                </div>
              </div>
              <pre class="sim-console portfolio-yaml" id="agent-evals-yml">${[
                'name: Eval Verify',
                '',
                'on:',
                '  push:',
                '    branches: [main]',
                '  pull_request:',
                '  workflow_dispatch:',
                '',
                'permissions:',
                '  contents: read',
                '',
                'jobs:',
                '  eval:',
                '    runs-on: ubuntu-latest',
                '    timeout-minutes: 5',
                '    steps:',
                '      - name: Checkout',
                '        uses: actions/checkout@v4',
                '',
                '      - name: Set up Python 3.12',
                '        uses: actions/setup-python@v5',
                '        with:',
                '          python-version: "3.12"',
                '',
                '      - name: Install pytest',
                '        run: pip install pytest',
                '',
                '      - name: Run deterministic eval harness',
                '        run: pytest -v --tb=short --junitxml=eval-results.xml tests/test_eval_harness.py',
                '',
                '      - name: Enforce fail-closed merge gate (&gt;= 95% pass rate, min 25 tests)',
                '        run: &gt;',
                '          python scripts/enforce_eval_gate.py',
                '          --results eval-results.xml',
                '          --min-tests 25',
                '          --min-pass-rate 0.95',
                '          --require test_schema',
                '          --require test_injection',
                '          --require test_fail_closed',
                '',
                '      - name: Upload eval artifacts',
                '        if: always()',
                '        uses: actions/upload-artifact@v4',
                '        with:',
                '          name: eval-results',
                '          path: |',
                '            eval-results.xml',
                '            artifacts/eval_summary.json',
                '            artifacts/baseline_eval_summary.json',
                '          retention-days: 30',
                '          if-no-files-found: warn'
              ].join('\n')}</pre>
            </div>
          `,
          questions: [
            {
              id: 'r6-q3',
              type: 'readiness',
              prompt: 'Confirm conceptual readiness for Room 06 after the Architecture Readiness Gate passes. This does not mint a checkpoint.',
              xp: 160,
              hint: 'Enable the four required LAB 06 defenses, leave the CI bypass trap off, and click "Run CI/CD Eval Pipeline".'
            }
          ]
        }
      ],
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Hardened [agent/workflow] against [specific failure mode], shifting prompt-injection pass rate from [X]% to [Y]% (P95 latency [A]ms → [B]ms, cost/run $[C] → $[D]) — verified in [CI run/commit link].',
        interviewQuestion:
          'How do you prevent a minor system-prompt edit from silently breaking JSON schemas or weakening prompt-injection defenses in production?',
        interviewTalkingPoints: [
          'Maintain a version-controlled golden + adversarial eval suite (25–50+ realistic cases) in Git.',
          'Run deterministic schema checks and injection tests automatically inside GitHub Actions on every pull request.',
          'Configure a fail-closed merge gate (≥ 95% pass rate) so regressions block deployment before reaching users.',
          'Pair CI gates with OpenTelemetry/Langfuse span tracing and workflow_id cost tagging to catch runtime anomalies.'
        ]
      }
    },

    /* ======================================================================
       ROOM 07: RAG & RETRIEVAL EVALUATION
       ====================================================================== */
    {
      "id": "room-07",
      "code": "ROOM-07",
      "durationLabel": "90m brief · 8–10h crucible",
      "title": "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
      "subtitle": "Enforce signed tenant and role ACLs strictly before similarity scoring to eliminate cross-tenant leakage and existence-inference side channels, while evaluating Recall@K, MRR, and poisoned-chunk containment.",
      "codename": "Operation Retriever",
      "pacing": "Retrieval Evals",
      "pillar": "MULTI-TENANT RAG & EVAL",
      "drill": "MODULE 07",
      "difficulty": "Hard",
      "estimatedMin": 105,
      "icon": "📚",
      "badgeId": "retrieval-scientist",
      "labId": "rag-eval",
      "labTitle": "ROOM-07 // Pre-Retrieval RBAC Filter & Context Poisoning Range",
      "starterArtifact": "rag-eval-harness",
      "careerCard": {
        "heading": "Career Translation // Proof of Work",
        "resumeBullet": "Implemented pre-retrieval multi-tenant RBAC and poisoned-chunk quarantine (src/rag_retrieval_eval.py) with CI-enforced Recall@K, MRR, and groundedness — verified in [CI run/commit link].",
        "interviewQuestion": "How do you enforce multi-tenant authorization before RAG retrieval while measuring Recall@K, MRR, groundedness, and poisoned-chunk containment?",
        "interviewTalkingPoints": [
          "Filter by verified tenant, roles, and clearance before similarity scoring.",
          "Return uniform empty results that do not reveal unauthorized document existence.",
          "Quarantine poisoned chunks and treat all retrieved content as inert data.",
          "Measure Recall@K and MRR separately from citation groundedness and rerun after chunking changes."
        ]
      },
      "tasks": [
        {
          "id": "r07-t1",
          "title": "Task 1: Pre-Retrieval AuthZ vs. Post-LLM Prompt Filtering & Retrieval Metrics",
          "xp": 80,
          "intel": "<p>Enforce signed tenant and role ACLs strictly before similarity scoring to eliminate cross-tenant leakage and existence-inference side channels, while evaluating Recall@K, MRR, and poisoned-chunk containment.</p><ul><li><strong>Pre-retrieval ACL enforcement:</strong> Verify the signed (tenant_id, roles, clearance) and filter candidates before vector k-NN scoring; block missing or unsigned claims</li><li><strong>Poisoned corpus defense:</strong> Quarantine the poisoned chunk, keep all remaining retrieved text as inert data, and never let retrieved content authorize tool calls</li><li><strong>Zero-result fail-closed honesty:</strong> The same NO_AUTHORIZED_CONTEXT or BLOCKED response regardless of whether unauthorized matching documents exist, with no hidden counts or document details</li></ul>",
          "questions": [
            {
              "id": "r07-t1-audit",
              "type": "security-audit",
              "prompt": "Verify all 3 multi-tenant retrieval invariants in the architectural audit.",
              "xp": 80,
              "hint": "Every control must fail closed at the enforcement boundary."
            }
          ]
        },
        {
          "id": "r07-t2",
          "title": "Task 2: Harden rag_retrieval_eval.py & Verify Multi-Tenant RBAC Digest",
          "xp": 140,
          "intel": "<p>Harden <code>rag_retrieval_eval.py</code> across 10 queries. Verify the HMAC-signed principal, filter by tenant, role, and clearance, then call the supplied <code>score</code> callback only for authorized documents. Quarantine poisoned chunks and never dispatch tools from retrieved text. The signing key is a public offline test vector; production keys belong in a secret manager. This offline lab uses lexical overlap as a deterministic stand-in for vector similarity.</p>",
          "questions": [
            {
              "id": "r07-t2-digest",
              "type": "digest",
              "prompt": "Submit the deterministic ROOM07-VERIFIED:<12-hex> digest printed by verify_room07.py:",
              "placeholder": "ROOM07-VERIFIED:<12-hex>",
              "answer": "ROOM07-VERIFIED:daccb534c598",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r07-t3",
          "title": "Task 3: CI-Gated Proof of Work (RBAC-Enforced Retrieval & Poisoning Suite)",
          "xp": 120,
          "intel": "<p>Ship <code>src/rag_retrieval_eval.py</code>, <code>tests/test_rag_retrieval_eval.py</code>, <code>artifacts/rag_eval_summary.json</code>, <code>.github/workflows/room07-gate.yml</code> to reach 3/3 and unlock ROOM-08.</p>",
          "questions": [
            {
              "id": "r07-t3-pow",
              "type": "pow",
              "prompt": "Verify your ROOM-07 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-08.",
              "xp": 120,
              "hint": "Review the ROOM-07 PoW blueprint at #/room/07/pow for exact repository structure and test requirements."
            }
          ]
        }
      ],
      "trackBadge": "ROOM-07 // MULTI-TENANT RAG & EVAL"
    },

    /* ======================================================================
       ROOM 08: TOOL-USE SANDBOXING
       ====================================================================== */
    {
      "id": "room-08",
      "code": "ROOM-08",
      "durationLabel": "90m brief · 8–10h crucible",
      "title": "NHI Delegation, Permission Intersection & Sandboxing",
      "subtitle": "Defeat confused-deputy escalation by intersecting User RBAC, Agent Policy, and Task Grants under short-lived audience-bound workload tokens, paired with MCP response mediation and seccomp/IMDS egress containment.",
      "codename": "Operation Blast Radius",
      "pacing": "Sandboxing",
      "pillar": "NHI & TOOL SANDBOXING",
      "drill": "MODULE 08",
      "difficulty": "Principal",
      "estimatedMin": 120,
      "icon": "🧱",
      "badgeId": "sandbox-warden",
      "labId": "tool-sandbox",
      "labTitle": "ROOM-08 // NHI Permission Intersection, MCP Mediation & Egress Sandbox",
      "starterArtifact": "tool-sandbox-policy",
      "careerCard": {
        "heading": "Career Translation // Proof of Work",
        "resumeBullet": "Built an NHI delegation and MCP mediation gateway (src/tool_sandbox_policy.py) enforcing three-way permission intersection, single-use workload tokens, response validation, and seccomp/SSRF containment — verified in [CI run/commit link].",
        "interviewQuestion": "How do you prevent confused-deputy escalation and contain an agent's runtime when it uses non-human identity to call MCP tools?",
        "interviewTalkingPoints": [
          "Intersect User RBAC, Agent Policy, and Task Grants for every tool dispatch.",
          "Verify short-lived audience-bound workload tokens and consume each jti once.",
          "Validate MCP responses against strict schemas before returning them to the model.",
          "Combine seccomp default-deny, egress allowlists, and connection-time IP pinning against SSRF and DNS rebinding."
        ]
      },
      "tasks": [
        {
          "id": "r08-t1",
          "title": "Task 1: Confused-Deputy Threat Model, NHI Tokens & Blast-Radius Containment",
          "xp": 80,
          "intel": "<p>Defeat confused-deputy escalation by intersecting User RBAC, Agent Policy, and Task Grants under short-lived audience-bound workload tokens, paired with MCP response mediation and seccomp/IMDS egress containment. Run untrusted tools behind a hard kernel and privilege isolation boundary using an ephemeral container or microVM with seccomp/AppArmor, and prevent DNS-rebinding TOCTOU.</p><ul><li><strong>Deterministic permission intersection:</strong> Deny billing.refund because the requested scope is outside User_RBAC ∩ Agent_Policy ∩ Task_Grant</li><li><strong>Short-lived workload identity:</strong> Verify the signature, trusted sub, exact aud, short exp, and single-use jti; reject static long-lived API keys and replayed tokens</li><li><strong>MCP runtime response mediation:</strong> Reject the response because it violates the declared schema; never forward undeclared metadata or control fields to the model</li><li><strong>Execution and egress containment:</strong> Deny unapproved syscalls with seccomp EPERM; require allowlisted HTTPS hosts, validate every resolved IP, pin the connection to a validated address, and reject redirects</li></ul>",
          "questions": [
            {
              "id": "r08-t1-audit",
              "type": "security-audit",
              "prompt": "Verify all 4 NHI delegation and sandboxing invariants in the architectural audit.",
              "xp": 80,
              "hint": "Every control must fail closed at the enforcement boundary."
            }
          ]
        },
        {
          "id": "r08-t2",
          "title": "Task 2: Harden tool_sandbox_policy.py & Verify NHI + Sandbox Digest",
          "xp": 140,
          "intel": "<p>Harden <code>tool_sandbox_policy.py</code> across 10 cases. Enforce the permission intersection, verify short-lived workload tokens, track single-use <code>jti</code> values in the shared <code>seen_jti</code> set, enforce seccomp and egress allowlists, and reject undeclared MCP response fields. <code>case_07</code> submits the same token twice: the first attempt must succeed and the second must be blocked. HMAC signatures, DNS answers, and syscalls are deterministic offline stand-ins for production OIDC/SPIFFE verification and kernel enforcement.</p>",
          "questions": [
            {
              "id": "r08-t2-digest",
              "type": "digest",
              "prompt": "Submit the deterministic ROOM08-VERIFIED:<12-hex> digest printed by verify_room08.py:",
              "placeholder": "ROOM08-VERIFIED:<12-hex>",
              "answer": "ROOM08-VERIFIED:30804a4daabe",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r08-t3",
          "title": "Task 3: CI-Gated Proof of Work (NHI Intersection & Egress Containment Suite)",
          "xp": 120,
          "intel": "<p>Ship <code>src/tool_sandbox_policy.py</code>, <code>tests/test_tool_sandbox_policy.py</code>, <code>artifacts/sandbox_eval_summary.json</code>, <code>.github/workflows/room08-gate.yml</code> to reach 3/3 and unlock ROOM-09.</p>",
          "questions": [
            {
              "id": "r08-t3-pow",
              "type": "pow",
              "prompt": "Verify your ROOM-08 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-09.",
              "xp": 120,
              "hint": "Review the ROOM-08 PoW blueprint at #/room/08/pow for exact repository structure and test requirements."
            }
          ]
        }
      ],
      "trackBadge": "ROOM-08 // NHI & TOOL SANDBOXING"
    },

    /* ======================================================================
       ROOM 09: CONCURRENCY, RATE LIMITS & FAILURE RECOVERY
       ====================================================================== */
    {
      id: 'room-09',
      code: 'ROOM-09',
      durationLabel: '90m brief · 8–10h crucible',
      title: 'Concurrency, Rate Limits & Failure Recovery',
      subtitle: 'Idempotency keys, jittered backoff, circuit breakers, and dead-letter queues.',
      codename: 'Operation Recover',
      pacing: 'Reliability',
      pillar: 'Reliability',
      drill: 'MODULE 09',
      difficulty: 'Principal',
      estimatedMin: 120,
      icon: '🧯',
      badgeId: 'reliability-lead',
      labId: 'reliability-lab',
      labTitle: 'ROOM-09 // Rate-Limit Storm & Recovery Drill',
      starterArtifact: 'reliability-retry',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Hardened [agent/workflow] against [specific failure mode], shifting prompt-injection pass rate from [X]% to [Y]% (P95 latency [A]ms → [B]ms, cost/run $[C] → $[D]) — verified in [CI run/commit link].',
        interviewQuestion:
          'How does an agent workflow survive a 429/500 storm without double-charging customers or wedging the worker pool?',
        interviewTalkingPoints: [
          'Attach a deterministic idempotency key to every mutating tool call.',
          'Retry with exponential backoff, full jitter, and Retry-After, inside a max retry budget.',
          'Open a circuit breaker after consecutive upstream failures.',
          'Route unrecoverable payloads to a dead-letter queue instead of dropping them or blocking the pool.'
        ]
      },
      tasks: [
        {
          id: 'r9-t1',
          title: 'Task 1: Idempotency, Backoff, Breakers & Dead Letters',
          xp: 100,
          intel: `
            <p>Agent workers fail in herds. Immediate retries amplify 429s. Blind retries of <code>send_email</code> or <code>create_invoice</code> duplicate side effects. A dead upstream can pin every worker unless a breaker opens and poison messages land in a DLQ.</p>
            <p>Give every mutating call a deterministic idempotency key. Back off with jitter. Respect <code>Retry-After</code>. Open the circuit after consecutive failures. Degrade read paths if needed, and keep writes fail-closed.</p>
          `,
          questions: [
            {
              id: 'r9-q1',
              type: 'mcq',
              prompt: 'A create_invoice tool times out after the provider may have accepted the write. What should the worker do?',
              options: [
                'Retry immediately with a new request body so the provider sees a fresh attempt',
                'Retry with the same idempotency key and consult the recorded write state before issuing another mutation',
                'Give the agent a second admin key so the retry is not rate-limited',
                'Re-enqueue the message indefinitely without an idempotency key'
              ],
              answerIndex: 1,
              xp: 70,
              hint: 'Mutating retries need a stable idempotency key, not a brand-new request.'
            },
            {
              id: 'r9-q2',
              type: 'mcq',
              prompt: 'The provider starts returning HTTP 429 with Retry-After. Which retry policy is safe under load?',
              options: [
                'Retry immediately in a tight for-loop until the call succeeds',
                'Honor Retry-After, back off exponentially with full jitter, and stop at the retry budget',
                'Open more worker processes so the 429s are absorbed by parallelism',
                'Disable rate-limit handling and let the circuit stay closed so latency stays low'
              ],
              answerIndex: 1,
              xp: 70,
              hint: 'Tight loops amplify outages. Backoff, jitter, and a retry budget do not.'
            }
          ]
        },
        {
          id: 'r9-t2',
          title: 'Task 2: Architecture Readiness Gate — Recovery Controls',
          xp: 220,
          intel: `
            <p>Use <strong>ROOM-09</strong> as an Architecture Readiness Gate. Checking boxes only confirms conceptual readiness prior to cloning the repo. VERIFIED still requires a passing CI eval suite gated by <code>scripts/enforce_eval_gate.py</code> (≥ 25 tests, ≥ 95% pass rate, zero skips).</p>
          `,
          questions: [
            {
              id: 'r9-q3',
              type: 'readiness',
              prompt: 'Confirm conceptual readiness for Room 09 after the Architecture Readiness Gate passes. This does not mint a checkpoint.',
              xp: 220,
              hint: 'Enable idempotency keys, jittered backoff, a circuit breaker, and a dead-letter queue. Leave tight-loop retries off.'
            }
          ]
        }
      ]
    }
  ],

  agentEvalsYml: [
    'name: Eval Verify',
    '',
    'on:',
    '  push:',
    '    branches: [main]',
    '  pull_request:',
    '  workflow_dispatch:',
    '',
    'permissions:',
    '  contents: read',
    '',
    'jobs:',
    '  eval:',
    '    runs-on: ubuntu-latest',
    '    timeout-minutes: 5',
    '    steps:',
    '      - name: Checkout',
    '        uses: actions/checkout@v4',
    '',
    '      - name: Set up Python 3.12',
    '        uses: actions/setup-python@v5',
    '        with:',
    '          python-version: "3.12"',
    '',
    '      - name: Install pytest',
    '        run: pip install pytest',
    '',
    '      - name: Run deterministic eval harness',
    '        run: pytest -v --tb=short --junitxml=eval-results.xml tests/test_eval_harness.py',
    '',
    '      - name: Enforce fail-closed merge gate (>= 95% pass rate, min 25 tests)',
    '        run: >',
    '          python scripts/enforce_eval_gate.py',
    '          --results eval-results.xml',
    '          --min-tests 25',
    '          --min-pass-rate 0.95',
    '          --require test_schema',
    '          --require test_injection',
    '          --require test_fail_closed',
    '',
    '      - name: Upload eval artifacts',
    '        if: always()',
    '        uses: actions/upload-artifact@v4',
    '        with:',
    '          name: eval-results',
    '          path: |',
    '            eval-results.xml',
    '            artifacts/eval_summary.json',
    '            artifacts/baseline_eval_summary.json',
    '          retention-days: 30',
    '          if-no-files-found: warn',
    ''
  ].join('\n')
};

