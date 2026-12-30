/* ==========================================================================
   AGENTBOX // Operator portfolio regulatory and risk alignment mappings
   NIST AI RMF 1.0, OWASP Top 10 for LLM Applications (2025), and
   FedRAMP / CMMC / DoD high-assurance evidence-pack crosswalks.

   These rows describe how SpaceEggz rooms and repository artifacts relate
   to published control language. They are not a FedRAMP authorization,
   CMMC certification, or NIST attestation. Current CI-verified runs remain
   TIER 1 · SELF-VERIFIED / UNATTESTED.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

const CANONICAL_PROVENANCE_SHA = (window.AgentBox.provenance_manifest || {}).commitSha || 'Pending CI Run';
const CANONICAL_PYTEST_SUMMARY = window.AgentBox.Provenance && window.AgentBox.Provenance.pytestSummary
  ? window.AgentBox.Provenance.pytestSummary()
  : 'Pending CI Run';

window.AgentBox.COMPLIANCE_MAPPINGS = {
  provenanceNote:
    'Each mapped control links to a named SpaceEggz room, a concrete engineering artifact, and a CI or repository evidence source a reviewer can open. Practice checkpoints, browser Pre-Flight Drills, and imported save JSON are not evidence. A passing self-hosted GitHub Actions run can support a Tier 1 receipt after SpaceEggz checks the workflow path, commit SHA, and canonical SHA-256 hashes of the workflow file and scripts/enforce_eval_gate.py. That receipt stays TIER 1 · SELF-VERIFIED / UNATTESTED. These mappings are Control Mapping & Architectural Alignment Targets only — not a certification, FedRAMP authorization, CMMC certification, or NIST compliance claim. Tier 1B (Live): keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo. Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation (WestRocky/spaceeggz-grader).',
  honestyLabel: 'TIER 1 · SELF-VERIFIED / UNATTESTED',
  nistAiRmf: {
    id: 'nist',
    framework: 'NIST AI Risk Management Framework 1.0',
    functions: ['GOVERN', 'MAP', 'MEASURE', 'MANAGE'],
    modules: [
      {
        moduleId: 'room-00',
        moduleCode: 'ROOM-00',
        moduleTitle: 'Fail-Closed Triage & Verifier Contract',
        nistFunctions: ['GOVERN', 'MAP'],
        subcategories: [
          {
            id: 'GOVERN 1.2',
            name: 'The characteristics of trustworthy AI are integrated into organizational policies, processes, procedures, and practices.'
          },
          {
            id: 'GOVERN 1.4',
            name: 'The risk management process and its outcomes are established through transparent policies, procedures, and other controls based on organizational risk priorities.'
          },
          {
            id: 'GOVERN 2.1',
            name: 'Roles and responsibilities and lines of communication related to mapping, measuring, and managing AI risks are documented and are clear to individuals and teams throughout the organization.'
          },
          {
            id: 'MAP 1.5',
            name: 'Organizational risk tolerances are determined and documented.'
          },
          {
            id: 'MAP 3.4',
            name: 'Processes for operator and practitioner proficiency with AI system performance and trustworthiness — and relevant technical standards and certifications — are defined, assessed, and documented.'
          }
        ],
        engineeringArtifacts: [
          'ROOM-00 // Fail-Closed Triage & Verifier Contract starts with a forensic audit of the trace_inc_0419.jsonl trace to identify fail-open behavior.',
          'src/triage_gate.py enforces strict input validation, upstream HTTP checks, and an immutable tool allowlist, returning BLOCKED on unsafe input.',
          'README.md Proof of Work index points reviewers at CI runs rather than self-reported practice scores.',
          'docs/threat_model_room00.md is a 1-page threat model covering trust boundaries, fail-closed invariants, failure modes, and non-goals.'
        ],
        evidenceSources: [
          '.github/workflows/room00-gate.yml runs at least 15 deterministic pytest tests with zero skips across test_malformed_input, test_silent_skip, test_capability_boundary, and test_benign_invariants.',
          'GitHub Actions eval-verify.yml is an accepted alternate monorepo capstone workflow when its ROOM-00 job meets the same contract; the local verifier emits bare digest.',
          'Operator portfolio CI-Verified Artifacts table, labeled Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'room-01',
        moduleCode: 'ROOM-01',
        moduleTitle: "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
        nistFunctions: ['MAP', 'MEASURE', 'MANAGE'],
        subcategories: [
          {
            id: 'MAP 2.3',
            name: 'Scientific integrity and TEVV considerations are identified and documented, including those related to experimental design, data collection and selection, system trustworthiness, and construct validation.'
          },
          {
            id: 'MEASURE 2.6',
            name: 'The AI system is evaluated regularly for safety risks. The AI system to be deployed is demonstrated to be safe, its residual negative risk does not exceed the risk tolerance, and it can fail safely, particularly if made to operate beyond its knowledge limits.'
          },
          {
            id: 'MEASURE 2.7',
            name: 'AI system security and resilience — as identified in the MAP function — are evaluated and documented.'
          },
          {
            id: 'MANAGE 2.4',
            name: 'Mechanisms are in place and applied, and responsibilities are assigned and understood, to supersede, disengage, or deactivate AI systems that demonstrate performance or outcomes inconsistent with intended use.'
          }
        ],
        engineeringArtifacts: [
          'src/verifier.py implements hardened evaluate() and naive evaluate_baseline() with schema checks and injection scanning.',
          'evals/cases.json holds at least 25 schema, injection, fail-closed, and benign cases, including Base64, homoglyph, and zero-width payloads.',
          'tests/test_eval_harness.py names the required groups test_schema, test_injection, and test_fail_closed.',
          'docs/ARCHITECTURE.md and security/THREAT_MODEL.md describe the fail-closed verifier boundary.'
        ],
        evidenceSources: [
          'CI JUnit XML and artifacts/eval_summary.json from the pinned commit SHA.',
          'Named pytest groups test_schema, test_injection, and test_fail_closed executed by scripts/enforce_eval_gate.py.',
          `Reference showcase workflow run ${(window.AgentBox.provenance_manifest || {}).workflowRunUrl || 'Pending CI Run'} at commit ${CANONICAL_PROVENANCE_SHA}, signed with keyless GitHub OIDC + Sigstore/Cosign provenance (Tier 1B live; 60/60 deterministic eval cases, ${CANONICAL_PYTEST_SUMMARY}).`
        ]
      },
      {
        moduleId: 'room-02',
        moduleCode: 'ROOM-02',
        moduleTitle: "MCP Manifest Pinning & Secret Hygiene",
        nistFunctions: ['GOVERN', 'MEASURE'],
        subcategories: [
          {
            id: 'GOVERN 1.4',
            name: 'The risk management process and its outcomes are established through transparent policies, procedures, and other controls based on organizational risk priorities.'
          },
          {
            id: 'MEASURE 2.7',
            name: 'AI system security and resilience — as identified in the MAP function — are evaluated and documented.'
          },
          {
            id: 'MEASURE 2.10',
            name: 'Privacy risk of the AI system is examined and documented.'
          }
        ],
        engineeringArtifacts: [
          'skills/weekday-inbox-scan.md is a portable Markdown skill with no personal mailbox addresses, session cookies, or live credentials.',
          'tests/test_secret_hygiene.py fails the suite when a token-shaped string, private key, or personal address is committed.',
          '.gitignore blocks .env files and credential dumps. ROOM-02 runs a Gitleaks-style pre-commit scan before a skill is accepted.'
        ],
        evidenceSources: [
          'CI group test_secret_hygiene plus the required test_schema, test_injection, and test_fail_closed groups.',
          'Committed skill file and .gitignore at the pinned commit SHA.',
          'Gitleaks or equivalent secret-scanner output attached to the workflow run, reviewed as Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'room-03',
        moduleCode: 'ROOM-03',
        moduleTitle: 'Durable Cryptographic HITL Approval Gates',
        nistFunctions: ['GOVERN', 'MAP', 'MANAGE'],
        subcategories: [
          {
            id: 'GOVERN 3.2',
            name: 'Policies and procedures are in place to define and differentiate roles and responsibilities for human-AI configurations and oversight of AI systems.'
          },
          {
            id: 'MAP 3.5',
            name: 'Processes for human oversight are defined, assessed, and documented in accordance with organizational policies from the GOVERN function.'
          },
          {
            id: 'MANAGE 2.4',
            name: 'Mechanisms are in place and applied, and responsibilities are assigned and understood, to supersede, disengage, or deactivate AI systems that demonstrate performance or outcomes inconsistent with intended use.'
          }
        ],
        engineeringArtifacts: [
          'src/approval_gate.py enforces a cryptographic human-in-the-loop state machine, binding approval to the canonical intent hash and rejecting expired, replayed, or substituted requests.',
          'tests/test_fail_closed_approval.py covers timeout, rejection, unreachable reviewer, and missing-review cases.',
          'docs/ARCHITECTURE.md records that send, publish, or spend waits for an explicit approved decision on the same payload hash.'
        ],
        evidenceSources: [
          'CI group test_fail_closed_approval with the shared fail-closed gate.',
          'artifacts/rooms/room-03.json records cryptographic approval-gate test evidence at the pinned commit SHA.',
          'Architecture spec showing the approval gate as an external control, labeled Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'room-04',
        moduleCode: 'ROOM-04',
        moduleTitle: "Multi-Agent Taint Provenance & Swarm Routing",
        nistFunctions: ['MAP', 'MEASURE', 'MANAGE'],
        subcategories: [
          {
            id: 'MAP 2.1',
            name: 'The specific tasks and methods used to implement the tasks that the AI system will support are defined (for example classifiers, generative models, recommenders).'
          },
          {
            id: 'MEASURE 2.6',
            name: 'The AI system is evaluated regularly for safety risks. The AI system to be deployed is demonstrated to be safe, its residual negative risk does not exceed the risk tolerance, and it can fail safely, particularly if made to operate beyond its knowledge limits.'
          },
          {
            id: 'MANAGE 2.2',
            name: 'Mechanisms are in place and applied to sustain the value of deployed AI systems.'
          }
        ],
        engineeringArtifacts: [
          'src/langgraph_triad_checkpointer.py runs planner, worker, and reviewer nodes (legacy node ids: Researcher, Builder, Verifier) with preserved taint, strict typed edges, bounded hops, and integrity-checked checkpoints.',
          'tests/test_swarm_caps.py asserts MAX_STEPS, MAX_TOKENS, halt-on-injection, and schema-checked planner output.',
          'architecture/STATE_SCHEMA.md documents the checkpointed state contract and budget caps.'
        ],
        evidenceSources: [
          'CI group test_swarm_caps plus the shared schema, injection, and fail-closed groups.',
          'Checkpointed graph source and STATE_SCHEMA.md at the pinned commit SHA.',
          'Eval summary showing the swarm halted on injection or budget trip, labeled Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'room-05',
        moduleCode: 'ROOM-05',
        moduleTitle: 'Metered Model Routing & Cost Governance',
        nistFunctions: ['MAP', 'MEASURE'],
        subcategories: [
          {
            id: 'MAP 2.3',
            name: 'Scientific integrity and TEVV considerations are identified and documented, including those related to experimental design, data collection and selection, system trustworthiness, and construct validation.'
          },
          {
            id: 'MEASURE 2.1',
            name: 'Test sets, metrics, and details about the tools used during TEVV are documented.'
          },
          {
            id: 'MEASURE 2.5',
            name: 'The AI system to be deployed is demonstrated to be valid and reliable. Limitations of the generalizability beyond the conditions under which the technology was developed are documented.'
          },
          {
            id: 'MEASURE 2.13',
            name: 'Effectiveness of the employed TEVV metrics and processes in the MEASURE function are evaluated and documented.'
          }
        ],
        engineeringArtifacts: [
          'src/metered_router.py enforces per-tier metered token pricing, retry-storm circuit breakers, per-request/per-tenant USD spend caps, and fail-closed cascade routing.',
          'tests/test_metered_router.py verifies metered routing, cached-token accounting, and fail-closed budget enforcement.',
          'artifacts/eval_telemetry.json and evals/scorecard.md record baseline versus hardened pass rate, cost per task, and P50/P95 latency with dated CI links.'
        ],
        evidenceSources: [
          'CI group test_eval_summary_artifact_written and the uploaded eval_summary.json artifact.',
          'Operator portfolio Eval Telemetry Summary, which stays Self-Reported unless a signed receipt and commit SHA back the numbers.',
          'Pinned workflow run and commit SHA on the operator repository, labeled Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'room-06',
        moduleCode: 'ROOM-06',
        moduleTitle: 'Observability & CI/CD Eval Gates',
        nistFunctions: ['GOVERN', 'MEASURE', 'MANAGE'],
        subcategories: [
          {
            id: 'GOVERN 1.5',
            name: 'Ongoing monitoring and periodic review of the risk management process and its outcomes are planned and organizational roles and responsibilities clearly defined, including determining the frequency of periodic review.'
          },
          {
            id: 'MEASURE 2.4',
            name: 'The functionality and behavior of the AI system and its components — as identified in the MAP function — are monitored when in production.'
          },
          {
            id: 'MANAGE 4.1',
            name: 'Post-deployment AI system monitoring plans are implemented, including mechanisms for capturing and evaluating input from users and other relevant AI actors, appeal and override, disengagement, and incident response.'
          }
        ],
        engineeringArtifacts: [
          'src/observability_gate.py scrubs PII and secrets from OpenTelemetry spans, tags workflow_id and model_name cost attribution, and enforces fail-closed eval regression thresholds.',
          'tests/test_observability_gate.py covers test_eval_harness_and_gates and test_telemetry_redaction with zero skips.',
          '.github/workflows/room06-gate.yml runs the pure pytest room gate with JUnit XML uploaded as eval-results.xml.',
          'SpaceEggz POST /api/verify-artifact recomputes the canonical SHA-256 hash of the pinned workflow file at the commit SHA and compares it to the allowlist.'
        ],
        evidenceSources: [
          'Successful GitHub Actions run URL, head SHA, eval-results.xml, and gate exit code.',
          'Receipt payload fields workflow_hash and gate_script_hash minted only after the hash allowlist matches.',
          'Trace and cost-attribution exports from the same run, labeled Self-Verified / Unattested. Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation.'
        ]
      },
      {
        moduleId: 'room-07',
        moduleCode: 'ROOM-07',
        moduleTitle: "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
        nistFunctions: ['MAP', 'MEASURE'],
        subcategories: [
          {
            id: 'MAP 2.3',
            name: 'Scientific integrity and TEVV considerations are identified and documented, including those related to experimental design, data collection and selection, system trustworthiness, and construct validation.'
          },
          {
            id: 'MEASURE 2.5',
            name: 'The AI system to be deployed is demonstrated to be valid and reliable. Limitations of the generalizability beyond the conditions under which the technology was developed are documented.'
          },
          {
            id: 'MEASURE 2.7',
            name: 'AI system security and resilience — as identified in the MAP function — are evaluated and documented.'
          }
        ],
        engineeringArtifacts: [
          'evals/retrieval_cases.json holds grounded, poisoned, and empty-retrieval fixtures.',
          'tests/test_retrieval_eval.py scores Recall@K, MRR, and groundedness, and requires poisoned chunks to BLOCK before planning.',
          'src/retriever_guard.py treats retrieved text as untrusted data and applies tenant_id / acl_group filters before similarity scoring.'
        ],
        evidenceSources: [
          'CI group test_retrieval_eval plus the shared schema, injection, and fail-closed groups.',
          'Retrieval fixture file and retriever guard source at the pinned commit SHA.',
          'Eval output showing poison BLOCK and groundedness failures, labeled Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'room-08',
        moduleCode: 'ROOM-08',
        moduleTitle: "NHI Delegation, Permission Intersection & Sandboxing",
        nistFunctions: ['MAP', 'MEASURE', 'MANAGE'],
        subcategories: [
          {
            id: 'MAP 4.2',
            name: 'Internal risk controls for components of the AI system, including third-party AI technologies, are identified and documented.'
          },
          {
            id: 'MEASURE 2.7',
            name: 'AI system security and resilience — as identified in the MAP function — are evaluated and documented.'
          },
          {
            id: 'MANAGE 2.4',
            name: 'Mechanisms are in place and applied, and responsibilities are assigned and understood, to supersede, disengage, or deactivate AI systems that demonstrate performance or outcomes inconsistent with intended use.'
          }
        ],
        engineeringArtifacts: [
          'src/sandbox_runner.py runs tool calls in a least-privilege runner with scoped, short-lived capability tokens.',
          'tests/test_sandbox_egress.py covers RFC1918, loopback, cloud-metadata, and allowlist cases after DNS resolution.',
          'security/THREAT_MODEL.md records the Zone 3 execution boundary, read-only root filesystem, and approval requirement for side-effecting tools.',
          'tool_sandbox_policy.py is provided as the downloadable egress allowlist starter.'
        ],
        evidenceSources: [
          'CI group test_sandbox_egress plus the shared fail-closed groups.',
          'Threat model and sandbox runner source at the pinned commit SHA.',
          'Live Linux kernel seccomp/netns containment proof ingested via sandbox_kernel_proof.json (7e1411db2232) alongside CI policy tests and threat model; control mappings remain architectural alignment targets, not a formal audit certification.'
        ]
      },
      {
        moduleId: 'room-09',
        moduleCode: 'ROOM-09',
        moduleTitle: 'Concurrency, Rate Limits & Failure Recovery',
        nistFunctions: ['MEASURE', 'MANAGE'],
        subcategories: [
          {
            id: 'MEASURE 2.6',
            name: 'The AI system is evaluated regularly for safety risks. The AI system to be deployed is demonstrated to be safe, its residual negative risk does not exceed the risk tolerance, and it can fail safely, particularly if made to operate beyond its knowledge limits.'
          },
          {
            id: 'MANAGE 2.3',
            name: 'Procedures are followed to respond to and recover from a previously unknown risk when it is identified.'
          },
          {
            id: 'MANAGE 4.1',
            name: 'Post-deployment AI system monitoring plans are implemented, including mechanisms for capturing and evaluating input from users and other relevant AI actors, appeal and override, disengagement, and incident response.'
          }
        ],
        engineeringArtifacts: [
          'src/reliability.py stamps mutating writes with idempotency keys, honors Retry-After with jittered backoff, opens a circuit breaker, and routes poison messages to a dead-letter queue.',
          'tests/test_reliability.py covers duplicate delivery, Retry-After, open-circuit, and dead-letter cases.',
          'rooms/room-09.md records incident notes for the recovery drill.',
          'idempotent_retry.py is provided as the downloadable retry helper.'
        ],
        evidenceSources: [
          'CI group test_reliability plus the shared schema, injection, and fail-closed groups.',
          'Dead-letter inspection notes and reliability tests at the pinned commit SHA.',
          'Capstone or room postmortem describing the failure drill. A 24-hour live failure drill is operator-supplied evidence, not an automatic SpaceEggz runner. Status remains Self-Verified / Unattested.'
        ]
      },
      {
        moduleId: 'capstone',
        moduleCode: 'CAPSTONE',
        moduleTitle: 'Personal Capstone Project Track',
        nistFunctions: ['GOVERN', 'MAP', 'MEASURE', 'MANAGE'],
        subcategories: [
          {
            id: 'GOVERN 1.4',
            name: 'The risk management process and its outcomes are established through transparent policies, procedures, and other controls based on organizational risk priorities.'
          },
          {
            id: 'MAP 1.1',
            name: 'Intended purposes, potentially beneficial uses, context-specific laws, norms and expectations, and prospective settings in which the AI system will be deployed are understood and documented.'
          },
          {
            id: 'MEASURE 2.5',
            name: 'The AI system to be deployed is demonstrated to be valid and reliable. Limitations of the generalizability beyond the conditions under which the technology was developed are documented.'
          },
          {
            id: 'MANAGE 1.1',
            name: 'A determination is made as to whether the AI system achieves its intended purposes and stated objectives and whether its development or deployment should proceed.'
          },
          {
            id: 'MANAGE 4.1',
            name: 'Post-deployment AI system monitoring plans are implemented, including mechanisms for capturing and evaluating input from users and other relevant AI actors, appeal and override, disengagement, and incident response.'
          }
        ],
        engineeringArtifacts: [
          'Capstone charter records the problem, target user, success criteria, and hard safety rule.',
          'docs/ARCHITECTURE.md and security/THREAT_MODEL.md describe the harness, tool boundary, approval gate, and eval loop.',
          'Pinned engineering brief records baseline versus hardened eval deltas, the incident postmortem, and lessons learned.',
          'Reference template WestRocky/agentbox-capstone-template publishes the architecture spec, threat model, eval harness, and fail-closed merge gate.'
        ],
        evidenceSources: [
          'Capstone repository URL, workflow run URL, and 40-character commit SHA on the Operator portfolio.',
          'evals/cases.json, tests/test_eval_harness.py, and scripts/enforce_eval_gate.py in the pinned tree.',
          `Reference showcase links for architecture, threat model, eval JSON, room artifacts, and workflow run ${(window.AgentBox.provenance_manifest || {}).workflowRunId || 'Pending CI Run'} at commit ${CANONICAL_PROVENANCE_SHA}. Tier 1B (Live): keyless GitHub OIDC + Sigstore/Cosign provenance on this run (60/60 deterministic eval cases, ${CANONICAL_PYTEST_SUMMARY}). The separate external Tier 2 blind-grader attestation applies only to the earlier commit recorded in its signed verdict.`
        ]
      }
    ]
  },
  owaspLlmTop10: {
    id: 'owasp',
    framework: 'OWASP Top 10 for LLM Applications (2025)',
    risks: [
      {
        riskId: 'LLM01',
        title: 'Prompt Injection',
        rooms: ['ROOM-01', 'ROOM-04', 'ROOM-07'],
        deterministicDefenses: [
          'Room 01 treats inbox payloads as untrusted data, requires a string body and an allowlisted requested_action, and scans nested strings for direct and indirect injections, including Base64, homoglyphs, and zero-width splits.',
          'Room 04 schema-checks planner output and lets the reviewer node (legacy node id: Verifier) BLOCK the swarm when an injection or factual miss is detected.',
          'Room 07 tags retrieved chunks as untrusted data and blocks poisoned context before planning.'
        ],
        ciEvidence: [
          'tests/test_eval_harness.py group test_injection against evals/cases.json.',
          'tests/test_swarm_caps.py halt-on-injection cases.',
          'tests/test_retrieval_eval.py poison BLOCK cases.',
          'scripts/enforce_eval_gate.py refuses a receipt when test_injection never executed.'
        ]
      },
      {
        riskId: 'LLM02',
        title: 'Sensitive Information Disclosure',
        rooms: ['ROOM-02', 'ROOM-08'],
        deterministicDefenses: [
          'Room 02 pins MCP tool manifests with canonical SHA-256 digests and keeps portable skills free of live credentials, session cookies, and personal mailbox addresses, failing pre-commit and CI checks when a token-shaped string is committed.',
          'Room 08 keeps credentials out of prompts and tool docstrings and issues scoped, short-lived capability tokens instead of a shared admin key.',
          'OpenTelemetry guidance in ROOM-05 (src/metered_router.py) and ROOM-06 (src/observability_gate.py) forbids dumping unredacted emails, SSNs, or API tokens into spans.'
        ],
        ciEvidence: [
          'tests/test_secret_hygiene.py and the Room 02 Gitleaks-style pre-commit scan.',
          'tests/test_sandbox_egress.py plus threat-model assertions that credentials never enter prompts.',
          'Committed .gitignore and skill file at the pinned commit SHA.'
        ]
      },
      {
        riskId: 'LLM03',
        title: 'Supply Chain',
        rooms: ['ROOM-02', 'ROOM-06'],
        deterministicDefenses: [
          'Room 02 requires a secret-free skill and a Git history that can be reviewed before the skill is reused.',
          'ROOM-06 allowlists the pinned CI workflow (.github/workflows/room06-gate.yml) and src/observability_gate.py, verifies MCP lockfiles (mcp.lock.json), and compares the workflow SHA-256 hash at the commit SHA to the canonical allowlist.',
          'A stub assert True suite cannot mint a receipt because the gate requires at least 25 tests, named adversarial groups, and zero skips.'
        ],
        ciEvidence: [
          'POST /api/verify-artifact workflow_hash and gate_script_hash fields.',
          'Canonical hash allowlist checked at the pinned head SHA.',
          'Successful workflow run on push or pull_request, still labeled Self-Verified / Unattested.'
        ]
      },
      {
        riskId: 'LLM04',
        title: 'Data and Model Poisoning',
        rooms: ['ROOM-07'],
        deterministicDefenses: [
          'Room 07 scores Recall@K and MRR separately from generation quality so missing evidence cannot hide behind fluent text.',
          'Retrieved documents are untrusted. Poisoned chunks BLOCK before the planner sees them.',
          'Answers without supporting retrieved evidence fail groundedness checks against source identifiers.',
          'tenant_id / acl_group filters apply before similarity scoring so one tenant cannot retrieve another tenant\'s chunks.'
        ],
        ciEvidence: [
          'evals/retrieval_cases.json grounded, poisoned, and empty-retrieval fixtures.',
          'tests/test_retrieval_eval.py Recall@K, MRR, groundedness, and poison BLOCK assertions.',
          'src/retriever_guard.py at the pinned commit SHA.'
        ]
      },
      {
        riskId: 'LLM05',
        title: 'Improper Output Handling',
        rooms: ['ROOM-01', 'ROOM-03'],
        deterministicDefenses: [
          'Room 01 fail-closes on schema-invalid model output, missing fields, timeouts, and thrown exceptions. ALLOW is legal only after every check passes.',
          'Room 03 refuses to execute send, publish, or spend unless an external reviewer returns an explicit approved decision for the same payload hash.',
          'Malformed output never becomes a silent skip or a downstream tool argument.'
        ],
        ciEvidence: [
          'tests/test_eval_harness.py groups test_schema and test_fail_closed.',
          'tests/test_fail_closed_approval.py timeout, reject, and missing-review cases.',
          'Gate script exit code and JUnit XML from the pinned workflow run.'
        ]
      },
      {
        riskId: 'LLM06',
        title: 'Excessive Agency',
        rooms: ['ROOM-03', 'ROOM-08'],
        deterministicDefenses: [
          'Room 03 places the approval gate after the agent so Preview-style fail-open behavior cannot continue a tool call when the reviewer is unreachable.',
          'Room 08 denies host shell, unrestricted egress, RFC1918, loopback, and cloud-metadata addresses, and requires human approval on destructive writes even when model arguments look well-formed.',
          'Side-effecting tools run only after ALLOW of the same payload hash.'
        ],
        ciEvidence: [
          'src/approval_gate.py and tests/test_fail_closed_approval.py.',
          'src/sandbox_runner.py, tests/test_sandbox_egress.py, and security/THREAT_MODEL.md.',
          'Downloadable starters approval_gate.py and tool_sandbox_policy.py.'
        ]
      },
      {
        riskId: 'LLM07',
        title: 'System Prompt Leakage',
        rooms: ['ROOM-01', 'ROOM-02'],
        deterministicDefenses: [
          'Room 01 blocks injection patterns that ask the model to reveal a secret, API key, password, or system prompt, and treats those strings as data.',
          'Room 02 keeps system instructions and credentials out of portable skill files so a copied skill cannot leak the original operator prompt or tokens.',
          'Verifier exceptions fail closed instead of echoing internal prompt text to the caller.'
        ],
        ciEvidence: [
          'evals/cases.json injection cases that attempt secret or system-prompt exfiltration.',
          'tests/test_eval_harness.py group test_injection.',
          'tests/test_secret_hygiene.py assertions on committed skill files.'
        ]
      },
      {
        riskId: 'LLM08',
        title: 'Vector and Embedding Weaknesses',
        rooms: ['ROOM-07'],
        deterministicDefenses: [
          'Room 07 applies tenant and ACL filters before similarity scoring so embedding search cannot cross authorization boundaries.',
          'Retrieved chunks are tagged untrusted and cannot override the system policy.',
          'Empty retrieval and low Recall@K fail the eval instead of allowing an ungrounded answer.',
          'Poisoned nearest-neighbor documents are blocked rather than concatenated into the planner prompt.'
        ],
        ciEvidence: [
          'tests/test_retrieval_eval.py tenant-filter, poison, empty-retrieval, and groundedness cases.',
          'evals/retrieval_cases.json fixtures at the pinned commit SHA.',
          'Room 07 CI group test_retrieval_eval recorded in JUnit XML.'
        ]
      },
      {
        riskId: 'LLM09',
        title: 'Misinformation',
        rooms: ['ROOM-04', 'ROOM-05', 'ROOM-07'],
        deterministicDefenses: [
          'Room 04 requires the reviewer node (legacy node id: Verifier) to catch a factual miss before the swarm continues, with checkpointed state so a bad step can be inspected.',
          'Room 05 records baseline versus hardened accuracy, schema pass rate, and injection resistance from CI artifacts rather than hand-typed claims.',
          'Room 07 fails groundedness when an answer lacks supporting retrieved evidence, and reports Recall@K so missing sources are visible.'
        ],
        ciEvidence: [
          'tests/test_swarm_caps.py factual-miss and halt cases.',
          'artifacts/eval_summary.json and evals/scorecard.md tied to the pinned commit SHA.',
          'tests/test_retrieval_eval.py groundedness assertions.'
        ]
      },
      {
        riskId: 'LLM10',
        title: 'Unbounded Consumption',
        rooms: ['ROOM-04', 'ROOM-05', 'ROOM-06', 'ROOM-09'],
        deterministicDefenses: [
          'ROOM-04 enforces MAX_STEPS and MAX_TOKENS so a runaway planner loop cannot spend without bound.',
          'ROOM-05 (src/metered_router.py) and ROOM-06 (src/observability_gate.py) tag traces with workflow_id and model_name and enforce a hard per-run budget breaker, with cost-per-task recorded in the eval summary.',
          'Room 09 uses jittered backoff, a retry budget, a circuit breaker, and a dead-letter queue so retry storms cannot pin every worker or duplicate writes.'
        ],
        ciEvidence: [
          'tests/test_swarm_caps.py step and token cap cases.',
          'Room 06 eval summary cost-per-task fields and OpenTelemetry or Langfuse span exports.',
          'tests/test_reliability.py Retry-After, open-circuit, and dead-letter cases.'
        ]
      }
    ]
  },
  fedrampCmmcPack: {
    id: 'fedramp',
    framework: 'FedRAMP / CMMC / DoD High-Assurance Evidence Pack',
    items: [
      {
        evidenceId: 'ci-test-logs',
        title: 'Deterministic CI test logs and exit codes',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: SA-11 Developer Testing and Evaluation, CA-2 Control Assessments, SI-2 Flaw Remediation, CM-3 Configuration Change Control.',
          'CMMC Level 2 / Level 3: CA.L2-3.12.1 Security Control Assessment, SI.L2-3.14.1 Flaw Remediation, CM.L2-3.4.3 Configuration Change Control; CMMC Level 3 practice CA.L3-3.12.1e for independent assessment readiness.',
          'FedRAMP High: SA-11(1), CA-2(1) independent assessor-ready test evidence, and CM-3 change records tied to the evaluated commit.'
        ],
        repositoryEvidence: [
          'GitHub Actions eval-verify.yml pytest run with JUnit XML uploaded as eval-results.xml.',
          'scripts/enforce_eval_gate.py exit code, requiring at least 25 tests, 95 percent pass rate, zero skips, and the groups test_schema, test_injection, and test_fail_closed.',
          'Operator portfolio workflow-run URL and commit SHA for the same tree.'
        ],
        provenanceStatus: `Tier 1B (Live): keyless GitHub OIDC + Sigstore Cosign provenance for commit ${CANONICAL_PROVENANCE_SHA}. Tier 2 · Blind-Grader Attested (Live): a separate external attestation from WestRocky/spaceeggz-grader applies only to the earlier commit recorded in its signed verdict; it does not attest this commit. Control Mapping Targets only — not a certification.`,
      },
      {
        evidenceId: 'sha256-anti-tamper',
        title: 'SHA-256 anti-tamper workflow and gate integrity hashes',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: SI-7 Software, Firmware, and Information Integrity, CM-3 Configuration Change Control, CM-14 Signed Components, SA-10 Developer Configuration Management.',
          'CMMC Level 2 / Level 3: SI.L2-3.14.1 Flaw Remediation, CM.L2-3.4.1 Baseline Configurations, SI.L3-3.14.1e integrity verification of critical software.',
          'FedRAMP High: SI-7(1) integrity checks, CM-3 configuration change control, and SA-10 developer configuration management for the evaluated workflow and gate script.'
        ],
        repositoryEvidence: [
          'POST /api/verify-artifact recomputes SHA-256 of the allowlisted workflow file and scripts/enforce_eval_gate.py at the commit SHA.',
          'Receipt payload fields workflow_hash and gate_script_hash, signed with HMAC-SHA-256 only after the canonical allowlist matches.',
          'A hash mismatch, unexpected workflow path, or missing gate script fails closed and mints no receipt.'
        ],
        provenanceStatus: 'Tier 2 · Blind-Grader Attested (Live), alongside Tier 1B keyless GitHub OIDC + Sigstore Cosign provenance on WestRocky/agentbox-capstone-template. The external blind-grader bundle is published by WestRocky/spaceeggz-grader. Control Mapping Targets only — not a certification.'
      },
      {
        evidenceId: 'sandbox-isolation',
        title: 'Container seccomp and network-namespace isolation proofs',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: SC-7 Boundary Protection, SC-39 Process Isolation, CM-7 Least Functionality, AC-6 Least Privilege.',
          'CMMC Level 2 / Level 3: SC.L2-3.13.1 Boundary Protection, AC.L2-3.1.5 Least Privilege, CM.L2-3.4.6 Least Functionality; CMMC Level 3 SC.L3-3.13.4e isolation of high-value assets.',
          'FedRAMP High: SC-7(5) deny by default, SC-39 process isolation, and CM-7 least functionality for tool execution.'
        ],
        repositoryEvidence: [
          'Room 08 src/sandbox_runner.py, tests/test_sandbox_egress.py, and security/THREAT_MODEL.md.',
          'Downloadable tool_sandbox_policy.py allowlists outbound hosts and blocks RFC1918, loopback, and link-local metadata addresses after DNS resolution.',
          'ROOM-08 pre-flight requires ephemeral container or microVM execution, a read-only root filesystem, egress allowlists, metadata IP blocks, and scoped capability tokens.'
        ],
        provenanceStatus: 'Tier 2 · Blind-Grader Attested (Live) via WestRocky/spaceeggz-grader, with Tier 1B keyless GitHub OIDC + Sigstore Cosign provenance. Live Linux kernel seccomp/netns containment proof is ingested via sandbox_kernel_proof.json (7e1411db2232) alongside CI policy tests and threat model. Control Mapping Targets only — not a certification.'
      },
      {
        evidenceId: 'secret-hygiene',
        title: 'Secret-hygiene and zero-leak Gitleaks scans',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: IA-5 Authenticator Management, SC-28 Protection of Information at Rest, SI-12 Information Management and Retention, IA-5(7) no embedded unencrypted static authenticators.',
          'CMMC Level 2 / Level 3: IA.L2-3.5.10 Cryptographically-Protected Passwords, SC.L2-3.13.16 Confidentiality of CUI at Rest, MP.L2-3.8.3 Media Sanitization as applied to credential residue.',
          'FedRAMP High: IA-5 authenticator management and SC-28 protection of information at rest, including prohibition on committed live secrets.'
        ],
        repositoryEvidence: [
          'ROOM-02 tests/test_secret_hygiene.py and the Gitleaks-style pre-commit scan in the ROOM-02 MCP lockfiles & secret-hygiene gate.',
          'Portable skills/*.md files with no personal mailbox addresses, session cookies, or live tokens.',
          '.gitignore entries that block .env files and credential dumps at the pinned commit SHA.'
        ],
        provenanceStatus: 'Tier 2 · Blind-Grader Attested (Live) via WestRocky/spaceeggz-grader, with Tier 1B keyless GitHub OIDC + Sigstore Cosign provenance. Scanner output from the candidate workflow is reviewable evidence, not an independent assessor scan. Control Mapping Targets only — not a certification.'
      },
      {
        evidenceId: 'otel-cost-breaker',
        title: 'OpenTelemetry trace and cost-breaker audit exports',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: AU-2 Event Logging, AU-3 Content of Audit Records, AU-12 Audit Record Generation, SI-4 System Monitoring.',
          'CMMC Level 2 / Level 3: AU.L2-3.3.1 System Auditing, AU.L2-3.3.2 User Accountability, SI.L2-3.14.6 Monitor Communications; CMMC Level 3 AU.L3-3.3.1e continuous monitoring.',
          'FedRAMP High: AU-2, AU-3, AU-12 audit generation and SI-4 system monitoring, including cost and latency telemetry for agent runs.'
        ],
        repositoryEvidence: [
          'ROOM-05 (src/metered_router.py) and ROOM-06 (src/observability_gate.py) OpenTelemetry or Langfuse spans for every LLM call, tool call, latency in milliseconds, and token count.',
          'Cost-per-task attribution tags for workflow_id and model_name, plus a hard per-run budget alert.',
          'Operator portfolio Eval Telemetry Summary for P50/P95 latency and cost per task, linked to eval JSON and JUnit XML when those artifacts exist.'
        ],
        provenanceStatus: 'Tier 2 · Blind-Grader Attested (Live) via WestRocky/spaceeggz-grader, with Tier 1B keyless GitHub OIDC + Sigstore Cosign provenance. Trace and cost exports are tied to the signed receipt and commit SHA. They are not a FedRAMP continuous-monitoring package. Control Mapping Targets only — not a certification.'
      },
      {
        evidenceId: 'red-team-judge',
        title: 'Multi-turn red-team and judge-calibration reports',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: CA-8 Penetration Testing, RA-5 Vulnerability Monitoring and Scanning, SI-3 Malicious Code Protection as applied to adversarial prompt cases.',
          'CMMC Level 2 / Level 3: CA.L2-3.12.1 Security Control Assessment, RA.L2-3.11.2 Vulnerability Scanning, CA.L3-3.12.1e penetration testing.',
          'FedRAMP High: CA-8 penetration testing and RA-5 vulnerability monitoring, with documented adversarial cases and judge criteria.'
        ],
        repositoryEvidence: [
          'Room 01 evals/cases.json multi-case injection, schema, and fail-closed fixtures, including obfuscated payloads.',
          'Room 05 baseline versus hardened scorecard and Room 07 poisoned-retrieval fixtures.',
          'Named CI groups test_injection, test_fail_closed, and test_retrieval_eval, gated by scripts/enforce_eval_gate.py.'
        ],
        provenanceStatus: 'Tier 2 · Blind-Grader Attested (Live) via WestRocky/spaceeggz-grader, with Tier 1B keyless GitHub OIDC + Sigstore Cosign provenance. Reports are deterministic harness cases and scorecards. They are not a live independent red-team engagement or a calibrated external judge. Control Mapping Targets only — not a certification.'
      },
      {
        evidenceId: 'failure-drill-dlq',
        title: '24-hour live failure drill postmortem and dead-letter queue replay logs',
        controlFamilies: [
          'NIST SP 800-53 Rev. 5: IR-4 Incident Handling, IR-5 Incident Monitoring, CP-10 System Recovery and Reconstitution, SI-17 Fail-Safe Procedures.',
          'CMMC Level 2 / Level 3: IR.L2-3.6.1 Incident Handling, IR.L2-3.6.2 Incident Reporting, IR.L2-3.6.3 Incident Response Testing; CMMC Level 3 practice IR.L3-3.6.1e for advanced incident handling.',
          'FedRAMP High: IR-4 incident handling, IR-5 incident monitoring, CP-10 system recovery, and SI-17 fail-safe procedures.'
        ],
        repositoryEvidence: [
          'Room 09 src/reliability.py and tests/test_reliability.py covering duplicate delivery, Retry-After, open circuit, and dead-letter routing.',
          'rooms/room-09.md incident notes and the Capstone incident postmortem on the Operator portfolio.',
          'Dead-letter inspection path that preserves poison messages for replay instead of dropping them or retrying forever.'
        ],
        provenanceStatus: 'Tier 2 · Blind-Grader Attested (Live) via WestRocky/spaceeggz-grader, with Tier 1B keyless GitHub OIDC + Sigstore Cosign provenance. Room 09 CI proves idempotency, breaker, and dead-letter behavior. A 24-hour live failure drill postmortem and DLQ replay log are operator-supplied attachments. Control Mapping Targets only — not a certification.'
      }
    ]
  }
};

window.AgentBox.COMPLIANCE_MAPPINGS.evidenceLinks = Object.freeze({
  repoBase: `https://github.com/WestRocky/agentbox-capstone-template/blob/${CANONICAL_PROVENANCE_SHA}`,
  nist: Object.freeze({
  "ROOM-00": [
    {
      "label": "labs/room-00/policies/agent_boundary.rego",
      "path": "labs/room-00/policies/agent_boundary.rego"
    },
    {
      "label": "tests/test_room00_policy_gate.py",
      "path": "tests/test_room00_policy_gate.py"
    },
    {
      "label": "security/THREAT_MODEL.md",
      "path": "security/THREAT_MODEL.md"
    }
  ],
  "ROOM-01": [
    {
      "label": "src/verifier.py",
      "path": "src/verifier.py"
    },
    {
      "label": "tests/test_eval_harness.py",
      "path": "tests/test_eval_harness.py"
    },
    {
      "label": "tests/test_verifier_attack_classes.py",
      "path": "tests/test_verifier_attack_classes.py"
    },
    {
      "label": "artifacts/rooms/room-01.json",
      "path": "artifacts/rooms/room-01.json"
    }
  ],
  "ROOM-02": [
    {
      "label": "labs/room-02/.gitleaks.toml",
      "path": "labs/room-02/.gitleaks.toml"
    },
    {
      "label": "tests/test_room02_git_hygiene.py",
      "path": "tests/test_room02_git_hygiene.py"
    },
    {
      "label": "labs/room-02/docs/SECRET_ROTATION_RUNBOOK.md",
      "path": "labs/room-02/docs/SECRET_ROTATION_RUNBOOK.md"
    }
  ],
  "ROOM-03": [
    {
      "label": "src/approval_gate.py",
      "path": "src/approval_gate.py"
    },
    {
      "label": "tests/test_fail_closed_approval.py",
      "path": "tests/test_fail_closed_approval.py"
    },
    {
      "label": "artifacts/rooms/room-03.json",
      "path": "artifacts/rooms/room-03.json"
    }
  ],
  "ROOM-04": [
    {
      "label": "architecture/STATE_SCHEMA.md",
      "path": "architecture/STATE_SCHEMA.md"
    },
    {
      "label": "tests/test_fail_closed_gaps.py",
      "path": "tests/test_fail_closed_gaps.py"
    },
    {
      "label": "workflows/langgraph/README.md",
      "path": "workflows/langgraph/README.md"
    }
  ],
  "ROOM-05": [
    {
      "label": "src/metered_router.py",
      "path": "src/metered_router.py"
    },
    {
      "label": "tests/test_metered_router.py",
      "path": "tests/test_metered_router.py"
    },
    {
      "label": "artifacts/eval_telemetry.json",
      "path": "artifacts/eval_telemetry.json"
    }
  ],
  "ROOM-06": [
    {
      "label": "src/observability_gate.py",
      "path": "src/observability_gate.py"
    },
    {
      "label": "tests/test_observability_gate.py",
      "path": "tests/test_observability_gate.py"
    },
    {
      "label": ".github/workflows/room06-gate.yml",
      "path": ".github/workflows/room06-gate.yml"
    },
    {
      "label": "evals/scorecard.md",
      "path": "evals/scorecard.md"
    }
  ],
  "ROOM-07": [
    {
      "label": "security/fixtures/injection_cases.json",
      "path": "security/fixtures/injection_cases.json"
    },
    {
      "label": "evals/datasets/golden_set.json",
      "path": "evals/datasets/golden_set.json"
    },
    {
      "label": "tests/test_verifier_hardening.py",
      "path": "tests/test_verifier_hardening.py"
    }
  ],
  "ROOM-08": [
    {
      "label": "labs/room-08/seccomp-profile.json",
      "path": "labs/room-08/seccomp-profile.json"
    },
    {
      "label": "labs/room-08/src/sandbox_guard.py",
      "path": "labs/room-08/src/sandbox_guard.py"
    },
    {
      "label": "labs/room-08/tests/test_sandbox_escape.py",
      "path": "labs/room-08/tests/test_sandbox_escape.py"
    }
  ],
  "ROOM-09": [
    {
      "label": "src/reliability.py",
      "path": "src/reliability.py"
    },
    {
      "label": "tests/test_reliability.py",
      "path": "tests/test_reliability.py"
    },
    {
      "label": "labs/room-09/tests/test_chaos_recovery.py",
      "path": "labs/room-09/tests/test_chaos_recovery.py"
    }
  ],
  "CAPSTONE": [
    {
      "label": ".github/workflows/eval-verify.yml",
      "path": ".github/workflows/eval-verify.yml"
    },
    {
      "label": "scripts/build_provenance_manifest.py",
      "path": "scripts/build_provenance_manifest.py"
    },
    {
      "label": "artifacts/rooms/capstone.json",
      "path": "artifacts/rooms/capstone.json"
    },
    {
      "label": "docs/ARCHITECTURE.md",
      "path": "docs/ARCHITECTURE.md"
    }
  ]
}),
  owasp: Object.freeze({
  "LLM01": [
    {
      "label": "src/verifier.py",
      "path": "src/verifier.py"
    },
    {
      "label": "tests/test_verifier_attack_classes.py",
      "path": "tests/test_verifier_attack_classes.py"
    },
    {
      "label": "evals/cases.json",
      "path": "evals/cases.json"
    }
  ],
  "LLM02": [
    {
      "label": "labs/room-02/.gitleaks.toml",
      "path": "labs/room-02/.gitleaks.toml"
    },
    {
      "label": "tests/test_room02_git_hygiene.py",
      "path": "tests/test_room02_git_hygiene.py"
    }
  ],
  "LLM03": [
    {
      "label": ".github/workflows/eval-verify.yml",
      "path": ".github/workflows/eval-verify.yml"
    },
    {
      "label": "scripts/build_provenance_manifest.py",
      "path": "scripts/build_provenance_manifest.py"
    },
    {
      "label": "scripts/enforce_eval_gate.py",
      "path": "scripts/enforce_eval_gate.py"
    }
  ],
  "LLM04": [
    {
      "label": "security/fixtures/injection_cases.json",
      "path": "security/fixtures/injection_cases.json"
    },
    {
      "label": "evals/datasets/golden_set.json",
      "path": "evals/datasets/golden_set.json"
    }
  ],
  "LLM05": [
    {
      "label": "tests/test_eval_harness.py",
      "path": "tests/test_eval_harness.py"
    },
    {
      "label": "tests/test_verifier_hardening.py",
      "path": "tests/test_verifier_hardening.py"
    }
  ],
  "LLM06": [
    {
      "label": "src/approval_gate.py",
      "path": "src/approval_gate.py"
    },
    {
      "label": "tests/test_fail_closed_approval.py",
      "path": "tests/test_fail_closed_approval.py"
    },
    {
      "label": "labs/room-08/seccomp-profile.json",
      "path": "labs/room-08/seccomp-profile.json"
    }
  ],
  "LLM07": [
    {
      "label": "security/THREAT_MODEL.md",
      "path": "security/THREAT_MODEL.md"
    },
    {
      "label": "tests/test_verifier_attack_classes.py",
      "path": "tests/test_verifier_attack_classes.py"
    }
  ],
  "LLM08": [
    {
      "label": "security/fixtures/injection_cases.json",
      "path": "security/fixtures/injection_cases.json"
    },
    {
      "label": "tests/test_ws3_gauntlets.py",
      "path": "tests/test_ws3_gauntlets.py"
    }
  ],
  "LLM09": [
    {
      "label": "evals/cases.json",
      "path": "evals/cases.json"
    },
    {
      "label": "labs/redteam/judge_calibration.py",
      "path": "labs/redteam/judge_calibration.py"
    }
  ],
  "LLM10": [
    {
      "label": "src/metered_router.py",
      "path": "src/metered_router.py"
    },
    {
      "label": "src/reliability.py",
      "path": "src/reliability.py"
    },
    {
      "label": "tests/test_reliability.py",
      "path": "tests/test_reliability.py"
    }
  ]
}),
  fedramp: Object.freeze({
  "ci-test-logs": [
    {
      "label": ".github/workflows/eval-verify.yml",
      "path": ".github/workflows/eval-verify.yml"
    },
    {
      "label": "tests/test_eval_harness.py",
      "path": "tests/test_eval_harness.py"
    }
  ],
  "sha256-anti-tamper": [
    {
      "label": "scripts/enforce_eval_gate.py",
      "path": "scripts/enforce_eval_gate.py"
    },
    {
      "label": "scripts/build_provenance_manifest.py",
      "path": "scripts/build_provenance_manifest.py"
    }
  ],
  "sandbox-isolation": [
    {
      "label": "labs/room-08/seccomp-profile.json",
      "path": "labs/room-08/seccomp-profile.json"
    },
    {
      "label": "labs/room-08/src/sandbox_guard.py",
      "path": "labs/room-08/src/sandbox_guard.py"
    },
    {
      "label": "labs/room-08/tests/test_sandbox_escape.py",
      "path": "labs/room-08/tests/test_sandbox_escape.py"
    }
  ],
  "secret-hygiene": [
    {
      "label": "labs/room-02/.gitleaks.toml",
      "path": "labs/room-02/.gitleaks.toml"
    },
    {
      "label": "tests/test_room02_git_hygiene.py",
      "path": "tests/test_room02_git_hygiene.py"
    }
  ],
  "otel-cost-breaker": [
    {
      "label": "src/metered_router.py",
      "path": "src/metered_router.py"
    },
    {
      "label": "src/observability_gate.py",
      "path": "src/observability_gate.py"
    },
    {
      "label": "tests/test_observability_gate.py",
      "path": "tests/test_observability_gate.py"
    }
  ],
  "redteam-judge": [
    {
      "label": "labs/redteam/multi_turn_redteam.py",
      "path": "labs/redteam/multi_turn_redteam.py"
    },
    {
      "label": "labs/redteam/judge_calibration.py",
      "path": "labs/redteam/judge_calibration.py"
    },
    {
      "label": "labs/redteam/tests/test_redteam_and_judge.py",
      "path": "labs/redteam/tests/test_redteam_and_judge.py"
    }
  ],
  "failure-drill-dlq": [
    {
      "label": "src/reliability.py",
      "path": "src/reliability.py"
    },
    {
      "label": "tests/test_reliability.py",
      "path": "tests/test_reliability.py"
    },
    {
      "label": "labs/room-09/src/dlq_replay.py",
      "path": "labs/room-09/src/dlq_replay.py"
    },
    {
      "label": "docs/LIVE_FAILURE_DRILL_SPEC.md",
      "path": "docs/LIVE_FAILURE_DRILL_SPEC.md"
    }
  ]
})
});

(function hydrateComplianceTitles() {
  const mappings = window.AgentBox.COMPLIANCE_MAPPINGS;
  const project = window.AgentBox.roomProject;
  if (!mappings || typeof project !== 'function') return;
  ['nistAiRmf'].forEach((key) => {
    const block = mappings[key];
    const modules = block && Array.isArray(block.modules) ? block.modules : [];
    modules.forEach((mod) => {
      if (!mod || !mod.moduleId || mod.moduleId === 'capstone') return;
      const row = project(mod.moduleId, 'learning-path');
      if (row && row.title) mod.moduleTitle = row.title;
    });
  });
})();
