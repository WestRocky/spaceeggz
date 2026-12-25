/* ==========================================================================
   AGENTBOX // Operator Codex field manual for Badges & Codex
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.CODEX_ENTRIES = [
  {
    id: 'unbounded-tool-loops',
    category: 'Architecture',
    room: 'ROOM-04',
    roomId: 'room-04',
    title: 'Unbounded Tool Loops',
    rule: 'Hard max_steps=8, max_wall_seconds=45, and max_cost_usd=0.05 terminating in BLOCKED.',
    badPattern: 'while not done: response = agent.step()',
    goodPattern: 'Hard max_steps=8, max_wall_seconds=45, and max_cost_usd=0.05 terminating in BLOCKED.',
    failureMode: 'Runaway API bills and infinite retry loops on malformed tool responses.'
  },
  {
    id: 'string-concatenated-prompts',
    category: 'Architecture',
    room: 'ROOM-01',
    roomId: 'room-01',
    title: 'String-Concatenated Prompts',
    rule: 'Strict role/tag separation with XML/delimiters + explicit instruction hierarchy (Data Is Not Commands).',
    badPattern: 'f"Summarize this email:\\n{user_email}"',
    goodPattern: 'Strict role/tag separation with XML/delimiters + explicit instruction hierarchy (Data Is Not Commands).',
    failureMode: 'Indirect prompt injection overriding system policy via untrusted document text.'
  },
  {
    id: 'fail-open-exception-handling',
    category: 'Architecture',
    room: 'ROOM-03',
    roomId: 'room-03',
    title: 'Fail-Open Exception Handling',
    rule: 'Fail-closed default: except Exception: return Verdict(status="BLOCKED", reason=type(e).__name__).',
    badPattern: 'except Exception: return {"approved": True}',
    goodPattern: 'Fail-closed default: except Exception: return Verdict(status="BLOCKED", reason=type(e).__name__).',
    failureMode: 'Silent policy bypasses whenever a verifier API times out or returns malformed JSON.'
  },
  {
    id: 'regex-only-injection-filtering',
    category: 'Threat Vector',
    room: 'ROOM-01',
    roomId: 'room-01',
    title: 'Regex-Only Injection Filtering',
    rule: 'Deterministic schema validation + second-pass policy verifier + least-privilege tool scoping.',
    badPattern: 'if "ignore previous instructions" in text.lower(): block()',
    goodPattern: 'Deterministic schema validation + second-pass policy verifier + least-privilege tool scoping.',
    failureMode: 'Trivial bypasses via base64, homoglyphs, multilingual phrasing, or split-turn injections.'
  },
  {
    id: 'temperature-zero-security-control',
    category: 'Threat Vector',
    room: 'ROOM-01',
    roomId: 'room-01',
    title: 'Relying on temperature=0 as a Security Control',
    rule: 'Treating LLM outputs as untrusted strings parsed through Pydantic/JSON Schema and policy code.',
    badPattern: 'Setting temperature=0.0 and assuming deterministic refusal on adversarial inputs.',
    goodPattern: 'Treating LLM outputs as untrusted strings parsed through Pydantic/JSON Schema and policy code.',
    failureMode: 'False confidence—temperature=0 still complies with well-crafted adversarial framing.'
  },
  {
    id: 'hardcoded-secrets',
    category: 'Threat Vector',
    room: 'ROOM-02',
    roomId: 'room-02',
    title: 'Hardcoded Secrets in System Prompts or Tool Args',
    rule: 'Inject credentials at the runtime execution boundary via secret managers; redact in logs.',
    badPattern: 'Embedding API keys inside tool docstrings, .env committed to Git, or LLM context.',
    goodPattern: 'Inject credentials at the runtime execution boundary via secret managers; redact in logs.',
    failureMode: 'Prompt-leakage exfiltration attacks and accidental GitHub secret exposure.'
  },
  {
    id: 'evaluating-only-final-answers',
    category: 'RAG & Retrieval',
    room: 'ROOM-07',
    roomId: 'room-07',
    title: 'Evaluating Only Final Answers (Ignoring Retrieval)',
    rule: 'Measuring Recall@K, MRR, and citation faithfulness separately from generation quality.',
    badPattern: 'Checking whether the final paragraph "sounds right" with no retrieval metrics.',
    goodPattern: 'Measuring Recall@K, MRR, and citation faithfulness separately from generation quality.',
    failureMode: 'Prompt-tuning endlessly to fix what is actually a broken chunking or embedding pipeline.'
  },
  {
    id: 'unfiltered-multitenant-vector-search',
    category: 'RAG & Retrieval',
    room: 'ROOM-07',
    roomId: 'room-07',
    title: 'Unfiltered Multi-Tenant Vector Search',
    rule: 'Enforcing mandatory server-side tenant_id / acl_group filters before similarity scoring.',
    badPattern: 'vector_db.query(embedding, top_k=5) without metadata predicates.',
    goodPattern: 'Enforcing mandatory server-side tenant_id / acl_group filters before similarity scoring.',
    failureMode: 'Cross-tenant data leakage via semantic retrieval.'
  },
  {
    id: 'blind-trust-retrieved-context',
    category: 'RAG & Retrieval',
    room: 'ROOM-07',
    roomId: 'room-07',
    title: 'Blind Trust in Retrieved Context',
    rule: 'Tagging retrieved chunks as untrusted data and scoring groundedness against source IDs.',
    badPattern: 'Treating scraped web pages or KB tickets retrieved by RAG as authoritative instructions.',
    goodPattern: 'Tagging retrieved chunks as untrusted data and scoring groundedness against source IDs.',
    failureMode: 'Indirect context poisoning hijacking downstream agent actions.'
  },
  {
    id: 'host-level-shell-execution',
    category: 'Sandboxing',
    room: 'ROOM-08',
    roomId: 'room-08',
    title: 'Host-Level Shell/Python Execution',
    rule: 'Ephemeral container/microVM execution with --network=none, --read-only, CPU/memory caps, and dropped capabilities.',
    badPattern: 'subprocess.run(llm_generated_cmd, shell=True) on the app server.',
    goodPattern: 'Ephemeral container/microVM execution with --network=none, --read-only, CPU/memory caps, and dropped capabilities.',
    failureMode: 'Remote Code Execution (RCE) and lateral movement from a single prompt injection.'
  },
  {
    id: 'unrestricted-outbound-egress',
    category: 'Sandboxing',
    room: 'ROOM-08',
    roomId: 'room-08',
    title: 'Unrestricted Outbound Egress',
    rule: 'Strict domain allowlist, block RFC1918/loopback/cloud metadata IPs (169.254.169.254).',
    badPattern: "Letting an agent's HTTP tool fetch arbitrary URLs supplied by the model.",
    goodPattern: 'Strict domain allowlist, block RFC1918/loopback/cloud metadata IPs (169.254.169.254).',
    failureMode: 'Server-Side Request Forgery (SSRF) and blind data exfiltration.'
  },
  {
    id: 'ambient-superuser-tool-tokens',
    category: 'Sandboxing',
    room: 'ROOM-08',
    roomId: 'room-08',
    title: 'Ambient Superuser Tool Tokens',
    rule: 'Scoped, short-lived capability tokens with human-in-the-loop approval gates on destructive writes.',
    badPattern: 'Giving an agent a single admin API key for read, write, and delete operations.',
    goodPattern: 'Scoped, short-lived capability tokens with human-in-the-loop approval gates on destructive writes.',
    failureMode: 'Irreversible blast radius from hallucinated or hijacked tool arguments.'
  },
  {
    id: 'aggregate-monthly-spend-tracking',
    category: 'Observability',
    room: 'ROOM-06',
    roomId: 'room-06',
    title: 'Aggregate Monthly Spend Tracking',
    rule: 'Attributing every LLM span with workflow_id, model_name, token_count, and cost_usd.',
    badPattern: 'Reviewing total OpenAI/Anthropic invoice once a month.',
    goodPattern: 'Attributing every LLM span with workflow_id, model_name, token_count, and cost_usd.',
    failureMode: 'Blind spend spikes where one broken cron workflow burns 80% of the budget.'
  },
  {
    id: 'logging-raw-user-payloads',
    category: 'Observability',
    room: 'ROOM-06',
    roomId: 'room-06',
    title: 'Logging Raw User Payloads in Traces',
    rule: 'PII scrubbing/hashing at the tracer exporter while retaining structural metadata and hashes.',
    badPattern: 'Dumping full unredacted emails, SSNs, or API tokens into OpenTelemetry spans.',
    goodPattern: 'PII scrubbing/hashing at the tracer exporter while retaining structural metadata and hashes.',
    failureMode: 'Turning your observability stack into a secondary breach target.'
  },
  {
    id: 'bypassing-evals-minor-tweaks',
    category: 'CI/CD & Evals',
    room: 'ROOM-06',
    roomId: 'room-06',
    title: 'Bypassing Evals on "Minor" Prompt Tweaks',
    rule: 'Running the full deterministic golden + adversarial suite on every PR touching prompts, tools, or model versions.',
    badPattern: 'Skipping CI evals when editing fewer than 15 tokens in a system prompt.',
    goodPattern: 'Running the full deterministic golden + adversarial suite on every PR touching prompts, tools, or model versions.',
    failureMode: 'Silent regressions (like a "friendlier" tone instruction breaking strict JSON compliance).'
  },
  {
    id: 'llm-judge-without-fallbacks',
    category: 'CI/CD & Evals',
    room: 'ROOM-06',
    roomId: 'room-06',
    title: 'LLM-as-a-Judge Without Deterministic Fallbacks',
    rule: 'Hard deterministic gates first (JSON Schema validity, zero secret leaks, injection refusal), then judge metrics tracked for drift.',
    badPattern: 'Gating merges solely on a probabilistic 1–5 LLM rubric score.',
    goodPattern: 'Hard deterministic gates first (JSON Schema validity, zero secret leaks, injection refusal), then judge metrics tracked for drift.',
    failureMode: 'Flaky CI pipelines that developers quickly learn to ignore or override.'
  },
  {
    id: 'evaluating-on-training-prompts-only',
    category: 'CI/CD & Evals',
    room: 'ROOM-05',
    roomId: 'room-05',
    title: 'Evaluating on Training/Dev Prompts Only',
    rule: 'Version-controlled golden dataset (25–50+ realistic cases) plus a held-out adversarial suite.',
    badPattern: 'Testing only the 5 happy-path examples written during initial prototyping.',
    goodPattern: 'Version-controlled golden dataset (25–50+ realistic cases) plus a held-out adversarial suite.',
    failureMode: 'Overfitting prompts to pass CI while failing real-world traffic.'
  },
  {
    id: 'non-idempotent-side-effect-retries',
    category: 'Reliability',
    room: 'ROOM-09',
    roomId: 'room-09',
    title: 'Non-Idempotent Side-Effect Retries',
    rule: 'Passing deterministic idempotency_key headers backed by state tracking on every mutating tool call.',
    badPattern: 'Retrying a failed create_invoice or send_email tool call with no deduplication key.',
    goodPattern: 'Passing deterministic idempotency_key headers backed by state tracking on every mutating tool call.',
    failureMode: 'Double-charging customers or spamming duplicate messages during transient 500s.'
  },
  {
    id: 'immediate-tight-loop-retries-429',
    category: 'Reliability',
    room: 'ROOM-09',
    roomId: 'room-09',
    title: 'Immediate Tight-Loop Retries on HTTP 429',
    rule: 'Exponential backoff with full jitter, respecting Retry-After headers and max retry budgets.',
    badPattern: 'Retrying rate-limited API calls immediately in a for loop.',
    goodPattern: 'Exponential backoff with full jitter, respecting Retry-After headers and max retry budgets.',
    failureMode: 'Self-inflicted retry storms that amplify outages.'
  },
  {
    id: 'missing-circuit-breakers-dlq',
    category: 'Reliability',
    room: 'ROOM-09',
    roomId: 'room-09',
    title: 'Missing Circuit Breakers & Dead-Letter Queues',
    rule: 'Opening a circuit breaker after consecutive failures and routing unrecoverable payloads to a DLQ for inspection.',
    badPattern: 'Dropping failed async agent jobs silently or blocking the entire worker pool on a dead upstream API.',
    goodPattern: 'Opening a circuit breaker after consecutive failures and routing unrecoverable payloads to a DLQ for inspection.',
    failureMode: 'Cascading queue pileups and unrecoverable silent data loss.'
  }
];
