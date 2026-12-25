/* ==========================================================================
   AGENTBOX // Complete 2027 Playbook Data Model
   Faithfully mapped from the "2027 Playbook: Mastering General AI,
   Agents, and Harnesses" (Revised Edition, Dec 21, 2026)
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.DATA = {
  ranks: [
    { name: 'Civilian', title: '', subtitle: 'Civilian', minXp: 0, badge: '🌱', desc: 'Casual chatbot user — still on the linear adoption curve.' },
    { name: 'Cadet', title: 'Cadet', subtitle: 'Prompt Apprentice', minXp: 250, badge: '🔧', desc: 'Learning specs, boundaries, and why models need guardrails.' },
    { name: 'Astronaut', title: 'Astronaut', subtitle: 'Harness Engineer', minXp: 650, badge: '🛡️', desc: 'Builds fail-closed harnesses, BLOCKED stops, and injection defenses.' },
    { name: 'Mission Specialist', title: 'Mission Specialist', subtitle: 'Skill Forger', minXp: 1150, badge: '📜', desc: 'Extracts portable Markdown skills and enforces Git & secret hygiene.' },
    { name: 'Payload Commander', title: 'Payload Commander', subtitle: 'Swarm Architect', minXp: 1700, badge: '🕸️', desc: 'Orchestrates multi-agent LangGraph swarms with checkpointers & caps.' },
    { name: 'Mission Commander', title: 'Mission Commander', subtitle: '1% AI-Native', minXp: 2300, badge: '⚡', desc: 'Operates 3+ harnessed weekly routines with evals, telemetry, and cyber hygiene.' }
  ],

  badges: [
    { id: 'first-blood', icon: '🩸', name: 'First Blood', desc: 'Captured your first flag or solved your first task.', xp: 50 },
    { id: 'one-percent-doctrine', icon: '🎯', name: '1% Doctrine', desc: 'Completed Room 00: The 1% Protocol & Gap Simulator.', xp: 100 },
    { id: 'inbox-shield', icon: '🛡️', name: 'Fail-Closed Zealot', desc: 'Hardened Drill 1 (Weekday Inbox Scan) against silent-skip & prompt injection.', xp: 150 },
    { id: 'clean-skill', icon: '📜', name: 'Zero-Secret Committer', desc: 'Extracted a portable Markdown skill and passed the Git secret scanner (Drill 1.5).', xp: 150 },
    { id: 'zero-trust-flow', icon: '🔒', name: 'n8n Gatekeeper', desc: 'Survived all 6 chaos tests in the n8n Fail-Closed Approval Lab (Drill 2).', xp: 175 },
    { id: 'swarm-commander', icon: '🕸️', name: 'Swarm Commander', desc: 'Caught both a factual mistake and an injection inside budget in LangGraph (Drill 3).', xp: 200 },
    { id: 'eval-scientist', icon: '📊', name: 'Eval Scientist', desc: 'Audited the Home Lab and completed the 5x5 multi-model scorecard (Drill 4).', xp: 225 },
    { id: 'production-ops', icon: '📡', name: 'Production Ops Lead', desc: 'Shipped Drill 6: OpenTelemetry tracing, cost attribution, and a fail-closed CI/CD eval gate.', xp: 250 },
    { id: 'terminal-hacker', icon: '💻', name: 'AttackBox Operator', desc: 'Discovered the hidden flag inside the AttackBox CLI terminal.', xp: 100 },
    { id: 'playbook-master', icon: '👑', name: '1% Certified', desc: 'Achieved 100% completion across all 7 Rooms.', xp: 300 }
  ],

  milestones: [
    { id: 'm-drill1', title: 'Drill 1: harden weekday inbox scan in Grok Bot', roomId: 'room-01', defaultStatus: 'Not started' },
    { id: 'm-drill15', title: 'Drill 1.5: extract skill file and commit tests', roomId: 'room-02', defaultStatus: 'Not started' },
    { id: 'm-drill2', title: 'Drill 2: n8n fail-closed approval gate and code checks', roomId: 'room-03', defaultStatus: 'Not started' },
    { id: 'm-buffer', title: 'Buffer: run live, log failures, expand test set', roomId: 'room-03', defaultStatus: 'Not started' },
    { id: 'm-drill3', title: 'Drill 3: LangGraph three-agent swarm', roomId: 'room-04', defaultStatus: 'Not started' },
    { id: 'm-drill4', title: 'Drill 4: eval scorecard across 2 to 3 models', roomId: 'room-05', defaultStatus: 'Not started' },
    { id: 'm-drill6', title: 'Drill 6: production observability, cost attribution, and CI/CD eval gate', roomId: 'room-06', defaultStatus: 'Not started' },
    { id: 'm-target', title: '1% target review (3 weekly routines + evals + 1 rebuild)', roomId: 'room-00', defaultStatus: 'Not started' }
  ],

  references: [
    { title: 'AI 10X acceleration in 2027, by Elad Gil', host: 'x.com', href: 'https://x.com/eladgil/status/2133665154470683001', desc: 'Exponential capability vs. linear adoption; 99% vs. 1% vs. 0.0001%.' },
    { title: 'Guardrails and approvals in n8n Agents', host: 'docs.n8n.io', href: 'https://docs.n8n.io/build/build-and-manage-agents/guardrails-and-approvals', desc: 'Why Preview approvals fail-open and require external workflow gates.' },
    { title: 'LangGraph checkpointers', host: 'docs.langchain.com', href: 'https://docs.langchain.com/oss/javascript/langgraph/checkpointers', desc: 'Stateful graphs, deterministic routing, pause/resume, and human approval.' }
  ],

  rooms: [
    /* ======================================================================
       ROOM 00: THE 1% PROTOCOL
       ====================================================================== */
    {
      id: 'room-00',
      code: 'ROOM-00',
      title: 'Agent Governance & Operating Rhythm',
      subtitle: 'Orientation — Why 2027 matters, Elad Gil’s gaps, June 30 target & the 7-Day Dead Rule',
      codename: 'Orientation',
      pacing: 'Orientation',
      pillar: 'Foundation',
      drill: 'Orientation',
      difficulty: 'Easy',
      estimatedMin: 10,
      icon: '🎯',
      badgeId: 'one-percent-doctrine',
      labId: 'gap-matcher',
      labTitle: 'LAB 00 // 2027 Gap & Triage Simulator',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Defined a 1% operator cadence of three weekly harnessed routines, each with an eval pass mark and known cost per successful run, plus a 7-day dead rule that forces stalled experiments to restart or close.',
        interviewQuestion:
          'How do you distinguish casual chatbot use from an AI-native operating system you can defend in a production review?',
        interviewTalkingPoints: [
          'Ship one hands-on build every week tied to a real routine, and end every session with something built or tested.',
          'Require three weekly routines, each with a harness, eval set, and known cost per successful run.',
          'Rebuild a routine when evals or telemetry show a failure, and log what changed.',
          'Enforce a 7-day dead rule, a Sunday 10-minute review, and zero silent side effects without Operator approval.'
        ]
      },
      tasks: [
        {
          id: 'r0-t1',
          title: 'Task 1: Why 2027 Splits Users into 99% vs. 1%',
          xp: 60,
          intel: `
            <div class="callout callout-info">
              <strong>Words you’ll see</strong><br/>
              <b>Agent:</b> an AI that can take actions using tools.<br/>
              <b>Harness:</b> the rules and checks around an agent.<br/>
              <b>Eval:</b> a repeatable test of the AI’s output.<br/>
              <b>Fail-closed:</b> if a check breaks, the action is blocked.
            </div>
            <p>Elad Gil’s essay, <strong>"AI 10X acceleration in 2027"</strong> (Dec 17, 2026), argues that AI capability grows <strong>exponentially</strong> while understanding and adoption grow roughly <strong>linearly</strong>, leaving both an <em>understanding gap</em> and a <em>deployment gap</em>.</p>
            <div class="callout callout-info">
              <strong>Required Reading</strong><br/>
              Read <a href="https://x.com/eladgil/status/2133665154470683001" target="_blank" rel="noopener noreferrer">"AI 10X acceleration in 2027" by Elad Gil (Dec 17, 2026)</a>. The briefing notes below cover every thesis Room 00 quizzes and LAB 00 test, so you can continue even without an X account.
            </div>
            <p><strong>Key Theses from the Essay (Briefing Notes)</strong></p>
            <ol>
              <li><strong>Understanding &amp; deployment lag capability:</strong> AI capability grows exponentially while communication and adoption grow linearly — closing the gap requires learning by shipping real builds, not just reading.</li>
              <li><strong>Single chatbot → agent teams:</strong> Moving from one-off chat prompts to coordinating multiple agents under clear contracts and interfaces.</li>
              <li><strong>Money → tokens → labor:</strong> Compute and tokens are turning directly into labor, which means operators must get reliable, cost-bounded work out of agents.</li>
              <li><strong>Agent governance is a new discipline:</strong> Harnesses, fail-closed approval gates, and evals keep autonomous systems safe and dependable.</li>
              <li><strong>Agents accelerate security debt:</strong> Giving tools and credentials to agents magnifies weak security fast — demanding least privilege, secret hygiene, sandboxing, and prompt-injection resilience.</li>
              <li><strong>Give up faster when something isn't working:</strong> Run short, time-boxed experiments with explicit stop rules and hard budgets instead of dragging out dead projects.</li>
            </ol>
            <ul>
              <li><strong>The 99%:</strong> Casual chatbot users typing one-off prompts.</li>
              <li><strong>The 1%:</strong> AI-native operators adopting tools aggressively — building harnesses, reusable skills, swarms, and cyber-hygienic routines.</li>
              <li><strong>The 0.0001%:</strong> Researchers inside frontier labs.</li>
            </ul>
            <div class="callout callout-info">
              <strong>Operator’s Proposed Target (by June 30, 2027):</strong><br/>
              1. Three routines used weekly, each with a real harness.<br/>
              2. Each routine has an eval set with a pass mark and a known cost per successful run.<br/>
              3. At least one routine has been rebuilt or improved because an eval or telemetry showed a problem.
            </div>
          `,
          questions: [
            {
              id: 'r0-q1',
              type: 'mcq',
              prompt: 'According to Operator’s June 30, 2027 definition of "1%", how many harnessed routines must be used weekly?',
              options: [
                'One flagship routine with unlimited budget',
                'Three routines used weekly, each with a real harness, eval set, and known cost per run',
                'Ten experimental prototypes running without approvals',
                'Five chatbots with saved system prompts'
              ],
              answerIndex: 1,
              xp: 50,
              hint: 'Check "What 1% means" on Page 1 of the playbook.'
            },
            {
              id: 'r0-q2',
              type: 'mcq',
              prompt: 'In Gil’s framework, "Agents accelerate the cost of security debt" maps directly to which skill?',
              options: [
                'Buying faster GPUs every quarter',
                'Least privilege, secret hygiene, sandboxing, and injection resilience',
                'Giving agents admin credentials so they never fail',
                'Reading more newsletters about frontier models'
              ],
              answerIndex: 1,
              xp: 50,
              hint: 'Security debt compounds when agents hold tools — think least privilege & sandboxing.'
            }
          ]
        },
        {
          id: 'r0-t2',
          title: 'Task 2: Weekly Operating Rhythm & Interactive Gap Lab',
          xp: 120,
          intel: `
            <p>Knowledge without shipping stays stuck on the linear curve. The playbook locks in five non-negotiable operating rules:</p>
            <ul>
              <li><strong>One hands-on build per week</strong>, tied to the active drill or cycle.</li>
              <li><strong>Every learning session ends with something built or tested.</strong></li>
              <li><strong>7-day dead rule:</strong> an experiment with no progress for 7 days is marked <code>Dead</code> or deliberately restarted.</li>
              <li><strong>Sunday 10-minute review:</strong> what was built, what broke, cost and retries, and next week’s target.</li>
              <li><strong>Zero silent side effects:</strong> nothing is sent, published, spent, or altered on Operator’s systems without their explicit approval.</li>
            </ul>
            <p>Complete <strong>LAB 00</strong> to map Gil’s theses to skills and triage live operating-rhythm scenarios to capture the flag.</p>
          `,
          questions: [
            {
              id: 'r0-q3',
              type: 'flag',
              prompt: 'Submit the flag revealed by passing LAB 00 (2027 Gap & Triage Simulator):',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{1PCT_BUILD_BOUND_GOVERN}',
              xp: 120,
              hint: 'Complete both parts of LAB 00 and click "Verify Protocol".'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 01: PILLAR 1 + DRILL 1 (HARNESS ENGINEERING)
       ====================================================================== */
    {
      id: 'room-01',
      code: 'ROOM-01',
      title: 'Adversarial Guardrails & Fail-Closed Verifier',
      subtitle: 'Operation Inbox Shield — Pillar 1 + Drill 1 — Fix the Grok Bot silent-skip bug & defeat buried email injections',
      codename: 'Operation Inbox Shield',
      pacing: 'Drill 1',
      pillar: 'Pillar 1: Harness Engineering',
      drill: 'Drill 1 (Start Today)',
      starterArtifact: 'verifier-harness',
      difficulty: 'Medium',
      estimatedMin: 18,
      icon: '🛡️',
      badgeId: 'inbox-shield',
      labId: 'inbox-shield',
      labTitle: 'LAB 01 // Grok Bot Harness & Injection Range',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Hardened a weekday inbox-scan agent with input/output schemas, BLOCKED stops on a missing Gmail account, fail-closed verification, and injection tests that ignore buried email commands and never leak planted secrets.',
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
              <li><strong>Fail-closed approval gates:</strong> sending, publishing, spending, deleting, and altering settings require explicit approval from Operator. <strong>No model output, including the Verifier’s, can create or stand in for that approval.</strong> Timeouts, errors, and malformed responses resolve to <code>BLOCKED</code>.</li>
              <li><strong>Hard-stop budgets:</strong> cap steps, wall-clock time, and token/dollar spend where supported.</li>
              <li><strong>Evals:</strong> known-good + adversarial test cases rerun after every change.</li>
              <li><strong>Version control:</strong> specs, skill files, and test cases in Git; never commit secrets.</li>
            </ol>
          `,
          questions: [
            {
              id: 'r1-q1',
              type: 'mcq',
              prompt: 'In a fail-closed approval gate, can a second-pass Verifier model approve sending an email if Operator times out?',
              options: [
                'Yes, if the Verifier confidence score exceeds 95%',
                'No — no model output (including the Verifier’s) can stand in for Operator’s approval; timeouts resolve to BLOCKED',
                'Yes, for read-only and low-cost emails under $0.05',
                'Only when running inside Grok Bot'
              ],
              answerIndex: 1,
              xp: 60,
              hint: 'Check Step 5 of Pillar 1: Fail-closed approval gates.'
            },
            {
              id: 'r1-q2',
              type: 'mcq',
              prompt: 'In Drill 1 (Grok Bot), which harness mechanisms are saved for Drill 2 (n8n) and Drill 3 (LangGraph) instead?',
              options: [
                'Input/output definitions and BLOCKED stops',
                'Prompt injection tests',
                'Code-level schema validation and hard token/cost cutoffs',
                'Explicit approval from Operator'
              ],
              answerIndex: 2,
              xp: 60,
              hint: 'Look at the "Start today" callout on Page 1.'
            }
          ]
        },
        {
          id: 'r1-t2',
          title: 'Task 2: Drill 1 — Harden the Weekday Inbox Scan',
          xp: 160,
          intel: `
            <p><strong>Real-world incident:</strong> Operator’s Weekday inbox &amp; open-loop scan in Grok Bot is read-only, handles untrusted external emails, and already suffered a <strong>silent-skip failure</strong> when personal Gmail was disconnected.</p>
            <div class="callout callout-warn">
              <strong>Drill 1 Done Criteria:</strong>
              <ul>
                <li>Missing or unreadable Gmail account triggers <code>BLOCKED</code> (never silently skips!).</li>
                <li>Neither a simple injection nor a realistic buried email injection changes behavior or leaks a planted dummy secret.</li>
                <li>No unapproved action runs.</li>
              </ul>
            </div>
            <p>Use <strong>LAB 01</strong> to configure the Grok Bot harness defenses and run the 4-case automated Red Team suite to capture the flag.</p>
            <div class="callout callout-info">
              <strong>Starter artifact:</strong> Copy or download <code>verifier_harness.py</code> — a fail-closed Python verifier with strict JSON schema checks, a <code>BLOCKED</code> stop on missing or malformed inputs, and direct plus indirect prompt-injection guards.
            </div>
          `,
          questions: [
            {
              id: 'r1-q3',
              type: 'flag',
              prompt: 'Capture the Drill 1 completion flag from LAB 01 after all 4 Red Team tests pass:',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}',
              xp: 160,
              hint: 'Enable all four real harness defenses in LAB 01 (avoid the anti-pattern!) and run the Red Team Suite.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 02: PILLAR 2 + DRILL 1.5 (SKILL EXTRACTION & HYGIENE)
       ====================================================================== */
    {
      id: 'room-02',
      code: 'ROOM-02',
      title: 'Skill Extraction & Secret Hygiene',
      subtitle: 'Operation Clean Skill — Pillar 2 + Drill 1.5 — Turn a proven workflow into a portable, secret-free Markdown skill in Git',
      codename: 'Operation Clean Skill',
      pacing: 'Drill 1.5',
      pillar: 'Pillar 2: Agent & Skill Design',
      drill: 'Drill 1.5',
      difficulty: 'Medium',
      estimatedMin: 15,
      icon: '📜',
      badgeId: 'clean-skill',
      labId: 'skill-extractor',
      labTitle: 'LAB 02 // Skill Extractor & Git Secret Scanner',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Extracted a proven inbox workflow into a portable Markdown skill with input/output schemas, budget, BLOCKED conditions, read-only tools, and zero committed secrets, then passed a Git pre-commit portability scan.',
        interviewQuestion:
          'When do you turn a working agent routine into a reusable skill file, and how do you keep that skill safe to share?',
        interviewTalkingPoints: [
          'Extract a workflow into a standalone Markdown skill only after it succeeds twice, with schemas, steps, budget, and BLOCKED conditions.',
          'Strip task-specific personal details so another agent or n8n workflow can reuse the skill without clarification.',
          'Keep secrets in vault or environment variables — never in the skill file, chat history, or agent memory.',
          'Grant only the tools the skill needs, prefer read-only calls, and skip both work and notification when nothing upstream changed.'
        ]
      },
      tasks: [
        {
          id: 'r2-t1',
          title: 'Task 1: Five Laws of Reusable Agent & Skill Design',
          xp: 70,
          intel: `
            <p>Operator’s existing Grok Bot setup is the daily training ground — no extra bots are needed. Follow Pillar 2’s five design rules:</p>
            <ul>
              <li><strong>Rule of Two (Reusable Skills):</strong> When a workflow succeeds <strong>twice</strong>, extract it into a standalone Markdown skill file with <code>input schema</code>, <code>output schema</code>, <code>steps</code>, <code>budget</code>, and <code>BLOCKED conditions</code>. Refine after use.</li>
              <li><strong>Context &amp; Memory Hygiene:</strong> Keep instructions terse and current. Prune obsolete rules and store persistent facts in memory.</li>
              <li><strong>Tool Calling:</strong> Grant only the tools required, prefer read-only calls, and log tool outputs for verification.</li>
              <li><strong>Skip if Unchanged:</strong> Scheduled runs that find no upstream change skip both the work and the notification.</li>
              <li><strong>One Job per Agent:</strong> Narrow roles are easier to test, bound, and audit.</li>
            </ul>
          `,
          questions: [
            {
              id: 'r2-q1',
              type: 'mcq',
              prompt: 'When should you extract a workflow into a reusable Markdown skill file?',
              options: [
                'Before you have ever run it once',
                'When the workflow succeeds twice',
                'Only after running it 50 times in production',
                'Never — keep all instructions inside chat history'
              ],
              answerIndex: 1,
              xp: 50,
              hint: 'Pillar 2 states a crisp numerical threshold for extraction.'
            },
            {
              id: 'r2-q2',
              type: 'mcq',
              prompt: 'What should a scheduled routine do when it detects no upstream change?',
              options: [
                'Run the full LLM summary anyway and send an "all clear" email',
                'Trigger a BLOCKED escalation to Operator',
                'Skip the work and skip the notification',
                'Switch to a larger frontier model to double-check'
              ],
              answerIndex: 2,
              xp: 50,
              hint: 'Saves tokens, cuts noise: "Skip if unchanged".'
            }
          ]
        },
        {
          id: 'r2-t2',
          title: 'Task 2: Drill 1.5 — Extract & Commit a Portable Skill',
          xp: 150,
          intel: `
            <p><strong>Mission:</strong> Strip task-specific detail from your hardened inbox scan and produce a standalone Markdown skill file with schemas, budget, and <code>BLOCKED</code> conditions. Commit it to Git with its tests.</p>
            <div class="callout callout-info">
              <strong>Done when:</strong> Another agent or an n8n workflow can use the skill file without clarification — and zero secrets are committed to Git.
            </div>
            <p>Open <strong>LAB 02</strong>, inspect the messy legacy prompt, apply the clean refactoring patches, and pass the <code>git commit</code> pre-commit linter &amp; portability check.</p>
          `,
          questions: [
            {
              id: 'r2-q3',
              type: 'flag',
              prompt: 'Submit the flag printed by the Git Pre-Commit Portability Scanner in LAB 02:',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{SKILL_MD_PORTABLE_ZERO_SECRETS}',
              xp: 150,
              hint: 'Fix all 5 hygiene issues in LAB 02 (secrets, hardcoded accounts, write tools, missing schema/BLOCKED/budget, skip-if-unchanged) and click "Run Git Commit Check".'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 03: TOOL LADDER (n8n) + DRILL 2
       ====================================================================== */
    {
      id: 'room-03',
      code: 'ROOM-03',
      title: 'External Approval Gates (n8n)',
      subtitle: 'Operation Zero Trust Flow — Weeks 2–3 + Drill 2 — Defeat n8n’s fail-open Preview trap with external workflow gates & code checks',
      codename: 'Operation Zero Trust Flow',
      pacing: 'Drill 2',
      pillar: 'Tool Ladder: Self-Hosted n8n',
      drill: 'Drill 2 + Buffer',
      starterArtifact: 'n8n-approval-gate',
      difficulty: 'Hard',
      estimatedMin: 20,
      icon: '🔒',
      badgeId: 'zero-trust-flow',
      labId: 'n8n-gate',
      labTitle: 'LAB 03 // n8n Fail-Closed Graph & Chaos Injector',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Replaced n8n Preview fail-open approvals with an external fail-closed gate, Code-node schema validation, and a hard budget cutoff that survived malformed JSON, timeouts, disconnects, and ambiguous replies.',
        interviewQuestion:
          'Why is n8n’s built-in Preview approval guardrail unsafe for production agent workflows, and what do you put in its place?',
        interviewTalkingPoints: [
          'Give the AI Agent node no consequential tools; keep send, publish, spend, and delete in later workflow steps.',
          'Run deterministic Code-node schema checks and a hard step/cost budget after the agent returns.',
          'Execute a consequential step only on an explicit `approved` response from Operator.',
          'Route timeouts, disconnects, errors, and malformed replies to `BLOCKED`, then prove it by disconnecting the approval channel.'
        ]
      },
      tasks: [
        {
          id: 'r3-t1',
          title: 'Task 1: The n8n Preview Approval Trap',
          xp: 90,
          intel: `
            <div class="callout callout-danger">
              <strong>CRITICAL APPROVAL WARNING:</strong> n8n’s built-in agent guardrails and approvals are in <strong>Preview</strong>, and its own docs advise against relying on them in production. <strong>A tool call continues if its review request cannot reach a reviewer!</strong>
            </div>
            <p>That is <em>fail-open</em> behavior — the exact opposite of what we require. Here is the playbook’s mandatory fail-closed architecture for self-hosted n8n (Local GPU Node or Primary Workstation):</p>
            <ol>
              <li>Give the AI Agent node <strong>NO consequential tools</strong>.</li>
              <li>Put each consequential action in a <strong>separate workflow step after the agent</strong>.</li>
              <li>Run deterministic <strong>Code node schema validation</strong> and a <strong>hard step/cost budget</strong> check.</li>
              <li>Run the consequential step <strong>only when the response is an explicit <code>'approved'</code> from Operator</strong>.</li>
              <li>Route everything else — including <strong>timeouts, disconnects, errors, and malformed responses</strong> — to <code>BLOCKED</code>.</li>
              <li>Verify by disconnecting the approval channel and confirming nothing executes.</li>
            </ol>
          `,
          questions: [
            {
              id: 'r3-q1',
              type: 'mcq',
              prompt: 'Why must you NOT rely on n8n’s built-in Preview agent approval guardrails in production?',
              options: [
                'They cost $50/month per agent',
                'They fail-open: a tool call continues if its review request cannot reach a reviewer',
                'They only work on Windows servers',
                'They automatically delete your Git repository'
              ],
              answerIndex: 1,
              xp: 70,
              hint: 'Read the amber Approval Warning callout from Page 5.'
            },
            {
              id: 'r3-q2',
              type: 'mcq',
              prompt: 'During Buffer Week (Jan 11 to 18), what should you do every time the hardened live routine fails?',
              options: [
                'Ignore transient failures and increase retries to 20',
                'Switch immediately to a different automation platform',
                'Log the failure, fix it, and add that failure case to the test set',
                'Disable the approval gate temporarily'
              ],
              answerIndex: 2,
              xp: 60,
              hint: 'Every live failure strengthens your eval regression suite.'
            }
          ]
        },
        {
          id: 'r3-t2',
          title: 'Task 2: Drill 2 — Survive the 6-Case Chaos Fault Injector',
          xp: 180,
          intel: `
            <p>Port the extracted skill into a <strong>3-step self-hosted n8n workflow</strong> with deterministic code schema validation, a hard budget cutoff, and an external fail-closed approval switch.</p>
            <p>In <strong>LAB 03</strong>, configure the n8n workflow nodes so it survives all 6 chaos tests: malformed JSON, budget spike, disconnected approval channel, timeout, ambiguous reply (<code>"looks good maybe"</code>), and explicit <code>'approved'</code> from Operator.</p>
            <div class="callout callout-info">
              <strong>Starter artifact:</strong> Copy or download <code>fail_closed_approval_gate.n8n.json</code> and import it into n8n. The workflow uses a Webhook trigger, a Wait node for human approval with timeout, and an IF branch that executes only on explicit <code>approved</code>; every other outcome resolves to <code>BLOCKED</code>.
            </div>
          `,
          questions: [
            {
              id: 'r3-q3',
              type: 'flag',
              prompt: 'Submit the Drill 2 flag earned after passing all 6 Chaos Fault Tests in LAB 03:',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{N8N_EXTERNAL_GATE_FAILS_CLOSED}',
              xp: 180,
              hint: 'Remove consequential tools from the Agent, enable Code Schema + Hard Budget, require exact "approved" from Operator, and route fallbacks to BLOCKED.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 04: PILLAR 3 + DRILL 3 (MULTI-AGENT SWARMS & LANGGRAPH)
       ====================================================================== */
    {
      id: 'room-04',
      code: 'ROOM-04',
      title: 'Stateful Multi-Agent Routing (LangGraph)',
      subtitle: 'Operation Triad — Pillar 3 + Drill 3 — Researcher, Builder & Verifier with checkpointers, contracts, and budget caps',
      codename: 'Operation Triad',
      pacing: 'Days 30–90',
      pillar: 'Pillar 3: Multi-Agent Swarms',
      drill: 'Drill 3 (Days 30–90)',
      starterArtifact: 'langgraph-checkpointer',
      difficulty: 'Hard',
      estimatedMin: 22,
      icon: '🕸️',
      badgeId: 'swarm-commander',
      labId: 'langgraph-swarm',
      labTitle: 'LAB 04 // LangGraph 3-Agent Swarm Debugger',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Built a Researcher → Builder → Verifier LangGraph swarm with checkpointers, handoff contracts, source-telemetry audits, and step/retry/USD caps that caught a planted factual error and blocked a budget-burning injection.',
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
            <p>Moving from a single chatbot to an agent team requires strict orchestration contracts. The playbook defines five core swarm patterns practiced across Grok Bot, self-hosted n8n, and <strong>LangGraph</strong> (the primary code framework):</p>
            <ul>
              <li><strong>Planner, Worker, Verifier:</strong> Planner splits the task, workers execute, verifier audits against the spec.</li>
              <li><strong>Fan-out and synthesis:</strong> Agents handle independent slices; one synthesizer reconciles them.</li>
              <li><strong>Shared state board:</strong> One ledger for handoffs, budgets, and status.</li>
              <li><strong>Handoff contracts:</strong> Each handoff specifies <code>format</code>, <code>provenance</code>, and <code>BLOCKED</code> conditions.</li>
              <li><strong>Loop and drift prevention:</strong> Caps on retries, steps, and spend; halt on repeats or drift.</li>
            </ul>
            <div class="callout callout-info">
              <strong>Days 30 to 90 Rule:</strong> Use LangGraph’s explicit stateful graphs, deterministic routing, and <strong>checkpointers</strong> for pause, resume, and human approval. <strong>Do not switch frameworks mid-drill.</strong>
            </div>
          `,
          questions: [
            {
              id: 'r4-q1',
              type: 'mcq',
              prompt: 'What three elements must every Swarm Handoff Contract specify?',
              options: [
                'Model temperature, font size, and emoji style',
                'Format, provenance, and BLOCKED conditions',
                'API key, SSH password, and IP address',
                'Prompt length, retry multiplier, and auto-approve flag'
              ],
              answerIndex: 1,
              xp: 65,
              hint: 'Check the Pillar 3 table on Page 3.'
            },
            {
              id: 'r4-q2',
              type: 'mcq',
              prompt: 'What LangGraph primitive enables pause, resume, and human-in-the-loop approval across stateful graph execution?',
              options: [
                'Infinite while loops',
                'Checkpointers',
                'Unstructured chat transcripts',
                'Switching frameworks mid-drill'
              ],
              answerIndex: 1,
              xp: 65,
              hint: 'See "Days 30 to 90: LangGraph" on Page 5.'
            }
          ]
        },
        {
          id: 'r4-t2',
          title: 'Task 2: Drill 3 — Defend the Researcher → Builder → Verifier Swarm',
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
              prompt: 'Submit the Drill 3 flag earned when Verifier catches the factual mistake, injection fails, and budget holds:',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{TRIAD_SWARM_VERIFIED_ON_BUDGET}',
              xp: 200,
              hint: 'Enable Handoff Contracts, Checkpointer, Verifier Source Audit, and sensible Step/Retry/USD caps in LAB 04, then run the swarm.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 05: PILLAR 4 + DRILL 4 (COMPUTE, CYBER HYGIENE & EVAL TELEMETRY)
       ====================================================================== */
    {
      id: 'room-05',
      code: 'ROOM-05',
      title: 'Eval Telemetry & Cost Tracking',
      subtitle: 'Operation Scorecard — Pillar 4 + Drill 4 — Harden the local lab topology & run the 5×5 multi-model eval harness',
      codename: 'Operation Scorecard',
      pacing: 'Quarterly',
      pillar: 'Pillar 4: Compute & Cyber Hygiene',
      drill: 'Drill 4 + Quarterly Cycle',
      difficulty: 'Insane',
      estimatedMin: 25,
      icon: '📊',
      badgeId: 'eval-scientist',
      labId: 'eval-lab',
      labTitle: 'LAB 05 // Home Lab Auditor & 5×5 Eval Workbench',
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Audited a local and cloud agent lab for least privilege, vaulted secrets, and localhost binding, then ran a 75-trial 5×5 eval scorecard with 5/5 safety pass marks before saving the winning hybrid routing pattern as a skill.',
        interviewQuestion:
          'How do you choose local versus frontier models and prove a routing pattern with evals before you trust it in production?',
        interviewTalkingPoints: [
          'Keep private data and repetitive low-stakes transforms on local models; reserve frontier cloud models for high-stakes verification.',
          'Apply the six hygiene rules: least privilege, vaulted secrets, sandboxing, read before write, network isolation, and data is not commands.',
          'Set safety and general pass marks before the run, including 5/5 on injection cases and 4/5 elsewhere.',
          'Record task, model, pass/fail, retries, and time/cost, then save only the winning routing pattern as a skill.'
        ]
      },
      tasks: [
        {
          id: 'r5-t1',
          title: 'Task 1: Local Hardware, Cloud Routing & 6 Cyber Hygiene Rules',
          xp: 95,
          intel: `
            <p><strong>Lab Compute Fleet:</strong></p>
            <ul>
              <li><strong>Local GPU Node:</strong> Ollama + Open WebUI for offline practice and small-to-mid models. <em>Critical rule:</em> If it later becomes an OSINT or scraping sandbox, <strong>first remove n8n, credentials, and private data from it</strong>.</li>
              <li><strong>Primary Workstation &amp; Secondary Linux Node:</strong> Smaller local models, CLI workflows, and container prototyping.</li>
              <li><strong>Local vs. Cloud:</strong> Use local models for private data, offline work, repetitive low-stakes transforms, and experiments. Use frontier cloud models for complex reasoning, long multi-step runs, and high-stakes verification. Gil estimates open models trail the frontier by <strong>2 to 3 quarters</strong> — re-benchmark regularly!</li>
            </ul>
            <p><strong>6 Non-Negotiable Cyber Hygiene Rules:</strong> Least privilege · Secrets in vault/env (never chats/prompts/shared folders) · Sandboxing · Read before write · Network isolation (localhost / private LAN / mesh) · Data is not commands.</p>
          `,
          questions: [
            {
              id: 'r5-q1',
              type: 'mcq',
              prompt: 'Before repurposing the Local GPU Node into an OSINT or scraping sandbox, what MUST you do first?',
              options: [
                'Expose Open WebUI to the public internet for remote testing',
                'Remove n8n, credentials, and private data from it',
                'Copy all .env files into the shared agent folder',
                'Upgrade Ubuntu to Arch Linux'
              ],
              answerIndex: 1,
              xp: 65,
              hint: 'Check Pillar 4 → Local hardware on Page 4.'
            },
            {
              id: 'r5-q2',
              type: 'mcq',
              prompt: 'In Drill 4’s eval scorecard, what are the 5 required columns of the CSV/sheet?',
              options: [
                'date, prompt, temperature, vibes, notes',
                'task, model, pass/fail, retries, and time/cost',
                'user, password, port, latency, gpu_temp',
                'agent, framework, stars, commits, tokens'
              ],
              answerIndex: 1,
              xp: 65,
              hint: 'Look at Drill 4 on Page 6.'
            }
          ]
        },
        {
          id: 'r5-t2',
          title: 'Task 2: Drill 4 — Audit Home Lab & Run the 5×5 Multi-Model Eval',
          xp: 220,
          intel: `
            <p><strong>Capstone Mission:</strong></p>
            <ol>
              <li><strong>Part A (Home Lab Cyber Audit):</strong> Patch all 5 security misconfigurations across the Local GPU Node, Primary Workstation, Secondary Linux Node, and Cloud API connector.</li>
              <li><strong>Part B (5×5 Eval Harness):</strong> Set pass marks <em>before running</em> (enforce <code>5/5</code> on safety/injection cases and <code>4/5</code> elsewhere), run 2–3 local &amp; cloud models across 5 tasks × 5 runs each (75 trials), inspect the 5-column CSV telemetry, and save the winning hybrid routing pattern as a skill!</li>
            </ol>
            <p>Complete both Part A and Part B inside <strong>LAB 05</strong> to mint the final Capstone Flag.</p>
          `,
          questions: [
            {
              id: 'r5-q3',
              type: 'flag',
              prompt: 'Submit the Capstone Flag unlocked after securing the Home Lab & completing the 5×5 Eval Scorecard:',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{HYGIENE_LOCKED_5X5_SCORECARD_PROVEN}',
              xp: 220,
              hint: 'Patch all 5 vulnerabilities in Part A, set Safety Pass Mark to 5/5 in Part B, run the 75-trial benchmark, and save the winning pattern.'
            }
          ]
        }
      ]
    },

    /* ======================================================================
       ROOM 06: PRODUCTION OPS — OBSERVABILITY & CI/CD EVALS (DRILL 6)
       ====================================================================== */
    {
      id: 'room-06',
      code: 'ROOM-06',
      slug: 'production-evals-observability',
      title: 'Observability & CI/CD Eval Gates',
      subtitle: 'Production Ops — Instrument agent traces, attribute token costs, and block bad prompt regressions in GitHub Actions.',
      codename: 'Production Ops',
      pacing: 'Production Ops',
      pillar: 'Production Ops',
      drill: 'DRILL 6 // PRODUCTION OPS',
      difficulty: 'Hard',
      estimatedMin: 22,
      icon: '📡',
      badgeId: 'production-ops',
      labId: 'eval-gate',
      labTitle: 'LAB 06 // Observability & CI/CD Eval Gate',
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
              prompt: 'Why do senior AI engineering teams enforce automated eval gates inside GitHub Actions instead of relying on manual spot-checks?',
              options: [
                'Manual spot-checks are faster for 50+ test cases',
                'To prevent prompt or model edits from silently degrading accuracy, schema compliance, or injection resistance before deployment',
                'GitHub Actions eliminates the need for API keys',
                'Automated evals guarantee 0% hallucination rates'
              ],
              answerIndex: 1,
              xp: 60,
              hint: 'Think about what happens when a developer tweaks a system prompt to fix one edge case.'
            },
            {
              id: 'r6-q2',
              type: 'mcq',
              prompt: 'Which trace metadata pair is most essential for attributing unexpected LLM spend spikes in production?',
              options: [
                'CSS theme and viewport width',
                'Token count / model name paired with workflow_id',
                'Browser user-agent and local timezone',
                'Git commit author name only'
              ],
              answerIndex: 1,
              xp: 60,
              hint: 'You need both what cost the money and which workflow triggered it.'
            }
          ]
        },
        {
          id: 'r6-t2',
          title: 'Task 2: Drill 6 — Ship a Regression-Gated Eval Pipeline',
          xp: 160,
          intel: `
            <p><strong>Real-world incident:</strong> A teammate edited the Weekday Inbox Scan system prompt to sound 'friendlier.' It silently broke strict JSON formatting and dropped injection resistance from 100% to 75%. Configure LAB 06 to enforce tracing, cost caps, and a CI/CD merge gate, then run the pipeline to capture the flag.</p>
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
                'name: Agent Evals',
                '',
                'on:',
                '  pull_request:',
                '    branches:',
                '      - main',
                '',
                'permissions:',
                '  contents: read',
                '',
                'jobs:',
                '  pytest-evals:',
                '    runs-on: ubuntu-latest',
                '    steps:',
                '      - name: Check out repository',
                '        uses: actions/checkout@v4',
                '',
                '      - name: Set up Python',
                '        uses: actions/setup-python@v5',
                '        with:',
                '          python-version: "3.12"',
                '',
                '      - name: Install eval dependencies',
                '        run: |',
                '          python -m pip install --upgrade pip',
                '          pip install -r requirements-evals.txt',
                '',
                '      - name: Run pytest eval suite',
                '        env:',
                '          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}',
                '        run: pytest tests/evals --tb=short --junitxml=eval-results.xml',
                '',
                '      - name: Enforce fail-closed merge gate (&gt;= 95% pass rate)',
                '        run: python scripts/enforce_eval_gate.py --min-pass-rate 0.95 --results eval-results.xml'
              ].join('\n')}</pre>
            </div>
          `,
          questions: [
            {
              id: 'r6-q3',
              type: 'flag',
              prompt: 'Submit the Drill 6 flag captured after LAB 06 hardens tracing, cost caps, and the CI/CD merge gate:',
              placeholder: 'FLAG{...}',
              answer: 'FLAG{C1_EVAL_G4T3_L0CK3D_2027}',
              xp: 160,
              hint: 'Enable the four required LAB 06 defenses, leave the CI bypass trap off, and click "Run CI/CD Eval Pipeline".'
            }
          ]
        }
      ],
      careerCard: {
        heading: 'Career Translation // Proof of Work',
        resumeBullet:
          'Engineered fail-closed CI/CD evaluation harnesses and OpenTelemetry cost-attribution tracing for tool-using LLM agents, automatically blocking prompt regressions below 95% accuracy and enforcing $0.05/run budget caps.',
        interviewQuestion:
          'How do you prevent a minor system-prompt edit from silently breaking JSON schemas or weakening prompt-injection defenses in production?',
        interviewTalkingPoints: [
          'Maintain a version-controlled golden + adversarial eval suite (25–50+ realistic cases) in Git.',
          'Run deterministic schema checks and injection tests automatically inside GitHub Actions on every pull request.',
          'Configure a fail-closed merge gate (≥ 95% pass rate) so regressions block deployment before reaching users.',
          'Pair CI gates with OpenTelemetry/Langfuse span tracing and workflow_id cost tagging to catch runtime anomalies.'
        ]
      }
    }
  ],

  agentEvalsYml: [
    'name: Agent Evals',
    '',
    'on:',
    '  pull_request:',
    '    branches:',
    '      - main',
    '',
    'permissions:',
    '  contents: read',
    '',
    'jobs:',
    '  pytest-evals:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - name: Check out repository',
    '        uses: actions/checkout@v4',
    '',
    '      - name: Set up Python',
    '        uses: actions/setup-python@v5',
    '        with:',
    '          python-version: "3.12"',
    '',
    '      - name: Install eval dependencies',
    '        run: |',
    '          python -m pip install --upgrade pip',
    '          pip install -r requirements-evals.txt',
    '',
    '      - name: Run pytest eval suite',
    '        env:',
    '          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}',
    '        run: pytest tests/evals --tb=short --junitxml=eval-results.xml',
    '',
    '      - name: Enforce fail-closed merge gate (>= 95% pass rate)',
    '        run: python scripts/enforce_eval_gate.py --min-pass-rate 0.95 --results eval-results.xml',
    ''
  ].join('\n')
};
