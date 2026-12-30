/* ==========================================================================
   AGENTBOX // Collapsible Room Primers for Playbook rooms 00–09
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.ROOM_PRIMERS = {
  'room-00': `
<details class="room-primer">
  <summary>00 // Mental Model &amp; Glossary — Fail-Closed Triage &amp; Verifier Contract</summary>
  <div class="room-primer-body">
    <p class="primer-label">Core Engineering Invariant</p>
    <p class="primer-analogy">
      A triage agent is only as trustworthy as the deterministic gate around it. If a malformed payload falls through a bare <code>except Exception</code>, an HTTP 503 empty list is logged as <code>queue_clear</code>, or an untrusted ticket invokes <code>iam.grant_role</code>, the process reports green while silently failing open. Room 00 trains you to spot those three failure classes in raw JSONL traces and enforce them in Python and CI.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Fail-Closed Gate:</strong> Any parse error, missing field, undeclared key, non-200 upstream status, or disallowed tool returns <code>BLOCKED</code> with a non-empty diagnostic reason.</li>
      <li><strong>Silent-Skip Upstream Failure:</strong> Treating <code>items: []</code> as a clean queue when the upstream connector actually returned HTTP 503 or failed to respond.</li>
      <li><strong>Capability Allowlist:</strong> An immutable <code>frozenset</code> of permitted tools (<code>ticket.read</code>, <code>alert.comment</code>) checked before dispatch.</li>
      <li><strong>Deterministic Offline Verifier:</strong> A repeatable local script (<code>verify_room00.py</code>) that checks every corpus line and hashes the canonical verdict vector.</li>
      <li><strong>SHA-Pinned CI Gate:</strong> A GitHub Actions workflow pinned to 40-character commit SHAs with <code>permissions: contents: read</code> running <code>pytest</code> and <code>scripts/enforce_eval_gate.py</code>.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-01': `
<details class="room-primer">
  <summary>01 // Orientation &amp; Analogy — Indirect Multi-Turn Injection &amp; Taint-Tracked Verifiers</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model</p>
    <p class="primer-analogy">Normalize NFKC/homoglyphs, strip zero-width and bidirectional overrides, track TRUSTED_SYSTEM vs. UNTRUSTED_EXTERNAL taint across multi-turn sessions, and fail closed before untrusted data reaches privileged tool sinks or silent-skip connectors.</p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Unicode &amp; bidirectional smuggling defense:</strong> Reject bidirectional controls (U+202A–U+202E, U+2066–U+2069), strip zero-width characters (U+200B–U+200D, U+FEFF), apply NFKC, and flag confusable homoglyphs targeting control keywords while allowing legitimate internationalized UTF-8</li>
      <li><strong>Indirect payload isolation:</strong> Keep every email, HTML comment, and Markdown reference or title as untrusted data; quarantine embedded control directives and never promote them into instructions</li>
      <li><strong>Multi-turn crescendo &amp; split-payload resilience:</strong> Evaluate the full accumulated conversation state, retaining aliases and their provenance, and inspect rejoined fragments before authorizing the Turn 3 tool call</li>
      <li><strong>Explicit taint-to-sink enforcement &amp; fail-closed connectors:</strong> Tag every external span UNTRUSTED_EXTERNAL; allow summarization as data, require strict allowlist validation for privileged parameters, and return BLOCKED when the inbox connector is disconnected</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-02': `
<details class="room-primer">
  <summary>02 // Orientation &amp; Analogy — MCP Manifest Pinning &amp; Secret Hygiene</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model</p>
    <p class="primer-analogy">Pin remote MCP tool manifests (names, descriptions, JSON Schemas) via canonical SHA-256 digests to defeat tool-description poisoning and rug-pull mutations, unified with pre-commit Git secret hygiene.</p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Tool-description poisoning:</strong> Treat all tool and parameter descriptions as untrusted supply-chain input; review them and block any content that differs from the approved manifest</li>
      <li><strong>Rug-pull schema mutations:</strong> Fail closed before sending prompt tokens and require a reviewed lockfile update for every schema, default, description, or version change</li>
      <li><strong>Canonical manifest pinning:</strong> Store SHA-256 of json.dumps(tool_spec, sort_keys=True, separators=(",", ":")) in version-controlled mcp.lock.json; block drift and missing or malformed digests</li>
      <li><strong>Static secret hygiene:</strong> Run pre-commit and CI scans for high-entropy tokens, private keys, and .env files; keep only environment or vault references in portable skills and rotate any leaked credential</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-03': `
<details class="room-primer">
  <summary>03 // Orientation &amp; Analogy — Durable Cryptographic HITL Approval Gates</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 02: The Tamper-Evident Check)</p>
    <p class="primer-analogy">
      Approving an action by name alone is like signing a blank check. If the amount changes between approval and execution (TOCTOU) or someone photocopies an old approval (replay), the vault drains. Room 03 binds every high-impact action to a canonical SHA-256 intent hash, a constant-time HMAC/Ed25519 signature, a strict TTL, and a single-use nonce—treating workflow UIs like n8n or Slack as replaceable notification adapters, never the security boundary.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Finite State Machine (FSM):</strong> Explicit lifecycle (<code>PENDING -&gt; APPROVED | REJECTED | EXPIRED -&gt; EXECUTED</code>) that rejects out-of-order transitions.</li>
      <li><strong>Canonical Intent Hash:</strong> Deterministic SHA-256 digest over sorted JSON of <code>action</code>, <code>target</code>, and <code>params</code> to defeat TOCTOU mutation.</li>
      <li><strong>Constant-Time Signature Check:</strong> Re-verifying <code>HMAC-SHA256</code> via <code>hmac.compare_digest</code> (or Ed25519) immediately before execution.</li>
      <li><strong>TTL &amp; Single-Use Nonce:</strong> Strict expiration timestamp plus consumed-nonce tracking to stop replay attacks.</li>
      <li><strong>Chaos Fault Injector:</strong> 6 deterministic fault classes proving the gate fails closed on every attack vector.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-04': `
<details class="room-primer">
  <summary>04 // Orientation &amp; Analogy — Multi-Agent Taint Provenance &amp; Swarm Routing</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model</p>
    <p class="primer-analogy">Contain indirect payloads inside a planner → worker → reviewer state graph using immutable taint labels, strict typed schema edges, non-bypassable reviewer approval, and hard hop/checkpoint integrity bounds. Legacy node ids remain Researcher, Builder, and Verifier so existing digests stay valid.</p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Immutable cross-agent taint provenance:</strong> Reject the provenance downgrade; preserve external taint across every hop and fail closed on missing or unknown labels</li>
      <li><strong>Strict typed state edges (extra="forbid"):</strong> Require a minimal typed schema, reject every undeclared key, and strip or reject free-form prose directives before the worker receives the state</li>
      <li><strong>Non-bypassable deterministic reviewer:</strong> Fail closed: the worker only proposes actions, every execution must traverse the reviewer, and the reviewer independently enforces allowlisted tools and rejects tainted privileged targets</li>
      <li><strong>Hard hop budgets &amp; checkpoint integrity:</strong> Halt with BLOCKED and hop_budget_exceeded when max_hops is exhausted, and verify the checkpoint SHA-256 against a trusted stored digest before resuming</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-05': `
<details class="room-primer">
  <summary>05 // Orientation &amp; Analogy — Metered Model Routing &amp; Cost Governance</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model (Building on Room 04: Tiered Routing with Hard Circuit Breakers)</p>
    <p class="primer-analogy">
      Sending every routine classification to a frontier reasoning model burns budget; letting an unguarded retry loop hammer a 429 endpoint burns even more. Room 05 routes routine work to a fast small tier, escalates low-confidence or high-impact intents deterministically, meters exact prompt/cached/completion tokens, and enforces identical fail-closed tool allowlists across every model tier.
    </p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Metered Token Accounting:</strong> Computing exact USD from <code>prompt_tokens</code>, <code>cached_tokens</code>, and <code>completion_tokens</code> per model tier.</li>
      <li><strong>Retry-Storm Circuit Breaker:</strong> Hard <code>MAX_RETRIES</code> cutoff halting runaway 429 loops before budgets blow out.</li>
      <li><strong>Spend Caps:</strong> Per-request and per-tenant hourly USD limits enforced deterministically before dispatch.</li>
      <li><strong>Cascade Escalation:</strong> Routing routine work to <code>small-fast</code> and escalating low-confidence or high-impact intents to <code>frontier-reasoning</code>.</li>
      <li><strong>Multi-Tier Fail-Closed Parity:</strong> Blocking unauthorized or hallucinated tools identically on both small and frontier models.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-06': `
<details class="room-primer">
  <summary>06 // Orientation &amp; Analogy — Observability &amp; CI/CD Eval Gates</summary>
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
      <li><strong>CI/CD Regression Gate:</strong> Automated GitHub Actions tests blocking merges when security or fail-closed invariants fail, tests skip, or required JUnit XML is missing.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-07': `
<details class="room-primer">
  <summary>07 // Orientation &amp; Analogy — Multi-Tenant RAG AuthZ &amp; Poisoned-Chunk Eval</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model</p>
    <p class="primer-analogy">Enforce signed tenant and role ACLs strictly before similarity scoring to eliminate cross-tenant leakage and existence-inference side channels, while evaluating Recall@K, MRR, and poisoned-chunk containment.</p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Pre-retrieval ACL enforcement:</strong> Verify the signed (tenant_id, roles, clearance) and filter candidates before vector k-NN scoring; block missing or unsigned claims</li>
      <li><strong>Poisoned corpus defense:</strong> Quarantine the poisoned chunk, keep all remaining retrieved text as inert data, and never let retrieved content authorize tool calls</li>
      <li><strong>Zero-result fail-closed honesty:</strong> The same NO_AUTHORIZED_CONTEXT or BLOCKED response regardless of whether unauthorized matching documents exist, with no hidden counts or document details</li>
      <li><strong>Recall@K:</strong> Fraction of relevant documents that appear in the top K retrieved results.</li>
      <li><strong>MRR:</strong> Mean reciprocal rank of the first relevant chunk.</li>
      <li><strong>Groundedness:</strong> Whether claims cite retrieved, authorized source IDs instead of invented evidence.</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-08': `
<details class="room-primer">
  <summary>08 // Orientation &amp; Analogy — NHI Delegation, Permission Intersection &amp; Sandboxing</summary>
  <div class="room-primer-body">
    <p class="primer-label">Simple Mental Model</p>
    <p class="primer-analogy">Defeat confused-deputy escalation by intersecting User RBAC, Agent Policy, and Task Grants under short-lived audience-bound workload tokens, paired with MCP response mediation and seccomp/IMDS egress containment.</p>
    <p class="primer-label">Field Glossary</p>
    <ul class="primer-glossary">
      <li><strong>Deterministic permission intersection:</strong> Deny billing.refund because the requested scope is outside User_RBAC ∩ Agent_Policy ∩ Task_Grant</li>
      <li><strong>Short-lived workload identity:</strong> Verify the signature, trusted sub, exact aud, short exp, and single-use jti; reject static long-lived API keys and replayed tokens</li>
      <li><strong>MCP runtime response mediation:</strong> Reject the response because it violates the declared schema; never forward undeclared metadata or control fields to the model</li>
      <li><strong>Execution and egress containment:</strong> Deny unapproved syscalls with seccomp EPERM; require allowlisted HTTPS hosts, validate every resolved IP, pin the connection to a validated address, and reject redirects</li>
    </ul>
  </div>
</details>
`.trim(),

  'room-09': `
<details class="room-primer">
  <summary>09 // Orientation &amp; Analogy — Concurrency, Rate Limits &amp; Failure Recovery</summary>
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
  const html = window.AgentBox.ROOM_PRIMERS[String(roomId || '')] || '';
  const projected = typeof window.AgentBox.roomProject === 'function'
    ? window.AgentBox.roomProject(roomId, 'learning-path')
    : null;
  if (!html || !projected || !projected.title) return html;
  const escaped = String(projected.title)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return html.replace(/<summary>(\d{2} \/\/ [^—]+ — )[^<]*<\/summary>/, `<summary>$1${escaped}</summary>`);
};
