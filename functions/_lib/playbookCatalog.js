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
  { id: 'first-blood', name: 'First Blood', desc: 'Solved your first task or confirmed your first readiness gate.', category: 'practice', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
  { id: 'one-percent-doctrine', name: '1% Doctrine', desc: 'Completed Room 00: The 1% Protocol & Gap Simulator.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'inbox-shield', name: 'Fail-Closed Zealot', desc: 'Hardened Drill 1 (Weekday Inbox Scan) against silent-skip & prompt injection.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'clean-skill', name: 'Zero-Secret Committer', desc: 'Extracted a portable Markdown skill and passed the Git secret scanner (Drill 1.5).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'zero-trust-flow', name: 'n8n Gatekeeper', desc: 'Survived all 6 chaos tests in the n8n Fail-Closed Approval Lab (Drill 2).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'swarm-commander', name: 'Swarm Commander', desc: 'Caught both a factual mistake and an injection inside budget in LangGraph (Drill 3).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'eval-scientist', name: 'Eval Scientist', desc: 'Audited the Home Lab and completed the 5x5 multi-model scorecard (Drill 4).', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
  { id: 'production-ops', name: 'Production Ops Lead', desc: 'Shipped Drill 5: OpenTelemetry tracing, cost attribution, and a fail-closed CI/CD eval gate.', category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false },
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
    title: 'Adversarial Guardrails & Fail-Closed Verifier',
    pillar: 'Pillar 1: Harness Engineering',
    drill: 'Drill 1',
    skills: [
      'Eight-part agent harness anatomy',
      'Fail-closed approval gates and BLOCKED stops',
      'Prompt-injection defense for untrusted inbox content',
      'Silent-skip failure detection on disconnected accounts'
    ],
    questionIds: ['r1-q1', 'r1-q2', 'r1-q3'],
    badgeId: 'inbox-shield'
  },
  {
    id: 'room-02',
    file: 'rooms/room-03.md',
    code: 'ROOM-02',
    title: 'Skill Extraction & Secret Hygiene',
    pillar: 'Pillar 2: Agent & Skill Design',
    drill: 'Drill 1.5',
    skills: [
      'Reusable Markdown skill extraction after two successes',
      'Input/output schemas, budgets, and BLOCKED conditions',
      'Git secret scanning and zero-secret commits',
      'Skip-if-unchanged scheduled routine hygiene'
    ],
    questionIds: ['r2-q1', 'r2-q2', 'r2-q3'],
    badgeId: 'clean-skill'
  },
  {
    id: 'room-03',
    file: 'rooms/room-04.md',
    code: 'ROOM-03',
    title: 'External Approval Gates (n8n)',
    pillar: 'Tool Ladder: Self-Hosted n8n',
    drill: 'Drill 2',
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
    title: 'Stateful Multi-Agent Routing (LangGraph)',
    pillar: 'Pillar 3: Multi-Agent Swarms',
    drill: 'Drill 3',
    skills: [
      'Planner / worker / verifier swarm contracts',
      'LangGraph checkpointers for pause, resume, and human approval',
      'Handoff contracts: format, provenance, and BLOCKED conditions',
      'Budget caps, injection defense, and source-audit verification'
    ],
    questionIds: ['r4-q1', 'r4-q2', 'r4-q3'],
    badgeId: 'swarm-commander'
  },
  {
    id: 'room-05',
    file: 'rooms/room-06.md',
    code: 'ROOM-05',
    title: 'Eval Telemetry & Cost Tracking',
    pillar: 'Pillar 4: Compute & Cyber Hygiene',
    drill: 'Drill 4',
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
    drill: 'Drill 5',
    skills: [
      'OpenTelemetry / Langfuse span tracing for LLM and tool calls',
      'Cost-per-task attribution with workflow_id and model_name',
      'Golden + adversarial eval suites with deterministic scoring',
      'Fail-closed GitHub Actions merge gates at a 95% pass-rate threshold'
    ],
    questionIds: ['r6-q1', 'r6-q2', 'r6-q3'],
    badgeId: 'production-ops'
  },
  {
    id: 'room-07',
    file: 'rooms/room-08.md',
    code: 'ROOM-07',
    title: 'RAG & Retrieval Evaluation',
    pillar: 'RAG & Retrieval',
    drill: 'Drill 6',
    skills: [
      'Recall@K and MRR on a labeled retrieval set',
      'Citation faithfulness / groundedness against source IDs',
      'Chunking and embedding regression detection',
      'Indirect context poisoning defenses for retrieved tickets'
    ],
    questionIds: ['r7-q1', 'r7-q2', 'r7-q3'],
    badgeId: 'retrieval-scientist'
  },
  {
    id: 'room-08',
    file: 'rooms/room-09.md',
    code: 'ROOM-08',
    title: 'Tool-Use Sandboxing & Blast-Radius Containment',
    pillar: 'Sandboxing',
    drill: 'Drill 7',
    skills: [
      'Ephemeral container/microVM isolation for tool calls',
      'Read-only filesystem and dropped capabilities',
      'Egress allowlists and metadata IP blocks',
      'Scoped capability tokens and SSRF/command-injection containment'
    ],
    questionIds: ['r8-q1', 'r8-q2', 'r8-q3'],
    badgeId: 'sandbox-warden'
  },
  {
    id: 'room-09',
    file: 'rooms/room-10.md',
    code: 'ROOM-09',
    title: 'Concurrency, Rate Limits & Failure Recovery',
    pillar: 'Reliability',
    drill: 'Drill 8',
    skills: [
      'Idempotency keys on mutating tool calls',
      'Exponential backoff with full jitter and Retry-After',
      'Circuit breakers around dead upstream APIs',
      'Dead-letter queues and graceful degradation under 429/500 storms'
    ],
    questionIds: ['r9-q1', 'r9-q2', 'r9-q3'],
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
