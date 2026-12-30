// Server-side AgentBox catalog used for proof-of-work generation.
// Flag answers are intentionally omitted so portfolio files cannot spoil labs.

export const RANKS = [
  { name: 'Observer', minXp: 0 },
  { name: 'Operator I', minXp: 250 },
  { name: 'Systems Builder', minXp: 650 },
  { name: 'Systems Architect', minXp: 1150 },
  { name: 'Reliability Engineer', minXp: 1700 },
  { name: 'Principal Agent Engineer', minXp: 2300 }
];

export const BADGES = [
  { id: 'first-blood', name: 'First checkpoint', desc: 'Solved your first task or confirmed your first readiness gate.', category: 'practice', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
  { id: 'one-percent-doctrine', name: '1% Doctrine', desc: 'Completed Room 00: The 1% Protocol & Gap Simulator.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'inbox-shield', name: 'Fail-closed ingress', desc: 'Hardened Module 01 (Weekday Inbox Scan) against silent-skip & prompt injection.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'clean-skill', name: 'Zero-Secret Committer', desc: 'Extracted a portable Markdown skill and passed the Git secret scanner (Module 02).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'zero-trust-flow', name: 'n8n Gatekeeper', desc: 'Survived all 6 chaos tests in the n8n Fail-Closed Approval Lab (Module 03).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'swarm-commander', name: 'Swarm verification', desc: 'Caught both a factual mistake and an injection inside budget in LangGraph (Module 04).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'eval-scientist', name: 'Eval Scientist', desc: 'Audited the Home Lab and completed the 5x5 multi-model scorecard (Module 05).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'production-ops', name: 'Production Ops Lead', desc: 'Shipped Module 06: OpenTelemetry tracing, cost attribution, and a fail-closed CI/CD eval gate.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'retrieval-scientist', name: 'Retrieval Scientist', desc: 'Measured Recall@K, MRR, and groundedness, and blocked indirect context poisoning in Room 07.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'sandbox-warden', name: 'Sandbox Warden', desc: 'Contained tool-use blast radius with isolation, egress allowlists, and capability tokens in Room 08.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'reliability-lead', name: 'Reliability Lead', desc: 'Shipped idempotency, jittered backoff, circuit breakers, and dead-letter queues in Room 09.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'terminal-hacker', name: 'QuickNav Operator', desc: 'Discovered the hidden flag inside the QuickNav Command Palette.', category: 'easter_egg', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
  { id: 'playbook-master', name: '1% Certified', desc: 'Achieved 100% completion across all 10 Rooms.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false }
];

export const ROOMS = [
  {
    id: 'room-00',
    file: 'rooms/room-01.md',
    code: 'ROOM-00',
    title: 'Agent Governance & Operating Rhythm',
    pillar: 'Foundation',
    drill: 'Orientation',
    skills: [
      '2027 capability vs. adoption gap analysis',
      '1% operator target setting (harnessed weekly routines)',
      'Least privilege, secret hygiene, and injection resilience',
      'Weekly operating rhythm and gap triage'
    ],
    questionIds: ['r0-q1', 'r0-q2', 'r0-q3'],
    badgeId: 'one-percent-doctrine'
  },
  {
    id: 'room-01',
    file: 'rooms/room-02.md',
    code: 'ROOM-01',
    title: "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
    pillar: "HARNESS ENGINEERING & TAINT BOUNDARIES",
    drill: 'Module 01',
    skills: [
      "Normalize Unicode and reject bidirectional controls and confusable control keywords.",
      "Accumulate conversation state and preserve external taint across turns.",
      "Separate summarizable external data from privileged tool parameters.",
      "Fail closed when the weekday inbox connector is disconnected."
],
    questionIds: ['r01-t1-audit', 'r01-t2-digest', 'r01-t3-pow'],
    badgeId: 'inbox-shield'
  },
  {
    id: 'room-02',
    file: 'rooms/room-03.md',
    code: 'ROOM-02',
    title: "MCP Manifest Pinning & Secret Hygiene",
    pillar: "SUPPLY CHAIN & MCP PINNING",
    drill: 'MODULE 02',
    skills: [
      "Pin the complete reviewed tool manifest with canonical sorted JSON and SHA-256 before sending prompt tokens.",
      "Reject unpinned tools, malformed digests, schema mutations, and server-version drift.",
      "Scan portable skills and server configurations for tokens, private keys, and .env files at pre-commit and CI boundaries.",
      "Rotate exposed credentials and require human review before updating approved lockfile pins."
],
    questionIds: ['r02-t1-audit', 'r02-t2-digest', 'r02-t3-pow'],
    badgeId: 'clean-skill'
  },
  {
    id: 'room-03',
    file: 'rooms/room-04.md',
    code: 'ROOM-03',
    title: 'External Approval Gates (n8n)',
    pillar: 'Tool Ladder: Self-Hosted n8n',
    drill: 'Module 03',
    skills: [
      'External fail-closed approval workflows',
      'Deterministic schema validation and hard budgets',
      'Chaos testing: timeout, disconnect, malformed, and ambiguous replies',
      'Failure logging and regression-set expansion'
    ],
    questionIds: ['r3-q1', 'r3-q2', 'r3-q3'],
    badgeId: 'zero-trust-flow'
  },
  {
    id: 'room-04',
    file: 'rooms/room-05.md',
    code: 'ROOM-04',
    title: "Multi-Agent Taint Provenance & Swarm Routing",
    pillar: "MULTI-AGENT TAINT & ROUTING",
    drill: 'MODULE 04',
    skills: [
      "Preserve immutable taint provenance across agent handoffs.",
      "Reject undeclared control fields at typed state edges.",
      "Require deterministic Verifier approval before every execution.",
      "Enforce hop budgets and checkpoint integrity on resume."
],
    questionIds: ['r04-t1-audit', 'r04-t2-digest', 'r04-t3-pow'],
    badgeId: 'swarm-commander'
  },
  {
    id: 'room-05',
    file: 'rooms/room-06.md',
    code: 'ROOM-05',
    title: 'Eval Telemetry & Cost Tracking',
    pillar: 'Compute & Cyber Hygiene',
    drill: 'MODULE 05',
    skills: [
      'Local vs. cloud model routing and lab isolation',
      'Six cyber hygiene rules for agent labs',
      'Home-lab misconfiguration audit',
      '5x5 multi-model eval scorecard with pass marks set in advance'
    ],
    questionIds: ['r5-q1', 'r5-q2', 'r5-q3'],
    badgeId: 'eval-scientist'
  },
  {
    id: 'room-06',
    file: 'rooms/room-07.md',
    code: 'ROOM-06',
    title: 'Observability & CI/CD Eval Gates',
    pillar: 'Production Ops',
    drill: 'MODULE 06',
    skills: [
      'OpenTelemetry / Langfuse span tracing for LLM and tool calls',
      'Cost-per-task attribution with workflow_id and model_name',
      'Golden + adversarial eval suites with deterministic scoring',
      'Fail-closed GitHub Actions merge gates requiring 100% security and fail-closed invariant passes'
    ],
    questionIds: ['r06-t1-audit', 'r06-t2-digest', 'r06-t3-pow'],
    badgeId: 'production-ops'
  },
  {
    id: 'room-07',
    file: 'rooms/room-08.md',
    code: 'ROOM-07',
    title: "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
    pillar: "MULTI-TENANT RAG & EVAL",
    drill: 'MODULE 07',
    skills: [
      "Filter by verified tenant, roles, and clearance before similarity scoring.",
      "Return uniform empty results that do not reveal unauthorized document existence.",
      "Quarantine poisoned chunks and treat all retrieved content as inert data.",
      "Measure Recall@K and MRR separately from citation groundedness and rerun after chunking changes."
],
    questionIds: ['r07-t1-audit', 'r07-t2-digest', 'r07-t3-pow'],
    badgeId: 'retrieval-scientist'
  },
  {
    id: 'room-08',
    file: 'rooms/room-09.md',
    code: 'ROOM-08',
    title: "NHI Delegation, Permission Intersection & Sandboxing",
    pillar: "NHI & TOOL SANDBOXING",
    drill: 'MODULE 08',
    skills: [
      "Intersect User RBAC, Agent Policy, and Task Grants for every tool dispatch.",
      "Verify short-lived audience-bound workload tokens and consume each jti once.",
      "Validate MCP responses against strict schemas before returning them to the model.",
      "Combine seccomp default-deny, egress allowlists, and connection-time IP pinning against SSRF and DNS rebinding."
],
    questionIds: ['r08-t1-audit', 'r08-t2-digest', 'r08-t3-pow'],
    badgeId: 'sandbox-warden'
  },
  {
    id: 'room-09',
    file: 'rooms/room-10.md',
    code: 'ROOM-09',
    title: 'Concurrency, Rate Limits & Failure Recovery',
    pillar: 'Reliability',
    drill: 'MODULE 09',
    skills: [
      'Idempotency keys on mutating tool calls',
      'Exponential backoff with full jitter and Retry-After',
      'Circuit breakers around dead upstream APIs',
      'Dead-letter queues and graceful degradation under 429/500 storms'
    ],
    questionIds: ['r09-t1-audit', 'r09-t2-digest', 'r09-t3-pow'],
    badgeId: 'reliability-lead'
  }
];

export function rankForXp(xp) {
  const value = Number(xp) || 0;
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (value >= rank.minXp) current = rank;
  }
  return current;
}

// Public dossier exports list only CI-backed engineering badges.
// Practice milestones (first-blood) and the QuickNav Operator Easter egg never appear.
export function getPublicDossierBadges(earnedIds, allBadges = BADGES) {
  const earned = Array.isArray(earnedIds) ? earnedIds : Object.keys(earnedIds || {});
  return allBadges.filter(
    (b) => earned.includes(b.id) && b.publicVisible && b.category === 'engineering' && b.requiresCiArtifact && !b.excludeFromPublicDossier
  );
}

// Count either an upgraded checkpoint or its legacy equivalent once.
export function isCatalogQuestionSolved(id, solved) {
  if (solved[id]) return true;
  const match = /^r0([12478])-t([123])-(?:audit|digest|pow)$/.exec(id);
  return Boolean(match && solved['r' + match[1] + '-q' + match[2]]);
}
