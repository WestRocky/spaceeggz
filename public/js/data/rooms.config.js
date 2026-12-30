/* =============================================================================
   SpaceEggz canonical room registry.

   Single source of truth for ROOM-00 through ROOM-09. Learning Path, room
   pages, PoW blueprints, QuickNav, Study Bot, milestones, badges, portfolio
   trace labels, and the CI artifact matrix must read identity from here.

   Authority: public/js/data/playbookData.js room objects, confirmed against
   the live /learning-path titles. Milestone strings and badge blurbs that
   rename a room are drift, not alternate titles.

   Load:
     browser  -> window.AgentBox.ROOM_REGISTRY
     node     -> import from this file (ESM)
   ============================================================================= */

const ROOMS = [
  {
    id: "room-00",
    code: "ROOM-00",
    order: 0,
    track: "mastery",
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
    track: "mastery",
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
    track: "mastery",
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
    track: "mastery",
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
    labTitle: "Researcher → Builder → Verifier Taint Boundary & Graph Debugger",
    badgeId: "swarm-commander",
    routes: { room: "/room/04", pow: "/room/04/pow" },
    quickNav: "open room-04",
    studyBotWalkthroughs: ["room-04-taint-routing"],
    digestPrefix: "ROOM04-VERIFIED",
    starterArtifact: "langgraph-checkpointer",
    traceReplays: [],
    ci: {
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
    studyBotWalkthroughs: ["room-06-sha-mismatch"],
    digestPrefix: "ROOM06-VERIFIED",
    starterArtifact: null,
    traceReplays: [],
    ci: {
      workflow: ".github/workflows/room06-gate.yml",
      sourceFiles: ["src/observability_gate.py"],
      testFile: "tests/test_observability_gate.py",
      groups: ["test_eval_harness_and_gates", "test_telemetry_redaction"],
      minimumTests: null,
      artifact: "artifacts/eval_summary.json"
    }
  },
  {
    id: "room-07",
    code: "ROOM-07",
    order: 7,
    track: "mastery",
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
      workflow: ".github/workflows/eval-verify.yml",
      sourceFiles: ["src/reliability.py"],
      testFile: "tests/test_reliability.py",
      groups: ["test_schema", "test_injection", "test_fail_closed", "test_reliability"],
      minimumTests: null,
      artifact: null,
      workflowException: "Only mastery room whose gate file is not roomNN-gate.yml."
    }
  }
];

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

const byId = Object.fromEntries(ROOMS.map((room) => [room.id, room]));
const byCode = Object.fromEntries(ROOMS.map((room) => [room.code, room]));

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
        prerequisiteId: room.prerequisiteId
      };
    case "quicknav":
      return { id: room.id, code: room.code, title: room.title, command: room.quickNav };
    case "study-bot":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        walkthroughs: room.studyBotWalkthroughs
      };
    case "pow":
      return {
        id: room.id,
        code: room.code,
        title: room.title,
        route: room.routes.pow,
        ci: room.ci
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
        sourceFiles: room.ci.sourceFiles
      };
    default:
      throw new Error(`Unknown surface: ${surface}`);
  }
}

function assertRegistry() {
  const errors = [];
  const ids = new Set();
  const codes = new Set();
  const labs = new Set();
  const badges = new Set();

  ROOMS.forEach((room, index) => {
    if (room.order !== index) errors.push(`${room.id} order ${room.order} != ${index}`);
    if (ids.has(room.id)) errors.push(`duplicate id ${room.id}`);
    if (codes.has(room.code)) errors.push(`duplicate code ${room.code}`);
    if (labs.has(room.labId)) errors.push(`duplicate labId ${room.labId}`);
    if (badges.has(room.badgeId)) errors.push(`duplicate badgeId ${room.badgeId}`);
    ids.add(room.id);
    codes.add(room.code);
    labs.add(room.labId);
    badges.add(room.badgeId);

    if (room.code !== `ROOM-${String(index).padStart(2, "0")}`) {
      errors.push(`${room.id} code ${room.code} does not match order`);
    }
    if (index === 0 && room.prerequisiteId !== null) {
      errors.push("room-00 must not have a prerequisite");
    }
    if (index > 0 && room.prerequisiteId !== ROOMS[index - 1].id) {
      errors.push(`${room.id} prerequisite must be ${ROOMS[index - 1].id}`);
    }
    if (!room.labTitle) errors.push(`${room.id} missing labTitle`);
    for (const forbidden of FORBIDDEN_TITLES[room.id] || []) {
      if (room.title.includes(forbidden) || room.labTitle.includes(forbidden)) {
        errors.push(`${room.id} canonical title contains forbidden alias: ${forbidden}`);
      }
    }
    const seenGroup = new Set();
    for (const group of room.ci.groups) {
      if (seenGroup.has(group)) errors.push(`${room.id} duplicate CI group ${group}`);
      seenGroup.add(group);
    }
  });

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
  forbiddenTitles: FORBIDDEN_TITLES,
  roomById,
  roomByCode,
  project,
  assertRegistry,
  assertSurfaceCopy
};

if (typeof window !== "undefined") {
  window.AgentBox = window.AgentBox || {};
  window.AgentBox.ROOM_REGISTRY = api;
}

export {
  ROOMS as rooms,
  FORBIDDEN_TITLES as forbiddenTitles,
  roomById,
  roomByCode,
  project,
  assertRegistry,
  assertSurfaceCopy
};
