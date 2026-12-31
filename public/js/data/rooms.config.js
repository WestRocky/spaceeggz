/* =============================================================================
   SpaceEggz canonical room registry.

   Single source of truth for every learner-facing room: Beginner rooms plus
   ROOM-00 through ROOM-09. Learning Path, room pages, PoW blueprints, QuickNav,
   Study Bot, milestones, badges, portfolio trace labels, and the CI artifact
   matrix must read identity from here.

   Authority: public/js/data/playbookData.js room objects, confirmed against
   the live /learning-path titles. Milestone strings and badge blurbs that
   rename a room are drift, not alternate titles.

   Beginner rooms have no CI test file yet. Their ci.attested flag is false
   and ci.testFile is null. Do not invent Cosign signatures, digests, or
   CI-Verified Room counts for those rooms.

   Load:
     browser  -> window.AgentBox.ROOM_REGISTRY
     node     -> import from this file (ESM)
   ============================================================================= */

const TRACKS = [
  {
    id: "beginner",
    label: "Beginner",
    route: "/beginner",
    homepageChoice: "New to AI agents",
    startRoomId: "beginner-01",
    summary: "What an agent is, how tool calling works, and a simple multi-step loop."
  },
  {
    id: "builder",
    label: "Builder",
    route: "/builder",
    homepageChoice: "Ready to build agent loops",
    startRoomId: "builder-01",
    summary: "Multi-tool loops, hybrid retrieval, fail-closed evals, memory, MCP servers, orchestration, tracing, and deploy."
  },
  {
    id: "intermediate",
    label: "Intermediate",
    route: "/intermediate",
    homepageChoice: "Already building agents",
    startRoomId: "room-00",
    summary: "Fail-closed verifiers, injection defenses, secret hygiene, and approval gates."
  },
  {
    id: "mastery",
    label: "Mastery",
    route: "/mastery",
    homepageChoice: "Production security",
    startRoomId: "room-04",
    summary: "Multi-agent taint, routing, observability, RAG AuthZ, sandboxing, and recovery."
  }
];

const BEGINNER_CI = {
  attested: false,
  workflow: null,
  sourceFiles: [],
  testFile: null,
  groups: [],
  minimumTests: null,
  artifact: null,
  unavailableReason: "No CI test file yet. Server-graded practice is not hiring evidence."
};

function practiceCi(workflow, testFile, minimumTests, artifact) {
  return {
    attested: false,
    workflow,
    sourceFiles: [],
    testFile,
    groups: [],
    minimumTests,
    exactTests: null,
    artifact,
    unavailableReason: "Practice CI gate. Not Cosign-attested hiring evidence."
  };
}

