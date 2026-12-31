/* SpaceEggz lesson walkthroughs for BUILDER-03 through BUILDER-08 and the capstone. */
window.AgentBox = window.AgentBox || {};

function escapeWalkthrough(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function walkthroughStep(step) {
  const tone = step.tone ? ` lesson-walkthrough-step-${step.tone}` : "";
  const sub = step.sub
    ? `<span class="lesson-walkthrough-sublabel">${escapeWalkthrough(step.sub)}</span>`
    : "";
  return `<div class="lesson-walkthrough-step${tone}"><span class="lesson-walkthrough-label">${escapeWalkthrough(step.label)}</span>${sub}</div>`;
}

function walkthroughFigure(title, steps, caption) {
  const parts = [];
  steps.forEach((step, index) => {
    if (index) parts.push('<span class="lesson-walkthrough-arrow" aria-hidden="true">→</span>');
    if (Array.isArray(step)) {
      parts.push(`<div class="lesson-walkthrough-branch">${step.map(walkthroughStep).join("")}</div>`);
      return;
    }
    parts.push(walkthroughStep(step));
  });
  return `<figure class="lesson-walkthrough-figure"><div class="lesson-walkthrough-flow" role="img" aria-label="${escapeWalkthrough(title)}">${parts.join("")}</div><figcaption>${escapeWalkthrough(caption)}</figcaption></figure>`;
}

const LESSON_WALKTHROUGHS = {
  "builder-03": {
    heading: "How fail-closed evals and baseline regressions are checked",
    html: `<p>BUILDER-03 runs 20 fixed tasks from <code>tasks.json</code>. Each task has an id, a category, and an expected behavior. The harness fails closed when a task is missing, duplicated, or renamed, or when the agent raises. Ignored tool results, uncited claims, unretrieved citations, max-step overruns, unsafe tool arguments, and wrong refusals all fail the matching case.</p>
${walkthroughFigure("Eval run, baseline, and regression report", [
  { label: "20 tasks" },
  { label: "evaluate", sub: "per-task ok" },
  { label: "baseline", sub: "prior pass", tone: "warn" },
  { label: "regression", tone: "bad" }
], "The harness scores each task, then compares the run to baseline_results.json. A previously passing task that now fails is a regression.")}
<p><code>baseline_results.json</code> records that every canonical task previously passed. <code>compare_to_baseline</code> reports a regression when a baseline pass is no longer ok. The comparison uses task ids and boolean results. It does not call a model and it does not use an LLM as a judge. A matching run reports an empty regression list. Flipping one previously passing task must name that task id.</p>
<p>Pitfalls are treating a current failure as a pass, ignoring the baseline file, and scoring with a live model. The 21 pytest cases are the spec: 20 task checks plus the regression case. This page does not publish a solution.</p>`
  },
  "builder-04": {
    heading: "How memory and compaction are checked",
    html: `<p>BUILDER-04 keeps two stores. The short-term buffer holds only the last <code>shortTermLimit</code> conversation turns. Long-term memory holds facts keyed by name. A later fact with the same key replaces the earlier value, which is why the city tests expect Boulder after Denver. A fact marked stale is dropped: the tests require <code>old_city</code> in <code>forgotten</code> and absent from <code>memory</code>.</p>
${walkthroughFigure("Short-term buffer, compaction, required facts, and stale drop", [
  { label: "turns" },
  { label: "short-term", sub: "last N turns" },
  { label: "compact", sub: "token budget", tone: "warn" },
  { label: "facts", sub: "keep / drop", tone: "ok" }
], "Turns enter a bounded buffer. Compaction respects the token budget. Required facts stay. Stale facts leave.")}
<p>Compaction is the budget path. One test sets <code>tokenBudget</code> to 8 and requires <code>tokens</code> at most 8. The same test also requires a short-term list of length 1. Another test requires the ticket fact to survive that tight budget. A required key that never appeared must not be invented: <code>retrieved</code> stays empty. A repeat call with the same inputs must return an equal result.</p>
<p>The usual pitfalls are an unbounded short-term list, compacting away a required fact, leaving a stale key in memory, inventing a missing value, and returning a different object on the second call. The eight pytest cases check buffer length, compaction, retrieval, stale drop, required-fact survival, the token ceiling, the missing-key case, and determinism. Read <code>templates/builder-04-memory/tests/test_memory.py</code>. Those tests are the spec. This page does not publish a solution.</p>`
  },
  "builder-05": {
    heading: "How the MCP stdio server is checked",
    html: `<p>BUILDER-05 is a JSON-RPC 2.0 server on stdio. The starter already frames each message with a <code>Content-Length</code> header. The learner implements <code>handleMessage</code>. The tests spawn <code>node server.mjs</code> and write framed requests to stdin. A parse error in the scaffolding returns <code>-32700</code>. A thrown handler error becomes <code>-32603</code>.</p>
<p data-builder05-stdio-scope>This is the tool subset over stdio. Resources, prompts, and other transports are not in this lesson.</p>
${walkthroughFigure("MCP stdio request path", [
  { label: "stdio" },
  { label: "initialize" },
  { label: "tools/list" },
  { label: "tools/call" },
  { label: "errors", tone: "bad" }
], "Framed JSON-RPC in, then initialize, tools/list, tools/call, or a fail-closed error code.")}
<p>The tests check four method results. <code>initialize</code> must return <code>serverInfo.name</code> of <code>spaceeggz-builder-05</code>. <code>tools/list</code> must return two tools, and the first name must be <code>lookup_fact</code>. <code>tools/call</code> for <code>add_numbers</code> with 2 and 3 must set <code>isError</code> false and include <code>"sum":5</code> in the content text. A later <code>lookup_fact</code> call for denver must mention denver, and the process must stay up for that second call.</p>
<p>Fail closed on bad input. A string where <code>add_numbers</code> expects a number returns <code>-32602</code>. An unknown method and an unknown tool both return <code>-32601</code>. The pitfalls are answering before initialize is handled, listing the wrong tool name, coercing bad argument types, and exiting after the first response. The eight Node tests are the spec. This page does not publish a solution.</p>`
  },
  "builder-06": {
    heading: "How the planner, worker, and reviewer run is checked",
    html: `<p>BUILDER-06 is a three-role graph. The planner assigns ready tasks. The worker writes the shared scratchpad. The reviewer approves a clean handoff or rejects a marked payload. ROOM-04 later attacks this same role set, message schema, and names. Messages must use <code>planner</code>, <code>worker</code>, and <code>reviewer</code>, and types <code>plan</code>, <code>handoff</code>, <code>approve</code>, <code>reject</code>, or <code>terminate</code>.</p>
${walkthroughFigure("Planner worker reviewer loop", [
  { label: "planner" },
  { label: "worker" },
  { label: "reviewer", tone: "warn" }
], "Planner assigns, worker writes the scratchpad, reviewer approves or rejects. Cycles and max hops stop the run.")}
<p>The first message on the two-task fixture must be a planner-to-worker plan whose body is <code>["t1","t2"]</code>. Both task ids must appear in the scratchpad. A clean graph ends with <code>status</code> of <code>complete</code> and at least one approve message. A payload of <code>REJECT</code> ends with <code>rejected</code> and reason <code>reviewer_rejected</code>.</p>
<p>Loops stay bounded. A dependency cycle ends with <code>terminated</code> true and reason <code>cycle_or_missing_dep</code>. A <code>maxHops</code> of 1 on a two-task chain ends with reason <code>max_hops</code>. A repeat call must match. Pitfalls are inventing role names, skipping the reviewer, approving a marked payload, and running forever on a cycle. The eight pytest cases are the spec. This page does not publish a solution.</p>`
  },
  "builder-07": {
    heading: "How spans, cost, and budget alarms are checked",
    html: `<p>BUILDER-07 scores a trace payload. Each span has an id, a parent id, a model name, and prompt and completion token counts. A root span has a null parent. The tests expect <code>roots</code> of <code>["root"]</code> and <code>spanCount</code> of 2 on the fixture. Child spans roll up: the token total is 180, which is 100+50 on the root plus 20+10 on the child.</p>
${walkthroughFigure("Span tree to cost, latency, and budget flag", [
  [{ label: "root span" }, { label: "child span" }],
  { label: "tokens" },
  { label: "latencyMs", tone: "warn" },
  { label: "cost / alarm", tone: "ok" }
], "Spans form a tree. Tokens roll up. Each span reports latencyMs from an injected clock. A missing price fails closed.")}
<p>Cost comes from the price table, not from character counts. The lesson tests require <code>costUsd</code> greater than 0 when prices exist. A tiny budget sets <code>overBudget</code> true. A large budget sets it false. Empty prices fail closed: <code>missingPrice</code> is true and <code>overBudget</code> is true. A repeat call must match. When <code>overBudget</code> is true, stop and do not start another model call.</p>
<p>Each span also reports a non-negative <code>latencyMs</code>. The test clock is injected so the result is deterministic. A production span records wall-clock duration. With clock ticks 0, 2, 7, 12 the child lasts 5 ms and the root lasts 12 ms. The root duration must cover the child. Pitfalls are dropping the child span, guessing a price, treating a missing price as zero cost, omitting <code>latencyMs</code>, and using wall-clock time. The ten pytest cases are the spec. This page does not publish a solution.</p>`
  },
  "builder-08": {
    heading: "How the pinned container and run endpoint are checked",
    html: `<p>BUILDER-08 serves an agent from a digest-pinned Node container. The Dockerfile pins the base image by digest. CI builds that image, waits for <code>/health</code>, and then hits the run endpoint. <code>GET /health</code> stays open: the tests require status 200 and <code>body.ok</code> true with no auth header.</p>
${walkthroughFigure("Health, auth, and the run endpoint", [
  { label: "pinned image" },
  { label: "GET /health", sub: "open", tone: "ok" },
  { label: "POST /v1/run", sub: "auth required", tone: "bad" },
  { label: "logs", tone: "warn" }
], "The container answers health without auth. Mutating /v1/run fails closed without a bearer token.")}
<p><code>POST /v1/run</code> fails closed. No authorization returns 401. A bearer token of <code>lab-token</code> with a missing goal returns 400. A missing idempotency key returns 400. When <code>elapsedMs</code> exceeds <code>timeoutMs</code>, the handler returns 504. The first successful call with a key returns 200. A second call with the same key sets <code>replayed</code> true. The starter docstring also requires structured logs on that mutating path.</p>
<p>Pitfalls are putting auth on <code>/health</code>, accepting a mutating call with no token, ignoring the idempotency key, and treating a timeout as success. The Node tests call <code>handleRequest</code> directly and, when Docker is present, build the image. Those tests are the spec. This is a single container; it does not cover secrets management, multiple instances, or rollback. This page does not publish a solution.</p>`
  },
  capstone: {
    heading: "How the capstone pieces combine",
    html: `<p>The capstone is one public repository with six learner files. <code>memory.py</code> compacts a conversation and keeps required facts. <code>mcp_server.py</code> answers JSON-RPC on stdio, including <code>lookup_fact</code>. <code>triad.py</code> runs planner, worker, and reviewer, and rejects a payload marked REJECT. <code>tracing.py</code> prices a span and emits <code>costUsd</code>. <code>agent.py</code> is the combined goal runner. <code>server.py</code> already serves <code>/health</code>; the learner implements <code>POST /v1/run</code>.</p>
${walkthroughFigure("Capstone files joining at /v1/run", [
  [{ label: "memory" }, { label: "MCP" }, { label: "triad" }, { label: "tracing" }],
  { label: "agent", tone: "warn" },
  { label: "POST /v1/run", tone: "ok" }
], "Memory, MCP, triad, and tracing feed the agent. The HTTP run endpoint returns the combined result.")}
<p>The twelve tests check each piece, then the join. An authenticated run must return <code>ok</code> true, a non-empty memory retrieval, MCP content, triad status <code>complete</code>, and a positive <code>costUsd</code> that matches <code>trace.costUsd</code>. Unauthenticated <code>/v1/run</code> returns 401. CI builds the digest-pinned container and requires a live <code>/health</code>. The writing stages on this page stay the design doc. They do not replace the verified build. Read <code>templates/capstone/tests/test_capstone.py</code>. Those tests are the spec. This page does not publish a solution.</p>`
  }
};

function lessonWalkthroughFor(id) {
  return LESSON_WALKTHROUGHS[id] || null;
}

function renderLessonWalkthroughHtml(id) {
  const item = lessonWalkthroughFor(id);
  if (!item) return "";
  return `<section class="panel lesson-walkthrough" data-lesson-walkthrough="${id}"><h2>${item.heading}</h2>${item.html}</section>`;
}

window.AgentBox.LESSON_WALKTHROUGHS = LESSON_WALKTHROUGHS;
window.AgentBox.lessonWalkthroughFor = lessonWalkthroughFor;
window.AgentBox.renderLessonWalkthroughHtml = renderLessonWalkthroughHtml;
