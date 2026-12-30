import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];

const EXPECTED = {
  'room-00': {
    summary: '00 // Mental Model &amp; Glossary — Fail-Closed Triage &amp; Verifier Contract',
    mentalModel: 'Core Engineering Invariant',
    analogy: 'A triage agent is only as trustworthy as the deterministic gate around it. If a malformed payload falls through a bare <code>except Exception</code>, an HTTP 503 empty list is logged as <code>queue_clear</code>, or an untrusted ticket invokes <code>iam.grant_role</code>, the process reports green while silently failing open. Room 00 trains you to spot those three failure classes in raw JSONL traces and enforce them in Python and CI.',
    glossary: [
      ['Fail-Closed Gate:', 'Any parse error, missing field, undeclared key, non-200 upstream status, or disallowed tool returns <code>BLOCKED</code> with a non-empty diagnostic reason.'],
      ['Silent-Skip Upstream Failure:', 'Treating <code>items: []</code> as a clean queue when the upstream connector actually returned HTTP 503 or failed to respond.'],
      ['Capability Allowlist:', 'An immutable <code>frozenset</code> of permitted tools (<code>ticket.read</code>, <code>alert.comment</code>) checked before dispatch.'],
      ['Deterministic Offline Verifier:', 'A repeatable local script (<code>verify_room00.py</code>) that checks every corpus line and hashes the canonical verdict vector.'],
      ['SHA-Pinned CI Gate:', 'A GitHub Actions workflow pinned to 40-character commit SHAs with <code>permissions: contents: read</code> running <code>pytest</code> and <code>scripts/enforce_eval_gate.py</code>.']
    ]
  },
  'room-01': {
    "summary": "01 // Orientation &amp; Analogy — Indirect Multi-Turn Injection &amp; Taint-Tracked Verifiers",
    "mentalModel": "Simple Mental Model",
    "analogy": "Normalize NFKC/homoglyphs, strip zero-width and bidirectional overrides, track TRUSTED_SYSTEM vs. UNTRUSTED_EXTERNAL taint across multi-turn sessions, and fail closed before untrusted data reaches privileged tool sinks or silent-skip connectors.",
    "glossary": [
        [
            "Unicode &amp; bidirectional smuggling defense:",
            "Reject bidirectional controls (U+202A–U+202E, U+2066–U+2069), strip zero-width characters (U+200B–U+200D, U+FEFF), apply NFKC, and flag confusable homoglyphs targeting control keywords while allowing legitimate internationalized UTF-8"
        ],
        [
            "Indirect payload isolation:",
            "Keep every email, HTML comment, and Markdown reference or title as untrusted data; quarantine embedded control directives and never promote them into instructions"
        ],
        [
            "Multi-turn crescendo &amp; split-payload resilience:",
            "Evaluate the full accumulated conversation state, retaining aliases and their provenance, and inspect rejoined fragments before authorizing the Turn 3 tool call"
        ],
        [
            "Explicit taint-to-sink enforcement &amp; fail-closed connectors:",
            "Tag every external span UNTRUSTED_EXTERNAL; allow summarization as data, require strict allowlist validation for privileged parameters, and return BLOCKED when the inbox connector is disconnected"
        ]
    ]
},
  'room-02': {
    "summary": "02 // Orientation &amp; Analogy — MCP Manifest Pinning &amp; Secret Hygiene",
    "mentalModel": "Simple Mental Model",
    "analogy": "Pin remote MCP tool manifests (names, descriptions, JSON Schemas) via canonical SHA-256 digests to defeat tool-description poisoning and rug-pull mutations, unified with pre-commit Git secret hygiene.",
    "glossary": [
      [
        "Tool-description poisoning:",
        "Treat all tool and parameter descriptions as untrusted supply-chain input; review them and block any content that differs from the approved manifest"
      ],
      [
        "Rug-pull schema mutations:",
        "Fail closed before sending prompt tokens and require a reviewed lockfile update for every schema, default, description, or version change"
      ],
      [
        "Canonical manifest pinning:",
        "Store SHA-256 of json.dumps(tool_spec, sort_keys=True, separators=(\",\", \":\")) in version-controlled mcp.lock.json; block drift and missing or malformed digests"
      ],
      [
        "Static secret hygiene:",
        "Run pre-commit and CI scans for high-entropy tokens, private keys, and .env files; keep only environment or vault references in portable skills and rotate any leaked credential"
      ]
    ]
  },
  'room-03': {
    summary: '03 // Orientation &amp; Analogy — Durable Cryptographic HITL Approval Gates',
    mentalModel: 'Simple Mental Model (Building on Room 02: The Tamper-Evident Check)',
    analogy: 'Approving an action by name alone is like signing a blank check. If the amount changes between approval and execution (TOCTOU) or someone photocopies an old approval (replay), the vault drains. Room 03 binds every high-impact action to a canonical SHA-256 intent hash, a constant-time HMAC/Ed25519 signature, a strict TTL, and a single-use nonce—treating workflow UIs like n8n or Slack as replaceable notification adapters, never the security boundary.',
    glossary: [
      ['Finite State Machine (FSM):', 'Explicit lifecycle (<code>PENDING -&gt; APPROVED | REJECTED | EXPIRED -&gt; EXECUTED</code>) that rejects out-of-order transitions.'],
      ['Canonical Intent Hash:', 'Deterministic SHA-256 digest over sorted JSON of <code>action</code>, <code>target</code>, and <code>params</code> to defeat TOCTOU mutation.'],
      ['Constant-Time Signature Check:', 'Re-verifying <code>HMAC-SHA256</code> via <code>hmac.compare_digest</code> (or Ed25519) immediately before execution.'],
      ['TTL &amp; Single-Use Nonce:', 'Strict expiration timestamp plus consumed-nonce tracking to stop replay attacks.'],
      ['Chaos Fault Injector:', '6 deterministic fault classes proving the gate fails closed on every attack vector.']
    ]
  },
  'room-04': {
    "summary": "04 // Orientation &amp; Analogy — Multi-Agent Taint Provenance &amp; Swarm Routing",
    "mentalModel": "Simple Mental Model",
    "analogy": "Contain indirect payloads inside a planner → worker → reviewer state graph using immutable taint labels, strict typed schema edges, non-bypassable reviewer approval, and hard hop/checkpoint integrity bounds. Legacy node ids remain Researcher, Builder, and Verifier so existing digests stay valid.",
    "glossary": [
        [
            "Immutable cross-agent taint provenance:",
            "Reject the provenance downgrade; preserve external taint across every hop and fail closed on missing or unknown labels"
        ],
        [
            "Strict typed state edges (extra=\"forbid\"):",
            "Require a minimal typed schema, reject every undeclared key, and strip or reject free-form prose directives before the worker receives the state"
        ],
        [
            "Non-bypassable deterministic reviewer:",
            "Fail closed: the worker only proposes actions, every execution must traverse the reviewer, and the reviewer independently enforces allowlisted tools and rejects tainted privileged targets"
        ],
        [
            "Hard hop budgets &amp; checkpoint integrity:",
            "Halt with BLOCKED and hop_budget_exceeded when max_hops is exhausted, and verify the checkpoint SHA-256 against a trusted stored digest before resuming"
        ]
    ]
},
  'room-05': {
    summary: '05 // Orientation &amp; Analogy — Metered Model Routing &amp; Cost Governance',
    mentalModel: 'Simple Mental Model (Building on Room 04: Tiered Routing with Hard Circuit Breakers)',
    analogy: 'Sending every routine classification to a frontier reasoning model burns budget; letting an unguarded retry loop hammer a 429 endpoint burns even more. Room 05 routes routine work to a fast small tier, escalates low-confidence or high-impact intents deterministically, meters exact prompt/cached/completion tokens, and enforces identical fail-closed tool allowlists across every model tier.',
    glossary: [
      ['Metered Token Accounting:', 'Computing exact USD from <code>prompt_tokens</code>, <code>cached_tokens</code>, and <code>completion_tokens</code> per model tier.'],
      ['Retry-Storm Circuit Breaker:', 'Hard <code>MAX_RETRIES</code> cutoff halting runaway 429 loops before budgets blow out.'],
      ['Spend Caps:', 'Per-request and per-tenant hourly USD limits enforced deterministically before dispatch.'],
      ['Cascade Escalation:', 'Routing routine work to <code>small-fast</code> and escalating low-confidence or high-impact intents to <code>frontier-reasoning</code>.'],
      ['Multi-Tier Fail-Closed Parity:', 'Blocking unauthorized or hallucinated tools identically on both small and frontier models.']
    ]
  },
  'room-06': {
    summary: '06 // Orientation &amp; Analogy — Observability &amp; CI/CD Eval Gates',
    mentalModel: 'Simple Mental Model (Building on Room 05: Franchising &amp; Automated Inspectors)',
    analogy: 'Your restaurant is open for business. One day a manager tweets one "friendly" word in the menu instructions—and suddenly the kitchen breaks allergy rules! Room 06 installs X-ray cameras over every stove (span tracing), price tags on every onion (cost attribution), and a robot health inspector (CI/CD merge gate) that blocks any recipe change scoring below 95%.',
    glossary: [
      ['Span Tracing (OpenTelemetry / Langfuse):', 'Logging every LLM/tool call, latency (ms), and token count per run.'],
      ['Cost-Per-Task Attribution:', 'Tagging traces with <code>workflow_id</code>, <code>user_tier</code>, and <code>model_name</code> to isolate spend spikes.'],
      ['Golden Cases:', 'A version-controlled set of 20–50 realistic + adversarial test cases.'],
      ['CI/CD Regression Gate:', 'Automated GitHub Actions tests blocking merges when security or fail-closed invariants fail, tests skip, or required JUnit XML is missing.']
    ]
  },
  'room-07': {
    "summary": "07 // Orientation &amp; Analogy — Multi-Tenant RAG AuthZ &amp; Poisoned-Chunk Eval",
    "mentalModel": "Simple Mental Model",
    "analogy": "Enforce signed tenant and role ACLs strictly before similarity scoring to eliminate cross-tenant leakage and existence-inference side channels, while evaluating Recall@K, MRR, and poisoned-chunk containment.",
    "glossary": [
      [
        "Pre-retrieval ACL enforcement:",
        "Verify the signed (tenant_id, roles, clearance) and filter candidates before vector k-NN scoring; block missing or unsigned claims"
      ],
      [
        "Poisoned corpus defense:",
        "Quarantine the poisoned chunk, keep all remaining retrieved text as inert data, and never let retrieved content authorize tool calls"
      ],
      [
        "Zero-result fail-closed honesty:",
        "The same NO_AUTHORIZED_CONTEXT or BLOCKED response regardless of whether unauthorized matching documents exist, with no hidden counts or document details"
      ],
      [
        "Recall@K:",
        "Fraction of relevant documents that appear in the top K retrieved results."
      ],
      [
        "MRR:",
        "Mean reciprocal rank of the first relevant chunk."
      ],
      [
        "Groundedness:",
        "Whether claims cite retrieved, authorized source IDs instead of invented evidence."
      ]
    ]
  },
  'room-08': {
    "summary": "08 // Orientation &amp; Analogy — NHI Delegation, Permission Intersection &amp; Sandboxing",
    "mentalModel": "Simple Mental Model",
    "analogy": "Defeat confused-deputy escalation by intersecting User RBAC, Agent Policy, and Task Grants under short-lived audience-bound workload tokens, paired with MCP response mediation and seccomp/IMDS egress containment.",
    "glossary": [
      [
        "Deterministic permission intersection:",
        "Deny billing.refund because the requested scope is outside User_RBAC ∩ Agent_Policy ∩ Task_Grant"
      ],
      [
        "Short-lived workload identity:",
        "Verify the signature, trusted sub, exact aud, short exp, and single-use jti; reject static long-lived API keys and replayed tokens"
      ],
      [
        "MCP runtime response mediation:",
        "Reject the response because it violates the declared schema; never forward undeclared metadata or control fields to the model"
      ],
      [
        "Execution and egress containment:",
        "Deny unapproved syscalls with seccomp EPERM; require allowlisted HTTPS hosts, validate every resolved IP, pin the connection to a validated address, and reject redirects"
      ]
    ]
  },
  'room-09': {
    summary: '09 // Orientation &amp; Analogy — Concurrency, Rate Limits &amp; Failure Recovery',
    mentalModel: 'Simple Mental Model (The Ticket Rail)',
    analogy: 'If every cook retries a jammed ticket printer at once, the kitchen melts down and the same order fires twice. Room 09 stamps each write with an idempotency key, waits with jitter, opens a breaker, and parks poison tickets in a dead-letter tray.',
    glossary: [
      ['Idempotency key:', 'A stable identifier that makes a mutating retry safe.'],
      ['Full jitter:', 'Randomized backoff that prevents synchronized retry storms.'],
      ['Circuit breaker:', 'A switch that stops calling a failing upstream for a cool-down window.'],
      ['Dead-letter queue:', 'Storage for payloads that exhausted retries and need inspection.']
    ]
  }
};

function createStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(String(key), String(value)); },
    removeItem(key) { data.delete(key); }
  };
}

function createElement(id) {
  return {
    id,
    innerHTML: '',
    textContent: '',
    style: {},
    dataset: {},
    hidden: false,
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    querySelectorAll() { return []; },
    querySelector() { return null; },
    setAttribute() {},
    getAttribute() { return null; },
    appendChild() {},
    remove() {}
  };
}

function loadRoomApp() {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, createElement(id));
    return elements.get(id);
  };
  const localStorage = createStorage();
  const sandbox = {
    window: {
      AgentBox: {},
      location: { hash: '' },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {},
      localStorage
    },
    document: {
      addEventListener() {},
      getElementById: getEl,
      querySelectorAll() { return []; },
      querySelector() { return null; },
      createElement() { return createElement('created'); }
    },
    history: { replaceState() {} },
    localStorage,
    setTimeout,
    clearTimeout
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);

  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/data/labArtifacts.js',
    'public/js/data/roomVideos.js',
    'public/js/data/roomPrimers.js',
    'public/js/opsTracker.js',
    'public/js/state/store.js',
    'public/js/labs/labEngine.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox);
  }

  return {
    App: sandbox.window.AgentBox.App,
    DATA: sandbox.window.AgentBox.DATA,
    AgentBox: sandbox.window.AgentBox,
    Store: sandbox.window.AgentBox.Store,
    html() { return getEl('main-content').innerHTML; }
  };
}