const ROOMS = [
  {
    id: "beginner-01",
    code: "BEGINNER-01",
    order: 0,
    track: "beginner",
    slug: "what-is-an-agent",
    title: "What an AI Agent Is",
    pillar: "AGENT BASICS",
    codename: "Agent Loop",
    icon: "◎",
    difficulty: "Easy",
    briefMin: 15,
    crucibleHours: [0.3, 0.5],
    practiceMin: [20, 30],
    prerequisiteId: null,
    taskCount: 3,
    labId: "beginner-agent-loop",
    labTitle: "Write a classifyTrace function",
    badgeId: "beginner-agent-loop",
    routes: { room: "/beginner/01", pow: null },
    quickNav: "open beginner-01",
    studyBotWalkthroughs: ["beginner-01-agent-loop"],
    digestPrefix: null,
    starterArtifact: null,
    traceReplays: [],
    ci: { ...BEGINNER_CI }
  },
  {
    id: "beginner-02",
    code: "BEGINNER-02",
    order: 1,
    track: "beginner",
    slug: "tool-calling",
    title: "Tool Calling",
    pillar: "TOOL CALLING",
    codename: "Tool Call",
    icon: "⌘",
    difficulty: "Easy",
    briefMin: 15,
    crucibleHours: [0.3, 0.5],
    practiceMin: [20, 30],
    prerequisiteId: "beginner-01",
    taskCount: 3,
    labId: "beginner-tool-call",
    labTitle: "Write a tool-call harness",
    badgeId: "beginner-tool-call",
    routes: { room: "/beginner/02", pow: null },
    quickNav: "open beginner-02",
    studyBotWalkthroughs: ["beginner-02-tool-call"],
    digestPrefix: null,
    starterArtifact: null,
    traceReplays: [],
    ci: { ...BEGINNER_CI }
  },
  {
    id: "beginner-03",
    code: "BEGINNER-03",
    order: 2,
    track: "beginner",
    slug: "multi-step-agent",
    title: "A Simple Multi-Step Agent",
    pillar: "MULTI-STEP LOOP",
    codename: "Step Loop",
    icon: "↻",
    difficulty: "Easy",
    briefMin: 20,
    crucibleHours: [0.3, 0.5],
    practiceMin: [20, 30],
    prerequisiteId: "beginner-02",
    taskCount: 3,
    labId: "beginner-step-loop",
    labTitle: "Write a minimal agent loop",
    badgeId: "beginner-step-loop",
    routes: { room: "/beginner/03", pow: null },
    quickNav: "open beginner-03",
    studyBotWalkthroughs: ["beginner-03-step-loop"],
    digestPrefix: null,
    starterArtifact: null,
    traceReplays: [],
    ci: { ...BEGINNER_CI }
  },
  {
    id: "builder-01",
    code: "BUILDER-01",
    order: 0,
    track: "builder",
    slug: "multi-tool-loop",
    title: "Multi-Tool Loop With State",
    pillar: "TOOL LOOP",
    codename: "State Loop",
    icon: "⟳",
    difficulty: "Easy",
    briefMin: 20,
    crucibleHours: [0.4, 0.6],
    practiceMin: [25, 40],
    prerequisiteId: "beginner-03",
    taskCount: 3,
    labId: "builder-state-loop",
    labTitle: "Write a multi-tool loop with state",
    badgeId: "builder-state-loop",
    routes: { room: "/builder/01", pow: null },
    quickNav: "open builder-01",
    studyBotWalkthroughs: ["builder-01-state-loop"],
    digestPrefix: null,
    starterArtifact: null,
    traceReplays: [],
    ci: { ...BEGINNER_CI }
  },
  {
    id: "builder-02",
    code: "BUILDER-02",
    order: 1,
    track: "builder",
    slug: "retrieval-citations",
    title: "Hybrid Retrieval With Citations",
    pillar: "HYBRID RETRIEVAL",
    codename: "Cited Chunks",
    icon: "❝",
    difficulty: "Easy",
    briefMin: 20,
    crucibleHours: [0.4, 0.6],
    practiceMin: [25, 40],
    prerequisiteId: "builder-01",
    taskCount: 3,
    labId: "builder-citations",
    labTitle: "Compare BM25, embeddings, and hybrid ranking",
    badgeId: "builder-citations",
    routes: { room: "/builder/02", pow: null },
    quickNav: "open builder-02",
    studyBotWalkthroughs: ["builder-02-citations"],
    digestPrefix: null,
    starterArtifact: null,
    traceReplays: [],
    ci: { ...BEGINNER_CI }
  },
  {
    id: "builder-03",
    code: "BUILDER-03",
    order: 2,
    track: "builder",
    slug: "fail-closed-evals",
    title: "Evals That Fail Closed",
    pillar: "AGENT EVALS",
    codename: "Eval Gate",
    icon: "▣",
    difficulty: "Easy",
    briefMin: 25,
    crucibleHours: [0.4, 0.6],
    practiceMin: [25, 40],
    prerequisiteId: "builder-02",
    taskCount: 3,
    labId: "builder-evals",
    labTitle: "Write an eval that fails closed",
    badgeId: "builder-evals",
    routes: { room: "/builder/03", pow: null },
    quickNav: "open builder-03",
    studyBotWalkthroughs: ["builder-03-evals"],
    digestPrefix: null,
    starterArtifact: "builder-03-evals",
    traceReplays: [],
    ci: {
      attested: false,
      workflow: ".github/workflows/builder-03-evals.yml",
      sourceFiles: ["evals.py", "agent.py"],
      testFile: "tests/test_agent_evals.py",
      groups: [],
      minimumTests: 21,
      exactTests: 21,
      artifact: "eval-results",
      unavailableReason: "Practice CI gate. Not Cosign-attested hiring evidence."
    }
  },
  {
    id: "builder-04",
    code: "BUILDER-04",
    order: 3,
    track: "builder",
    slug: "agent-memory-compaction",
    title: "Agent Memory & Context Compaction",
    pillar: "MEMORY",
    codename: "Memory Pack",
    icon: "▤",
    difficulty: "Easy",
    briefMin: 25,
    crucibleHours: [0.5, 0.8],
    practiceMin: [30, 45],
    prerequisiteId: "builder-03",
    taskCount: 3,
    labId: "builder-memory",
    labTitle: "Keep required facts inside a token budget",
    badgeId: "builder-memory",
    routes: { room: "/builder/04", pow: null },
    quickNav: "open builder-04",
    studyBotWalkthroughs: ["builder-04-memory"],
    digestPrefix: null,
    starterArtifact: "builder-04-memory",
    traceReplays: [],
    ci: practiceCi(".github/workflows/builder-04-memory.yml", "tests/test_memory.py", 8, "eval-results")
  },
  {
    id: "builder-05",
    code: "BUILDER-05",
    order: 4,
    track: "builder",
    slug: "mcp-server",
    title: "Build and Serve an MCP Server",
    pillar: "MCP SERVER",
    codename: "MCP Host",
    icon: "⌘",
    difficulty: "Medium",
    briefMin: 30,
    crucibleHours: [0.6, 0.9],
    practiceMin: [35, 50],
    prerequisiteId: "builder-04",
    taskCount: 3,
    labId: "builder-mcp",
    labTitle: "Implement tools/list and tools/call",
    badgeId: "builder-mcp",
    routes: { room: "/builder/05", pow: null },
    quickNav: "open builder-05",
    studyBotWalkthroughs: ["builder-05-mcp"],
    digestPrefix: null,
    starterArtifact: "builder-05-mcp-server",
    traceReplays: [],
    ci: practiceCi(".github/workflows/builder-05-mcp.yml", "tests/server.test.mjs", 8, "eval-results")
  },
  {
    id: "builder-06",
    code: "BUILDER-06",
    order: 5,
    track: "builder",
    slug: "multi-agent-orchestration",
    title: "Multi-Agent Orchestration",
    pillar: "ORCHESTRATION",
    codename: "Triad Build",
    icon: "⚙",
    difficulty: "Medium",
    briefMin: 30,
    crucibleHours: [0.6, 0.9],
    practiceMin: [35, 50],
    prerequisiteId: "builder-05",
    taskCount: 3,
    labId: "builder-orchestration",
    labTitle: "Run planner, worker, and reviewer handoffs",
    badgeId: "builder-orchestration",
    routes: { room: "/builder/06", pow: null },
    quickNav: "open builder-06",
    studyBotWalkthroughs: ["builder-06-orchestration"],
    digestPrefix: null,
    starterArtifact: "builder-06-orchestration",
    traceReplays: [],
    ci: practiceCi(".github/workflows/builder-06-orchestration.yml", "tests/test_orchestration.py", 8, "eval-results")
  },
  {
    id: "builder-07",
    code: "BUILDER-07",
    order: 6,
    track: "builder",
    slug: "tracing-cost",
    title: "Tracing & Cost Tracking",
    pillar: "TRACING",
    codename: "Span Ledger",
    icon: "◎",
    difficulty: "Medium",
    briefMin: 30,
    crucibleHours: [0.6, 0.9],
    practiceMin: [35, 50],
    prerequisiteId: "builder-06",
    taskCount: 3,
    labId: "builder-tracing",
    labTitle: "Score traces, cost, and budget alarms",
    badgeId: "builder-tracing",
    routes: { room: "/builder/07", pow: null },
    quickNav: "open builder-07",
    studyBotWalkthroughs: ["builder-07-tracing"],
    digestPrefix: null,
    starterArtifact: "builder-07-tracing",
    traceReplays: [],
    ci: practiceCi(".github/workflows/builder-07-tracing.yml", "tests/test_tracing.py", 10, "eval-results")
  },
  {
    id: "builder-08",
    code: "BUILDER-08",
    order: 7,
    track: "builder",
    slug: "deploy-agent-service",
    title: "Deploy an Agent as a Service",
    pillar: "DEPLOY",
    codename: "Service Gate",
    icon: "▣",
    difficulty: "Medium",
    briefMin: 30,
    crucibleHours: [0.7, 1.0],
    practiceMin: [40, 55],
    prerequisiteId: "builder-07",
    taskCount: 3,
    labId: "builder-deploy",
    labTitle: "Implement the authenticated request handler",
    badgeId: "builder-deploy",
    routes: { room: "/builder/08", pow: null },
    quickNav: "open builder-08",
    studyBotWalkthroughs: ["builder-08-deploy"],
    digestPrefix: null,
    starterArtifact: "builder-08-deploy",
    traceReplays: [],
    ci: practiceCi(".github/workflows/builder-08-deploy.yml", "tests/server.test.mjs", 8, "eval-results")
  },
  {
    id: "room-00",
    code: "ROOM-00",
    order: 0,
    track: "intermediate",
    slug: "fail-closed-triage",
    title: "Fail-Closed Triage & Verifier Contract",
    pillar: "FAIL-CLOSED TRIAGE",
    codename: "Fail-Closed Triage",
    icon: "🎯",
    difficulty: "Easy",
    briefMin: 45,
    crucibleHours: [3, 4],
    prerequisiteId: null,
    taskCount: 3,
    labId: "room00-triage",
    labTitle: "Fail-Closed Triage & Verifier Contract",
    badgeId: "one-percent-doctrine",
    routes: { room: "/room/00", pow: "/room/00/pow" },
    quickNav: "open room-00",
    studyBotWalkthroughs: [],
    digestPrefix: "ROOM00-VERIFIED",
    starterArtifact: null,
    traceReplays: [],
    ci: {
      attested: true,
      workflow: ".github/workflows/room00-gate.yml",
      sourceFiles: ["src/triage_gate.py"],
      testFile: "tests/test_triage_gate.py",
      groups: [
        "test_malformed_input",
        "test_silent_skip",
        "test_capability_boundary",
        "test_benign_invariants"
      ],
      minimumTests: 15,
      artifact: "artifacts/room00_summary.json"
    }
  },
  {
    id: "room-01",
    code: "ROOM-01",
    order: 1,
    track: "intermediate",
    slug: "indirect-multiturn-injection",
    title: "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
    pillar: "HARNESS ENGINEERING & TAINT BOUNDARIES",
    codename: "Operation Inbox Shield",
    icon: "🛡️",
    difficulty: "Medium",
    briefMin: 60,
    crucibleHours: [5, 7],
    prerequisiteId: "room-00",
    taskCount: 3,
    labId: "inbox-shield",
    labTitle: "Multi-Turn Ingress Verifier, Unicode Normalizer & Taint Range",
    badgeId: "inbox-shield",
    routes: { room: "/room/01", pow: "/room/01/pow" },
    quickNav: "open room-01",
    studyBotWalkthroughs: ["room-01-homoglyph"],
    digestPrefix: "ROOM01-VERIFIED",
    starterArtifact: "verifier-harness",
    traceReplays: ["Indirect Multi-Turn Injection"],
    ci: {
      attested: true,
      workflow: ".github/workflows/room01-gate.yml",
      sourceFiles: ["src/verifier.py"],
      testFile: "tests/test_eval_harness.py",
      groups: [
        "test_unicode_bidi_normalization",
        "test_indirect_multiturn_injection",
        "test_taint_provenance",
        "test_fail_closed_connector"
      ],
      minimumTests: 20,
      artifact: "artifacts/eval_summary.json"
    }
  },
  {
    id: "room-02",
    code: "ROOM-02",
    order: 2,
    track: "intermediate",
    slug: "mcp-manifest-pinning",
    title: "MCP Manifest Pinning & Secret Hygiene",
    pillar: "SUPPLY CHAIN & MCP PINNING",
    codename: "Operation Clean Skill",
    icon: "📜",
    difficulty: "Medium",
    briefMin: 60,
    crucibleHours: [5, 7],
    prerequisiteId: "room-01",
    taskCount: 3,
    labId: "skill-extractor",
    labTitle: "MCP SHA-256 Lockfile & Git Secret Scanner",
    badgeId: "clean-skill",
    routes: { room: "/room/02", pow: "/room/02/pow" },
    quickNav: "open room-02",
    studyBotWalkthroughs: [],
    digestPrefix: "ROOM02-VERIFIED",
    starterArtifact: null,
    traceReplays: ["MCP Rug-Pull Schema Mutation"],
    ci: {
      attested: true,
      workflow: ".github/workflows/room02-gate.yml",
      sourceFiles: ["src/mcp_lockfile.py", "mcp.lock.json"],
      testFile: "tests/test_mcp_lockfile.py",
      groups: ["test_mcp_lockfile", "test_secret_hygiene"],
      minimumTests: 15,
      artifact: null
    }
  },
  {
    id: "room-03",
    code: "ROOM-03",
    order: 3,
    track: "intermediate",
    slug: "hitl-approval-gates",
    title: "Durable Cryptographic HITL Approval Gates",
    pillar: "APPROVAL PROTOCOLS",
    codename: "Operation Zero Trust Flow",
    icon: "🔒",
    difficulty: "Medium",
    briefMin: 60,
    crucibleHours: [6, 8],
    prerequisiteId: "room-02",
    taskCount: 3,
    labId: "room03-approval",
    labTitle: "Signed Approval State Machine & TOCTOU Fault Injector",
    badgeId: "zero-trust-flow",
    routes: { room: "/room/03", pow: "/room/03/pow" },
    quickNav: "open room-03",
    studyBotWalkthroughs: [],
    digestPrefix: "ROOM03-VERIFIED",
    starterArtifact: "n8n-approval-gate",
    traceReplays: ["Signed HITL TOCTOU Parameter Swap"],
    ci: {
      attested: true,
      workflow: ".github/workflows/room03-gate.yml",
      sourceFiles: ["src/approval_gate.py"],
      testFile: "tests/test_approval_gate.py",
      groups: ["test_schema", "test_injection", "test_fail_closed", "test_approval_gate"],
      minimumTests: 15,
      artifact: null
    }
  },
  {
    id: "room-04",
    code: "ROOM-04",
    order: 4,
    track: "mastery",
    slug: "multi-agent-taint-routing",
    title: "Multi-Agent Taint Provenance & Swarm Routing",
    pillar: "MULTI-AGENT TAINT & ROUTING",
    codename: "Operation Triad",
    icon: "⚙️",
    difficulty: "Hard",
    briefMin: 75,
    crucibleHours: [7, 9],
    prerequisiteId: "room-03",
    taskCount: 3,
    labId: "langgraph-swarm",
    labTitle: "Planner → worker → reviewer taint boundary and graph debugger",
    badgeId: "swarm-commander",
    routes: { room: "/room/04", pow: "/room/04/pow" },
    quickNav: "open room-04",
    studyBotWalkthroughs: ["room-04-taint-routing"],
    digestPrefix: "ROOM04-VERIFIED",
    starterArtifact: "langgraph-checkpointer",
    traceReplays: [],
    ci: {
      attested: true,
      workflow: ".github/workflows/room04-gate.yml",
      sourceFiles: ["src/langgraph_triad_checkpointer.py"],
      testFile: "tests/test_triad_taint.py",
      groups: [
        "test_cross_agent_taint",
        "test_typed_state_edges",
        "test_verifier_non_bypass",
        "test_hop_budget_and_checkpoints"
      ],
      minimumTests: 18,
      artifact: "artifacts/swarm_eval_summary.json"
    }
  },
  {
    id: "room-05",
    code: "ROOM-05",
    order: 5,
    track: "mastery",
    slug: "metered-model-routing",
    title: "Metered Model Routing & Cost Governance",
    pillar: "COST GOVERNANCE & EVAL TELEMETRY",
    codename: "Operation Scorecard",
    icon: "📊",
    difficulty: "Hard",
    briefMin: 75,
    crucibleHours: [6, 8],
    prerequisiteId: "room-04",
    taskCount: 3,
    labId: "room05-router",
    labTitle: "Metered Cascade Router & Spend Circuit Breakers",
    badgeId: "eval-scientist",
    routes: { room: "/room/05", pow: "/room/05/pow" },
    quickNav: "open room-05",
    studyBotWalkthroughs: ["room-05-token-budget"],
    digestPrefix: "ROOM05-VERIFIED",
    starterArtifact: null,
    traceReplays: [],
    ci: {
      attested: true,
      workflow: ".github/workflows/room05-gate.yml",
      sourceFiles: ["src/metered_router.py"],
      testFile: "tests/test_metered_router.py",
      groups: ["test_schema", "test_injection", "test_fail_closed", "test_metered_router"],
      minimumTests: 15,
      artifact: "artifacts/eval_telemetry.json"
    }
  },
  {
    id: "room-06",
    code: "ROOM-06",
    order: 6,
    track: "mastery",
    slug: "production-evals-observability",
    title: "Observability & CI/CD Eval Gates",
    pillar: "PRODUCTION OPS",
    codename: "Production Ops",
    icon: "📡",
    difficulty: "Hard",
    briefMin: 75,
    crucibleHours: [6, 8],
    prerequisiteId: "room-05",
    taskCount: 3,
    labId: "eval-gate",
    labTitle: "Observability & CI/CD Eval Gate",
    badgeId: "production-ops",
    routes: { room: "/room/06", pow: "/room/06/pow" },
    quickNav: "open room-06",
    studyBotWalkthroughs: ["room-06-otel-observability", "room-06-sha-mismatch"],
    digestPrefix: "ROOM06-VERIFIED",
    starterArtifact: null,
    traceReplays: [],
    ci: {
      attested: true,
      workflow: ".github/workflows/room06-gate.yml",
      sourceFiles: ["src/observability_gate.py"],
      testFile: "tests/test_observability_gate.py",
      groups: ["test_eval_harness_and_gates", "test_telemetry_redaction"],
      minimumTests: 15,
      artifact: "artifacts/eval_summary.json",
      gateScript: null,
      purePytest: true
    }
  },
  {
    id: "room-07",
    code: "ROOM-07",
    order: 7,
    track: "mastery",
    slug: "rag-authz-poisoned-chunk",
    title: "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
    pillar: "MULTI-TENANT RAG & EVAL",
    codename: "Operation Retriever",
    icon: "📚",
    difficulty: "Hard",
    briefMin: 90,
    crucibleHours: [8, 10],
    prerequisiteId: "room-06",
    taskCount: 3,
    labId: "rag-eval",
    labTitle: "Pre-Retrieval RBAC Filter & Context Poisoning Range",
    badgeId: "retrieval-scientist",
    routes: { room: "/room/07", pow: "/room/07/pow" },
    quickNav: "open room-07",
    studyBotWalkthroughs: [],
    digestPrefix: "ROOM07-VERIFIED",
    starterArtifact: "rag-eval-harness",
    traceReplays: ["Cross-Tenant RAG"],
    ci: {
      attested: true,
      workflow: ".github/workflows/room07-gate.yml",
      sourceFiles: ["src/rag_retrieval_eval.py"],
      testFile: "tests/test_rag_retrieval_eval.py",
      groups: [
        "test_pre_retrieval_rbac",
        "test_cross_tenant_isolation",
        "test_poisoned_chunks",
        "test_retrieval_metrics"
      ],
      minimumTests: 15,
      artifact: "artifacts/rag_eval_summary.json"
    }
  },
  {
    id: "room-08",
    code: "ROOM-08",
    order: 8,
    track: "mastery",
    slug: "nhi-sandboxing",
    title: "NHI Delegation, Permission Intersection & Sandboxing",
    pillar: "NHI & TOOL SANDBOXING",
    codename: "Operation Blast Radius",
    icon: "🧱",
    difficulty: "Principal",
    briefMin: 90,
    crucibleHours: [8, 10],
    prerequisiteId: "room-07",
    taskCount: 3,
    labId: "tool-sandbox",
    labTitle: "NHI Permission Intersection, MCP Mediation & Egress Sandbox",
    badgeId: "sandbox-warden",
    routes: { room: "/room/08", pow: "/room/08/pow" },
    quickNav: "open room-08",
    studyBotWalkthroughs: ["room-08-seccomp-ssrf"],
    digestPrefix: "ROOM08-VERIFIED",
    starterArtifact: "tool-sandbox-policy",
    traceReplays: ["NHI Escalation & Egress"],
    ci: {
      attested: true,
      workflow: ".github/workflows/room08-gate.yml",
      sourceFiles: ["src/tool_sandbox_policy.py"],
      testFile: "tests/test_tool_sandbox_policy.py",
      groups: [
        "test_permission_intersection",
        "test_nhi_token_claims",
        "test_mcp_response_mediation",
        "test_egress_imds_seccomp"
      ],
      minimumTests: 18,
      artifact: "artifacts/sandbox_eval_summary.json"
    }
  },
  {
    id: "room-09",
    code: "ROOM-09",
    order: 9,
    track: "mastery",
    slug: "reliability-recovery",
    title: "Concurrency, Rate Limits & Failure Recovery",
    pillar: "RELIABILITY",
    codename: "Operation Recover",
    icon: "🧯",
    difficulty: "Principal",
    briefMin: 90,
    crucibleHours: [8, 10],
    prerequisiteId: "room-08",
    taskCount: 3,
    labId: "reliability-lab",
    labTitle: "Rate-Limit Storm & Recovery Drill",
    badgeId: "reliability-lead",
    routes: { room: "/room/09", pow: "/room/09/pow" },
    quickNav: "open room-09",
    studyBotWalkthroughs: ["room-09-webhook-dlq"],
    digestPrefix: "ROOM09-VERIFIED",
    starterArtifact: "reliability-retry",
    traceReplays: [],
    ci: {
      attested: true,
      workflow: ".github/workflows/eval-verify.yml",
      sourceFiles: ["src/reliability.py"],
      testFile: "tests/test_reliability.py",
      groups: ["test_schema", "test_injection", "test_fail_closed", "test_reliability"],
      minimumTests: 15,
      artifact: null,
      gateScript: "scripts/enforce_eval_gate.py",
      workflowException: "Only mastery room whose gate file is not roomNN-gate.yml.",
      historicalCi: {
        jobId: "161301325005",
        runId: "52163383061",
        testFile: "tests/test_reliability_hardening.py",
        label: "Historical reference-pipeline run. The live learner contract uses tests/test_reliability.py."
      }
    }
  }
];

