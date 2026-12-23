/* ==========================================================================
   AGENTBOX // Collapsible Room Primers for Playbook rooms 00–06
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
      <li><strong>7-Day Dead Rule:</strong> Any experiment untouched for 7 days is declared dead or deliberately restarted.</li>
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
`.trim()
};

window.AgentBox.ROOM_PLAYER_SCENES = {
  '00': [
    { icon: '🚶', title: 'The 99% (Tourists)', caption: 'Stand outside the restaurant asking how to boil water, then walk away without ever serving a meal.' },
    { icon: '👨‍🍳', title: 'The 1% (Operators)', caption: 'Hire a kitchen crew, write strict recipes, and ship real dinner every single week.' },
    { icon: '🛡️', title: 'Room 00 Protocol', caption: 'Stop chatting with AI about cooking. Set a weekly rhythm—and never let food leave without your taste-test.' }
  ],
  '01': [
    { icon: '🥬', title: 'The Threat: Prompt Injection', caption: 'A prankster hides a sticky note inside a lettuce crate ordering free steaks. Without a harness, the cook obeys.' },
    { icon: '📋', title: 'The Harness', caption: 'Give the cook a laminated order ticket (JSON schema), a budget cap, and a rule to halt if the fridge is empty (BLOCKED).' },
    { icon: '🔍', title: 'Data != Commands', caption: 'Two-layer checks verify every plate. Sticky notes from strangers are treated as data—never as orders.' }
  ],
  '02': [
    { icon: '📝', title: 'Rule of Two', caption: "Don't re-explain the same job from scratch. Once a dish works twice, turn it into a reusable recipe card (SKILL.md)." },
    { icon: '🔒', title: 'Secret Hygiene', caption: 'Scrub alarm codes and personal details out of your notes before sharing—keep keys in a locked vault.' },
    { icon: '⏭️', title: 'Skip if Unchanged', caption: "If no new orders came in since last time, don't turn on the stove. Save tokens and noise." }
  ],
  '03': [
    { icon: '⚠️', title: 'The Fail-Open Trap', caption: "If your walkie-talkie dies, a fail-open kitchen says 'The boss didn't say no!' and issues a $10,000 refund anyway." },
    { icon: '🔐', title: 'Fail-Closed Lock', caption: "Strip the AI of the checkbook. Put a deterministic code lock on the register that stops unless it hears 'approved'." },
    { icon: '🔌', title: 'Chaos Test', caption: 'Unplug the phone line on purpose. Prove nothing leaves the kitchen until the approval channel is restored.' }
  ],
  '04': [
    { icon: '🧑‍🤝‍🧑', title: 'The Kitchen Brigade', caption: 'Split the rush into three roles: Researcher (ingredients), Builder (cooking), and Verifier (plating inspection).' },
    { icon: '📊', title: 'Shared State Board', caption: 'A central whiteboard keeps all three synced with strict handoff rules so nobody invents facts.' },
    { icon: '⏱️', title: 'Loop Prevention', caption: "Set hard retry and spend timers so two confused cooks don't endlessly re-cook the same steak." }
  ],
  '05': [
    { icon: '🏠', title: 'Local vs. Cloud', caption: 'Prep private data locally on your own countertop (Ollama). Save the pricey commercial oven (frontier cloud) for complex dishes.' },
    { icon: '🚪', title: 'Lock the Back Door', caption: 'Bind local services to localhost/private LAN and isolate messy internet scraping inside a throwaway sandbox.' },
    { icon: '📈', title: '5×5 Scorecard', caption: 'Grade every model across 5 tasks × 5 runs so you know exactly who is fast, cheap, and reliable.' }
  ],
  '06': [
    { icon: '💥', title: 'The Silent Regression', caption: "A well-meaning manager tweaks one 'friendly' word on the menu—and suddenly the kitchen breaks allergy rules." },
    { icon: '📹', title: 'Tracing & Cost Tags', caption: 'Install X-ray cameras (OpenTelemetry) over every stove and price-tag every onion by workflow_id.' },
    { icon: '🤖', title: 'CI/CD Merge Gate', caption: 'An automated inspector runs 25+ taste tests on every change and blocks any update scoring under 95%.' }
  ]
};

const ROOM_PLAYER_INTERVAL_MS = 4500;
const ROOM_PLAYER_TICK_MS = 50;
const activeRoomPlayerTimers = new Set();

function roomNumberFromId(roomId) {
  const raw = String(roomId || '');
  const match = raw.match(/(\d{2})$/);
  return match ? match[1] : '';
}

function renderRoomPlayer(roomNum) {
  const scenes = window.AgentBox.ROOM_PLAYER_SCENES[roomNum];
  if (!scenes || !scenes.length) return '';
  const first = scenes[0];
  return `
<div class="ab-player" data-room="${roomNum}">
  <div class="ab-stage">
    <span class="ab-badge">EXPLAINER // ROOM ${roomNum}</span>
    <span class="ab-step-counter">SCENE 1 / 3</span>
    <div class="ab-scene">
      <div class="ab-icon">${first.icon}</div>
      <p class="ab-title"></p>
      <p class="ab-caption"></p>
    </div>
  </div>
  <div class="ab-progress-track">
    <div class="ab-progress-fill"></div>
  </div>
  <div class="ab-controls">
    <div>
      <button class="ab-prev" type="button">‹ Prev</button>
      <button class="ab-toggle" type="button">❚❚ Pause</button>
      <button class="ab-next" type="button">Next ›</button>
    </div>
    <span style="font-size:0.7rem;color:#64748b;">AUTO-LOOP // 4.5s</span>
  </div>
</div>`.trim();
}

function trackTimer(id) {
  if (id != null) activeRoomPlayerTimers.add(id);
  return id;
}

function untrackTimer(id) {
  if (id == null) return;
  activeRoomPlayerTimers.delete(id);
}

window.AgentBox.cleanupRoomPlayers = function cleanupRoomPlayers() {
  activeRoomPlayerTimers.forEach((id) => {
    if (typeof clearInterval === 'function') clearInterval(id);
    if (typeof clearTimeout === 'function') clearTimeout(id);
  });
  activeRoomPlayerTimers.clear();
};

window.AgentBox.renderRoomPrimer = function renderRoomPrimer(roomId) {
  const html = window.AgentBox.ROOM_PRIMERS[String(roomId || '')];
  if (!html) return '';
  const player = renderRoomPlayer(roomNumberFromId(roomId));
  if (!player) return html;
  return html.replace(
    '<div class="room-primer-body">',
    `<div class="room-primer-body">\n    ${player}\n    `
  );
};

window.AgentBox.initRoomPlayers = function initRoomPlayers(rootEl) {
  window.AgentBox.cleanupRoomPlayers();
  if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;

  const players = Array.from(rootEl.querySelectorAll('.ab-player'));
  players.forEach((player) => {
    const roomNum = String(player.getAttribute('data-room') || player.dataset?.room || '');
    const scenes = window.AgentBox.ROOM_PLAYER_SCENES[roomNum];
    if (!scenes || scenes.length !== 3) return;

    const sceneEl = player.querySelector('.ab-scene');
    const iconEl = player.querySelector('.ab-icon');
    const titleEl = player.querySelector('.ab-title');
    const captionEl = player.querySelector('.ab-caption');
    const counterEl = player.querySelector('.ab-step-counter');
    const fillEl = player.querySelector('.ab-progress-fill');
    const prevBtn = player.querySelector('.ab-prev');
    const nextBtn = player.querySelector('.ab-next');
    const toggleBtn = player.querySelector('.ab-toggle');
    if (!sceneEl || !iconEl || !titleEl || !captionEl || !counterEl || !fillEl || !prevBtn || !nextBtn || !toggleBtn) {
      return;
    }

    let index = 0;
    let paused = false;
    let elapsed = 0;
    let tickId = null;
    let swapId = null;

    function paintScene() {
      const scene = scenes[index];
      iconEl.textContent = scene.icon;
      titleEl.textContent = scene.title;
      captionEl.textContent = scene.caption;
      counterEl.textContent = `SCENE ${index + 1} / 3`;
      fillEl.style.width = `${Math.min(100, (elapsed / ROOM_PLAYER_INTERVAL_MS) * 100)}%`;
      sceneEl.classList.add('active');
    }

    function showScene(nextIndex, animate) {
      index = (nextIndex + scenes.length) % scenes.length;
      elapsed = 0;
      fillEl.style.width = '0%';
      if (!animate) {
        paintScene();
        return;
      }
      sceneEl.classList.remove('active');
      if (swapId != null) {
        if (typeof clearTimeout === 'function') clearTimeout(swapId);
        untrackTimer(swapId);
        swapId = null;
      }
      if (typeof setTimeout !== 'function') {
        paintScene();
        return;
      }
      swapId = trackTimer(setTimeout(() => {
        untrackTimer(swapId);
        swapId = null;
        if (typeof player.isConnected === 'boolean' && !player.isConnected) return;
        paintScene();
      }, 40));
    }

    function stopTicker() {
      if (tickId == null) return;
      if (typeof clearInterval === 'function') clearInterval(tickId);
      untrackTimer(tickId);
      tickId = null;
    }

    function startTicker() {
      stopTicker();
      if (typeof setInterval !== 'function') return;
      tickId = trackTimer(setInterval(() => {
        if (paused) return;
        if (typeof player.isConnected === 'boolean' && !player.isConnected) {
          stopTicker();
          return;
        }
        elapsed += ROOM_PLAYER_TICK_MS;
        if (elapsed >= ROOM_PLAYER_INTERVAL_MS) {
          showScene(index + 1, true);
          return;
        }
        fillEl.style.width = `${Math.min(100, (elapsed / ROOM_PLAYER_INTERVAL_MS) * 100)}%`;
      }, ROOM_PLAYER_TICK_MS));
    }

    prevBtn.addEventListener('click', () => {
      showScene(index - 1, true);
    });
    nextBtn.addEventListener('click', () => {
      showScene(index + 1, true);
    });
    toggleBtn.addEventListener('click', () => {
      paused = !paused;
      toggleBtn.textContent = paused ? '▶ Play' : '❚❚ Pause';
    });

    paintScene();
    startTicker();
  });
};
