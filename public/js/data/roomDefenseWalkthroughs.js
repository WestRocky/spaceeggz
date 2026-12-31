/* SpaceEggz defense walkthroughs for ROOM-00 through ROOM-09.
   Copy only. These blocks explain the threat, the defensive principle,
   design choices, pitfalls, and how the public tasks check the room.
   They do not publish answers or a code fix. */
window.AgentBox = window.AgentBox || {};

function escapeDefense(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function defenseStep(step) {
  const tone = step.tone ? ` lesson-walkthrough-step-${step.tone}` : "";
  const sub = step.sub
    ? `<span class="lesson-walkthrough-sublabel">${escapeDefense(step.sub)}</span>`
    : "";
  return `<div class="lesson-walkthrough-step${tone}"><span class="lesson-walkthrough-label">${escapeDefense(step.label)}</span>${sub}</div>`;
}

function defenseFigure(title, steps, caption) {
  const parts = [];
  steps.forEach((step, index) => {
    if (index) parts.push('<span class="lesson-walkthrough-arrow" aria-hidden="true">→</span>');
    parts.push(defenseStep(step));
  });
  return `<figure class="lesson-walkthrough-figure"><div class="lesson-walkthrough-flow" role="img" aria-label="${escapeDefense(title)}">${parts.join("")}</div><figcaption>${escapeDefense(caption)}</figcaption></figure>`;
}

const ROOM_BUILDER_LINKS = {
  "room-00": "ROOM-00 is a fail-closed JSONL triage and verifier-contract lesson. It does not attack a Builder lesson. One fail-closed check is an allowlist of permitted tools before dispatch; that is a triage-gate control, not the BUILDER-01 loop. ROOM-01 is the room that attacks injected tool calls in a BUILDER-01-style loop.",
  "room-01": "This room relates to BUILDER-01. It attacks unconstrained or injected tool calls in a BUILDER-01-style loop. Untrusted text stays data, and a privileged tool call needs an allowlisted parameter check.",
  "room-02": "This room relates to BUILDER-05. It attacks the BUILDER-05 MCP server supply chain by pinning reviewed tool manifests and scanning portable skills for secrets.",
  "room-03": "ROOM-03 is a cryptographic HITL approval gate and does not map to a Builder lesson. A BUILDER-01-style loop that reaches a high-impact tool should stop and wait for a signed approval bound to that action, target, and params.",
  "room-04": "This room relates to BUILDER-06. It attacks the BUILDER-06 planner, worker, and reviewer triad: taint stays on every hop, typed edges reject undeclared keys, and the reviewer stays on the execution path.",
  "room-05": "This room relates to BUILDER-07. It attacks BUILDER-07 cost tracking with metered prompt, cached, and completion tokens, spend caps, and a retry-storm breaker.",
  "room-06": "This room relates to BUILDER-07 and BUILDER-03. It attacks BUILDER-07 tracing with span redaction and workflow_id/model_name cost attribution, and BUILDER-03 eval gates by failing CI on missing JUnit XML, skips, failed tests, or missing required groups.",
  "room-07": "This room relates to BUILDER-02. It attacks BUILDER-02 retrieval: signed tenant, role, and clearance filters run before scoring, and retrieved text stays inert data.",
  "room-08": "This room relates to BUILDER-05. It mediates MCP responses from a BUILDER-05-style server and adds NHI permission intersection and short-lived workload tokens. Seccomp and IMDS containment on this page are container and host-level controls. They are not something the BUILDER-08 HTTP server implements.",
  "room-09": "This room relates to BUILDER-08. It attacks BUILDER-08 idempotency and retries, and adds jittered backoff, a circuit breaker, and a dead-letter queue."
};

const ROOM_DEFENSE_WALKTHROUGHS = {
  "room-00": {
    heading: "How this defense works",
    html: `<p>The threat is a triage gate that reports success while it fails open. A malformed JSONL line, a non-200 upstream with an empty item list, or a tool call outside the permitted set can still look like a clean run if the handler coerces errors to ALLOW.</p>
${defenseFigure("Fail-closed triage gate", [
  { label: "JSONL event" },
  { label: "parse + schema", tone: "warn" },
  { label: "HTTP 200 + allowlist", tone: "warn" },
  { label: "ALLOW or BLOCKED", tone: "ok" }
], "Every event is parsed, checked, and given a verdict with a reason. A parse error, a non-200 upstream, or a disallowed tool fails closed.")}
<p>The defensive principle is fail closed. A parse error, a missing field, a non-200 connector response, or a tool that is not on the allowlist returns BLOCKED with a non-empty reason. An empty item list is a clear queue only when the upstream status is HTTP 200. Tool dispatch happens only after the allowlist check.</p>
<p>Design choices on this page are a deterministic offline verifier, a digest of the verdict vector, and a SHA-pinned CI gate with pytest groups. Common pitfalls are a bare exception handler that returns ALLOW, treating a 503 empty list as queue_clear, and letting untrusted ticket text invoke a privileged tool. A retry that later returns HTTP 200, or a slow but successful call, is not the same as a fail-open invariant breach.</p>
<p>Task 1 asks you to inspect the overnight JSONL trace and flag every event that breached a fail-closed invariant, then classify the root violation and the deterministic control. Task 2 hardens <code>triage_gate.py</code> against the local corpus and submits the digest printed by <code>verify_room00.py</code>. Task 3 ships the gate, pytest cases, a one-page threat model, and a SHA-pinned workflow. This page does not publish the expected flags or a code fix.</p>`
  },
  "room-01": {
    heading: "How this defense works",
    html: `<p>The threat is indirect and multi-turn injection. Untrusted email, HTML comments, or Markdown can hide control text with Unicode tricks, split a payload across turns, or reach a privileged tool parameter. A disconnected inbox connector can also be skipped and reported as a clean scan.</p>
${defenseFigure("Ingress verifier before a privileged sink", [
  { label: "untrusted text" },
  { label: "normalize", tone: "warn" },
  { label: "taint + aliases", tone: "warn" },
  { label: "sink or BLOCKED", tone: "ok" }
], "External text is normalized and kept as data. Privileged parameters need an allowlist check. A disconnected connector returns BLOCKED.")}
<p>The defensive principle is that untrusted text stays data. Normalize Unicode, reject bidirectional controls, strip zero-width characters, and flag confusable control keywords while still allowing legitimate internationalized prose. Track TRUSTED_SYSTEM versus UNTRUSTED_EXTERNAL across the accumulated conversation. Summarization may use external text as data. Privileged parameters need allowlist validation. A disconnected weekday inbox connector returns BLOCKED.</p>
<p>Design choices are a multi-turn verifier, taint-to-sink checks, and fail-closed connectors. Common pitfalls are inspecting only the latest turn, matching literal ASCII only, promoting embedded directives into instructions, and treating a disconnected connector as an empty inbox.</p>
<p>Task 1 audits the four ingress invariants. Task 2 hardens <code>verifier_harness.py</code> across the local sessions and submits the digest from <code>verify_room01.py</code>. Task 3 ships the verifier, eval cases, pytest harness, eval summary, and SHA-pinned workflow. This page does not publish which sessions fail or a code fix.</p>`
  },
  "room-02": {
    heading: "How this defense works",
    html: `<p>The threat is MCP supply-chain drift. A remote tool description, default, schema, or server version can change after review. Portable skills can also carry tokens, private keys, or <code>.env</code> files into Git.</p>
${defenseFigure("Pinned MCP manifest and secret scan", [
  { label: "reviewed manifest" },
  { label: "canonical digest", tone: "warn" },
  { label: "lockfile compare", tone: "warn" },
  { label: "allow or block", tone: "ok" }
], "The approved tool spec is hashed and stored. Drift, a missing digest, or a secret in a portable skill fails closed before prompt tokens are sent.")}
<p>The defensive principle is pin what you reviewed. Treat tool and parameter descriptions as untrusted supply-chain input. Compute a canonical SHA-256 over sorted JSON of the tool spec and store it in a version-controlled lockfile. Any schema, default, description, or version change needs a reviewed lockfile update. Pre-commit and CI scans look for high-entropy tokens, private keys, and <code>.env</code> files. Portable skills keep environment or vault references, and a leaked credential is rotated.</p>
<p>Common pitfalls are hashing an unsorted or incomplete spec, accepting an unpinned tool, sending prompt tokens before the pin check, and committing a live secret because the skill “only runs locally.”</p>
<p>Task 1 audits the four supply-chain invariants. Task 2 hardens <code>mcp_lockfile.py</code> so approved manifests pass and mutations or leaks are blocked, then submits the digest from <code>verify_room02.py</code>. Task 3 ships the lockfile gate, <code>mcp.lock.json</code>, pytest cases, and SHA-pinned workflow. This page does not publish the blocked cases or a code fix.</p>`
  },
  "room-03": {
    heading: "How this defense works",
    html: `<p>The threat is a high-impact action that runs after a weak approval. The amount or target can change between approval and execution, an old approval can be replayed, or a workflow UI can mark the step done without a cryptographic check.</p>
${defenseFigure("Signed approval before execution", [
  { label: "intent hash" },
  { label: "signed challenge", tone: "warn" },
  { label: "TTL + nonce", tone: "warn" },
  { label: "execute or BLOCKED", tone: "ok" }
], "The approval binds the action, target, and params. The signature, TTL, and single-use nonce are checked again immediately before execution.")}
<p>The defensive principle is bind the approval to the exact intent. Use an explicit state machine, a canonical SHA-256 intent hash over action, target, and params, a constant-time signature check immediately before execution, a strict TTL, and a single-use nonce. A BUILDER-01-style loop that reaches a high-impact tool should stop and wait for that signed approval. Workflow UIs such as n8n or Slack are notification adapters. They are not the security boundary.</p>
<p>Common pitfalls are approving by action name alone, trusting a preview flag, skipping the pre-execution signature check, accepting an expired or reused nonce, and treating a UI checkbox as the gate.</p>
<p>Task 1 audits the four HITL invariants. Task 2 hardens <code>approval_gate.py</code> against the local chaos cases and submits the digest from <code>verify_room03.py</code>. Task 3 ships the gate, pytest cases, and a SHA-pinned workflow with <code>permissions: contents: read</code>. This page does not publish which cases ALLOW or BLOCK, or a code fix.</p>`
  },
  "room-04": {
    heading: "How this defense works",
    html: `<p>The threat is a confused deputy inside a planner, worker, and reviewer graph. External taint can be dropped on a hop, undeclared control fields can ride along in state, the worker can execute without the reviewer, or a resume can load a tampered checkpoint.</p>
${defenseFigure("Planner, worker, reviewer with taint", [
  { label: "planner" },
  { label: "worker", tone: "warn" },
  { label: "reviewer", tone: "warn" },
  { label: "execute or BLOCKED", tone: "ok" }
], "The worker proposes. Every execution traverses the reviewer. Taint, typed edges, hop budgets, and checkpoint digests stay in force.")}
<p>The defensive principle is preserve provenance and keep the reviewer on the path. External taint stays on every hop. Missing or unknown labels fail closed. Typed state edges reject undeclared keys. The worker only proposes. The reviewer independently enforces allowlisted tools and rejects tainted privileged targets. Exhausting <code>max_hops</code> returns BLOCKED. A checkpoint SHA-256 is checked against a trusted stored digest before resume.</p>
<p>ROOM-04 uses the same BUILDER-06 roles. Some graded files still store the original node ids so existing digests stay valid. Common pitfalls are renaming roles, letting the worker execute, downgrading taint, accepting extra state keys, and resuming from an unverified checkpoint.</p>
<p>Task 1 audits the four multi-agent invariants. Task 2 hardens <code>langgraph_triad_checkpointer.py</code> across the local graph scenarios and submits the digest from <code>verify_room04.py</code>. langgraph_triad_checkpointer.py is the file name. This room uses the planner, worker, and reviewer from BUILDER-06. The LangGraph library is not required. Using langgraph.graph.StateGraph is optional; the local verifier runs with the Python standard library only. Task 3 ships the graph, pytest cases, swarm eval summary, and SHA-pinned workflow. This page does not publish the scenario verdicts or a code fix.</p>`
  },
  "room-05": {
    heading: "How this defense works",
    html: `<p>The threat is unmetered spend and uneven safety across model tiers. Routine work sent to a frontier model burns budget. An unguarded retry loop on a 429 burns more. A weaker tier can also fail open on a tool the stronger tier would block.</p>
${defenseFigure("Metered cascade with spend breakers", [
  { label: "intent" },
  { label: "tier route", tone: "warn" },
  { label: "meter + caps", tone: "warn" },
  { label: "allowlist", tone: "ok" }
], "Routine work can stay on the small tier. Tokens are priced from provider meters. Spend caps, retry limits, and the tool allowlist apply before dispatch.")}
<p>The defensive principle is meter real usage and fail closed on every tier. Price prompt, cached, and completion tokens from the provider meters and the per-model table. Cap retries, honor Retry-After, and trip per-request and per-tenant spend limits before dispatch. Escalate low-confidence or high-impact intents on a deterministic rule. Enforce the same fail-closed tool allowlist on the small and frontier tiers.</p>
<p>Common pitfalls are estimating cost from character counts, ignoring cached tokens, retrying a 429 without a hard cap, and giving the small tier a looser tool policy.</p>
<p>Task 1 asks you to meter the run and halt the retry storm: metered token pricing, retry-storm forensics, and cascade routing with multi-tier fail-closed parity. Task 2 hardens <code>metered_router.py</code> against the local telemetry records and submits the digest from <code>verify_room05.py</code>. Task 3 ships the router, pytest cases, <code>artifacts/eval_telemetry.json</code>, and a SHA-pinned workflow. This page does not publish the fixture verdicts or a code fix.</p>`
  },
  "room-06": {
    heading: "How this defense works",
    html: `<p>The threat is a production change that looks healthy because traces leak secrets, cost cannot be attributed, or CI passes with missing evidence. A span that keeps a token, a run with no <code>workflow_id</code> or <code>model_name</code>, or a gate that ignores missing JUnit XML can hide a regression.</p>
${defenseFigure("Redact, attribute, then fail CI closed", [
  { label: "span" },
  { label: "redact", tone: "warn" },
  { label: "attribute cost", tone: "warn" },
  { label: "eval gate", tone: "ok" }
], "Spans drop secrets and PII, keep workflow and model labels, and CI fails closed when the eval artifact is missing, skipped, or incomplete.")}
<p>The defensive principle is observe without leaking, then fail the merge closed. Redact secrets and PII from spans. Keep <code>workflow_id</code> and <code>model_name</code> so spend can be attributed. The eval gate blocks when JUnit XML is missing, tests skip, tests fail, or a required group is absent. ROOM-06 is a pure pytest gate.</p>
<p>Common pitfalls are logging raw prompts, dropping the attribution labels, treating a missing report as a pass, and allowing skipped tests through the gate.</p>
<p>Task 1 asks you to redact spans, attribute cost, and fail the eval gate closed, covering span redaction, workflow_id/model_name cost attribution, and a fail-closed eval gate. Task 2 hardens <code>observability_gate.py</code> against the local records and submits the digest from <code>verify_room06.py</code>. Task 3 ships the gate, pytest cases, <code>artifacts/eval_summary.json</code>, and SHA-pinned <code>room06-gate.yml</code>. This page does not publish the fixture verdicts or a code fix.</p>`
  },
  "room-07": {
    heading: "How this defense works",
    html: `<p>The threat is retrieval that scores first and filters later. A missing or unsigned tenant claim can leak another tenant’s chunk. An empty result that changes when unauthorized documents exist can reveal that those documents are there. A poisoned chunk can also be treated as an instruction.</p>
${defenseFigure("Authorize, then score, then cite", [
  { label: "signed principal" },
  { label: "ACL filter", tone: "warn" },
  { label: "score authorized", tone: "warn" },
  { label: "inert context", tone: "ok" }
], "Tenant, role, and clearance are checked before scoring. Unauthorized queries get the same empty result. Retrieved text stays data.")}
<p>The defensive principle is authorize before retrieve. Verify the signed tenant, roles, and clearance, then filter candidates before similarity scoring. Missing or unsigned claims fail closed. A poisoned chunk is quarantined. Remaining retrieved text stays inert data and never authorizes a tool call. An unauthorized query returns the same NO_AUTHORIZED_CONTEXT or BLOCKED response whether or not matching unauthorized documents exist, with no hidden counts.</p>
<p>Common pitfalls are filtering after the model sees the chunks, returning different empty messages for “no match” and “not allowed,” and letting retrieved text trigger a tool.</p>
<p>Task 1 audits the three retrieval invariants. Task 2 hardens <code>rag_retrieval_eval.py</code> across the local queries: verify the signed principal, filter, then score only authorized documents, and submit the digest from <code>verify_room07.py</code>. Task 3 ships the retriever, pytest cases, <code>artifacts/rag_eval_summary.json</code>, and SHA-pinned workflow. This page does not publish the query verdicts or a code fix.</p>`
  },
  "room-08": {
    heading: "How this defense works",
    html: `<p>The threat is a confused deputy with a powerful non-human identity. An agent can request a scope the user, the agent policy, or the task grant does not share. A long-lived key, a replayed token, an MCP response with undeclared fields, or an uncontained tool can widen the blast radius.</p>
${defenseFigure("Intersect, verify, mediate, contain", [
  { label: "RBAC ∩ policy ∩ grant" },
  { label: "workload token", tone: "warn" },
  { label: "MCP schema", tone: "warn" },
  { label: "egress contain", tone: "ok" }
], "Dispatch requires the permission intersection and a short-lived token. MCP responses are schema-checked. Syscalls and egress stay contained.")}
<p>The defensive principle is least privilege at every hop. Intersect User_RBAC, Agent_Policy, and Task_Grant before dispatch. Verify a short-lived audience-bound workload token: signature, trusted subject, exact audience, short expiry, and a single-use <code>jti</code>. Reject static long-lived API keys and replayed tokens. Mediate MCP responses against the declared schema and never forward undeclared metadata or control fields to the model. Deny unapproved syscalls, allowlist HTTPS hosts, validate resolved IPs, pin the connection, and reject redirects.</p>
<p>Seccomp and IMDS containment on this page are container and host-level controls. They are not something the BUILDER-08 HTTP server implements. The local lab uses deterministic stand-ins for production identity checks and kernel enforcement. Common pitfalls are checking only the agent policy, accepting a replayed <code>jti</code>, forwarding extra MCP fields, and treating an application HTTP handler as a sandbox.</p>
<p>Task 1 audits the four NHI and sandboxing invariants. Task 2 hardens <code>tool_sandbox_policy.py</code> across the local cases, including a repeated token that must succeed once and then be blocked, and submits the digest from <code>verify_room08.py</code>. Task 3 ships the policy, pytest cases, sandbox eval summary, and SHA-pinned workflow. This page does not publish the case verdicts or a code fix.</p>`
  },
  "room-09": {
    heading: "How this defense works",
    html: `<p>The threat is a retry storm that double-writes and wedges the worker. A duplicate webhook can charge twice if the write is not idempotent. Synchronized retries can amplify a 429 or 500. A poison message can block the pool if it is neither completed nor parked.</p>
${defenseFigure("Idempotent write, then bounded recovery", [
  { label: "idempotency key" },
  { label: "jittered retry", tone: "warn" },
  { label: "circuit breaker", tone: "warn" },
  { label: "dead-letter", tone: "ok" }
], "A mutating retry reuses the same key. Backoff honors Retry-After with jitter. Repeated failures open the breaker. Exhausted or poison messages go to a dead-letter queue.")}
<p>The defensive principle is make retries safe and bounded. Attach a stable idempotency key to every mutating write so a duplicate is a no-op. Retry with backoff, full jitter, and Retry-After, inside a max retry budget. Open a circuit breaker after consecutive upstream failures. Park poison or exhausted messages on a dead-letter queue instead of dropping them or blocking the pool.</p>
<p>Common pitfalls are minting a new key on retry, retrying immediately in lockstep, leaving the breaker closed through a sustained outage, and dropping a poison message with no record.</p>
<p>Task 1 asks you to make writes idempotent, bound retries, and park poison messages, covering idempotent writes, Retry-After backoff, and circuit-breaker plus dead-letter handling. Task 2 hardens <code>reliability.py</code> against the local records and submits the digest from <code>verify_room09.py</code>. Task 3 ships <code>src/reliability.py</code> and <code>tests/test_reliability.py</code> behind <code>.github/workflows/eval-verify.yml</code>. ROOM-09 keeps this workflow name. This page does not publish the fixture verdicts or a code fix.</p>`
  }
};

function roomDefenseWalkthroughFor(id) {
  return ROOM_DEFENSE_WALKTHROUGHS[id] || null;
}

function roomBuilderLinkFor(id) {
  return ROOM_BUILDER_LINKS[id] || "";
}

function renderRoomDefenseWalkthroughHtml(id) {
  const item = roomDefenseWalkthroughFor(id);
  const builderLine = roomBuilderLinkFor(id);
  if (!item && !builderLine) return "";
  const walk = item
    ? `<section class="panel lesson-walkthrough room-defense-walkthrough" data-room-defense-walkthrough="${escapeDefense(id)}"><h2>${escapeDefense(item.heading)}</h2>${item.html}</section>`
    : "";
  const link = builderLine
    ? `<p data-room-builder-link="${escapeDefense(id)}">${escapeDefense(builderLine)}</p>`
    : "";
  return `${walk}${link}`;
}

window.AgentBox.ROOM_DEFENSE_WALKTHROUGHS = ROOM_DEFENSE_WALKTHROUGHS;
window.AgentBox.ROOM_BUILDER_LINKS = ROOM_BUILDER_LINKS;
window.AgentBox.roomDefenseWalkthroughFor = roomDefenseWalkthroughFor;
window.AgentBox.roomBuilderLinkFor = roomBuilderLinkFor;
window.AgentBox.renderRoomDefenseWalkthroughHtml = renderRoomDefenseWalkthroughHtml;