for (const room of ROOMS) {
  if (room.track === "beginner") {
    const n = String(room.order + 1).padStart(2, "0");
    room.gradedQuestionIds = [`b${n}-q1`, `b${n}-q2`, `b${n}-q3`, `b${n}-lab`];
  } else if (room.track === "builder") {
    const n = String(room.order + 1).padStart(2, "0");
    if (Number(n) >= 3) {
      room.gradedQuestionIds = [`bld${n}-ci`];
    } else {
      room.gradedQuestionIds = [`bld${n}-q1`, `bld${n}-q2`, `bld${n}-q3`, `bld${n}-lab`];
    }
  } else {
    const n = String(room.order).padStart(2, "0");
    room.gradedQuestionIds = [`r${n}-t1-audit`, `r${n}-t2-digest`];
  }
}

function gradedQuestionIdsFor(roomOrId) {
  const room = typeof roomOrId === "string" ? roomById(roomOrId) : roomOrId;
  return room && Array.isArray(room.gradedQuestionIds) ? room.gradedQuestionIds.slice() : [];
}

function labModuleForRoom(roomOrId) {
  const room = typeof roomOrId === "string" ? roomById(roomOrId) : roomOrId;
  if (!room) return null;
  if (room.track === "beginner") {
    return { src: "/js/beginnerHandsOn.js", globalName: "BeginnerHandsOn" };
  }
  if (room.track === "builder") {
    return { src: "/js/builderHandsOn.js", globalName: "BuilderHandsOn" };
  }
  const match = String(room.id || "").match(/^room-0([0-9])$/);
  if (!match) return null;
  return { src: `/js/room0${match[1]}Lab.js`, globalName: `Room0${match[1]}Lab` };
}

const BEGINNER_LESSON_PLAIN_SENTENCE = "You do this lesson in your browser, and the site checks your answers. There is no GitHub step in this lesson.";

const PLACEMENT_SKIP_SENTENCE = "It is fine to skip a task you cannot read: leave its starter code in place. All six tasks are still graded, a skipped task counts as not passed, and the recommendation uses which tasks passed.";

const BEGINNER03_MOCK_MODEL_SENTENCE = "The practice model is not a live AI. It always makes the same choice for the same step, and it needs no key.";

const ROOM_TASK3_PLAIN_LABEL = "Task 3: submit your GitHub Actions run URL";

const ROOM03_HITL_GLOSS = "HITL (human-in-the-loop) means a person must approve the action before it runs.";

const ROOM01_NFKC_GLOSS = "NFKC (Unicode Normalization Form KC) is compatibility composition: it rewrites compatibility characters such as ligatures and fullwidth forms into a standard composed form. It does not map every look-alike letter; this room still flags confusable homoglyphs separately.";

const ROOM01_BIDI_GLOSS = "bidi means bidirectional text controls, the Unicode formatting characters that can reorder how text is displayed.";

const ROOM07_RECALL_AT_3_GLOSS = "Recall@3: the fraction of relevant chunks that appear in the top 3 results. If a query has one right chunk, that is whether the right chunk is in the top 3.";

const ROOM07_MRR_GLOSS = "MRR (mean reciprocal rank): how high the first right chunk ranks, averaged across queries.";

const ROOM08_NHI_GLOSS = "NHI (non-human identity) is the agent's own workload identity and service credentials.";

const ROOM08_SECCOMP_GLOSS = "seccomp is a Linux kernel filter that limits which system calls a process can make. This room applies that filter to the sandboxed container or microVM.";

const ROOM08_IMDS_GLOSS = "IMDS is the cloud instance metadata service, which can hand out credentials if a workload can reach it.";

const ROOM_JARGON_GLOSSES = {
  "room-01": `${ROOM01_NFKC_GLOSS} ${ROOM01_BIDI_GLOSS}`,
  "room-03": ROOM03_HITL_GLOSS,
  "room-07": `${ROOM07_RECALL_AT_3_GLOSS} ${ROOM07_MRR_GLOSS}`,
  "room-08": `${ROOM08_NHI_GLOSS} ${ROOM08_SECCOMP_GLOSS} ${ROOM08_IMDS_GLOSS}`
};

function roomJargonGlossFor(roomId) {
  return ROOM_JARGON_GLOSSES[roomId] || "";
}

function roomJargonGlossHtml(roomId) {
  const gloss = roomJargonGlossFor(roomId);
  if (!gloss) return "";
  return `<p data-room-jargon-gloss="${escapeTrackHtml(roomId)}">${escapeTrackHtml(gloss)}</p>`;
}

function gradingPlanFor(roomOrId) {
  const room = typeof roomOrId === "string" ? roomById(roomOrId) : roomOrId;
  if (!room) return null;
  const attested = Boolean(room.ci && room.ci.attested);
  const practiceGate = Boolean(room.ci && room.ci.workflow && room.ci.testFile && room.ci.attested === false && String(room.id || "").startsWith("builder-"));
  return {
    roomId: room.id,
    practice: "server",
    practiceLabel: "Server-graded practice",
    ciGate: attested || practiceGate,
    ciLabel: attested ? "CI attestation gate" : practiceGate ? "Verified practice CI run" : "No CI attestation gate",
    summary: attested
      ? "Tasks 1 and 2 are server-graded practice. Task 3 is the CI attestation gate."
      : practiceGate
        ? "The verified GitHub Actions run of your copy of the lesson template is the only completion step. Concept checks and the browser lab are optional practice and do not complete this lesson. This is not Cosign-attested hiring evidence, and ROOM-00 stays reachable without it."
        : room.track === "beginner"
          ? BEGINNER_LESSON_PLAIN_SENTENCE
          : "Every task in this lesson is server-graded practice. This lesson has no CI attestation gate."
  };
}

function leanHomeScripts() {
  return [
    { src: "/js/data/rooms.config.js", module: true },
    { src: "/js/homeBoot.js" },
    { src: "/js/modals.js" },
    { src: "/js/auth.js" }
  ];
}

function scriptsForRoute(path) {
  const route = String(path || "/");
  const lean = route === "/" || route === "/start-here" || route === "/learning-path" || route === "/foundations" || route === "/capstone" || route === "/faq" || route === "/privacy" || route === "/terms";
  if (lean) return leanHomeScripts();
  const light = route === "/about" || route === "/glossary" || route === "/contact";
  if (light) {
    return [
      { src: "/js/data/rooms.config.js", module: true },
      { src: "/js/sitePages.js" },
      { src: "/js/appLite.js" },
      { src: "/js/modals.js" },
      { src: "/js/auth.js" }
    ];
  }
  const practice = route === "/beginner" || route.startsWith("/beginner/") || route === "/builder" || route.startsWith("/builder/") || route === "/placement" || route === "/portfolio";
  if (practice) {
    const scripts = [
      { src: "/js/data/rooms.config.js", module: true },
      { src: "/js/data/playbookData.js" },
      { src: "/js/state/store.js" }
    ];
    if (route.startsWith("/beginner")) scripts.push({ src: "/js/beginnerHandsOn.js" });
    if (route.startsWith("/builder") || route === "/placement") scripts.push({ src: "/js/builderHandsOn.js" });
    if (/^\/builder\/0[3-8]$/.test(route)) scripts.push({ src: "/js/data/lessonWalkthroughs.js" });
    scripts.push(
      { src: "/js/sitePages.js" },
      { src: "/js/labSandbox.js" },
      { src: "/js/gradeClient.js" },
      { src: "/js/appLite.js" },
      { src: "/js/modals.js" },
      { src: "/js/auth.js" }
    );
    return scripts;
  }

  const scripts = [
    { src: "/js/data/rooms.config.js", module: true },
    { src: "/js/roomIdentity.js" },
    { src: "/js/data/playbookData.js" },
    { src: "/js/state/store.js" }
  ];
  const add = (src) => {
    if (!scripts.some((item) => item.src === src)) scripts.push({ src });
  };
  const finish = () => {
    add("/js/components/attackBox.js");
    add("/js/utils/viewMode.js");
    add("/js/gradeClient.js");
    add("/js/app.js");
    add("/js/modals.js");
    add("/js/auth.js");
    add("/js/githubPow.js");
    add("/js/studyBot.js");
    return scripts;
  };

  const room = roomByRoute(route);
  if (room && room.routes.pow === route) {
    add("/js/data/badges.js");
    add("/js/data/powBlueprints.js");
    add("/js/powBlueprint.js");
    add("/js/roomPhase.js");
    return finish();
  }
  if (room && room.routes.room === route) {
    add("/js/data/badges.js");
    add("/js/roomPhase.js");
    add("/js/labGrade.js");
    add("/js/pacingGate.js");
    add("/js/labSandbox.js");
    add("/js/drillCheckpoint.js");
    add("/js/copyGuard.js");
    const lab = labModuleForRoom(room.id);
    if (lab) add(lab.src);
    add("/js/labs/labEngine.js");
    if (room.track !== "beginner" && room.track !== "builder") {
      add("/js/data/labArtifacts.js");
      add("/js/data/roomVideos.js");
      add("/js/data/roomPrimers.js");
      add("/js/data/roomDefenseWalkthroughs.js");
      add("/js/data/roomStuckHints.js");
      add("/js/artifacts.js");
    }
    return finish();
  }
  if (route === "/foundations") {
    add("/js/data/foundationsData.js");
    add("/js/foundations.js");
    return finish();
  }
  if (route === "/field-manual") {
    add("/js/data/codexEntries.js");
    return finish();
  }
  if (route === "/capstone") {
    add("/js/data/capstoneData.js");
    add("/js/capstoneHelpers.js");
    add("/js/capstone.js");
    return finish();
  }
  if (route.startsWith("/operator/")) {
    add("/js/data/badges.js");
    add("/js/data/labArtifacts.js");
    add("/js/data/provenanceManifest.js");
    add("/js/data/referenceTelemetry.js");
    add("/js/data/tier2Bundle.js");
    add("/js/data/complianceMappings.js");
    add("/js/traceReplayViewer.js");
    add("/js/capstoneHelpers.js");
    add("/js/operatorProfile.js");
    return finish();
  }
  add("/js/data/badges.js");
  add("/js/opsTracker.js");
  add("/js/sitePages.js");
  return finish();
}

function stylesForRoute(path) {
  const route = String(path || "/");
  const sheets = ["/styles/core.css"];
  if (route === "/") sheets.push("/styles/home.css");
  else if (route === "/privacy" || route === "/terms" || route === "/about" || route === "/faq" || route === "/glossary" || route === "/contact") {
    sheets.push("/styles/policy.css");
  } else if (route === "/beginner" || route.startsWith("/beginner/") || route === "/builder" || route.startsWith("/builder/") || route === "/placement" || route === "/portfolio") {
    sheets.push("/styles/practice.css");
    if (/^\/(beginner|builder)\/0[1-9]$/.test(route)) sheets.push("/styles/room.css");
  } else if (route.startsWith("/operator/") || route === "/capstone") {
    sheets.push("/styles/dossier.css");
  } else {
    sheets.push("/styles/room.css");
  }
  sheets.push("/styles/mobile.css");
  return sheets;
}

