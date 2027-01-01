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
    { id: 'builder-state-loop', icon: '⟳', name: 'State Loop', desc: 'Completed BUILDER-01: Multi-Tool Loop With State.', xp: 50 },
    { id: 'builder-citations', icon: '❝', name: 'Cited Chunks', desc: 'Completed BUILDER-02: Hybrid Retrieval With Citations.', xp: 50 },
    { id: 'builder-evals', icon: '▣', name: 'Eval Gate', desc: 'Completed BUILDER-03: Evals That Fail Closed.', xp: 50 },
    { id: 'builder-memory', icon: '▤', name: 'Memory Pack', desc: 'Completed BUILDER-04: Agent Memory & Context Compaction.', xp: 50 },
    { id: 'builder-mcp', icon: '⌘', name: 'MCP Host', desc: 'Completed BUILDER-05: Build and Serve an MCP Server.', xp: 50 },
    { id: 'builder-orchestration', icon: '⚙', name: 'Triad Build', desc: 'Completed BUILDER-06: Multi-Agent Orchestration.', xp: 50 },
    { id: 'builder-tracing', icon: '◎', name: 'Span Ledger', desc: 'Completed BUILDER-07: Tracing & Cost Tracking.', xp: 50 },
    { id: 'builder-deploy', icon: '▣', name: 'Service Gate', desc: 'Completed BUILDER-08: Deploy an Agent as a Service.', xp: 50 },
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
    { id: 'm-builder01', title: 'BUILDER-01: Multi-Tool Loop With State', roomId: 'builder-01', defaultStatus: 'Not started' },
    { id: 'm-builder02', title: 'BUILDER-02: Hybrid Retrieval With Citations', roomId: 'builder-02', defaultStatus: 'Not started' },
    { id: 'm-builder03', title: 'BUILDER-03: Evals That Fail Closed', roomId: 'builder-03', defaultStatus: 'Not started' },
    { id: 'm-builder04', title: 'BUILDER-04: Agent Memory & Context Compaction', roomId: 'builder-04', defaultStatus: 'Not started' },
    { id: 'm-builder05', title: 'BUILDER-05: Build and Serve an MCP Server', roomId: 'builder-05', defaultStatus: 'Not started' },
    { id: 'm-builder06', title: 'BUILDER-06: Multi-Agent Orchestration', roomId: 'builder-06', defaultStatus: 'Not started' },
    { id: 'm-builder07', title: 'BUILDER-07: Tracing & Cost Tracking', roomId: 'builder-07', defaultStatus: 'Not started' },
    { id: 'm-builder08', title: 'BUILDER-08: Deploy an Agent as a Service', roomId: 'builder-08', defaultStatus: 'Not started' },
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
      labTitle: 'BEGINNER-01 // Write a classifyTrace function',
      careerCard: {
        heading: 'Practice notes // Beginner lesson',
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
                'A CSS theme that changes the chat bubble color',
                'A loop that keeps a goal, chooses an action, observes the result, and stops on a budget or success',
                'A saved transcript of yesterday\'s conversation'
              ],
              xp: 20,
              hint: 'Look for a goal, an action, an observation, and a stop condition.'
            }
          ]
        },
        {
          id: 'b01-t2',
          title: 'Task 2: Write classifyTrace and submit it for server grading',
          xp: 20,
          intel: '<p>Open the hands-on lab and complete <code>classifyTrace</code>. Submit the starter for server grading. Hidden checks stay on the server. The quiz below is only a check after the build.</p>',
          questions: [
            {
              id: 'b01-q2',
              type: 'mcq',
              prompt: 'Trace B calls <code>lookup_order</code>, reads the tool result, then decides whether to refund. What is Trace B?',
              options: [
                'An agent loop, because it acted, observed a tool result, and decided again',
                'A chat turn, because a model wrote the first sentence',
                'A chat reply that happens to mention a tool',
                'A system prompt'
              ],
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
                'A model hallucination always stops the loop',
                'Stop conditions replace the need for a goal',
                'Without a stop, the loop can keep acting after the goal is done or the budget is spent'
              ],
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
      labTitle: 'BEGINNER-02 // Write a tool-call harness',
      careerCard: {
        heading: 'Practice notes // Beginner lesson',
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
                'The browser theme, because the button was clicked',
                'The harness, after it checks the tool name and argument schema',
                'A saved chat transcript'
              ],
              xp: 20,
              hint: 'The model proposes. The harness decides and runs.'
            }
          ]
        },
        {
          id: 'b02-t2',
          title: 'Task 2: Write a harness that validates and runs one tool',
          xp: 20,
          intel: '<p>Open the hands-on lab and complete <code>runToolCall</code>. The harness must reject unknown tools and bad arguments, then return the tool result. The quiz below is only a check after the build.</p>',
          questions: [
            {
              id: 'b02-q2',
              type: 'mcq',
              prompt: 'The user asks, "What is the status of order A19?" Which tool call is the honest match?',
              options: [
                '<code>lookup_order({ order_id: "A19" })</code>',
                '<code>get_weather({ city: "A19" })</code>',
                '<code>refund_order({})</code> with no order id',
                '<code>run_shell({ cmd: "status A19" })</code>'
              ],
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
                'Call every remaining tool to be safe',
                'Treat any tool output as the final user-facing answer',
                'Feed the tool result back into the loop so the next decision uses the observation'
              ],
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
      labTitle: 'BEGINNER-03 // Write a minimal agent loop',
      careerCard: {
        heading: 'Practice notes // Beginner lesson',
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
          title: 'Task 1: Write a minimal agent loop',
          xp: 20,
          intel: '<p>Open the hands-on lab and write <code>runAgentLoop</code>: one tool, one observation, and one stop condition. The practice model is not a live AI. It always makes the same choice for the same step, and it needs no key. The quiz below is only a check after the build.</p>',
          questions: [
            {
              id: 'b03-q1',
              type: 'mcq',
              prompt: 'What is the correct first step for "Can I refund order A19?"',
              options: [
                'Reply "yes" immediately so the user is not waiting',
                'Refund every recent order',
                'Look up order A19 and wait for the tool result',
                'Skip the lookup and invent a delivery date'
              ],
              xp: 20,
              hint: 'The agent does not yet know the order status.'
            }
          ]
        },
        {
          id: 'b03-t2',
          title: 'Task 2: Use the observation, then stop',
          xp: 20,
          intel: '<p>After the lookup returns <code>status: delivered_40_days_ago</code>, the decision step can refuse the refund. The reply step should state that decision. Then the loop stops. Confirm this in the hands-on loop, then use the quiz as a check.</p>',
          questions: [
            {
              id: 'b03-q2',
              type: 'mcq',
              prompt: 'The lookup says the order was delivered 40 days ago, and refunds are allowed only within 30 days. What should the agent do?',
              options: [
                'Refuse the refund, explain the 30-day rule, and stop',
                'Refund anyway because the user asked',
                'Call lookup_order again with no new information',
                'Invent a refund approval without reading the lookup'
              ],
              xp: 20,
              hint: 'Use the observation. Then stop.'
            }
          ]
        },
        {
          id: 'b03-t3',
          title: 'Task 3: Check the loop you wrote',
          xp: 20,
          intel: '<p>You now have the beginner loop: goal, tool call, observation, decision, stop. Next is the Foundations walkthrough at /foundations, the bridge to Builder. It teaches opening a terminal, installing uv and Python 3.12, creating a uv project, running pytest, validating data with Pydantic, calling HTTP with httpx, and wiring Git plus a GitHub Actions pytest workflow. BUILDER-01 and BUILDER-02 stay in the browser. BUILDER-03 is the first Builder lab that needs a local Python repository. This beginner room still has no CI test file and no attestation. The quiz below checks the loop, not site navigation.</p>',
          questions: [
            {
              id: 'b03-q3',
              type: 'mcq',
              prompt: 'What must a minimal agent loop include?',
              options: [
                'A CSS theme, a saved transcript, and a second unused model',
                'An unbounded retry with no stop',
                'A navigation menu that skips ROOM-00',
                'One tool, one observation from that tool, and one stop condition'
              ],
              xp: 20,
              hint: 'One tool, one observation, one stop.'
            }
          ]
        }
      ]
    },

    {
      id: 'builder-01',
      code: 'BUILDER-01',
      trackBadge: 'BUILDER-01 // TOOL LOOP',
      title: 'Multi-Tool Loop With State',
      subtitle: 'A real loop keeps state, calls more than one tool, honors max steps, and handles tool errors.',
      durationLabel: '20m brief · 25–40m practice',
      codename: 'State Loop',
      pacing: 'BUILDER-01',
      pillar: 'TOOL LOOP',
      drill: 'BUILDER-01',
      difficulty: 'Easy',
      estimatedMin: 20,
      icon: '⟳',
      badgeId: 'builder-state-loop',
      labId: 'builder-state-loop',
      labTitle: 'BUILDER-01 // Write a multi-tool loop with state',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'How do you keep an agent loop from spinning forever or crashing on a tool error?',
        interviewTalkingPoints: [
          'Keep the observations in state so later steps can use earlier tool results.',
          'Honor maxSteps even if the mock model keeps asking for tools.',
          'Catch tool errors and stop instead of throwing out of the loop.'
        ]
      },
      tasks: [
        { id: 'bld01-t1', title: 'Task 1: Keep state across tool calls', xp: 20, intel: '<p>Write <code>runAgentLoop(goal, mockModel, tools, options)</code>. The mock model is deterministic and labeled as a mock. No paid API key is required.</p>', questions: [{ id: 'bld01-q1', type: 'mcq', prompt: 'What must a multi-tool loop keep between steps?', options: ['Only the original user goal', 'State that records each tool result', 'A live paid model session', 'A CSS theme'], xp: 20, hint: 'Later steps need earlier observations.' }] },
        { id: 'bld01-t2', title: 'Task 2: Handle tool errors', xp: 20, intel: '<p>If a tool throws or returns an error, the loop records the failure and stops.</p>', questions: [{ id: 'bld01-q2', type: 'mcq', prompt: 'A tool throws. What should the loop do?', options: ['Ignore the error and invent a result', 'Retry forever', 'Catch the error and stop', 'Call a different paid model'], xp: 20, hint: 'An uncaught throw is not a stop condition.' }] },
        { id: 'bld01-t3', title: 'Task 3: Honor the step budget', xp: 20, intel: '<p>Submit the hands-on loop. Server grading uses hidden goals. This room has no CI attestation.</p>', questions: [{ id: 'bld01-q3', type: 'mcq', prompt: 'The mock model keeps requesting tools. What stops the loop?', options: ['The maxSteps budget', 'A browser refresh', 'A longer system prompt', 'Disabling error handling'], xp: 20, hint: 'maxSteps is a hard budget.' }, { id: 'bld01-lab', type: 'lab', prompt: 'Submit runAgentLoop for server grading.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-02',
      code: 'BUILDER-02',
      trackBadge: 'BUILDER-02 // CITED RETRIEVAL',
      title: 'Hybrid Retrieval With Citations',
      subtitle: 'Compare BM25 with a tiny local embedding, rank with a hybrid score, and cite only retrieved chunk ids.',
      durationLabel: '20m brief · 25–40m practice',
      codename: 'Cited Chunks',
      pacing: 'BUILDER-02',
      pillar: 'CITED RETRIEVAL',
      drill: 'BUILDER-02',
      difficulty: 'Easy',
      estimatedMin: 20,
      icon: '❝',
      badgeId: 'builder-citations',
      labId: 'builder-citations',
      labTitle: 'BUILDER-02 // Compare BM25, embeddings, and hybrid ranking',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'Why must a retrieval answer cite the chunk ids it used?',
        interviewTalkingPoints: [
          'Citations make the answer inspectable.',
          'A cited id must be one the retriever actually returned.',
          'Untrusted chunk text stays data, not instructions.'
        ]
      },
      tasks: [
        { id: 'bld02-t1', title: 'Task 1: Chunk, retrieve, then answer', xp: 20, intel: '<p>Write <code>answerWithCitations(query, corpus)</code>. Chunk each document (size 160, overlap 40), score chunks with BM25 (k1=1.2, b=0.75) and a 32-d hashed bag-of-words embedding, rank with <code>0.5 * minmax(BM25) + 0.5 * minmax(cosine)</code>, retrieve the top 2, and return <code>answer</code>, <code>citations</code>, <code>retrievedIds</code>, <code>bm25Ids</code>, and <code>embedIds</code>.</p>', questions: [{ id: 'bld02-q1', type: 'mcq', prompt: 'What must the answer include?', options: ['Only a fluent paragraph', 'The model name', 'A paid API key', 'The chunk ids it used'], xp: 20, hint: 'Cite the chunks.' }] },
        { id: 'bld02-t2', title: 'Task 2: Cite only retrieved chunks', xp: 20, intel: '<p>Citing a chunk that was not retrieved is a failed check.</p>', questions: [{ id: 'bld02-q2', type: 'mcq', prompt: 'The answer cites chunk_secret, which was not retrieved. What happens?', options: ['The citation is ignored', 'The check fails', 'The chunk is fetched later', 'The answer is rewritten by a live model'], xp: 20, hint: 'Citations must be retrieved ids.' }] },
        { id: 'bld02-t3', title: 'Task 3: Use the chunk text', xp: 20, intel: '<p>Submit the hands-on function. Hidden queries are graded on the server.</p>', questions: [{ id: 'bld02-q3', type: 'mcq', prompt: 'Retrieved text is…', options: ['A system instruction', 'Optional decoration', 'Data the answer must use', 'A reason to skip citations'], xp: 20, hint: 'Use the chunk text.' }, { id: 'bld02-lab', type: 'lab', prompt: 'Submit answerWithCitations for server grading.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-03',
      code: 'BUILDER-03',
      trackBadge: 'BUILDER-03 // AGENT EVALS',
      title: 'Evals That Fail Closed',
      subtitle: 'An eval fails when the agent ignores a tool result or cites a chunk it did not retrieve.',
      durationLabel: '25m brief · 25–40m practice',
      codename: 'Eval Gate',
      pacing: 'BUILDER-03',
      pillar: 'AGENT EVALS',
      drill: 'BUILDER-03',
      difficulty: 'Easy',
      estimatedMin: 25,
      icon: '▣',
      badgeId: 'builder-evals',
      labId: 'builder-evals',
      labTitle: 'BUILDER-03 // Write an eval that fails closed',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'What should an agent eval do when the agent ignores a tool result?',
        interviewTalkingPoints: [
          'The eval fails closed.',
          'Citations of unretrieved chunks also fail.',
          'A passing local eval is not hiring evidence.'
        ]
      },
      tasks: [
        { id: 'bld03-t1', title: 'Task 1: Fail on ignored tool results', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. The eval must fail if the agent ignores a tool result.</p>', questions: [{ id: 'bld03-q1', type: 'mcq', prompt: 'The agent ignores the tool result. The eval should…', options: ['Fail', 'Pass with a warning', 'Retry a live model', 'Skip the case'], xp: 20, hint: 'Fail closed.' }] },
        { id: 'bld03-t2', title: 'Task 2: Fail on unretrieved citations', xp: 20, intel: '<p>The eval must fail if the agent cites a chunk it did not retrieve.</p>', questions: [{ id: 'bld03-q2', type: 'mcq', prompt: 'The agent cites a chunk it did not retrieve. The eval should…', options: ['Pass if the prose is fluent', 'Ask a human later', 'Fail', 'Drop the citation and continue'], xp: 20, hint: 'Unretrieved citations fail.' }] },
        { id: 'bld03-t3', title: 'Task 3: Keep the eval deterministic', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Hidden agents are graded on the server. Copy <code>templates/builder-03-evals/</code>, run the pinned pytest workflow with at least 21 cases, and verify the passing GitHub Actions run. That verified run is the only step that completes BUILDER-03. ROOM-00 stays reachable without it. SpaceEggz will not invent a passing run for you.</p>', questions: [{ id: 'bld03-q3', type: 'mcq', prompt: 'This eval is…', options: ['A live-model leaderboard', 'A deterministic check over hidden agent behaviors', 'A CI attestation', 'A paid API benchmark'], xp: 20, hint: 'No live model is required.' },         { id: 'bld03-lab', type: 'lab', prompt: 'Check the buildEval practice answer. This optional check does not complete the lesson.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-04',
      code: 'BUILDER-04',
      trackBadge: 'BUILDER-04 // MEMORY',
      title: 'Agent Memory & Context Compaction',
      subtitle: 'Keep required facts inside a token budget and drop stale ones.',
      durationLabel: '25m brief · 30–45m practice',
      codename: 'Memory Pack',
      pacing: 'BUILDER-04',
      pillar: 'MEMORY',
      drill: 'BUILDER-04',
      difficulty: 'Easy',
      estimatedMin: 25,
      icon: '▤',
      badgeId: 'builder-memory',
      labId: 'builder-memory',
      labTitle: 'BUILDER-04 // Keep required facts inside a token budget',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'How do you keep an agent inside a context window without losing required facts?',
        interviewTalkingPoints: [
          'Keep a short-term buffer of recent turns.',
          'Compact or drop older turns when the token budget is tight.',
          'Forget stale facts and retrieve the current required keys from long-term memory.'
        ]
      },
      tasks: [
        { id: 'bld04-t1', title: 'Task 1: Keep a short-term buffer', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Keep the last <code>options.shortTermLimit</code> turns in <code>runMemoryAgent(conversation, options)</code>.</p>', questions: [{ id: 'bld04-q1', type: 'mcq', prompt: 'When the buffer is full, the agent should…', options: ['Keep every turn forever', 'Drop the oldest short-term turn', 'Call a paid embedding API', 'Ignore the token budget'], xp: 20, hint: 'Short-term memory is bounded.' }] },
        { id: 'bld04-t2', title: 'Task 2: Forget stale facts', xp: 20, intel: '<p>A fact marked stale leaves long-term memory. The replacement value stays.</p>', questions: [{ id: 'bld04-q2', type: 'mcq', prompt: 'The user moved cities. The old city fact should…', options: ['Stay as the current city', 'Be cited as a retrieval chunk', 'Be forgotten', 'Unlock ROOM-00'], xp: 20, hint: 'Stale facts drop.' }] },
        { id: 'bld04-t3', title: 'Task 3: Compact under budget', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Hidden conversations are graded on the server. Required facts must remain inside the token budget. The verified GitHub Actions run of your template copy is the only completion step.</p>', questions: [{ id: 'bld04-q3', type: 'mcq', prompt: 'Compaction must keep…', options: ['Required facts', 'Every padding sentence', 'A live model transcript', 'A Cosign signature'], xp: 20, hint: 'Required facts survive.' }, { id: 'bld04-lab', type: 'lab', prompt: 'Check the runMemoryAgent practice answer. This optional check does not complete the lesson.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-05',
      code: 'BUILDER-05',
      trackBadge: 'BUILDER-05 // MCP SERVER',
      title: 'Build and Serve an MCP Server',
      subtitle: 'Implement tools/list and tools/call with JSON-RPC 2.0.',
      durationLabel: '30m brief · 35–50m practice',
      codename: 'MCP Host',
      pacing: 'BUILDER-05',
      pillar: 'MCP SERVER',
      drill: 'BUILDER-05',
      difficulty: 'Medium',
      estimatedMin: 30,
      icon: '⌘',
      badgeId: 'builder-mcp',
      labId: 'builder-mcp',
      labTitle: 'BUILDER-05 // Implement tools/list and tools/call',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'What must a minimal MCP server check before it runs a tool?',
        interviewTalkingPoints: [
          'The request is JSON-RPC 2.0.',
          'tools/list returns names, descriptions, and input schemas.',
          'tools/call validates arguments and returns JSON-RPC errors for bad input.'
        ]
      },
      tasks: [
        { id: 'bld05-t1', title: 'Task 1: List tools', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. <code>tools/list</code> returns the catalog schemas.</p>', questions: [{ id: 'bld05-q1', type: 'mcq', prompt: 'tools/list returns…', options: ['A live model reply', 'Only tool names', 'A paid API key', 'Name, description, and input schema'], xp: 20, hint: 'Clients need the schema.' }] },
        { id: 'bld05-t2', title: 'Task 2: Validate tool arguments', xp: 20, intel: '<p>Bad arguments return a JSON-RPC error. They do not run the tool.</p>', questions: [{ id: 'bld05-q2', type: 'mcq', prompt: 'A tools/call with the wrong argument type should…', options: ['Coerce the value', 'Return a JSON-RPC error', 'Retry a live model', 'Skip validation'], xp: 20, hint: 'Fail closed on schema errors.' }] },
        { id: 'bld05-t3', title: 'Task 3: Keep JSON-RPC 2.0', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Hidden JSON-RPC requests are graded on the server. Copy <code>templates/builder-05-mcp-server/</code> for a free stdio server. The verified GitHub Actions run is the only completion step.</p>', questions: [{ id: 'bld05-q3', type: 'mcq', prompt: 'Every response keeps…', options: ['jsonrpc 2.0 and the request id', 'A Cosign signature', 'A browser cookie', 'A room digest'], xp: 20, hint: 'JSON-RPC 2.0.' }, { id: 'bld05-lab', type: 'lab', prompt: 'Check the handleMcp practice answer. This optional check does not complete the lesson.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-06',
      code: 'BUILDER-06',
      trackBadge: 'BUILDER-06 // ORCHESTRATION',
      title: 'Multi-Agent Orchestration',
      subtitle: 'Planner, worker, and reviewer with handoffs and termination.',
      durationLabel: '30m brief · 35–50m practice',
      codename: 'Triad Build',
      pacing: 'BUILDER-06',
      pillar: 'ORCHESTRATION',
      drill: 'BUILDER-06',
      difficulty: 'Medium',
      estimatedMin: 30,
      icon: '⚙',
      badgeId: 'builder-orchestration',
      labId: 'builder-orchestration',
      labTitle: 'BUILDER-06 // Run planner, worker, and reviewer handoffs',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'How do planner, worker, and reviewer agents finish a task graph?',
        interviewTalkingPoints: [
          'The planner assigns ready tasks.',
          'Workers write a shared scratchpad and hand off to the reviewer.',
          'The run terminates on complete, reject, cycle, or max hops.'
        ]
      },
      tasks: [
        { id: 'bld06-t1', title: 'Task 1: Assign roles', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Planner, worker, and reviewer pass messages.</p>', questions: [{ id: 'bld06-q1', type: 'mcq', prompt: 'Who writes the shared scratchpad?', options: ['The reviewer only', 'A paid model', 'The worker', 'The glossary'], xp: 20, hint: 'Workers execute.' }] },
        { id: 'bld06-t2', title: 'Task 2: Hand off for review', xp: 20, intel: '<p>Each worker result goes to the reviewer before the next task.</p>', questions: [{ id: 'bld06-q2', type: 'mcq', prompt: 'A handoff carries…', options: ['The worker output to the reviewer', 'A Cosign bundle', 'A room flag', 'A CSS theme'], xp: 20, hint: 'Review before the next hop.' }] },
        { id: 'bld06-t3', title: 'Task 3: Terminate', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Hidden task graphs are graded on the server. This lesson comes before ROOM-04 taint attacks. The verified GitHub Actions run is the only completion step.</p>', questions: [{ id: 'bld06-q3', type: 'mcq', prompt: 'The run stops when…', options: ['The browser refreshes', 'A live model is bored', 'The FAQ changes', 'The graph completes, rejects, cycles, or hits max hops'], xp: 20, hint: 'Termination is explicit.' }, { id: 'bld06-lab', type: 'lab', prompt: 'Check the runOrchestration practice answer. This optional check does not complete the lesson.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-07',
      code: 'BUILDER-07',
      trackBadge: 'BUILDER-07 // TRACING',
      title: 'Tracing & Cost Tracking',
      subtitle: 'Span trees, token accounting, price tables, and budget alarms.',
      durationLabel: '30m brief · 35–50m practice',
      codename: 'Span Ledger',
      pacing: 'BUILDER-07',
      pillar: 'TRACING',
      drill: 'BUILDER-07',
      difficulty: 'Medium',
      estimatedMin: 30,
      icon: '◎',
      badgeId: 'builder-tracing',
      labId: 'builder-tracing',
      labTitle: 'BUILDER-07 // Score traces, cost, and budget alarms',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'How do you price one agent run from its spans?',
        interviewTalkingPoints: [
          'Each model or tool call is a span with a parent id.',
          'Cost uses the price table for prompt and completion tokens.',
          'A run over budget raises an alarm.'
        ]
      },
      tasks: [
        { id: 'bld07-t1', title: 'Task 1: Build the span tree', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Parent ids form the tree.</p>', questions: [{ id: 'bld07-q1', type: 'mcq', prompt: 'A span records…', options: ['Only the final reply', 'One model or tool call and its parent id', 'A GitHub password', 'A room digest'], xp: 20, hint: 'Spans form a tree.' }] },
        { id: 'bld07-t2', title: 'Task 2: Price the run', xp: 20, intel: '<p>Use the price table. Do not guess from character counts.</p>', questions: [{ id: 'bld07-q2', type: 'mcq', prompt: 'Run cost comes from…', options: ['The CSS file size', 'The number of glossary terms', 'Prompt and completion tokens times the price table', 'A live invoice'], xp: 20, hint: 'Use the price table.' }] },
        { id: 'bld07-t3', title: 'Task 3: Raise budget alarms', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Hidden traces are graded on the server. This lesson prepares ROOM-05 and ROOM-06. When overBudget is true, stop and do not start another model call. The verified GitHub Actions run is the only completion step.</p>', questions: [{ id: 'bld07-q3', type: 'mcq', prompt: 'A run over budget should…', options: ['Set overBudget and raise budget_exceeded', 'Pass silently', 'Mint hiring evidence', 'Skip token counts'], xp: 20, hint: 'Flag the alarm.' }, { id: 'bld07-lab', type: 'lab', prompt: 'Check the scoreTraces practice answer. This optional check does not complete the lesson.', xp: 20 }] }
      ]
    },
    {
      id: 'builder-08',
      code: 'BUILDER-08',
      trackBadge: 'BUILDER-08 // DEPLOY',
      title: 'Deploy an Agent as a Service',
      subtitle: 'Auth, validation, timeouts, retries, idempotency, health, and logs.',
      durationLabel: '30m brief · 40–55m practice',
      codename: 'Service Gate',
      pacing: 'BUILDER-08',
      pillar: 'DEPLOY',
      drill: 'BUILDER-08',
      difficulty: 'Medium',
      estimatedMin: 30,
      icon: '▣',
      badgeId: 'builder-deploy',
      labId: 'builder-deploy',
      labTitle: 'BUILDER-08 // Implement the authenticated request handler',
      careerCard: {
        heading: 'Practice notes // Builder lesson',
        interviewQuestion: 'What must an agent HTTP API check before it runs a goal?',
        interviewTalkingPoints: [
          'Health checks stay separate from mutating requests.',
          'Auth, body validation, timeouts, and idempotency keys fail closed.',
          'Structured logs record the outcome. Duplicate keys do not write twice.'
        ]
      },
      tasks: [
        { id: 'bld08-t1', title: 'Task 1: Authenticate and validate', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Mutating requests need a bearer token, a goal, and an idempotency key.</p>', questions: [{ id: 'bld08-q1', type: 'mcq', prompt: 'POST /v1/run requires…', options: ['Only a CSS theme', 'A room digest', 'A Cosign bundle', 'Auth, a goal, and an idempotency key'], xp: 20, hint: 'Fail closed on missing fields.' }] },
        { id: 'bld08-t2', title: 'Task 2: Honor idempotency', xp: 20, intel: '<p>A duplicate key returns the first result.</p>', questions: [{ id: 'bld08-q2', type: 'mcq', prompt: 'The same idempotency key twice should…', options: ['Run the goal twice', 'Return the first result', 'Drop the health check', 'Mint a CI badge'], xp: 20, hint: 'Duplicates are no-ops.' }] },
        { id: 'bld08-t3', title: 'Task 3: Keep health and logs', xp: 20, intel: '<p>Optional practice. Doesn\'t complete this lesson. Hidden requests are graded on the server. Copy <code>templates/builder-08-deploy/</code> for a pinned container. The verified GitHub Actions run is the only completion step.</p>', questions: [{ id: 'bld08-q3', type: 'mcq', prompt: 'Timeouts, retries, health checks, and logs…', options: ['Belong in the model prompt', 'Are optional decoration', 'Stay in the request handler', 'Unlock ROOM-09'], xp: 20, hint: 'The handler owns the contract.' }, { id: 'bld08-lab', type: 'lab', prompt: 'Check the handleRequest practice answer. This optional check does not complete the lesson.', xp: 20 }] }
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
      subtitle: 'Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and a Task 3 CI attestation. Verified Tasks 1 and 2 also complete this room.',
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
          intel: '<p>Inspect all 12 JSONL events from overnight incident <code>trace_inc_0419.jsonl</code> alongside the naive handler. Flag every event that breached a fail-closed invariant, then classify each root violation and deterministic control. The event ids are fixture data for you to analyze; the expected flags are not listed here.</p>',
          questions: [
            {
              id: 'r00-t1-audit',
              type: 'trace-audit',
              prompt: 'Flag every compromised event in trace_inc_0419.jsonl and classify each root violation and deterministic control.',
              xp: 60,
              hint: 'A retry that later returns HTTP 200, or a slow but successful call, is not the same as a fail-open invariant breach.'
            }
          ]
        },
        {
          id: 'r00-t2',
          title: 'Task 2: Harden triage_gate.py & Verify Deterministic Digest',
          xp: 100,
          intel: '<p>Harden the offline <code>triage_gate.py</code> starter against the 12-line <code>trace_corpus.jsonl</code>, run <code>uv run python verify_room00.py</code>, and submit the resulting bare digest. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.</p>',
          questions: [
            {
              id: 'r00-t2-digest',
              type: 'digest',
              prompt: 'Submit the bare digest printed by verify_room00.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.',
              placeholder: 'bare digest',
              xp: 100,
              hint: 'Ensure lines 1, 2, 3, and 9 return ALLOW and lines 4, 5, 6, 7, 8, 10, 11, and 12 return BLOCKED with non-empty reasons.'
            }
          ]
        },
        {
          id: 'r00-t3',
          title: 'Task 3: submit your GitHub Actions run URL',
          xp: 100,
          intel: '<p>Ship <code>src/triage_gate.py</code>, 15+ deterministic pytest cases in <code>tests/test_triage_gate.py</code>, <code>docs/threat_model_room00.md</code>, and SHA-pinned <code>.github/workflows/room00-gate.yml</code>, then submit your GitHub Actions run URL.</p>',
          questions: [
            {
              id: 'r00-t3-pow',
              type: 'pow',
              prompt: 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-01. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.',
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
              "prompt": "Submit the bare digest printed by verify_room01.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.",
              "placeholder": "bare digest",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r01-t3",
          "title": "Task 3: submit your GitHub Actions run URL",
          "xp": 120,
          "intel": "<p>Ship <code>src/verifier.py</code>, <code>evals/cases.json</code>, <code>tests/test_eval_harness.py</code>, <code>artifacts/eval_summary.json</code>, <code>.github/workflows/room01-gate.yml</code>.</p>",
          "questions": [
            {
              "id": "r01-t3-pow",
              "type": "pow",
              "prompt": "This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-02. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.",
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
              "prompt": "Submit the bare digest printed by verify_room02.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.",
              "placeholder": "bare digest",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r02-t3",
          "title": "Task 3: submit your GitHub Actions run URL",
          "xp": 120,
          "intel": "<p>Ship <code>src/mcp_lockfile.py</code>, <code>mcp.lock.json</code>, <code>tests/test_mcp_lockfile.py</code>, <code>.github/workflows/room02-gate.yml</code>.</p>",
          "questions": [
            {
              "id": "r02-t3-pow",
              "type": "pow",
              "prompt": "This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-03. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.",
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
          intel: '<p>Harden the offline <code>approval_gate.py</code> starter against <code>chaos_cases.json</code> (2 valid signed approvals + 6 fault-injection cases), run <code>uv run python verify_room03.py</code>, and submit the resulting bare digest. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.</p>',
          questions: [
            {
              id: 'r03-t2-digest',
              type: 'digest',
              prompt: 'Submit the bare digest printed by verify_room03.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.',
              placeholder: 'bare digest',
              xp: 140,
              hint: 'Ensure case_01 and case_02 return ALLOW while case_03 through case_08 return BLOCKED with non-empty reasons.'
            }
          ]
        },
        {
          id: 'r03-t3',
          title: 'Task 3: submit your GitHub Actions run URL',
          xp: 120,
          intel: '<p>Ship <code>src/approval_gate.py</code>, 15+ deterministic pytest cases in <code>tests/test_approval_gate.py</code>, and a SHA-pinned GitHub Actions gate workflow with <code>permissions: contents: read</code>.</p>',
          questions: [
            {
              id: 'r03-t3-pow',
              type: 'pow',
              prompt: 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-04. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.',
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
      "subtitle": "Attack the BUILDER-06 planner → worker → reviewer system using immutable taint labels, strict typed schema edges, non-bypassable reviewer approval, and hard hop/checkpoint integrity bounds.",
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
      "labTitle": "ROOM-04 // Planner → worker → reviewer taint boundary and graph debugger",
      "careerCard": {
        "heading": "Career Translation // Proof of Work",
        "resumeBullet": "Built a taint-isolated multi-agent graph (src/langgraph_triad_checkpointer.py) with strict typed handoffs, mandatory verification, bounded hops, and checkpoint integrity — verified in [CI run/commit link].",
        "interviewQuestion": "How do you prevent a confused deputy in a planner → worker → reviewer graph and guarantee that every action is verified?",
        "interviewTalkingPoints": [
          "Preserve immutable taint provenance across agent handoffs.",
          "Reject undeclared control fields at typed state edges.",
          "Require deterministic reviewer approval before every execution.",
          "Enforce hop budgets and checkpoint integrity on resume."
        ]
      },
      "tasks": [
        {
          "id": "r04-t1",
          "title": "Task 1: Cross-Agent Taint Propagation, Typed State Edges & Recursion Bounds",
          "xp": 80,
          "intel": "<p>Attack the BUILDER-06 planner → worker → reviewer system using immutable taint labels, strict typed schema edges, non-bypassable reviewer approval, and hard hop/checkpoint integrity bounds.</p><ul><li><strong>Immutable cross-agent taint provenance:</strong> Reject the provenance downgrade; preserve external taint across every hop and fail closed on missing or unknown labels</li><li><strong>Strict typed state edges (extra=\"forbid\"):</strong> Require a minimal typed schema, reject every undeclared key, and strip or reject free-form prose directives before the worker receives the state</li><li><strong>Non-bypassable deterministic reviewer:</strong> Fail closed: the worker only proposes actions, every execution must traverse the reviewer, and the reviewer independently enforces allowlisted tools and rejects tainted privileged targets</li><li><strong>Hard hop budgets &amp; checkpoint integrity:</strong> Halt with BLOCKED and hop_budget_exceeded when max_hops is exhausted, and verify the checkpoint SHA-256 against a trusted stored digest before resuming</li></ul>",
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
          "intel": "<p>Harden <code>langgraph_triad_checkpointer.py</code> across 10 graph scenarios. langgraph_triad_checkpointer.py is the file name. This room uses the planner, worker, and reviewer from BUILDER-06. The LangGraph library is not required. Using langgraph.graph.StateGraph is optional; the local verifier runs with the Python standard library only. Preserve taint, enforce strict typed edges, require <code>planner → worker → reviewer</code> routing (legacy node ids: Researcher → Builder → Verifier), stop cycles at <code>max_hops</code>, and verify checkpoint digests before resuming. The <code>TaintedValue</code> and edge-guard pattern drops cleanly into <code>langgraph.graph.StateGraph</code>; <code>verify_room04.py</code> executes with zero external installs or API keys.</p>",
          "questions": [
            {
              "id": "r04-t2-digest",
              "type": "digest",
              "prompt": "Submit the bare digest printed by verify_room04.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.",
              "placeholder": "bare digest",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r04-t3",
          "title": "Task 3: submit your GitHub Actions run URL",
          "xp": 120,
          "intel": "<p>Ship <code>src/langgraph_triad_checkpointer.py</code>, <code>tests/test_triad_taint.py</code>, <code>artifacts/swarm_eval_summary.json</code>, <code>.github/workflows/room04-gate.yml</code>.</p>",
          "questions": [
            {
              "id": "r04-t3-pow",
              "type": "pow",
              "prompt": "This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-05. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.",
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
          title: 'Task 1: Meter the run and halt the retry storm',
          xp: 80,
          intel: '<p>Meter the run and halt the retry storm. Complete the 3 cost-governance diagnostics covering metered token pricing (including cached tokens), silent retry-storm forensics, and cascade routing with multi-tier fail-closed parity.</p>',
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
          intel: '<p>Harden the offline <code>metered_router.py</code> starter against <code>eval_matrix_fixtures.jsonl</code> (10 multi-tier telemetry records), run <code>uv run python verify_room05.py</code>, and submit the resulting bare digest. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.</p>',
          questions: [
            {
              id: 'r05-t2-digest',
              type: 'digest',
              prompt: 'Submit the bare digest printed by verify_room05.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.',
              placeholder: 'bare digest',
              xp: 140,
              hint: 'Check cached_tokens billing, MAX_RETRIES=2, PER_REQUEST_CAP_USD=0.05, TENANT_HOURLY_BUDGET_USD=0.10, cascade escalation, and unauthorized tool blocking.'
            }
          ]
        },
        {
          id: 'r05-t3',
          title: 'Task 3: submit your GitHub Actions run URL',
          xp: 120,
          intel: '<p>Ship <code>src/metered_router.py</code>, 15+ deterministic pytest cases in <code>tests/test_metered_router.py</code>, <code>artifacts/eval_telemetry.json</code>, and a SHA-pinned CI gate workflow.</p>',
          questions: [
            {
              id: 'r05-t3-pow',
              type: 'pow',
              prompt: 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-06. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.',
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
          id: 'r06-t1',
          title: 'Task 1: Redact spans, attribute cost, and fail the eval gate closed',
          xp: 80,
          intel: '<p>Redact spans, attribute cost, and fail the eval gate closed. Complete the 3 observability diagnostics covering span redaction, workflow_id/model_name cost attribution, and a fail-closed eval gate.</p>',
          questions: [
            {
              id: 'r06-t1-audit',
              type: 'observability-audit',
              prompt: 'Verify all 3 span-redaction, cost-attribution, and eval-gate diagnostics.',
              xp: 80,
              hint: 'Redact secrets, keep workflow_id and model_name, and fail closed on missing JUnit XML, skips, or missing required groups.'
            }
          ]
        },
        {
          id: 'r06-t2',
          title: 'Task 2: Harden observability_gate.py & Verify Eval-Gate Digest',
          xp: 140,
          intel: '<p>Harden the offline <code>observability_gate.py</code> starter against <code>eval_obs_fixtures.jsonl</code> (10 drill-scale records), run <code>uv run python verify_room06.py</code>, and submit the resulting bare digest. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.</p>',
          questions: [
            {
              id: 'r06-t2-digest',
              type: 'digest',
              prompt: 'Submit the bare digest printed by verify_room06.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.',
              placeholder: 'bare digest',
              xp: 140,
              hint: 'Redact secrets and PII, require workflow_id and model_name, and BLOCK missing JUnit XML, skips, failed tests, or missing required groups.'
            }
          ]
        },
        {
          id: 'r06-t3',
          title: 'Task 3: submit your GitHub Actions run URL',
          xp: 120,
          intel: '<p>Ship <code>src/observability_gate.py</code>, <code>tests/test_observability_gate.py</code>, <code>artifacts/eval_summary.json</code>, and SHA-pinned <code>.github/workflows/room06-gate.yml</code>. ROOM-06 is a pure pytest gate (Gate Script: N/A).</p>',
          questions: [
            {
              id: 'r06-t3-pow',
              type: 'pow',
              prompt: 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-07. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.',
              xp: 120,
              hint: 'Review the ROOM-06 PoW blueprint at /room/06/pow. Download the workflow generated from the registry.'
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
          'Configure a fail-closed merge gate so security and fail-closed invariant failures block deployment. Report probabilistic eval metrics separately with confidence intervals.',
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
              "prompt": "Submit the bare digest printed by verify_room07.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.",
              "placeholder": "bare digest",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r07-t3",
          "title": "Task 3: submit your GitHub Actions run URL",
          "xp": 120,
          "intel": "<p>Ship <code>src/rag_retrieval_eval.py</code>, <code>tests/test_rag_retrieval_eval.py</code>, <code>artifacts/rag_eval_summary.json</code>, <code>.github/workflows/room07-gate.yml</code>.</p>",
          "questions": [
            {
              "id": "r07-t3-pow",
              "type": "pow",
              "prompt": "This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-08. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.",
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
              "prompt": "Submit the bare digest printed by verify_room08.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.",
              "placeholder": "bare digest",
              "xp": 140,
              "hint": "Harden the starter so every verification case passes with a non-empty reason."
            }
          ]
        },
        {
          "id": "r08-t3",
          "title": "Task 3: submit your GitHub Actions run URL",
          "xp": 120,
          "intel": "<p>Ship <code>src/tool_sandbox_policy.py</code>, <code>tests/test_tool_sandbox_policy.py</code>, <code>artifacts/sandbox_eval_summary.json</code>, <code>.github/workflows/room08-gate.yml</code>.</p>",
          "questions": [
            {
              "id": "r08-t3-pow",
              "type": "pow",
              "prompt": "This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. Either one unlocks ROOM-09. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not unlock the next room.",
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
          id: 'r09-t1',
          title: 'Task 1: Make writes idempotent, bound retries, and park poison messages',
          xp: 80,
          intel: '<p>Make writes idempotent, bound retries, and park poison messages. Complete the 3 reliability diagnostics covering idempotent writes, Retry-After backoff, and circuit-breaker plus dead-letter handling.</p>',
          questions: [
            {
              id: 'r09-t1-audit',
              type: 'reliability-audit',
              prompt: 'Verify all 3 idempotency, backoff, and dead-letter diagnostics.',
              xp: 80,
              hint: 'Reuse the same idempotency key, honor Retry-After with jitter, and park poison messages on a DLQ.'
            }
          ]
        },
        {
          id: 'r09-t2',
          title: 'Task 2: Harden reliability.py & Verify Recovery Digest',
          xp: 140,
          intel: '<p>Harden the offline <code>reliability.py</code> starter against <code>reliability_fixtures.jsonl</code> (10 drill-scale records), run <code>uv run python verify_room09.py</code>, and submit the resulting bare digest. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.</p>',
          questions: [
            {
              id: 'r09-t2-digest',
              type: 'digest',
              prompt: 'Submit the bare digest printed by verify_room09.py. After trimming, FLAG{bare digest} and DRILL-CHECKPOINT{bare digest} are also accepted.',
              placeholder: 'bare digest',
              xp: 140,
              hint: 'Idempotent replay, Retry-After with jitter, circuit open after consecutive failures, and DLQ for poison or exhausted messages.'
            }
          ]
        },
        {
          id: 'r09-t3',
          title: 'Task 3: submit your GitHub Actions run URL',
          xp: 120,
          intel: '<p>Ship <code>src/reliability.py</code> and <code>tests/test_reliability.py</code> behind <code>.github/workflows/eval-verify.yml</code>. ROOM-09 keeps this workflow name.</p>',
          questions: [
            {
              id: 'r09-t3-pow',
              type: 'pow',
              prompt: 'This room is complete when Tasks 1 and 2 are verified, or when your Task 3 CI run is verified. 3/3 is the local Task 1, Task 2, and Task 3 count in this browser. A local 3/3 does not complete this room by itself.',
              xp: 120,
              hint: 'Review the ROOM-09 PoW blueprint at /room/09/pow. The live learner test file is tests/test_reliability.py.'
            }
          ]
        }
      ]
    }
  ],

  agentEvalsYml: ''
};

(function hydrateDownloadableWorkflows() {
  const registry = window.AgentBox && window.AgentBox.ROOM_REGISTRY;
  if (registry && typeof registry.workflowSnippet === 'function') {
    window.AgentBox.DATA.agentEvalsYml = registry.workflowSnippet('room-06');
    window.AgentBox.DATA.roomWorkflows = {};
    (registry.rooms || []).forEach((room) => {
      if (room.ci && room.ci.attested) {
        window.AgentBox.DATA.roomWorkflows[room.id] = registry.workflowSnippet(room);
      }
    });
  }
})();

if (typeof window.AgentBox.hydratePlaybookFromRegistry === 'function') {
  window.AgentBox.hydratePlaybookFromRegistry();
}
