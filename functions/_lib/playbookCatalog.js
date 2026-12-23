// Server-side AgentBox catalog used for proof-of-work generation.
// Flag answers are intentionally omitted so portfolio files cannot spoil labs.

export const RANKS = [
  { name: '99% Tourist', minXp: 0 },
  { name: 'Prompt Apprentice', minXp: 250 },
  { name: 'Harness Engineer', minXp: 650 },
  { name: 'Skill Forger', minXp: 1150 },
  { name: 'Swarm Architect', minXp: 1700 },
  { name: '1% AI-Native', minXp: 2300 }
];

export const BADGES = [
  { id: 'first-blood', name: 'First Blood', desc: 'Captured your first flag or solved your first task.' },
  { id: 'one-percent-doctrine', name: '1% Doctrine', desc: 'Completed Room 00: The 1% Protocol & Gap Simulator.' },
  { id: 'inbox-shield', name: 'Fail-Closed Zealot', desc: 'Hardened Drill 1 (Weekday Inbox Scan) against silent-skip & prompt injection.' },
  { id: 'clean-skill', name: 'Zero-Secret Committer', desc: 'Extracted a portable Markdown skill and passed the Git secret scanner (Drill 1.5).' },
  { id: 'zero-trust-flow', name: 'n8n Gatekeeper', desc: 'Survived all 6 chaos tests in the n8n Fail-Closed Approval Lab (Drill 2).' },
  { id: 'swarm-commander', name: 'Swarm Commander', desc: 'Caught both a factual mistake and an injection inside budget in LangGraph (Drill 3).' },
  { id: 'eval-scientist', name: 'Eval Scientist', desc: 'Audited the Home Lab and completed the 5x5 multi-model scorecard (Drill 4).' },
  { id: 'production-ops', name: 'Production Ops Lead', desc: 'Shipped Drill 6: OpenTelemetry tracing, cost attribution, and a fail-closed CI/CD eval gate.' },
  { id: 'terminal-hacker', name: 'AttackBox Operator', desc: 'Discovered the hidden flag inside the AttackBox CLI terminal.' },
  { id: 'playbook-master', name: '2027 1% Certified', desc: 'Achieved 100% completion across all 7 Playbook Rooms.' }
];

export const ROOMS = [
  {
    id: 'room-00',
    file: 'rooms/room-01.md',
    code: 'ROOM-00',
    title: 'The 1% Protocol & Operating Rhythm',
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
    title: 'Harness Engineering: Operation Inbox Shield',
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
    title: 'Skill Extraction & Agent Hygiene: Operation Clean Skill',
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
    title: 'n8n Fail-Closed Gates: Operation Zero Trust Flow',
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
    title: 'Multi-Agent Swarms & LangGraph: Operation Triad',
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
    title: 'Compute, Cyber Hygiene & Eval Telemetry: Operation Scorecard',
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
    title: 'Production Ops: Observability & CI/CD Evals',
    pillar: 'Production Ops',
    drill: 'Drill 6',
    skills: [
      'OpenTelemetry / Langfuse span tracing for LLM and tool calls',
      'Cost-per-task attribution with workflow_id and model_name',
      'Golden + adversarial eval suites with deterministic scoring',
      'Fail-closed GitHub Actions merge gates at a 95% pass-rate threshold'
    ],
    questionIds: ['r6-q1', 'r6-q2', 'r6-q3'],
    badgeId: 'production-ops'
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