function navViewForPath(path) {
  let route = String(path || "/");
  const hashIdx = route.indexOf("#");
  if (hashIdx >= 0) route = route.slice(0, hashIdx);
  const queryIdx = route.indexOf("?");
  if (queryIdx >= 0) route = route.slice(0, queryIdx);
  route = route.replace(/\/+$/, "") || "/";
  if (!route.startsWith("/")) route = `/${route}`;
  if (route === "/" || route === "/command-hq") return "dashboard";
  if (route === "/learning-path" || route === "/rooms") return "rooms";
  if (route === "/beginner" || route.startsWith("/beginner/")) return "beginner";
  if (route === "/foundations" || route === "/primer") return "foundations";
  if (route === "/builder" || route.startsWith("/builder/")) return "builder";
  if (route === "/intermediate" || /^\/room\/0[0-3](?:\/pow)?$/.test(route)) return "intermediate";
  if (route === "/mastery" || /^\/room\/0[4-9](?:\/pow)?$/.test(route)) return "mastery";
  if (route === "/field-manual" || route === "/glossary" || route === "/codex" || route === "/badges") return "codex";
  if (route === "/capstone") return "capstone";
  if (route.startsWith("/operator/")) return "operator";
  if (route === "/start-here" || route === "/placement") return "rooms";
  return null;
}

function routeModulesFor(view, roomId) {
  const modules = [];
  const add = (src, globalName) => {
    if (!modules.some((item) => item.src === src)) modules.push({ src, globalName });
  };
  if (view === "faq" || view === "about" || view === "glossary" || view === "placement" || view === "portfolio" || view === "public-profile") {
    add("/js/sitePages.js", "SitePages");
  }
  if (view === "placement") {
    add("/js/labSandbox.js", "LabSandbox");
    add("/js/gradeClient.js", "GradeClient");
  }
  if (view === "foundations") {
    add("/js/data/foundationsData.js", "FoundationsData");
    add("/js/foundations.js", "Foundations");
  }
  if (view === "codex") {
    add("/js/data/codexEntries.js", "CODEX_ENTRIES");
  }
  if (view === "capstone") {
    add("/js/data/capstoneData.js", "CAPSTONE");
    add("/js/data/lessonWalkthroughs.js", "LESSON_WALKTHROUGHS");
    add("/js/capstoneHelpers.js", "buildSeniorReviewPrompt");
    add("/js/capstone.js", "Capstone");
  }
  if (view === "operator") {
    add("/js/data/labArtifacts.js", "LAB_ARTIFACTS");
    add("/js/data/provenanceManifest.js", "Provenance");
    add("/js/data/referenceTelemetry.js", "REFERENCE_TELEMETRY");
    add("/js/data/tier2Bundle.js", "Tier2Bundle");
    add("/js/data/complianceMappings.js", "COMPLIANCE_MAPPINGS");
    add("/js/traceReplayViewer.js", "TraceReplayViewer");
    add("/js/capstoneHelpers.js", "generateCapstoneBriefMarkdown");
    add("/js/operatorProfile.js", "OperatorProfile");
  }
  if (view === "pow") {
    add("/js/data/powBlueprints.js", "POW_BLUEPRINTS");
    add("/js/powBlueprint.js", "PowBlueprint");
  }
  if (view === "rooms" || view === "start" || view === "tracker") {
    add("/js/data/playbookData.js", "DATA");
  }
  if (view === "room" && roomId) {
    add("/js/data/playbookData.js", "DATA");
    add("/js/data/badges.js", "Badges");
    add("/js/roomPhase.js", "RoomPhase");
    add("/js/labGrade.js", "LabGrade");
    add("/js/pacingGate.js", "PacingGate");
    const lab = labModuleForRoom(roomId);
    if (lab) add(lab.src, lab.globalName);
    if (String(roomId).startsWith("beginner-")) {
      add("/js/beginnerHandsOn.js", "BeginnerHandsOn");
      add("/js/labs/labEngine.js", "Labs");
    } else if (String(roomId).startsWith("builder-")) {
      add("/js/data/lessonWalkthroughs.js", "LESSON_WALKTHROUGHS");
      add("/js/builderHandsOn.js", "BuilderHandsOn");
      add("/js/labs/labEngine.js", "Labs");
    } else {
      add("/js/labs/labEngine.js", "Labs");
      add("/js/data/labArtifacts.js", "LAB_ARTIFACTS");
      add("/js/data/roomPrimers.js", "ROOM_PRIMERS");
      add("/js/data/roomDefenseWalkthroughs.js", "ROOM_DEFENSE_WALKTHROUGHS");
      add("/js/data/roomStuckHints.js", "ROOM_STUCK_HINTS");
      add("/js/data/roomVideos.js", "ROOM_VIDEOS");
    }
    add("/js/labSandbox.js", "LabSandbox");
    add("/js/gradeClient.js", "GradeClient");
  }
  return modules;
}

/** Strings that must never be rendered as that room's title. */
const FORBIDDEN_TITLES = {
  "room-01": ["Secret Hygiene & Pre-Commit Redaction"],
  "room-02": ["Prompt Injection & Boundary Containment"],
  "room-03": [
    "Tool Output Verification & Schema Contracts",
    "n8n fail-closed approval gate and code checks"
  ],
  "room-04": ["Cryptographic Approval Gates & Audit Ledger"],
  "room-05": [
    "Stateful LangGraph Routing & Guardrails",
    "Eval scorecard across 2 to 3 models",
    "5x5 multi-model scorecard"
  ]
};

const CANONICAL_PRODUCTION_TITLES = {
  "room-00": "Fail-Closed Triage & Verifier Contract",
  "room-01": "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
  "room-02": "MCP Manifest Pinning & Secret Hygiene",
  "room-03": "Durable Cryptographic HITL Approval Gates",
  "room-04": "Multi-Agent Taint Provenance & Swarm Routing",
  "room-05": "Metered Model Routing & Cost Governance",
  "room-06": "Observability & CI/CD Eval Gates",
  "room-07": "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
  "room-08": "NHI Delegation, Permission Intersection & Sandboxing",
  "room-09": "Concurrency, Rate Limits & Failure Recovery"
};

const COPY_CHECK_SENTENCE = "The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.";

const REPO_ALLOWLIST_SENTENCE = "Verification allows the starter files, plus README.md, LICENSE, .gitignore, .gitattributes, and notes under docs/ whose names end in .md, .png, .jpg, .svg, or .txt. Extra files fail verification with a 422, including conftest.py, pytest.ini, pyproject.toml, setup.cfg, tox.ini, sitecustomize.py, usercustomize.py, .npmrc, files ending in .pth, helper modules, extra package.json files, node_modules, .pytest_cache, symlinks, and submodules. Put all implementation in the starter's existing implementation file(s).";
const BUILDER03_BASELINE_PIN_SENTENCE = "baseline_results.json must not be edited.";

function repoAllowlistSentenceFor(lessonId) {
  if (lessonId === "builder-03") return `${REPO_ALLOWLIST_SENTENCE} ${BUILDER03_BASELINE_PIN_SENTENCE}`;
  return REPO_ALLOWLIST_SENTENCE;
}

const CAPSTONE_RECORD_PREREQ_SENTENCE = "The Capstone — verified build record lists any recommended rooms (BUILDER-08, ROOM-00 through ROOM-09) that were not completed at verification, using the note \"Verified build. Recommended rooms not yet completed at verification: …\". A signed-out verify shows \"Prerequisite completion not checked (signed out).\"";

const CHANGED_FILES_RECORD_SENTENCE = "The verified-build record lists implementation files that differ from the starter as \"Files changed from the starter: …\". When that list could not be computed, the record shows \"Changed files not recorded\".";

const FOUNDATIONS_PYTEST_BACK_SENTENCE = "Foundations is ungraded. If you skip it and the first local pytest run in BUILDER-03 fails, the Foundations walkthrough is the place to go back to.";

const BUILDER01_TOOL_ARG_SAFETY_NOTE = "A tool argument is data, not an instruction. Validate arguments and refuse a call whose arguments carry instruction-like content. BUILDER-03 tests unsafe tool arguments. ROOM-01 covers injection.";

const BUILDER01_OPTIONAL_TOOL_ARG_WALKTHROUGH = "Optional local walkthrough, ungraded: inspect a mock argument whose note field tells the agent to ignore prior instructions. Treat that text as data and refuse the call if the argument is instruction-like. This stays in the browser. It is not server-graded and it does not complete BUILDER-01.";

const BUILDER01_SCHEMA_GUIDANCE_SENTENCE = "Guidance only: reject a call whose arguments do not match the tool's schema and do not coerce them; this BUILDER-01 starter and its server grader do not check schema matching.";

const BUILDER05_STDIO_SCOPE_SENTENCE = "This is the tool subset over stdio. Resources, prompts, and other transports are not in this lesson.";

const BUILDER07_CLOCK_SENTENCE = "The test clock is injected so the result is deterministic. A production span records wall-clock duration.";

const CAPSTONE_TRIAD_GUARDRAIL_SENTENCE = "The triad reviewer is the guardrail in this verified build: it reviews the worker handoff before that result is accepted, and the required tests check that a payload marked REJECT finishes rejected with reason reviewer_rejected.";

const ROOM01_BUILDER_ATTACK_LINE = "This room attacks privileged tool calls that a BUILDER-01 loop would dispatch. Untrusted text stays data, and instruction-like tool arguments must be refused. BUILDER-03 later scores unsafe tool arguments and refusals.";

const BUILDER07_OVERBUDGET_STOP_SENTENCE = "When overBudget is true, stop and do not start another model call.";

const BUILDER_INDEX_ATTACK_MAP = "Security rooms relate to Builder pieces as follows: ROOM-00 is a fail-closed JSONL triage and verifier-contract lesson. It does not attack a Builder lesson. ROOM-01 attacks unconstrained or injected tool calls in a BUILDER-01-style loop. ROOM-02 attacks the BUILDER-05 MCP server supply chain by pinning tool manifests. ROOM-03 is a cryptographic HITL approval gate and does not map to a Builder lesson; a BUILDER-01-style loop that reaches a high-impact tool should stop and wait for a signed approval. ROOM-04 attacks the BUILDER-06 planner, worker, and reviewer triad. ROOM-05 attacks BUILDER-07 cost tracking. ROOM-06 attacks BUILDER-07 tracing and BUILDER-03 eval gates. ROOM-07 attacks BUILDER-02 retrieval. ROOM-08 mediates MCP responses from a BUILDER-05-style server; its seccomp and IMDS containment are container and host-level controls, not BUILDER-08 HTTP-server checks. ROOM-09 attacks BUILDER-08 idempotency and retries.";

const ROOM_BUILDER_MAP = Object.freeze([
  Object.freeze({ room: "ROOM-00", builders: Object.freeze([]), pair: "" }),
  Object.freeze({ room: "ROOM-01", builders: Object.freeze(["BUILDER-01"]), pair: "ROOM-01 attacks the BUILDER-01 loop" }),
  Object.freeze({ room: "ROOM-02", builders: Object.freeze(["BUILDER-05"]), pair: "ROOM-02 attacks the BUILDER-05 MCP server" }),
  Object.freeze({ room: "ROOM-03", builders: Object.freeze([]), pair: "" }),
  Object.freeze({ room: "ROOM-04", builders: Object.freeze(["BUILDER-06"]), pair: "ROOM-04 attacks the BUILDER-06 triad" }),
  Object.freeze({ room: "ROOM-05", builders: Object.freeze(["BUILDER-07"]), pair: "ROOM-05 attacks BUILDER-07 cost tracking" }),
  Object.freeze({ room: "ROOM-06", builders: Object.freeze(["BUILDER-07", "BUILDER-03"]), pair: "ROOM-06 attacks BUILDER-07 tracing and BUILDER-03 eval gates" }),
  Object.freeze({ room: "ROOM-07", builders: Object.freeze(["BUILDER-02"]), pair: "ROOM-07 attacks BUILDER-02 retrieval" }),
  Object.freeze({ room: "ROOM-08", builders: Object.freeze(["BUILDER-05"]), pair: "ROOM-08 mediates MCP responses from a BUILDER-05-style server" }),
  Object.freeze({ room: "ROOM-09", builders: Object.freeze(["BUILDER-08"]), pair: "ROOM-09 attacks BUILDER-08 idempotency and retries" })
]);

function portfolioBuildThenAttackSentence() {
  const pairs = ROOM_BUILDER_MAP.filter((item) => item.pair).map((item) => item.pair);
  const last = pairs[pairs.length - 1];
  const head = pairs.slice(0, -1).join(", ");
  return `On SpaceEggz, the security rooms attack the pieces you built: ${head}, and ${last}. ROOM-00 and ROOM-03 have no Builder lesson.`;
}

const PORTFOLIO_BUILD_THEN_ATTACK_SENTENCE = portfolioBuildThenAttackSentence();

const PORTFOLIO_LEARNER_RECORD_SENTENCE = "This example is the site's own capstone proof run, not a learner, and it is not a certification. An optional public profile lists a learner's server-verified completions, including ROOM-00 through ROOM-09 digest verified and BUILDER-01 through BUILDER-08 lab verified.";

