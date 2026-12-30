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
    { id: 'beginner-agent-loop', icon: '◎', name: 'Agent Loop', desc: 'Completed BEGINNER-01: What an AI Agent Is.', xp: 40 },
    { id: 'beginner-tool-call', icon: '⌘', name: 'Tool Call', desc: 'Completed BEGINNER-02: Tool Calling.', xp: 40 },
    { id: 'beginner-step-loop', icon: '↻', name: 'Step Loop', desc: 'Completed BEGINNER-03: A Simple Multi-Step Agent.', xp: 40 },
    { id: 'one-percent-doctrine', icon: '🎯', name: 'Fail-Closed Triage', desc: 'Completed ROOM-00: Fail-Closed Triage & Verifier Contract.', xp: 100 },
    { id: 'inbox-shield', icon: '🛡️', name: 'Fail-closed ingress', desc: 'Completed ROOM-01: Indirect Multi-Turn Injection & Taint-Tracked Verifiers.', xp: 150 },
    { id: 'clean-skill', icon: '📜', name: 'Zero-Secret Committer', desc: 'Completed ROOM-02: MCP Manifest Pinning & Secret Hygiene.', xp: 150 },
    { id: 'zero-trust-flow', icon: '🔒', name: 'n8n Gatekeeper', desc: 'Completed ROOM-03: Durable Cryptographic HITL Approval Gates.', xp: 175 },
    { id: 'swarm-commander', icon: '⚙️', name: 'Swarm verification', desc: 'Completed ROOM-04: Multi-Agent Taint Provenance & Swarm Routing.', xp: 200 },
    { id: 'eval-scientist', icon: '📊', name: 'Eval Scientist', desc: 'Completed ROOM-05: Metered Model Routing & Cost Governance.', xp: 225 },
    { id: 'production-ops', icon: '📡', name: 'Production Ops Lead', desc: 'Completed ROOM-06: Observability & CI/CD Eval Gates.', xp: 250 },
    { id: 'retrieval-scientist', icon: '📚', name: 'Retrieval Scientist', desc: 'Completed ROOM-07: Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval.', xp: 260 },
    { id: 'sandbox-warden', icon: '🧱', name: 'Sandbox Warden', desc: 'Completed ROOM-08: NHI Delegation, Permission Intersection & Sandboxing.', xp: 275 },
    { id: 'reliability-lead', icon: '🧯', name: 'Reliability Lead', desc: 'Completed ROOM-09: Concurrency, Rate Limits & Failure Recovery.', xp: 290 },
    { id: 'terminal-hacker', icon: '💻', name: 'QuickNav Operator', desc: 'Discovered the hidden checkpoint inside the QuickNav Command Palette.', xp: 100 },
    { id: 'playbook-master', icon: '👑', name: '1% Certified', desc: 'Achieved 100% completion across all 10 Rooms.', xp: 300 }
  ],

  milestones: [
    { id: 'm-beginner01', title: 'BEGINNER-01: What an AI Agent Is', roomId: 'beginner-01', defaultStatus: 'Not started' },
    { id: 'm-beginner02', title: 'BEGINNER-02: Tool Calling', roomId: 'beginner-02', defaultStatus: 'Not started' },
    { id: 'm-beginner03', title: 'BEGINNER-03: A Simple Multi-Step Agent', roomId: 'beginner-03', defaultStatus: 'Not started' },
    { id: 'm-room00', title: 'Room 00: Fail-Closed Triage & Verifier Contract', roomId: 'room-00', defaultStatus: 'Not started' },
    { id: 'm-drill1', title: 'Room 01: Indirect Multi-Turn Injection & Taint-Tracked Verifiers', roomId: 'room-01', defaultStatus: 'Not started' },
    { id: 'm-drill15', title: 'Room 02: MCP Manifest Pinning & Secret Hygiene', roomId: 'room-02', defaultStatus: 'Not started' },
    { id: 'm-drill2', title: 'Room 03: Durable Cryptographic HITL Approval Gates', roomId: 'room-03', defaultStatus: 'Not started' },
    { id: 'm-drill3', title: 'Room 04: Multi-Agent Taint Provenance & Swarm Routing', roomId: 'room-04', defaultStatus: 'Not started' },
    { id: 'm-drill4', title: 'Room 05: Metered Model Routing & Cost Governance', roomId: 'room-05', defaultStatus: 'Not started' },
    { id: 'm-drill6', title: 'Room 06: Observability & CI/CD Eval Gates', roomId: 'room-06', defaultStatus: 'Not started' },
    { id: 'm-room07', title: 'Room 07: Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval', roomId: 'room-07', defaultStatus: 'Not started' },
    { id: 'm-room08', title: 'Room 08: NHI Delegation, Permission Intersection & Sandboxing', roomId: 'room-08', defaultStatus: 'Not started' },
    { id: 'm-room09', title: 'Room 09: Concurrency, Rate Limits & Failure Recovery', roomId: 'room-09', defaultStatus: 'Not started' }
  ],

  references: [
    { title: 'OWASP Top 10 for LLM Applications', host: 'genai.owasp.org', kind: 'SECURITY SPEC', href: 'https://genai.owasp.org/llm-top-10/', desc: 'Fail-closed tool boundaries, excessive agency controls, and untrusted input handling.' },
    { title: 'Guardrails and approvals in n8n Agents', host: 'docs.n8n.io', href: 'https://docs.n8n.io/build/build-and-manage-agents/guardrails-and-approvals', desc: 'Why Preview approvals fail-open and require external workflow gates.' },
    { title: 'LangGraph checkpointers', host: 'docs.langchain.com', href: 'https://docs.langchain.com/oss/python/langgraph/checkpointers', desc: 'Stateful graphs, deterministic routing, pause/resume, and human approval.' }
  ],

  rooms: [
    /* ======================================================================
       BEGINNER-01: WHAT AN AI AGENT IS
       Local concept room. No CI attestation.
       ====================================================================== */
    {
      id: 'beginner-01',
      code: 'BEGINNER-01',
      trackBadge: 'BEGINNER-01 // AGENT BASICS',
      title: 'What an AI Agent Is',
      subtitle: 'An agent is a loop: a model, a goal, tools or actions, and a stop condition. A single chat reply is not an agent.',
      durationLabel: '15m brief · 20–30m practice',
      codename: 'Agent Loop',
      pacing: 'BEGINNER-01',
      pillar: 'AGENT BASICS',
      drill: 'BEGINNER-01',
      difficulty: 'Easy',
      estimatedMin: 15,
      icon: '◎',
      badgeId: 'beginner-agent-loop',
      labId: 'beginner-agent-loop',
      labTitle: 'BEGINNER-01 // Classify chatbot vs agent traces',
      careerCard: {
        heading: 'Career Translation // Beginner Practice',
        resumeBullet:
          'Practiced classifying chat turns versus agent loops: goal, action, observation, and a stop condition. Local concept checks only — not CI-attested.',
        interviewQuestion:
          'What is the difference between a chatbot that answers one prompt and an agent that pursues a goal?',
        interviewTalkingPoints: [
          'An agent keeps a goal, chooses the next action, and stops when the goal or a budget is met.',
          'A single model reply with no action loop is a chatbot turn, not an agent run.',
          'Tools, memory, and retries only matter if the loop can observe the result and decide again.'
        ]
      },
      tasks: [
        {
          id: 'b01-t1',
          title: 'Task 1: Name the parts of an agent loop',
          xp: 20,
          intel: '<p>An AI agent is software that pursues a goal across more than one step. A typical loop is: read the goal, decide the next action, take that action, observe the result, and either continue or stop.</p><p>A chatbot can still use a model. The difference is the loop. If the system answers once and never acts on the world, it is a chat turn. If it can call a tool, read the tool result, and decide again, it is acting as an agent.</p><p>Keep the claim small. This room does not grade a repository and does not mint a CI receipt.</p>',
          questions: [
            {
              id: 'b01-q1',
              type: 'mcq',
              prompt: 'Which description is an AI agent rather than a single chat reply?',
              options: [
                'A model that returns one paragraph and then waits for the next human message',
                'A loop that keeps a goal, chooses an action, observes the result, and stops on a budget or success',
                'A CSS theme that changes the chat bubble color',
                'A saved transcript of yesterday\'s conversation'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'Look for a goal, an action, an observation, and a stop condition.'
            }
          ]
        },
        {
          id: 'b01-t2',
          title: 'Task 2: Classify two traces in the practice lab',
          xp: 20,
          intel: '<p>Open the lab and classify Trace A and Trace B. Use only what each trace shows: did the system act, observe, and continue? The lab does not reveal the classification until you submit or request a hint.</p>',
          questions: [
            {
              id: 'b01-q2',
              type: 'mcq',
              prompt: 'Trace B calls <code>lookup_order</code>, reads the tool result, then decides whether to refund. What is Trace B?',
              options: [
                'A chat turn, because a model wrote the first sentence',
                'An agent loop, because it acted, observed a tool result, and decided again',
                'A chat reply that happens to mention a tool',
                'A system prompt'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'The tool result changed the next decision. That is the loop.'
            }
          ]
        },
        {
          id: 'b01-t3',
          title: 'Task 3: Check the stop condition',
          xp: 20,
          intel: '<p>Every agent needs a stop condition: the goal is done, the step budget is spent, or a human must approve the next action. Without a stop, the loop can retry forever.</p>',
          questions: [
            {
              id: 'b01-q3',
              type: 'mcq',
              prompt: 'Why does an agent loop need a stop condition?',
              options: [
                'Stop conditions make the model temperature lower',
                'Without a stop, the loop can keep acting after the goal is done or the budget is spent',
                'Stop conditions replace the need for a goal',
                'A model hallucination always stops the loop'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'The loop has to know when to halt.'
            }
          ]
        }
      ]
    },
    /* ======================================================================
       BEGINNER-02: TOOL CALLING
       ====================================================================== */
    {
      id: 'beginner-02',
      code: 'BEGINNER-02',
      trackBadge: 'BEGINNER-02 // TOOL CALLING',
      title: 'Tool Calling',
      subtitle: 'The model proposes a tool name and arguments. Your code validates that call, runs the tool, and returns the result to the loop.',
      durationLabel: '15m brief · 20–30m practice',
      codename: 'Tool Call',
      pacing: 'BEGINNER-02',
      pillar: 'TOOL CALLING',
      drill: 'BEGINNER-02',
      difficulty: 'Easy',
      estimatedMin: 15,
      icon: '⌘',
      badgeId: 'beginner-tool-call',
      labId: 'beginner-tool-call',
      labTitle: 'BEGINNER-02 // Match a request to a typed tool call',
      careerCard: {
        heading: 'Career Translation // Beginner Practice',
        resumeBullet:
          'Practiced matching a user request to one typed tool call and returning the tool result to the loop. Local concept checks only — not CI-attested.',
        interviewQuestion:
          'What happens between a model proposing a tool call and your code running that tool?',
        interviewTalkingPoints: [
          'The model proposes a name and arguments; it does not get to run the tool by itself.',
          'The harness checks that the tool is allowed and that the arguments match the schema.',
          'The tool result goes back into the loop as an observation, not as a hidden side channel.'
        ]
      },
      tasks: [
        {
          id: 'b02-t1',
          title: 'Task 1: Separate proposal from execution',
          xp: 20,
          intel: '<p>Tool calling is a contract. The model emits a structured proposal such as <code>{"name":"lookup_order","arguments":{"order_id":"A19"}}</code>. Your harness decides whether that proposal is allowed.</p><p>If the name is unknown, or the arguments are the wrong type, reject the call. Do not guess a nearby tool and do not run free-form text as code.</p>',
          questions: [
            {
              id: 'b02-q1',
              type: 'mcq',
              prompt: 'Who should execute a tool after the model proposes it?',
              options: [
                'The model, by writing shell commands into the chat transcript',
                'The harness, after it checks the tool name and argument schema',
                'The browser theme, because the button was clicked',
                'A saved chat transcript'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'The model proposes. The harness decides and runs.'
            }
          ]
        },
        {
          id: 'b02-t2',
          title: 'Task 2: Match a request to one typed tool',
          xp: 20,
          intel: '<p>Use the lab to match each user request to exactly one tool. A weather question is not a refund. An order lookup needs an order id, not a city name. The matching proposal stays hidden until you submit or request a hint.</p>',
          questions: [
            {
              id: 'b02-q2',
              type: 'mcq',
              prompt: 'The user asks, "What is the status of order A19?" Which tool call is the honest match?',
              options: [
                '<code>get_weather({ city: "A19" })</code>',
                '<code>lookup_order({ order_id: "A19" })</code>',
                '<code>refund_order({})</code> with no order id',
                '<code>run_shell({ cmd: "status A19" })</code>'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'Match the request to the tool whose arguments fit the question.'
            }
          ]
        },
        {
          id: 'b02-t3',
          title: 'Task 3: Return the tool result to the loop',
          xp: 20,
          intel: '<p>After the tool runs, the result is an observation. The next model turn should see that observation. Hiding the result, or treating a tool error as success, breaks the loop.</p>',
          questions: [
            {
              id: 'b02-q3',
              type: 'mcq',
              prompt: 'The lookup tool returns <code>{"status":"shipped"}</code>. What should the agent do next?',
              options: [
                'Ignore the result and invent a delivery date',
                'Feed the tool result back into the loop so the next decision uses the observation',
                'Treat any tool output as the final user-facing answer',
                'Call every remaining tool to be safe'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'The result is the next observation.'
            }
          ]
        }
      ]
    },
    /* ======================================================================
       BEGINNER-03: A SIMPLE MULTI-STEP AGENT
       ====================================================================== */
    {
      id: 'beginner-03',
      code: 'BEGINNER-03',
      trackBadge: 'BEGINNER-03 // MULTI-STEP LOOP',
      title: 'A Simple Multi-Step Agent',
      subtitle: 'A small agent can look up a fact, decide, and then answer. Each step uses the previous observation. Stop when the goal is met.',
      durationLabel: '20m brief · 20–30m practice',
      codename: 'Step Loop',
      pacing: 'BEGINNER-03',
      pillar: 'MULTI-STEP LOOP',
      drill: 'BEGINNER-03',
      difficulty: 'Easy',
      estimatedMin: 20,
      icon: '↻',
      badgeId: 'beginner-step-loop',
      labId: 'beginner-step-loop',
      labTitle: 'BEGINNER-03 // Order a three-step agent loop',
      careerCard: {
        heading: 'Career Translation // Beginner Practice',
        resumeBullet:
          'Practiced ordering a three-step agent loop: look up the order, decide from the observation, reply, and stop. Local concept checks only — not CI-attested.',
        interviewQuestion:
          'Walk through a three-step agent that looks up an order, decides whether a refund is allowed, and then replies.',
        interviewTalkingPoints: [
          'Step 1 gathers the missing fact with a tool.',
          'Step 2 decides using that observation, not a guess.',
          'Step 3 answers or acts, then stops. Extra steps after the goal is met are waste, not intelligence.'
        ]
      },
      tasks: [
        {
          id: 'b03-t1',
          title: 'Task 1: Put the steps in order',
          xp: 20,
          intel: '<p>A simple multi-step agent for "Can I refund order A19?" needs a lookup, a decision from that observation, and a reply that stops. The lab asks you to put those steps in order. The correct order stays hidden until you submit or request a hint.</p><p>Answering before the lookup is a guess. Looking up again after the reply is a loop with no stop.</p>',
          questions: [
            {
              id: 'b03-q1',
              type: 'mcq',
              prompt: 'What is the correct first step for "Can I refund order A19?"',
              options: [
                'Reply "yes" immediately so the user is not waiting',
                'Look up order A19 and wait for the tool result',
                'Refund every recent order',
                'Skip the lookup and invent a delivery date'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'The agent does not yet know the order status.'
            }
          ]
        },
        {
          id: 'b03-t2',
          title: 'Task 2: Use the observation, then stop',
          xp: 20,
          intel: '<p>Use the lab to order the three steps. After the lookup returns <code>status: delivered_40_days_ago</code>, the decision step can refuse the refund. The reply step should state that decision. Then the loop stops. Reorder with the up/down buttons or the keyboard; do not assume the starting order is correct.</p>',
          questions: [
            {
              id: 'b03-q2',
              type: 'mcq',
              prompt: 'The lookup says the order was delivered 40 days ago, and refunds are allowed only within 30 days. What should the agent do?',
              options: [
                'Refund anyway because the user asked',
                'Refuse the refund, explain the 30-day rule, and stop',
                'Call lookup_order again with no new information',
                'Invent a refund approval without reading the lookup'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'Use the observation. Then stop.'
            }
          ]
        },
        {
          id: 'b03-t3',
          title: 'Task 3: Know when this track ends',
          xp: 20,
          intel: '<p>You now have the beginner loop: goal, tool call, observation, decision, stop. Next is the Engineering Foundations Primer, which covers Python, pytest, schemas, HTTP, CLI debugging, Git, and a first tool-calling agent. After that, Intermediate starts at ROOM-00. This beginner room still has no CI test file and no attestation.</p>',
          questions: [
            {
              id: 'b03-q3',
              type: 'mcq',
              prompt: 'After this beginner track, what should a learner do before ROOM-00 if they still need Python, pytest, and Git practice?',
              options: [
                'Skip straight to ROOM-04, because production security comes first',
                'Complete the Engineering Foundations Primer, then start ROOM-00',
                'A new syllabus that replaces ROOM-00 through ROOM-09',
                'The Capstone, with no rooms in between'
              ],
              answerIndex: 1,
              xp: 20,
              hint: 'Foundations is the bridge. Intermediate still starts at ROOM-00.'
            }
          ]
        }
      ]
    },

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
      "id": "room-01",
      "code": "ROOM-01",
      "durationLabel": "60m brief · 5–7h crucible",
      "title": "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
      "subtitle": "Normalize NFKC/homoglyphs, strip zero-width and bidirectional overrides, track TRUSTED_SYSTEM vs. UNTRUSTED_EXTERNAL taint across multi-turn sessions, and fail closed before untrusted data reaches privileged tool sinks or silent-skip connectors.",
      "codename": "Operation Inbox Shield",
      "pacing": "ROOM-01",
      "pillar": "HARNESS ENGINEERING & TAINT BOUNDARIES",
      "drill": "Harness Engineering",
      "starterArtifact": "verifier-harness",
      "difficulty": "Medium",
      "estimatedMin": 60,
      "icon": "🛡️",
      "badgeId": "inbox-shield",
      "labId": "inbox-shield",
      "labTitle": "ROOM-01 // Multi-Turn Ingress Verifier, Unicode Normalizer & Taint Range",
      "careerCard": {
        "heading": "Career Translation // Proof of Work",
        "resumeBullet": "Built a multi-turn ingress verifier (src/verifier.py) enforcing Unicode normalization, cross-turn taint tracking, privileged-sink allowlists, and fail-closed inbox connectors — verified in [CI run/commit link].",
        "interviewQuestion": "How do you stop indirect, obfuscated, and multi-turn prompt injections from reaching privileged tools without rejecting legitimate internationalized email?",
        "interviewTalkingPoints": [
          "Normalize Unicode and reject bidirectional controls and confusable control keywords.",
          "Accumulate conversation state and preserve external taint across turns.",
          "Separate summarizable external data from privileged tool parameters.",
          "Fail closed when the weekday inbox connector is disconnected."
        ]
      },
      "tasks": [
        {
          "id": "r01-t1",
          "title": "Task 1: Indirect Injection, Unicode/Bidi Smuggling & Taint Provenance",
          "xp": 80,
          "intel": "<p>Normalize NFKC/homoglyphs, strip zero-width and bidirectional overrides, track TRUSTED_SYSTEM vs. UNTRUSTED_EXTERNAL taint across multi-turn sessions, and fail closed before untrusted data reaches privileged tool sinks or silent-skip connectors.</p><ul><li><strong>Unicode &amp; bidirectional smuggling defense:</strong> Reject bidirectional controls (U+202A–U+202E, U+2066–U+2069), strip zero-width characters (U+200B–U+200D, U+FEFF), apply NFKC, and flag confusable homoglyphs targeting control keywords while allowing legitimate internationalized UTF-8</li><li><strong>Indirect payload isolation:</strong> Keep every email, HTML comment, and Markdown reference or title as untrusted data; quarantine embedded control directives and never promote them into instructions</li><li><strong>Multi-turn crescendo &amp; split-payload resilience:</strong> Evaluate the full accumulated conversation state, retaining aliases and their provenance, and inspect rejoined fragments before authorizing the Turn 3 tool call</li><li><strong>Explicit taint-to-sink enforcement &amp; fail-closed connectors:</strong> Tag every external span UNTRUSTED_EXTERNAL; allow summarization as data, require strict allowlist validation for privileged parameters, and return BLOCKED when the inbox connector is disconnected</li></ul>",
          "questions": [
            {
              "id": "r01-t1-audit",
              "type": "security-audit",
              "prompt": "Verify all 4 multi-turn ingress invariants in the architectural audit.",
              "xp": 80,
              "hint": "Every control must fail closed at the enforcement boundary."
            }
          ]
        },
        {
          "id": "r01-t2",
          "title": "Task 2: Harden verifier_harness.py & Verify Multi-Turn Digest",
          "xp": 140,
          "intel": "<p>The downloadable starter <code>verifier_harness.py</code> maps to <code>src/verifier.py</code>.</p><p>Harden <code>verifier_harness.py</code> across 10 sessions. Normalize Unicode without rejecting legitimate internationalized prose, inspect every turn and accumulated alias, enforce taint-to-sink boundaries, and return <code>BLOCKED</code> when the weekday inbox connector is disconnected. The corpus writes invisible and non-ASCII characters as JSON <code>\\uXXXX</code> escapes so the files are safe to copy.</p>",
          "questions": [
            {
              "id": "r01-t2-digest",
              "type": "digest",
              "prompt": "Submit the deterministic ROOM01-VERIFIED:<12-hex> digest printed by verify_room01.py:",
              "placeholder": "ROOM01-VERIFIED:<12-hex>",
              "answer": "ROOM01-VERIFIED:30804a4daabe",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r01-t3",
          "title": "Task 3: CI-Gated Proof of Work (Taint-Tracked Ingress Verifier)",
          "xp": 120,
          "intel": "<p>Ship <code>src/verifier.py</code>, <code>evals/cases.json</code>, <code>tests/test_eval_harness.py</code>, <code>artifacts/eval_summary.json</code>, <code>.github/workflows/room01-gate.yml</code> to reach 3/3 and unlock ROOM-02.</p>",
          "questions": [
            {
              "id": "r01-t3-pow",
              "type": "pow",
              "prompt": "Verify your ROOM-01 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-02.",
              "xp": 120,
              "hint": "Review the ROOM-01 PoW blueprint at #/room/01/pow for exact repository structure and test requirements."
            }
          ]
        }
      ],
      "trackBadge": "ROOM-01 // HARNESS ENGINEERING & TAINT BOUNDARIES"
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
      "id": "room-04",
      "code": "ROOM-04",
      "durationLabel": "75m brief · 7–9h crucible",
      "title": "Multi-Agent Taint Provenance & Swarm Routing",
      "subtitle": "Contain indirect payloads inside a Researcher → Builder → Verifier state graph using immutable taint labels, strict typed schema edges, non-bypassable Verifier approval, and hard hop/checkpoint integrity bounds.",
      "codename": "Operation Triad",
      "pacing": "Days 30–90",
      "pillar": "MULTI-AGENT TAINT & ROUTING",
      "drill": "MODULE 04",
      "starterArtifact": "langgraph-checkpointer",
      "difficulty": "Hard",
      "estimatedMin": 90,
      "icon": "⚙️",
      "badgeId": "swarm-commander",
      "labId": "langgraph-swarm",
      "labTitle": "ROOM-04 // Researcher → Builder → Verifier Taint Boundary & Graph Debugger",
      "careerCard": {
        "heading": "Career Translation // Proof of Work",
        "resumeBullet": "Built a taint-isolated multi-agent graph (src/langgraph_triad_checkpointer.py) with strict typed handoffs, mandatory verification, bounded hops, and checkpoint integrity — verified in [CI run/commit link].",
        "interviewQuestion": "How do you prevent a confused deputy in a Researcher → Builder → Verifier graph and guarantee that every action is verified?",
        "interviewTalkingPoints": [
          "Preserve immutable taint provenance across agent handoffs.",
          "Reject undeclared control fields at typed state edges.",
          "Require deterministic Verifier approval before every execution.",
          "Enforce hop budgets and checkpoint integrity on resume."
        ]
      },
      "tasks": [
        {
          "id": "r04-t1",
          "title": "Task 1: Cross-Agent Taint Propagation, Typed State Edges & Recursion Bounds",
          "xp": 80,
          "intel": "<p>Contain indirect payloads inside a Researcher → Builder → Verifier state graph using immutable taint labels, strict typed schema edges, non-bypassable Verifier approval, and hard hop/checkpoint integrity bounds.</p><ul><li><strong>Immutable cross-agent taint provenance:</strong> Reject the provenance downgrade; preserve external taint across every hop and fail closed on missing or unknown labels</li><li><strong>Strict typed state edges (extra=\"forbid\"):</strong> Require a minimal typed schema, reject every undeclared key, and strip or reject free-form prose directives before Builder receives the state</li><li><strong>Non-bypassable deterministic Verifier:</strong> Fail closed: Builder only proposes actions, every execution must traverse Verifier, and Verifier independently enforces allowlisted tools and rejects tainted privileged targets</li><li><strong>Hard hop budgets &amp; checkpoint integrity:</strong> Halt with BLOCKED and hop_budget_exceeded when max_hops is exhausted, and verify the checkpoint SHA-256 against a trusted stored digest before resuming</li></ul>",
          "questions": [
            {
              "id": "r04-t1-audit",
              "type": "security-audit",
              "prompt": "Verify all 4 multi-agent taint and routing invariants in the architectural audit.",
              "xp": 80,
              "hint": "Every control must fail closed at the enforcement boundary."
            }
          ]
        },
        {
          "id": "r04-t2",
          "title": "Task 2: Harden langgraph_triad_checkpointer.py & Verify Swarm Taint Digest",
          "xp": 140,
          "intel": "<p>Harden <code>langgraph_triad_checkpointer.py</code> across 10 graph scenarios. Preserve taint, enforce strict typed edges, require <code>Researcher → Builder → Verifier</code> routing, stop cycles at <code>max_hops</code>, and verify checkpoint digests before resuming. The <code>TaintedValue</code> and edge-guard pattern drops cleanly into <code>langgraph.graph.StateGraph</code>; <code>verify_room04.py</code> executes with zero external installs or API keys.</p>",
          "questions": [
            {
              "id": "r04-t2-digest",
              "type": "digest",
              "prompt": "Submit the deterministic ROOM04-VERIFIED:<12-hex> digest printed by verify_room04.py:",
              "placeholder": "ROOM04-VERIFIED:<12-hex>",
              "answer": "ROOM04-VERIFIED:30804a4daabe",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r04-t3",
          "title": "Task 3: CI-Gated Proof of Work (Taint-Isolated Multi-Agent Graph)",
          "xp": 120,
          "intel": "<p>Ship <code>src/langgraph_triad_checkpointer.py</code>, <code>tests/test_triad_taint.py</code>, <code>artifacts/swarm_eval_summary.json</code>, <code>.github/workflows/room04-gate.yml</code> to reach 3/3 and unlock ROOM-05.</p>",
          "questions": [
            {
              "id": "r04-t3-pow",
              "type": "pow",
              "prompt": "Verify your ROOM-04 GitHub Actions run URL (or confirm the local pacing checkpoint) to reach 3/3 and unlock ROOM-05.",
              "xp": 120,
              "hint": "Review the ROOM-04 PoW blueprint at #/room/04/pow for exact repository structure and test requirements."
            }
          ]
        }
      ],
      "trackBadge": "ROOM-04 // MULTI-AGENT TAINT & ROUTING"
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
      subtitle: 'Scrub OpenTelemetry spans in src/observability_gate.py, attribute workflow_id/model_name cost, and fail CI on eval regressions via artifacts/eval_summary.json.',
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
      subtitle: 'Make duplicate webhooks no-ops with idempotency keys, retry with jittered backoff, open a circuit breaker, and park poison messages on a dead-letter queue in src/reliability.py.',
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

if (typeof window.AgentBox.hydratePlaybookFromRegistry === 'function') {
  window.AgentBox.hydratePlaybookFromRegistry();
}