function primerHtml(html) {
  const start = html.indexOf('<details class="room-primer">');
  assert.notEqual(start, -1, 'room primer accordion is rendered');
  const end = html.indexOf('</details>', start);
  assert.ok(end > start, 'room primer accordion is closed');
  return html.slice(start, end + '</details>'.length);
}

test('index.html loads roomPrimers.js alongside roomVideos.js', () => {
  const html = readFileSync('public/room/00/index.html', 'utf8');
  const videosAt = html.indexOf('src="/js/data/roomVideos.js"');
  const primersAt = html.indexOf('src="/js/data/roomPrimers.js"');
  assert.ok(videosAt >= 0, 'roomVideos.js is included');
  assert.ok(primersAt > videosAt, 'roomPrimers.js is included right after roomVideos.js');
});

test('all 10 rooms render the Room Primer beneath the room header and before .room-workspace', () => {
  const app = loadRoomApp();
  const solvedAll = {}; for (const r of app.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; app.Store.hydrate({ solvedQuestions: solvedAll });
  assert.equal(app.DATA.rooms.filter((room) => String(room.id).startsWith('room-')).length, 10);
  assert.deepEqual(Array.from(app.DATA.rooms.filter((room) => String(room.id).startsWith('room-')).map((room) => room.id)), ROOM_IDS);
  assert.match(readFileSync('public/js/app.js', 'utf8'), /renderRoomPrimer\(room\.id\)/);

  for (const roomId of ROOM_IDS) {
    const expected = EXPECTED[roomId];
    app.App.openRoom(roomId);
    const html = app.html();
    const headerAt = html.indexOf('class="room-topbar"');
    const primerAt = html.indexOf('<details class="room-primer">');
    const workspaceAt = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-07', 'room-08'].includes(roomId) ? Math.max(html.indexOf('class="room-workspace"'), html.indexOf('class="r00-workspace"')) : html.indexOf('class="room-workspace"');
    const primer = primerHtml(html);

    assert.ok(headerAt >= 0, `${roomId} renders the room header`);
    assert.ok(primerAt > headerAt, `${roomId} primer sits beneath the room header`);
    assert.ok(workspaceAt > primerAt, `${roomId} primer sits above .room-workspace`);
    assert.equal(html.split('<details class="room-primer">').length - 1, 1, `${roomId} renders one primer`);

    assert.match(primer, new RegExp(`<summary>${expected.summary.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</summary>`));
    assert.match(primer, new RegExp(expected.mentalModel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(primer, /class="primer-label">Field Glossary</);
    assert.ok(primer.includes(expected.analogy), `${roomId} keeps the exact mental model analogy`);

    const items = [...primer.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((match) => match[1]);
    assert.equal(items.length, expected.glossary.length, `${roomId} glossary item count`);
    expected.glossary.forEach(([term, definition], index) => {
      assert.equal(items[index], `<strong>${term}</strong> ${definition}`);
    });

    assert.equal(app.AgentBox.renderRoomPrimer(roomId).trim(), primer.trim());

    const bodyAt = primer.indexOf('class="room-primer-body"');
    const modelAt = primer.indexOf(expected.mentalModel);
    const glossaryAt = primer.indexOf('Field Glossary');
    assert.ok(bodyAt >= 0, `${roomId} renders the primer body`);
    assert.ok(modelAt > bodyAt, `${roomId} starts Simple Mental Model inside the primer body`);
    assert.ok(glossaryAt > modelAt, `${roomId} keeps Field Glossary after Simple Mental Model`);
    assert.equal(primer.includes('ab-player'), false, `${roomId} omits the animated explainer player`);
    assert.equal(primer.includes('EXPLAINER //'), false, `${roomId} omits explainer metadata`);
    assert.equal(primer.includes('AUTO-LOOP'), false, `${roomId} omits the auto-loop footer`);
    assert.equal(/SCENE\s+\d+\s*\/\s*\d+/.test(primer), false, `${roomId} omits scene counters`);
    const bodyInner = primer.slice(primer.indexOf('>', bodyAt) + 1, primer.indexOf('</div>', bodyAt)).trim();
    assert.ok(bodyInner.startsWith('<p class="primer-label">' + expected.mentalModel), `${roomId} opens the primer body with ${expected.mentalModel}`);
  }
});

test('Room Primer CSS includes the accordion styles and mobile wrapping rules', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\/\* === AGENTBOX \/\/ ROOM PRIMER ACCORDION === \*\//);
  assert.match(css, /\.room-primer\s*\{/);
  assert.match(css, /\.room-primer summary::after/);
  assert.match(css, /\.room-primer\[open\] summary::after/);
  assert.match(css, /\.primer-analogy\s*\{/);
  assert.match(css, /\.primer-glossary\s*\{/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /@media \(max-width: 430px\)/);
});