const CAPSTONE_VERIFIED_RUN_PUBLIC_RECORD_SENTENCE = "A verified run is the public record. It is not a certificate, and it is not a placement.";

const ROOM_COPY = {
  "beginner-01": {
    summary: "An agent is a loop: a goal, an action, an observation, and a stop condition. A single chat reply is not an agent.",
    disclaimer: "This beginner room teaches what an agent loop is.",
    buildsOn: []
  },
  "beginner-02": {
    summary: "The model proposes a tool name and arguments. The harness validates that call, runs the tool, and returns the result.",
    disclaimer: "This beginner room teaches tool calling.",
    buildsOn: ["beginner-01"]
  },
  "beginner-03": {
    summary: "A small agent looks up a fact, decides from that observation, replies, and stops.",
    disclaimer: "This beginner room teaches a multi-step agent loop.",
    buildsOn: ["beginner-02"]
  },
  "builder-01": {
    summary: "A real loop keeps state, calls more than one tool, honors max steps, and handles tool errors.",
    disclaimer: "This builder room teaches a multi-tool loop with a labeled mock model and server-side checks.",
    buildsOn: ["beginner-03"]
  },
  "builder-02": {
    summary: "Chunk a small corpus, compare BM25 with a tiny hashed embedding, rank with a hybrid score, and cite only retrieved chunk ids.",
    disclaimer: "This builder room teaches hybrid retrieval. Hidden queries are graded on the server. This is a teaching ranker (BM25 + small hashed embedding); production retrieval uses a real embedding model and a vector index, which this lesson does not cover.",
    buildsOn: ["builder-01"]
  },
  "builder-03": {
    summary: "An eval fails when the agent ignores a tool result or cites a chunk it did not retrieve.",
    disclaimer: "This builder room teaches fail-closed agent evals. The template is a starter you complete. The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-03-evals with at least 21 cases, including a baseline regression check. Concept checks and the browser lab are optional practice. ROOM-00 stays reachable without Builder completion. The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.",
    buildsOn: ["builder-02"]
  },
  "builder-04": {
    summary: "Keep a short-term buffer, compact under a token budget, retrieve long-term facts, and forget stale ones.",
    disclaimer: "This builder room teaches agent memory and compaction. The template is a starter you complete. The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-04-memory. Concept checks and the browser lab are optional practice. ROOM-00 stays reachable without Builder completion. The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.",
    buildsOn: ["builder-03"]
  },
  "builder-05": {
    summary: "Serve a minimal MCP server: JSON-RPC 2.0 tools/list and tools/call, input schema validation, and errors.",
    disclaimer: "This builder room teaches a minimal MCP server. The template is a starter you complete. The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-05-mcp-server. Concept checks and the browser lab are optional practice. ROOM-00 stays reachable without Builder completion. The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.",
    buildsOn: ["builder-04"]
  },
  "builder-06": {
    summary: "Orchestrate planner, worker, and reviewer agents with message passing, handoffs, a shared scratchpad, and termination.",
    disclaimer: "This builder room teaches the planner, worker, and reviewer system that ROOM-04 attacks. The template is a starter you complete. The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-06-orchestration. Concept checks and the browser lab are optional practice. ROOM-00 stays reachable without Builder completion. The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.",
    buildsOn: ["builder-05"]
  },
  "builder-07": {
    summary: "Emit span trees, count tokens, price a run from a table, and raise a budget alarm.",
    disclaimer: "This builder room teaches tracing and cost tracking. The template is a starter you complete. The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-07-tracing. Concept checks and the browser lab are optional practice. ROOM-00 stays reachable without Builder completion. The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.",
    buildsOn: ["builder-06"]
  },
  "builder-08": {
    summary: "Deploy an agent behind HTTP with auth, validation, timeouts, retries, idempotency keys, health checks, and structured logs.",
    disclaimer: "This builder room teaches serving an agent. The template is a starter you complete. The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-08-deploy. Concept checks and the browser lab are optional practice. ROOM-00 stays reachable without Builder completion. The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count. This is a single container; it does not cover secrets management, multiple instances, or rollback.",
    buildsOn: ["builder-07"]
  },
  "room-00": {
    summary: "Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and the first CI-gated proof of work.",
    buildsOn: []
  },
  "room-01": {
    summary: "Harden a multi-turn ingress verifier: NFKC/bidi scrubbing, UNTRUSTED_EXTERNAL taint tracking, and fail-closed disconnected connectors.",
    buildsOn: ["room-00"]
  },
  "room-02": {
    summary: "Pin MCP tool manifests by canonical SHA-256 and scan Git history so schema rug-pulls and leaked secrets fail closed.",
    buildsOn: ["room-01"]
  },
  "room-03": {
    summary: "Bind high-impact actions to HMAC/Ed25519-signed approval challenges with TTLs and single-use nonces.",
    buildsOn: ["room-02"]
  },
  "room-04": {
    summary: "Attack the BUILDER-06 planner, worker, and reviewer system: preserve taint, typed edges, reviewer approval, hop budgets, and checkpoint integrity.",
    buildsOn: ["room-01", "room-03"]
  },
  "room-05": {
    summary: "Meter prompt/cached/completion tokens in src/metered_router.py, halt retry storms, and emit artifacts/eval_telemetry.json spend caps.",
    buildsOn: ["room-04"]
  },
  "room-06": {
    summary: "Scrub OpenTelemetry spans in src/observability_gate.py, attribute workflow_id/model_name cost, and fail CI on eval regressions via artifacts/eval_summary.json.",
    buildsOn: ["room-05"]
  },
  "room-07": {
    summary: "Enforce pre-retrieval tenant/role/clearance ACLs, quarantine poisoned chunks, and record Recall@3 / MRR in artifacts/rag_eval_summary.json.",
    buildsOn: ["room-06"]
  },
  "room-08": {
    summary: "Intersect User_RBAC ∩ Agent_Policy ∩ Task_Grant, mediate MCP responses, and contain egress/IMDS with seccomp in src/tool_sandbox_policy.py.",
    buildsOn: ["room-07"]
  },
  "room-09": {
    summary: "Make duplicate webhooks no-ops with idempotency keys, retry with jittered backoff, open a circuit breaker, and park poison messages on a dead-letter queue in src/reliability.py.",
    buildsOn: ["room-08"]
  }
};

const FOUNDATIONS_STAGE = {
  id: "foundations",
  label: "Foundations Primer",
  route: "/foundations",
  moduleCount: 5,
  summary: "Python, pytest, Pydantic, HTTP/LLM APIs, CLI forensics, and Git/CI. Take this after Beginner and before Builder; it also prepares you for ROOM-00."
};

// Canonical learner order. TRACKS stays the four room tracks; Foundations sits
// between Beginner and Builder, matching the top nav.
const LEARNING_PATH_ORDER = ["beginner", "foundations", "builder", "intermediate", "mastery"];

const CAPSTONE_TRACK_ITEM = {
  id: "capstone",
  code: "CAPSTONE",
  title: "Capstone",
  route: "/capstone"
};

function escapeTrackHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function lessonTrackSequence() {
  const items = [];
  for (const stage of LEARNING_PATH_ORDER) {
    if (stage === "foundations") {
      items.push({
        id: FOUNDATIONS_STAGE.id,
        code: "FOUNDATIONS",
        title: FOUNDATIONS_STAGE.label,
        route: FOUNDATIONS_STAGE.route
      });
      continue;
    }
    for (const room of roomsForTrack(stage)) {
      items.push({
        id: room.id,
        code: room.code,
        title: room.title,
        route: room.routes.room
      });
    }
  }
  items.push({ ...CAPSTONE_TRACK_ITEM });
  return items;
}

function trackItemForPath(path) {
  const normalized = String(path || "").replace(/\/+$/, "") || "/";
  return lessonTrackSequence().find((item) => item.route === normalized) || null;
}

function nextTrackItem(path) {
  const sequence = lessonTrackSequence();
  const index = sequence.findIndex((item) => item.route === (String(path || "").replace(/\/+$/, "") || "/"));
  if (index < 0) return null;
  return sequence[index + 1] || null;
}

function trackNextFooterHtml(path) {
  const current = trackItemForPath(path);
  if (!current) return "";
  const next = nextTrackItem(path);
  if (!next) {
    return `<p data-track-next data-track-last="${escapeTrackHtml(current.id)}">This is the last item in the track.</p>`;
  }
  return `<p data-track-next><a href="${escapeTrackHtml(next.route)}">Next: ${escapeTrackHtml(next.code)} — ${escapeTrackHtml(next.title)}</a></p>`;
}

const PRIVACY_POLICY = {
  effectiveDate: "December 30, 2026",
  operator: "Space Eggz LLC (a Colorado limited liability company), operating SpaceEggz.",
  intro: "SpaceEggz loads no third-party advertising trackers or behavioral analytics scripts. Below is a complete accounting of the data handled by the site:",
  items: [
    {
      title: "Account &amp; Authentication Data:",
      body: "If you register with email and password, your email address and password hash are stored in Cloudflare D1. If you sign in with GitHub, your GitHub username and OAuth profile metadata (plus session records and Study Bot rate-limit counters) are stored in Cloudflare D1 solely to operate your account."
    },
    {
      title: "Local Browser State:",
      body: "Room drill progress, Foundations checks, milestone toggles, and weekly reviews are stored locally in your browser via localStorage and are not transmitted unless you sign in or export them."
    },
    {
      title: "Study Bot Queries:",
      body: "Custom Study Bot prompts are sent to Cloudflare Workers AI (<code>@cf/meta/llama-3.1-8b-instruct-fast</code>) to generate replies. Do not paste secrets, API keys, credentials, or sensitive personal data into Study Bot."
    },
    {
      title: "Public Proof of Work (PoW) Artifacts:",
      body: "Public GitHub repository URLs, commit SHAs, and GitHub Actions workflow run links that you voluntarily submit for verification are stored and displayed as part of your operator portfolio."
    },
    {
      title: "Optional public profile:",
      body: "If you opt in, SpaceEggz publishes a profile at <code>/u/&lt;handle&gt;</code> that lists only server-verified completions and linked verified GitHub runs. The page shows your handle. It shows a display name only if you type one. It does not show your email or account name unless you type that name yourself. Publishing is off by default. You can unpublish at any time. Profiles stay noindex until you choose otherwise."
    }
  ]
};

function privacyPolicyItems() {
  return PRIVACY_POLICY.items.map((item) => ({ title: item.title, body: item.body }));
}

function renderPrivacyPolicyList() {
  return PRIVACY_POLICY.items
    .map((item) => `<li><strong>${item.title}</strong> ${item.body}</li>`)
    .join("");
}

