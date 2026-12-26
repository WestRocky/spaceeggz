/* ==========================================================================
   AGENTBOX // Collapsible Room Primers for Playbook rooms 00–09
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.ROOM_PRIMERS = {
  'room-00': `
<details class="room-primer">
  <summary>00 // Orientation &amp; Analogy — Start Here (Beginner Primer)</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (The Restaurant Analogy)</p>
    <p class="primer-analogy">
      Most people (the 99%) stand outside a restaurant asking a chef how to boil water and then walk away—they never actually serve a meal. The 1% hire a kitchen crew, write strict recipes, and ship dinner every week. Room 00 is your mindset shift: stop chatting with AI about cooking, set a weekly operating rhythm, and promise no food leaves the kitchen without your taste-test approval.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Understanding &amp; Deployment Gap:</strong> The widening distance between AI accelerating exponentially and humans adopting it linearly.</li>
      <li><strong>Tokens (Money → Tokens → Labor):</strong> Tiny chunks of text an AI processes. You spend money on tokens to convert compute into work.</li>
      <li><strong>Single Chatbot vs. Agent Team:</strong> A chatbot answers one-off questions; an agent team uses tools and rules to finish multi-step jobs.</li>
      <li><strong>Harness:</strong> The code and safety rails wrapped around an AI to keep it on track.</li>
      <li><strong>Evals:</strong> Standardized pop quizzes run against an AI to prove accuracy before deployment.</li>
      <li><strong>Telemetry:</strong> Automated logs tracking speed, errors, and token cost.</li>
      <li><strong>Fail-Closed Approval Gate:</strong> A lock that defaults to STOP if anything is unclear or unapproved.</li>
      <li><strong>Zero Silent Side Effects:</strong> An agent never sends emails, spends money, or edits live systems behind your back.</li>
      <li><strong>Stale-Experiment Stop Rule (7-Day Sunset):</strong> Any experiment untouched for 7 days is archived or deliberately restarted.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-01': `
<details class="room-primer">
  <summary>01 // Orientation &amp; Analogy — Harness Engineering</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 00: The Prep Station)</p>
    <p class="primer-analogy">
      You hired your first line cook to handle incoming mail, but you can't just say "go handle it." They might miss a day silently, or a prankster might slip a fake sticky note inside a lettuce crate ordering free steaks (prompt injection). Room 01 wraps a harness around that cook: a laminated order ticket (schema), a rule to stop if the fridge is empty (BLOCKED), a grocery spending cap (hard-stop budget), and training that sticky notes from strangers are data—not commands.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Spec:</strong> The exact blueprint defining goal, inputs, output schema, and completion criteria.</li>
      <li><strong>Output Schema:</strong> A strict JSON template forcing consistent formatting every time.</li>
      <li><strong>BLOCKED Stop:</strong> A hard brake that halts execution if inputs are missing or unreachable.</li>
      <li><strong>Two-Layer Verification:</strong> Rigid deterministic code checks first, followed by a second verifier model pass.</li>
      <li><strong>Hard-Stop Budgets:</strong> Strict caps on steps, wall-clock time, and token/dollar spend.</li>
      <li><strong>Prompt Injection:</strong> Hidden malicious instructions embedded in data to hijack an agent or leak secrets.</li>
      <li><strong>Red Team Suite:</strong> Deliberate trick tests run to break your own defenses before attackers do.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-02': `
<details class="room-primer">
  <summary>02 // Orientation &amp; Analogy — Skill Extraction &amp; Hygiene</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 01: The Laminated Recipe Card)</p>
    <p class="primer-analogy">
      In Room 01 you trained one cook on your personal inbox. In Room 02 you stop re-explaining the job from scratch. You scrub your alarm codes and personal details out of messy notes (secret hygiene) and print a clean, universal recipe card (<code>SKILL.md</code>) that any cook can follow—plus a simple rule: if no new orders arrived, don't turn on the stove (skip if unchanged).
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Rule of Two:</strong> Once a workflow succeeds twice, extract it into a reusable <code>SKILL.md</code> file.</li>
      <li><strong>Context &amp; Memory Hygiene:</strong> Keeping instructions terse and current while pruning obsolete rules.</li>
      <li><strong>Least Privilege:</strong> Granting only the bare-minimum permissions needed (prefer read-only).</li>
      <li><strong>Skip if Unchanged:</strong> Avoiding wasted tokens and noise when upstream data hasn't changed.</li>
      <li><strong>One Job per Agent:</strong> Narrow roles are simpler to test, bound, and audit.</li>
      <li><strong>Env / Vault Reference:</strong> Keeping API keys in a locked safe instead of hardcoded in prompts or Git.</li>
      <li><strong>Pre-Commit Secret Scanner:</strong> An automated guard that blocks Git commits containing leaked secrets.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-03': `
<details class="room-primer">
  <summary>03 // Orientation &amp; Analogy — n8n Fail-Closed Gates</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 02: The Swing-Door Lock)</p>
    <p class="primer-analogy">
      Even with a clean recipe card, you don't want a cook issuing a $10,000 refund while you're asleep. If your walkie-talkie dies, a fail-open system assumes "the boss didn't say no" and sends it anyway. Room 03 installs a fail-closed lock: strip the AI of the checkbook, add a mechanical register lock (deterministic Code node), and unplug the phone line (chaos fault injector) to prove nothing leaves without an explicit "approved."
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Fail-Open vs. Fail-Closed:</strong> Broken fail-open gates allow actions to proceed; fail-closed gates lock shut until approved.</li>
      <li><strong>Self-Hosted n8n:</strong> A visual automation builder running on your own hardware to connect apps, code, and AI.</li>
      <li><strong>Deterministic Code Node:</strong> Predictable, non-AI logic validating schemas and enforcing hard budget cutoffs.</li>
      <li><strong>HITL (Human in the Loop):</strong> Requiring explicit human sign-off before consequential actions execute.</li>
      <li><strong>Chaos Fault Injector:</strong> Intentionally feeding timeouts, disconnects, and bad JSON to verify safety locks hold.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-04': `
<details class="room-primer">
  <summary>04 // Orientation &amp; Analogy — Multi-Agent Swarms &amp; LangGraph</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 03: The Full Kitchen Brigade)</p>
    <p class="primer-analogy">
      Now you're handling a dinner rush with a Researcher (ingredients), Builder (cooking), and Verifier (plating check). Room 04 puts a shared whiteboard on the wall so they stay synced, enforces strict handoff rules so the Builder can't invent facts, and sets a timer so two confused cooks don't endlessly re-cook the same steak until you go bankrupt.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>LangGraph:</strong> A framework running multi-agent teams as explicit stateful flowcharts with deterministic routing.</li>
      <li><strong>Checkpointer:</strong> Automatic save-points allowing workflows to pause for approval and resume cleanly.</li>
      <li><strong>Planner / Worker / Verifier:</strong> A 3-role swarm pattern separating research, execution, and fact-checking.</li>
      <li><strong>Shared State Board:</strong> A central board where all agents read and write synchronized updates.</li>
      <li><strong>Handoff Contract:</strong> Strict format, source provenance, and BLOCKED rules passed between agents.</li>
      <li><strong>Loop &amp; Drift Prevention:</strong> Hard retry/step/spend caps halting infinite loops or task drift.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-05': `
<details class="room-primer">
  <summary>05 // Orientation &amp; Analogy — Compute, Hygiene &amp; Eval Telemetry</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 04: Appliances &amp; Locking the Back Door)</p>
    <p class="primer-analogy">
      Should you use a cheap countertop microwave or a commercial oven for every dish? Room 05 makes you a savvy head chef: prep private data locally on your own hardware (Ollama), and only pay for the celebrity consultant (frontier cloud API) on complex dishes. You also lock the back door (localhost isolation) and grade every model on a 5×5 scorecard.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Ollama &amp; Open WebUI:</strong> Tools to run open-weight LLMs privately on your own local hardware.</li>
      <li><strong>Local vs. Cloud Routing:</strong> Local for private/repetitive tasks; frontier cloud for complex, high-stakes reasoning.</li>
      <li><strong>OSINT Sandbox:</strong> An isolated, credential-free environment strictly for scraping messy public data.</li>
      <li><strong>Network Isolation:</strong> Binding local services to <code>localhost</code> or private LAN instead of exposing <code>0.0.0.0</code>.</li>
      <li><strong>5×5 Eval Harness:</strong> Testing models across 5 tasks × 5 runs, logging pass/fail, retries, and time/cost.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-06': `
<details class="room-primer">
  <summary>06 // Orientation &amp; Analogy — Production Ops &amp; CI/CD Evals</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 05: Franchising &amp; Automated Inspectors)</p>
    <p class="primer-analogy">
      Your restaurant is open for business. One day a manager tweets one "friendly" word in the menu instructions—and suddenly the kitchen breaks allergy rules! Room 06 installs X-ray cameras over every stove (span tracing), price tags on every onion (cost attribution), and a robot health inspector (CI/CD merge gate) that blocks any recipe change scoring below 95%.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Span Tracing (OpenTelemetry / Langfuse):</strong> Logging every LLM/tool call, latency (ms), and token count per run.</li>
      <li><strong>Cost-Per-Task Attribution:</strong> Tagging traces with <code>workflow_id</code>, <code>user_tier</code>, and <code>model_name</code> to isolate spend spikes.</li>
      <li><strong>Golden Cases:</strong> A version-controlled set of 20–50 realistic + adversarial test cases.</li>
      <li><strong>CI/CD Regression Gate:</strong> Automated GitHub Actions tests blocking merges whenever pass rate drops below threshold (≥ 95%).</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-07': `
<details class="room-primer">
  <summary>07 // Orientation &amp; Analogy — RAG &amp; Retrieval Evaluation</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (The Library Desk)</p>
    <p class="primer-analogy">
      A fluent waiter can still serve the wrong dish if the pantry handed them the wrong crate. Room 07 scores the pantry first: did retrieval return the gold chunk, how highly was it ranked, and did the answer cite that source? Poisoned tickets stay data, not orders.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Recall@K:</strong> Whether the gold chunk appears in the top K retrieved results.</li>
      <li><strong>MRR:</strong> Mean reciprocal rank of the first relevant chunk.</li>
      <li><strong>Groundedness:</strong> Whether claims cite retrieved source IDs instead of invented evidence.</li>
      <li><strong>Context poisoning:</strong> Instruction-like text inside retrieved documents that tries to steer the agent.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-08': `
<details class="room-primer">
  <summary>08 // Orientation &amp; Analogy — Tool-Use Sandboxing</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (The Blast Door)</p>
    <p class="primer-analogy">
      Handing a line cook the restaurant master key is not a tooling strategy. Room 08 puts generated commands behind a blast door: ephemeral isolation, a read-only floor, an allowlisted loading dock, and scoped keys that expire.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>MicroVM / container isolation:</strong> Run untrusted tool calls off the application host.</li>
      <li><strong>Egress allowlist:</strong> Permit only approved outbound destinations after DNS resolution.</li>
      <li><strong>Capability token:</strong> A short-lived credential scoped to one action class.</li>
      <li><strong>SSRF:</strong> Tricking a server into fetching internal or metadata URLs.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-09': `
<details class="room-primer">
  <summary>09 // Orientation &amp; Analogy — Failure Recovery</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (The Ticket Rail)</p>
    <p class="primer-analogy">
      If every cook retries a jammed ticket printer at once, the kitchen melts down and the same order fires twice. Room 09 stamps each write with an idempotency key, waits with jitter, opens a breaker, and parks poison tickets in a dead-letter tray.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Idempotency key:</strong> A stable identifier that makes a mutating retry safe.</li>
      <li><strong>Full jitter:</strong> Randomized backoff that prevents synchronized retry storms.</li>
      <li><strong>Circuit breaker:</strong> A switch that stops calling a failing upstream for a cool-down window.</li>
      <li><strong>Dead-letter queue:</strong> Storage for payloads that exhausted retries and need inspection.</li>
    </ul>
  </div>
</details>
`.trim()
};

window.AgentBox.renderRoomPrimer = function renderRoomPrimer(roomId) {
  return window.AgentBox.ROOM_PRIMERS[String(roomId || '')] || '';
};