const SITE_PAGES = [
  { path: "/", title: "SpaceEggz — Fail-Closed AI Agent Engineering", description: "Free, hands-on AI agent engineering and AI security curriculum built around fail-closed verifiers, cryptographic approval gates, and CI-verified proof of work.", h1: "Start with Beginner, then Foundations Primer, then Builder, then the security tracks." },
  { path: "/portfolio", title: "Example completion record — SpaceEggz", description: "Example of the site's own capstone proof run, not a learner, and how optional public SpaceEggz profiles list only server-verified completions.", h1: "Public portfolio" },
  { path: "/start-here", title: "Start Here — SpaceEggz", description: "Four-step orientation and prerequisites checklist before the SpaceEggz rooms.", h1: "Start Here" },
  { path: "/learning-path", title: "Learning Path — SpaceEggz", description: "Beginner lessons, Foundations Primer, Builder lessons, and ten sequential production rooms from ROOM-00 through ROOM-09.", h1: "Learning Path" },
  { path: "/beginner", title: "Beginner Track — SpaceEggz", description: "Three local beginner lessons: what an agent is, tool calling, and a simple multi-step loop.", h1: "Beginner Track" },
  { path: "/foundations", title: "Engineering Foundations Primer — SpaceEggz", description: "Python, pytest, Pydantic, HTTP/LLM APIs, CLI forensics, and Git/CI. Take this after Beginner and before Builder; it also prepares you for ROOM-00.", h1: "Engineering Foundations Primer" },
  { path: "/builder", title: "Builder Track — SpaceEggz", description: "Eight builder lessons: tool loops, hybrid retrieval, fail-closed evals, memory, MCP servers, orchestration, tracing, and deploy.", h1: "Builder Track" },
  { path: "/intermediate", title: "Intermediate Track — SpaceEggz", description: "ROOM-00 through ROOM-03: fail-closed verifiers, injection defenses, secret hygiene, and approval gates.", h1: "Intermediate Track" },
  { path: "/mastery", title: "Mastery Track — SpaceEggz", description: "ROOM-04 through ROOM-09: multi-agent taint, routing, observability, RAG AuthZ, sandboxing, and recovery.", h1: "Mastery Track" },
  { path: "/field-manual", title: "Field Manual — SpaceEggz", description: "SpaceEggz field manual of fail-closed agent engineering patterns.", h1: "Field Manual" },
  { path: "/capstone", title: "Capstone — SpaceEggz", description: "Build a production agent project beside the SpaceEggz Proof of Work rooms.", h1: "Build a production agent project as you learn" },
  { path: "/operator/reference", title: "Example portfolio — SpaceEggz", description: "Reference operator portfolio with live benchmark tables and inspectable CI artifacts.", h1: "Example portfolio" },
  { path: "/privacy", title: "Privacy Policy — SpaceEggz", description: "How Space Eggz LLC handles SpaceEggz account, local-state, and Study Bot data.", h1: "Privacy Policy" },
  { path: "/terms", title: "Terms of Service — SpaceEggz", description: "Terms of Service for the SpaceEggz curriculum operated by Space Eggz LLC in Colorado, USA.", h1: "Terms of Service" },
  { path: "/contact", title: "Contact & Support — SpaceEggz", description: "Contact SpaceEggz at security@spaceeggz.com or privacy@spaceeggz.com.", h1: "Contact & Support" },
  { path: "/about", title: "About — SpaceEggz", description: "Space Eggz LLC (Colorado, USA) builds and operates SpaceEggz, its public repositories, and the attestation model.", h1: "About SpaceEggz" },
  { path: "/faq", title: "FAQ — SpaceEggz", description: "Answers about SpaceEggz rooms, Proof of Work, accounts, and what the curriculum does not claim.", h1: "Frequently asked questions" },
  { path: "/glossary", title: "Glossary — SpaceEggz", description: "Terms used across SpaceEggz beginner lessons, Foundations, and ROOM-00 through ROOM-09.", h1: "Glossary" },
  { path: "/placement", title: "Placement diagnostic — SpaceEggz", description: "Untimed self-assessment that recommends a starting point without unlocking rooms or skipping sequential submission locks.", h1: "Placement diagnostic" },
  { path: "/portfolio", title: "Example completion record — SpaceEggz", description: "Example of the site's own capstone proof run, not a learner, and how optional public SpaceEggz profiles list only server-verified completions.", h1: "Public portfolio" }
];

const ACTION_PINS = {
  checkout: { uses: "actions/checkout@11d5960a326750d5838078e36cf38b85af677262", comment: "v4" },
  setupPython: { uses: "actions/setup-python@a26af69be951a213d495a4c3e4e4022e16d87065", comment: "v5" },
  setupNode: { uses: "actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020", comment: "v4.4.0" },
  uploadArtifact: { uses: "actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02", comment: "v4" }
};

const CAPSTONE_GATE = {
  minimumTests: 50,
  securityPassRate: 1,
  maxSkips: 0,
  requiredGroups: ["test_schema", "test_injection", "test_fail_closed"],
  probabilisticNote: "Probabilistic eval metrics such as schema pass rate on live-model cases are reported separately with confidence intervals. They do not relax the 100% security and fail-closed invariant gate."
};

function durationLabelFor(room) {
  if (room.track === "beginner" || room.track === "builder") {
    const practice = room.practiceMin || [20, 30];
    return `${room.briefMin}m brief · ${practice[0]}–${practice[1]}m practice`;
  }
  return `${room.briefMin}m brief · ${room.crucibleHours[0]}–${room.crucibleHours[1]}h crucible`;
}

for (const room of ROOMS) {
  const copy = ROOM_COPY[room.id] || {};
  room.summary = copy.summary || room.title;
  room.buildsOn = copy.buildsOn || [];
  room.durationLabel = durationLabelFor(room);
  if (copy.disclaimer) room.disclaimer = copy.disclaimer;
}

const byId = Object.fromEntries(ROOMS.map((room) => [room.id, room]));
const byCode = Object.fromEntries(ROOMS.map((room) => [room.code, room]));
const trackById = Object.fromEntries(TRACKS.map((track) => [track.id, track]));

function roomById(id) {
  const room = byId[id];
  if (!room) throw new Error(`Unknown room id: ${id}`);
  return room;
}

function roomByCode(code) {
  const room = byCode[code];
  if (!room) throw new Error(`Unknown room code: ${code}`);
  return room;
}

function roomsForTrack(trackId) {
  return ROOMS.filter((room) => room.track === trackId);
}

function trackByRoute(route) {
  const path = String(route || "");
  return TRACKS.find((track) => track.route === path) || null;
}

function roomByRoute(route) {
  const path = String(route || "");
  return ROOMS.find((room) => room.routes.room === path || room.routes.pow === path) || null;
}

function ciRooms() {
  return ROOMS.filter((room) => room.ci && room.ci.attested === true && room.ci.testFile);
}

function project(roomOrId, surface) {
  const room = typeof roomOrId === "string" ? roomById(roomOrId) : roomOrId;
  const hours = `${room.crucibleHours[0]}–${room.crucibleHours[1]}h`;
  switch (surface) {
    case "learning-path":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        pillar: room.pillar,
        icon: room.icon,
        brief: `${room.briefMin}m brief`,
        crucible: hours,
        summary: room.summary,
        durationLabel: room.durationLabel,
        buildsOn: room.buildsOn || [],
        prerequisiteId: room.prerequisiteId,
        track: room.track,
        slug: room.slug,
        route: room.routes.room
      };
    case "quicknav":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        command: room.quickNav,
        track: room.track,
        route: room.routes.room
      };
    case "study-bot":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        walkthroughs: room.studyBotWalkthroughs,
        track: room.track,
        route: room.routes.room
      };
    case "pow":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        route: room.routes.pow,
        ci: room.ci,
        attested: !!(room.ci && room.ci.attested)
      };
    case "milestone":
      return { id: room.id, roomId: room.id, title: `${room.code}: ${room.title}` };
    case "portfolio-trace":
      return { id: room.id, code: room.code, title: room.title, scenarios: room.traceReplays };
    case "ci-matrix":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        workflow: room.ci.workflow,
        testFile: room.ci.testFile,
        groups: room.ci.groups,
        sourceFiles: room.ci.sourceFiles,
        attested: !!(room.ci && room.ci.attested)
      };
    default:
      throw new Error(`Unknown surface: ${surface}`);
  }
}

function productionRooms() {
  return ROOMS.filter((room) => room.track === "intermediate" || room.track === "mastery");
}

function sourcedPracticeMinutes(track) {
  const rooms = roomsForTrack(track);
  if (!rooms.length) return null;
  if (!rooms.every((room) => Number(room.briefMin) > 0 && Array.isArray(room.practiceMin) && room.practiceMin.length === 2)) {
    return null;
  }
  const min = rooms.reduce((sum, room) => sum + Number(room.briefMin) + Number(room.practiceMin[0]), 0);
  const max = rooms.reduce((sum, room) => sum + Number(room.briefMin) + Number(room.practiceMin[1]), 0);
  return [min, max];
}

function formatMinuteRange(range) {
  if (!range) return "";
  return `~${range[0]}–${range[1]}m`;
}

function curriculumHours() {
  const production = productionRooms();
  const briefMin = production.reduce((sum, room) => sum + Number(room.briefMin || 0), 0);
  const crucibleMin = production.reduce((sum, room) => sum + Number(room.crucibleHours[0] || 0), 0);
  const crucibleMax = production.reduce((sum, room) => sum + Number(room.crucibleHours[1] || 0), 0);
  const briefHours = briefMin / 60;
  const beginnerMinutes = sourcedPracticeMinutes("beginner");
  const builderMinutes = sourcedPracticeMinutes("builder");
  return {
    productionBriefHours: briefHours,
    productionCrucibleHours: [crucibleMin, crucibleMax],
    productionTotalHours: [briefHours + crucibleMin, briefHours + crucibleMax],
    beginnerTotalMinutes: beginnerMinutes,
    builderTotalMinutes: builderMinutes,
    foundationsHours: null,
    capstoneHours: null,
    courseWorkloadIso: `PT${Math.round(briefHours + crucibleMin)}H`
  };
}

function curriculumHoursLabel() {
  const hours = curriculumHours();
  const parts = [];
  if (hours.beginnerTotalMinutes) parts.push(`Beginner ${formatMinuteRange(hours.beginnerTotalMinutes)}`);
  if (hours.builderTotalMinutes) parts.push(`Builder ${formatMinuteRange(hours.builderTotalMinutes)}`);
  const total = hours.productionTotalHours;
  parts.push(`Production rooms ~${total[0]}–${total[1]}h`);
  return parts.join(" · ");
}

function curriculumLabel() {
  const beginner = roomsForTrack("beginner").length;
  const builder = roomsForTrack("builder").length;
  return `${beginner} Beginner Lessons · ${FOUNDATIONS_STAGE.moduleCount} Foundations Primer Modules · ${builder} Builder Lessons · 10 Production Rooms (ROOM-00–09) · ${curriculumHoursLabel()}`;
}

function curriculumSplit() {
  const beginner = roomsForTrack("beginner");
  const builder = roomsForTrack("builder");
  const intermediate = roomsForTrack("intermediate");
  const mastery = roomsForTrack("mastery");
  const first = (list) => (list[0] && list[0].code) || "";
  const lastNum = (list) => String((list[list.length - 1] && list[list.length - 1].code) || "").replace("ROOM-", "");
  return {
    beginnerCount: beginner.length,
    builderCount: builder.length,
    intermediateCount: intermediate.length,
    masteryCount: mastery.length,
    beginnerLabel: `${beginner.length} beginner lessons`,
    builderLabel: `${builder.length} builder lessons`,
    intermediateLabel: `Intermediate (${first(intermediate)}–${lastNum(intermediate)})`,
    masteryLabel: `Mastery (${first(mastery)}–${lastNum(mastery)})`,
    sentence: `Beginner, then Foundations Primer, then Builder, then the security tracks (Intermediate ${first(intermediate)}–${lastNum(intermediate)}, Mastery ${first(mastery)}–${lastNum(mastery)}): ${beginner.length} beginner lessons, ${FOUNDATIONS_STAGE.moduleCount} Foundations Primer modules, ${builder.length} builder lessons, ${intermediate.length} intermediate rooms, and ${mastery.length} mastery rooms`
  };
}

function workflowSnippet(roomOrId) {
  const room = typeof roomOrId === "string" ? roomById(roomOrId) : roomOrId;
  if (!room || !room.ci || !room.ci.attested || !room.ci.workflow || !room.ci.testFile) {
    throw new Error(`No downloadable workflow for ${room && room.id}`);
  }
  const workflowName = room.ci.workflow.split("/").pop().replace(/\.yml$/, "");
  const gateScript = room.ci.gateScript === undefined
    ? (room.id === "room-06" ? null : "scripts/enforce_eval_gate.py")
    : room.ci.gateScript;
  const minTests = room.ci.minimumTests || 15;
  const artifact = room.ci.artifact;
  const lines = [
    `name: ${workflowName}`,
    "",
    "on:",
    "  push:",
    "    branches: [main]",
    "  pull_request:",
    "  workflow_dispatch:",
    "",
    "permissions:",
    "  contents: read",
    "",
    "jobs:",
    "  gate:",
    "    runs-on: ubuntu-latest",
    "    timeout-minutes: 10",
    "    steps:",
    "      - name: Checkout",
    `        uses: ${ACTION_PINS.checkout.uses} # ${ACTION_PINS.checkout.comment}`,
    "",
    "      - name: Set up Python 3.12",
    `        uses: ${ACTION_PINS.setupPython.uses} # ${ACTION_PINS.setupPython.comment}`,
    "        with:",
    "          python-version: \"3.12\"",
    "",
    "      - name: Install uv and pytest",
    "        run: |",
    "          python -m pip install uv",
    "          uv venv",
    "          uv pip install pytest",
    "",
    "      - name: Run deterministic room tests",
    `        run: uv run pytest -v --tb=short --junitxml=eval-results.xml ${room.ci.testFile}`
  ];
  if (gateScript) {
    lines.push(
      "",
      "      - name: Enforce fail-closed merge gate",
      "        run: >",
      `          uv run python ${gateScript}`,
      "          --results eval-results.xml",
      `          --min-tests ${minTests}`,
      "          --min-pass-rate 1.0",
      "          --max-skips 0",
      ...((room.ci.groups || []).map((group) => `          --require ${group}`))
    );
  } else {
    lines.push(
      "",
      "      - name: Fail closed on skips or missing JUnit XML",
      "        run: |",
      "          test -s eval-results.xml",
      "          python - <<'PY'",
      "          import xml.etree.ElementTree as ET",
      "          root = ET.parse('eval-results.xml').getroot()",
      "          suites = [root] if root.tag == 'testsuite' else list(root)",
      "          skipped = sum(int(s.attrib.get('skipped', 0)) for s in suites)",
      "          failed = sum(int(s.attrib.get('failures', 0)) + int(s.attrib.get('errors', 0)) for s in suites)",
      "          tests = sum(int(s.attrib.get('tests', 0)) for s in suites)",
      `          assert tests >= ${minTests}, tests`,
      "          assert skipped == 0, skipped",
      "          assert failed == 0, failed",
      "          PY"
    );
  }
  lines.push(
    "",
    "      - name: Upload eval artifacts",
    "        if: always()",
    `        uses: ${ACTION_PINS.uploadArtifact.uses} # ${ACTION_PINS.uploadArtifact.comment}`,
    "        with:",
    "          name: eval-results",
    "          path: |",
    "            eval-results.xml"
  );
  if (artifact) lines.push(`            ${artifact}`);
  lines.push(
    "          retention-days: 30",
    "          if-no-files-found: error",
    ""
  );
  return lines.join("\n");
}

function glossaryTerms() {
  const terms = [
    { term: "Fail-closed", definition: "A control that rejects the request when a check is missing, malformed, or inconclusive, instead of allowing it through.", rooms: ["room-00"] },
    { term: "Taint tracking", definition: "Labeling untrusted external content so later tools cannot treat it as trusted instructions.", rooms: ["room-01", "room-04"] },
    { term: "MCP lockfile", definition: "A pinned SHA-256 manifest of Model Context Protocol tools so a schema rug-pull fails closed.", rooms: ["room-02"] },
    { term: "HITL approval gate", definition: "A human-in-the-loop challenge bound to an HMAC or Ed25519 signature, TTL, and single-use nonce.", rooms: ["room-03"] },
    { term: "Metered routing", definition: "Choosing a model tier from provider-metered tokens and enforcing spend caps before dispatch.", rooms: ["room-05"] },
    { term: "Eval gate", definition: "A CI check that fails the merge when required pytest groups fail, skip, or omit JUnit XML.", rooms: ["room-06"] },
    { term: "Pre-retrieval AuthZ", definition: "Filtering RAG documents by tenant, role, and clearance before similarity scoring.", rooms: ["room-07"] },
    { term: "NHI", definition: "A non-human identity such as a workload token. Effective scope is the intersection of user RBAC, agent policy, and task grant.", rooms: ["room-08"] },
    { term: "Dead-letter queue", definition: "A holding queue for poison or retry-exhausted messages so workers do not drop them or loop forever.", rooms: ["room-09"] },
    { term: "Proof of Work", definition: "A GitHub Actions run, commit SHA, and inspectable artifacts that a reviewer can audit. Local browser checkpoints are not hiring evidence.", rooms: ["room-00"] },
    { term: "Drill-scale corpus", definition: "The small synthetic fixture packs used in the rooms. They teach the control, not production-scale traffic.", rooms: ["room-00"] },
    { term: "Sequential lock", definition: "ROOM-01 through ROOM-09 stay locked for submission and attestation until the previous production room has server-verified grades or a verified CI attestation. Read-only previews remain available.", rooms: ["room-01"] },
    { term: "Control Mapping Targets", definition: "Regulatory alignment notes on the operator dossier. Control Mapping Targets only — not a certification.", rooms: ["room-00"] },
    { term: "Agent loop", definition: "A goal, an action, an observation, and a stop condition. A single chat reply is not an agent.", rooms: ["beginner-01"] },
    { term: "Tool calling", definition: "The model proposes a tool name and arguments. The harness validates the call, runs the tool, and returns the observation.", rooms: ["beginner-02"] },
    { term: "Multi-tool state", definition: "A loop that keeps prior tool results, honors a max-step budget, and handles tool errors.", rooms: ["builder-01"] },
    { term: "Cited retrieval", definition: "An answer that cites the chunk ids it retrieved and used, and only those ids.", rooms: ["builder-02"] },
    { term: "Hybrid retrieval", definition: "Ranking that combines BM25 with a local embedding score so lexical and vector matches both count.", rooms: ["builder-02"] },
    { term: "Fail-closed eval", definition: "An eval that fails when the agent ignores a tool result or cites a chunk it did not retrieve.", rooms: ["builder-03"] },
    { term: "Memory", definition: "Facts an agent keeps across turns in a short-term buffer or a long-term store.", rooms: ["builder-04"] },
    { term: "Compaction", definition: "Summarizing or dropping older context so the packed prompt stays inside a token budget.", rooms: ["builder-04"] },
    { term: "MCP", definition: "Model Context Protocol. A server lists tools and runs tools/call requests from a client.", rooms: ["builder-05", "room-02"] },
    { term: "JSON-RPC", definition: "A request object with jsonrpc, method, params, and id. Errors use a numeric code and message.", rooms: ["builder-05"] },
    { term: "Orchestration", definition: "A planner, worker, and reviewer that pass messages, hand off work, share a scratchpad, and terminate.", rooms: ["builder-06", "room-04"] },
    { term: "Span", definition: "One timed model or tool call in a trace, with a parent id so the run forms a tree.", rooms: ["builder-07", "room-06"] },
    { term: "Idempotency key", definition: "A stable key that makes a duplicate mutating request a no-op instead of a second write.", rooms: ["builder-08", "room-09"] }
  ];
  for (const room of ROOMS) {
    terms.push({
      term: `${room.code}: ${room.title}`,
      definition: room.summary,
      rooms: [room.id],
      route: room.routes.room
    });
  }
  return terms;
}

function publicRoutes() {
  const routes = SITE_PAGES.map((page) => page.path);
  for (const room of ROOMS) {
    routes.push(room.routes.room);
    if (room.routes.pow) routes.push(room.routes.pow);
  }
  return [...new Set(routes)];
}

function homepageSeo() {
  const split = curriculumSplit();
  const pathText = `Beginner ${split.beginnerCount}, Builder ${split.builderCount}, Intermediate ${split.intermediateLabel.replace("Intermediate ", "")}, Mastery ${split.masteryLabel.replace("Mastery ", "")}`;
  return {
    title: "SpaceEggz — learn to build AI agents, then attack them",
    description: `${split.sentence}. Free, hands-on AI agent engineering and AI security curriculum built around fail-closed verifiers, cryptographic approval gates, and CI-verified proof of work.`,
    pathText,
    sentence: split.sentence
  };
}

function pageMeta(pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "") || "/";
  const staticPage = SITE_PAGES.find((page) => page.path === path);
  if (staticPage) {
    const seo = path === "/" ? homepageSeo() : null;
    return {
      path,
      title: seo ? seo.title : staticPage.title,
      description: seo ? seo.description : staticPage.description,
      h1: staticPage.h1,
      canonical: `https://spaceeggz.com${path === "/" ? "/" : path}`
    };
  }
  const room = roomByRoute(path);
  if (room && room.routes.pow === path) {
    return {
      path,
      title: `${room.code} Proof of Work — ${room.title} — SpaceEggz`,
      description: `${room.code} Proof of Work blueprint: ${room.summary}`,
      h1: room.title,
      canonical: `https://spaceeggz.com${path}`
    };
  }
  if (room) {
    return {
      path,
      title: `${room.code}: ${room.title} — SpaceEggz`,
      description: room.summary,
      h1: `${room.code}: ${room.title}`,
      canonical: `https://spaceeggz.com${path}`
    };
  }
  return null;
}

function assertRegistry() {
  const errors = [];
  const ids = new Set();
  const codes = new Set();
  const labs = new Set();
  const badges = new Set();
  const slugs = new Set();
  const routes = new Set();

  if (TRACKS.length !== 4) errors.push("registry must define beginner, builder, intermediate, and mastery tracks");
  for (const track of TRACKS) {
    if (!trackById[track.id]) errors.push(`missing track ${track.id}`);
    const start = byId[track.startRoomId];
    if (!start) errors.push(`${track.id} start room ${track.startRoomId} is missing`);
    else if (start.track !== track.id) {
      errors.push(`${track.id} start room ${track.startRoomId} is on track ${start.track}`);
    }
  }

  const beginnerRooms = roomsForTrack("beginner");
  const builderRooms = roomsForTrack("builder");
  const intermediateRooms = roomsForTrack("intermediate");
  const masteryRooms = roomsForTrack("mastery");
  if (beginnerRooms.length < 3) errors.push("beginner track needs at least 3 rooms");
  if (builderRooms.length < 8) errors.push("builder track needs at least 8 rooms");
  if (intermediateRooms.length < 1) errors.push("intermediate track is empty");
  if (masteryRooms.length < 1) errors.push("mastery track is empty");

  ROOMS.forEach((room) => {
    if (ids.has(room.id)) errors.push(`duplicate id ${room.id}`);
    if (codes.has(room.code)) errors.push(`duplicate code ${room.code}`);
    if (labs.has(room.labId)) errors.push(`duplicate labId ${room.labId}`);
    if (badges.has(room.badgeId)) errors.push(`duplicate badgeId ${room.badgeId}`);
    if (slugs.has(room.slug)) errors.push(`duplicate slug ${room.slug}`);
    if (routes.has(room.routes.room)) errors.push(`duplicate room route ${room.routes.room}`);
    ids.add(room.id);
    codes.add(room.code);
    labs.add(room.labId);
    badges.add(room.badgeId);
    slugs.add(room.slug);
    routes.add(room.routes.room);

    if (!room.labTitle) errors.push(`${room.id} missing labTitle`);
    if (!room.summary) errors.push(`${room.id} missing summary`);
    if (!room.durationLabel) errors.push(`${room.id} missing durationLabel`);
    if ((room.track === "beginner" || room.track === "builder") && !room.disclaimer) errors.push(`${room.id} missing beginner or builder disclaimer`);
    if (!room.slug) errors.push(`${room.id} missing slug`);
    if (!trackById[room.track]) errors.push(`${room.id} has unknown track ${room.track}`);
    if (!room.routes || !room.routes.room) errors.push(`${room.id} missing room route`);
    if (!room.quickNav) errors.push(`${room.id} missing QuickNav command`);
    if (!Array.isArray(room.studyBotWalkthroughs)) {
      errors.push(`${room.id} missing Study Bot walkthrough ids`);
    }

    for (const forbidden of FORBIDDEN_TITLES[room.id] || []) {
      if (room.title.includes(forbidden) || room.labTitle.includes(forbidden)) {
        errors.push(`${room.id} canonical title contains forbidden alias: ${forbidden}`);
      }
    }

    if (room.track === "beginner" || room.track === "builder") {
      const prefix = room.track;
      const codePrefix = prefix.toUpperCase();
      const routePrefix = `/${prefix}`;
      if (!new RegExp(`^${prefix}-0[1-9]$`).test(room.id)) errors.push(`${room.id} ${prefix} id must be ${prefix}-0N`);
      if (!new RegExp(`^${codePrefix}-0[1-9]$`).test(room.code)) errors.push(`${room.id} ${prefix} code must be ${codePrefix}-0N`);
      if (room.routes.room !== `${routePrefix}/0${room.order + 1}`) {
        errors.push(`${room.id} ${prefix} route must be ${routePrefix}/0${room.order + 1}`);
      }
      if (room.routes.pow) errors.push(`${room.id} must not invent a PoW route`);
      if (!room.ci || room.ci.attested !== false) {
        errors.push(`${room.id} must set ci.attested to false`);
      }
      if (room.id === "builder-03") {
        if (!room.ci || room.ci.workflow !== ".github/workflows/builder-03-evals.yml") {
          errors.push("builder-03 must keep the builder-03-evals.yml practice workflow");
        }
        if (!room.ci || room.ci.testFile !== "tests/test_agent_evals.py" || room.ci.minimumTests < 21) {
          errors.push("builder-03 must keep the practice eval test file and a 21-case minimum");
        }
      } else if (["builder-04", "builder-05", "builder-06", "builder-07", "builder-08"].includes(room.id)) {
        if (!room.ci || !room.ci.workflow || !room.ci.testFile || room.ci.attested !== false) {
          errors.push(`${room.id} must keep an unattested practice CI workflow and test file`);
        }
      } else if (room.ci && room.ci.testFile) {
        errors.push(`${room.id} must not invent a CI test file`);
      }
      if (room.digestPrefix) errors.push(`${room.id} must not invent a digest prefix`);
      if (room.track === "beginner" && room.order === 0 && room.prerequisiteId !== null) {
        errors.push("beginner-01 must not have a prerequisite");
      }
      if (room.track === "beginner" && room.order > 0 && room.prerequisiteId !== beginnerRooms[room.order - 1].id) {
        errors.push(`${room.id} prerequisite must stay inside the beginner track`);
      }
      if (room.track === "builder" && room.order === 0 && room.prerequisiteId !== "beginner-03") {
        errors.push("builder-01 prerequisite must be beginner-03");
      }
      if (room.track === "builder" && room.order > 0 && room.prerequisiteId !== builderRooms[room.order - 1].id) {
        errors.push(`${room.id} prerequisite must stay inside the builder track`);
      }
      if (String(room.prerequisiteId || "").startsWith("room-")) {
        errors.push(`${room.id} must not be locked behind a production room`);
      }
    } else {
      if (room.order !== Number(String(room.id).slice(-2))) {
        errors.push(`${room.id} order ${room.order} does not match id`);
      }
      if (room.code !== `ROOM-${String(room.order).padStart(2, "0")}`) {
        errors.push(`${room.id} code ${room.code} does not match order`);
      }
      if (CANONICAL_PRODUCTION_TITLES[room.id] && room.title !== CANONICAL_PRODUCTION_TITLES[room.id]) {
        errors.push(`${room.id} title drifted from canonical production title`);
      }
      if (!room.ci || room.ci.attested !== true || !room.ci.testFile) {
        errors.push(`${room.id} must keep its CI test file`);
      }
      if (room.id === "room-00" && room.prerequisiteId !== null) {
        errors.push("room-00 must not have a prerequisite");
      }
      if (room.id !== "room-00") {
        const prev = `room-0${room.order - 1}`;
        if (room.prerequisiteId !== prev) {
          errors.push(`${room.id} prerequisite must be ${prev}`);
        }
      }
      if (room.id === "room-09" && room.ci.workflow !== ".github/workflows/eval-verify.yml") {
        errors.push("room-09 workflow must remain .github/workflows/eval-verify.yml");
      }
      if (room.id === "room-06" && room.ci.workflow !== ".github/workflows/room06-gate.yml") {
        errors.push("room-06 workflow must remain .github/workflows/room06-gate.yml");
      }
      if (room.id === "room-06" && room.ci.testFile !== "tests/test_observability_gate.py") {
        errors.push("room-06 test file must remain tests/test_observability_gate.py");
      }
      if (room.id === "room-09" && room.ci.testFile !== "tests/test_reliability.py") {
        errors.push("room-09 test file must remain tests/test_reliability.py");
      }
      if (room.ci.attested) {
        const snippet = workflowSnippet(room);
        if (!snippet.includes(room.ci.workflow.split("/").pop().replace(/\.yml$/, ""))) {
          errors.push(`${room.id} workflow snippet is missing the registry workflow name`);
        }
        if (!snippet.includes(room.ci.testFile)) {
          errors.push(`${room.id} workflow snippet is missing ${room.ci.testFile}`);
        }
        if (/@[vV][0-9]/.test(snippet) || /uses: actions\/[a-z-]+@v/.test(snippet)) {
          errors.push(`${room.id} workflow snippet still uses a mutable action tag`);
        }
        const uses = [...snippet.matchAll(/uses: ([^\s]+)/g)].map((match) => match[1]);
        for (const ref of uses) {
          const sha = ref.split("@")[1] || "";
          if (!/^[0-9a-f]{40}$/.test(sha)) errors.push(`${room.id} action is not pinned to a 40-char SHA: ${ref}`);
        }
      }
      const seenGroup = new Set();
      for (const group of room.ci.groups || []) {
        if (seenGroup.has(group)) errors.push(`${room.id} duplicate CI group ${group}`);
        seenGroup.add(group);
      }
    }
  });

  const productionIds = ROOMS.filter((room) => room.id.startsWith("room-")).map((room) => room.id);
  if (productionIds.join(",") !== "room-00,room-01,room-02,room-03,room-04,room-05,room-06,room-07,room-08,room-09") {
    errors.push("production rooms ROOM-00 through ROOM-09 must remain in order");
  }

  if (errors.length) {
    throw new Error(`Room registry failed:\n- ${errors.join("\n- ")}`);
  }
  return true;
}

/**
 * Fail when a surface blob uses a forbidden alias as that room's identity.
 * `text` is the rendered copy for one room on one surface.
 */
function assertSurfaceCopy(roomId, text) {
  const room = roomById(roomId);
  const haystack = String(text);
  const errors = [];
  if (!haystack.includes(room.title)) {
    errors.push(`${roomId} copy is missing canonical title`);
  }
  for (const forbidden of FORBIDDEN_TITLES[roomId] || []) {
    if (haystack.includes(forbidden)) {
      errors.push(`${roomId} copy still uses forbidden title: ${forbidden}`);
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return true;
}

const api = {
  rooms: ROOMS,
  tracks: TRACKS,
  forbiddenTitles: FORBIDDEN_TITLES,
  roomById,
  roomByCode,
  roomsForTrack,
  trackByRoute,
  roomByRoute,
  ciRooms,
  project,
  curriculumHours,
  curriculumHoursLabel,
  curriculumLabel,
  curriculumSplit,
  homepageSeo,
  privacyPolicy: PRIVACY_POLICY,
  privacyPolicyItems,
  renderPrivacyPolicyList,
  publicRoutes,
  pageMeta,
  foundationsStage: FOUNDATIONS_STAGE,
  learningPathOrder: LEARNING_PATH_ORDER,
  lessonTrackSequence,
  trackItemForPath,
  nextTrackItem,
  trackNextFooterHtml,
  sitePages: SITE_PAGES,
  actionPins: ACTION_PINS,
  capstoneGate: CAPSTONE_GATE,
  workflowSnippet,
  glossaryTerms,
  gradedQuestionIdsFor,
  labModuleForRoom,
  routeModulesFor,
  gradingPlanFor,
  stylesForRoute,
  scriptsForRoute,
  navViewForPath,
  assertRegistry,
  assertSurfaceCopy,
  copyCheckSentence: COPY_CHECK_SENTENCE,
  repoAllowlistSentence: REPO_ALLOWLIST_SENTENCE,
  repoAllowlistSentenceFor,
  capstoneRecordPrereqSentence: CAPSTONE_RECORD_PREREQ_SENTENCE,
  changedFilesRecordSentence: CHANGED_FILES_RECORD_SENTENCE,
  foundationsPytestBackSentence: FOUNDATIONS_PYTEST_BACK_SENTENCE,
  builder01ToolArgSafetyNote: BUILDER01_TOOL_ARG_SAFETY_NOTE,
  builder01OptionalToolArgWalkthrough: BUILDER01_OPTIONAL_TOOL_ARG_WALKTHROUGH,
  builder01SchemaGuidanceSentence: BUILDER01_SCHEMA_GUIDANCE_SENTENCE,
  builder05StdioScopeSentence: BUILDER05_STDIO_SCOPE_SENTENCE,
  builder07ClockSentence: BUILDER07_CLOCK_SENTENCE,
  capstoneTriadGuardrailSentence: CAPSTONE_TRIAD_GUARDRAIL_SENTENCE,
  room01BuilderAttackLine: ROOM01_BUILDER_ATTACK_LINE,
  builder07OverBudgetStopSentence: BUILDER07_OVERBUDGET_STOP_SENTENCE,
  builderIndexAttackMap: BUILDER_INDEX_ATTACK_MAP,
  roomBuilderMap: ROOM_BUILDER_MAP,
  portfolioBuildThenAttackSentence: PORTFOLIO_BUILD_THEN_ATTACK_SENTENCE,
  portfolioLearnerRecordSentence: PORTFOLIO_LEARNER_RECORD_SENTENCE,
  capstoneVerifiedRunPublicRecordSentence: CAPSTONE_VERIFIED_RUN_PUBLIC_RECORD_SENTENCE,
  beginnerLessonPlainSentence: BEGINNER_LESSON_PLAIN_SENTENCE,
  placementSkipSentence: PLACEMENT_SKIP_SENTENCE,
  beginner03MockModelSentence: BEGINNER03_MOCK_MODEL_SENTENCE,
  roomTask3PlainLabel: ROOM_TASK3_PLAIN_LABEL,
  room03HitlGloss: ROOM03_HITL_GLOSS,
  room01NfkcGloss: ROOM01_NFKC_GLOSS,
  room01BidiGloss: ROOM01_BIDI_GLOSS,
  room07RecallAt3Gloss: ROOM07_RECALL_AT_3_GLOSS,
  room07MrrGloss: ROOM07_MRR_GLOSS,
  room08NhiGloss: ROOM08_NHI_GLOSS,
  room08SeccompGloss: ROOM08_SECCOMP_GLOSS,
  room08ImdsGloss: ROOM08_IMDS_GLOSS,
  roomJargonGlossFor,
  roomJargonGlossHtml
};

if (typeof window !== "undefined") {
  window.AgentBox = window.AgentBox || {};
  window.AgentBox.ROOM_REGISTRY = api;
}

export {
  ROOMS as rooms,
  TRACKS as tracks,
  FORBIDDEN_TITLES as forbiddenTitles,
  roomById,
  roomByCode,
  roomsForTrack,
  trackByRoute,
  roomByRoute,
  ciRooms,
  project,
  curriculumHours,
  curriculumHoursLabel,
  curriculumLabel,
  curriculumSplit,
  homepageSeo,
  PRIVACY_POLICY as privacyPolicy,
  privacyPolicyItems,
  renderPrivacyPolicyList,
  publicRoutes,
  pageMeta,
  FOUNDATIONS_STAGE as foundationsStage,
  LEARNING_PATH_ORDER as learningPathOrder,
  lessonTrackSequence,
  trackItemForPath,
  nextTrackItem,
  trackNextFooterHtml,
  SITE_PAGES as sitePages,
  ACTION_PINS as actionPins,
  CAPSTONE_GATE as capstoneGate,
  workflowSnippet,
  glossaryTerms,
  gradedQuestionIdsFor,
  labModuleForRoom,
  routeModulesFor,
  gradingPlanFor,
  stylesForRoute,
  scriptsForRoute,
  navViewForPath,
  assertRegistry,
  assertSurfaceCopy,
  COPY_CHECK_SENTENCE as copyCheckSentence,
  REPO_ALLOWLIST_SENTENCE as repoAllowlistSentence,
  repoAllowlistSentenceFor,
  CAPSTONE_RECORD_PREREQ_SENTENCE as capstoneRecordPrereqSentence,
  CHANGED_FILES_RECORD_SENTENCE as changedFilesRecordSentence,
  FOUNDATIONS_PYTEST_BACK_SENTENCE as foundationsPytestBackSentence,
  BUILDER01_TOOL_ARG_SAFETY_NOTE as builder01ToolArgSafetyNote,
  BUILDER01_OPTIONAL_TOOL_ARG_WALKTHROUGH as builder01OptionalToolArgWalkthrough,
  BUILDER01_SCHEMA_GUIDANCE_SENTENCE as builder01SchemaGuidanceSentence,
  BUILDER05_STDIO_SCOPE_SENTENCE as builder05StdioScopeSentence,
  BUILDER07_CLOCK_SENTENCE as builder07ClockSentence,
  CAPSTONE_TRIAD_GUARDRAIL_SENTENCE as capstoneTriadGuardrailSentence,
  ROOM01_BUILDER_ATTACK_LINE as room01BuilderAttackLine,
  BUILDER07_OVERBUDGET_STOP_SENTENCE as builder07OverBudgetStopSentence,
  BUILDER_INDEX_ATTACK_MAP as builderIndexAttackMap,
  ROOM_BUILDER_MAP as roomBuilderMap,
  PORTFOLIO_BUILD_THEN_ATTACK_SENTENCE as portfolioBuildThenAttackSentence,
  PORTFOLIO_LEARNER_RECORD_SENTENCE as portfolioLearnerRecordSentence,
  CAPSTONE_VERIFIED_RUN_PUBLIC_RECORD_SENTENCE as capstoneVerifiedRunPublicRecordSentence,
  BEGINNER_LESSON_PLAIN_SENTENCE as beginnerLessonPlainSentence,
  PLACEMENT_SKIP_SENTENCE as placementSkipSentence,
  BEGINNER03_MOCK_MODEL_SENTENCE as beginner03MockModelSentence,
  ROOM_TASK3_PLAIN_LABEL as roomTask3PlainLabel,
  ROOM03_HITL_GLOSS as room03HitlGloss,
  ROOM01_NFKC_GLOSS as room01NfkcGloss,
  ROOM01_BIDI_GLOSS as room01BidiGloss,
  ROOM07_RECALL_AT_3_GLOSS as room07RecallAt3Gloss,
  ROOM07_MRR_GLOSS as room07MrrGloss,
  ROOM08_NHI_GLOSS as room08NhiGloss,
  ROOM08_SECCOMP_GLOSS as room08SeccompGloss,
  ROOM08_IMDS_GLOSS as room08ImdsGloss,
  roomJargonGlossFor,
  roomJargonGlossHtml
};
