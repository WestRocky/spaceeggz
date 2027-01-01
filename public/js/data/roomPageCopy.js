/* Room-page copy for ROOM-00 through ROOM-09. Loaded on production room routes only. */
(function (root) {
  function registry() {
    return (root.AgentBox && root.AgentBox.ROOM_REGISTRY) || {};
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const room00JsonlGloss = "JSONL (JSON Lines) stores one JSON object on each line. This room triages an overnight trace in that format.";
  const room00ForensicGloss = "Forensic here means you read the overnight JSONL trace and work out what failed. Task 1 is that audit. Task 2 still asks you to harden triage_gate.py.";
  const room02RugPullGloss = "A rug-pull is a change to a reviewed MCP tool spec after approval: the schema, a default, a description, or the server version. This room pins the reviewed spec and fails closed when that pin no longer matches, including a mid-session change.";
  const room02Sha256Gloss = "SHA-256 is a hash: the same canonical manifest always gives the same hash, and any change gives a different one. Canonical means the normalized JSON hashed before comparison. This room sorts object keys and uses compact separators, so key order alone does not change the pin.";
  const room04LanggraphFilenameGloss = "langgraph_triad_checkpointer.py is the file name. This room uses the planner, worker, and reviewer from BUILDER-06. The LangGraph library is not required. Using langgraph.graph.StateGraph is optional; the local verifier runs with the Python standard library only.";
  const room03HmacGloss = "HMAC (hash-based message authentication code) is a keyed hash that proves a message came from someone holding the shared secret and was not changed. It is a message authentication code, not a public-key signature. This room's offline starter checks HMAC-SHA256.";
  const room03Ed25519Gloss = "Ed25519 is a public-key digital signature algorithm: a private key signs, and the matching public key verifies. This room accepts an HMAC or an Ed25519 signature on the approval challenge.";
  const room03NonceGloss = "A nonce is a value used once so a captured approval cannot be replayed.";
  const room03TtlGloss = "TTL (time-to-live) is how long the approval stays valid.";
  const room03ToctouGloss = "TOCTOU (time-of-check to time-of-use) is a change to the approved action, target, or params after approval and before execution.";
  const room04ConfusedDeputyGloss = "A confused deputy is a program that holds more privilege and is tricked by a less-privileged party into misusing that authority. In this room the planner, worker, and reviewer graph is the deputy: external taint or undeclared control fields can push it to execute a privileged action the untrusted input should not be allowed to trigger.";
  const room05Status429Gloss = "429 is the HTTP status for too many requests.";
  const room05RetryAfterGloss = "Retry-After is the response header that tells the client how long to wait before retrying.";
  const room05FrontierGloss = "frontier means this room's larger, higher-cost reasoning tier, frontier-reasoning, as opposed to the small-fast tier.";
  const room06OpenTelemetryGloss = "OpenTelemetry is an open standard for traces, metrics, and logs. A span is one timed step in a trace.";
  const room06ScrubGloss = "In this room, scrub means remove or redact secrets and PII from a span before it is exported or stored.";
  const room06PiiGloss = "PII (personally identifiable information) is data that can identify a person. This room redacts it from spans along with secrets.";
  const room07AclGloss = "An ACL (access control list) says who is allowed to see a given item or chunk. This room checks tenant, role, and clearance ACLs before scoring.";
  const room07RagGloss = "RAG (retrieval-augmented generation) means answering from retrieved document chunks.";
  const room07AuthzGloss = "AuthZ means authorization: deciding whether this caller may see those chunks.";
  const room07RbacGloss = "RBAC (role-based access control) is the role check this room applies with tenant and clearance before retrieval.";
  const room07HmacGloss = "HMAC here is the keyed hash that signs the principal. It is a message authentication code, not a public-key signature.";
  const room08McpGloss = "MCP (Model Context Protocol) is the tool protocol whose responses this room checks against the declared schema.";
  const room08RbacGloss = "RBAC (role-based access control) is the user's permission set named User_RBAC.";
  const room08ConfusedDeputyGloss = "A confused deputy is a program with more privilege that a less-privileged party tricks into misusing that authority. Here the agent holds a powerful non-human identity and must not use more scope than User_RBAC, Agent_Policy, and Task_Grant share.";
  const room08ToctouGloss = "TOCTOU (time-of-check to time-of-use) here is a DNS answer that changes between the check and the connection.";
  const room08OidcSpiffeGloss = "OIDC and SPIFFE are production workload-identity systems. This offline lab uses HMAC stand-ins for those checks.";
  const room09IdempotencyKeyGloss = "An idempotency key is a stable key on a mutating write so a duplicate delivery is a no-op instead of a second write.";
  const room09JitteredBackoffGloss = "Jittered backoff means retry waits that grow and include randomness so clients do not retry in lockstep. This room also honors Retry-After and uses full jitter.";
  const room09CircuitBreakerGloss = "A circuit breaker stops calling a failing dependency for a while after repeated failures. This room opens it after consecutive upstream failures.";
  const room09DeadLetterQueueGloss = "A dead-letter queue (DLQ) is where poison or exhausted messages that will not be retried automatically are set aside for inspection.";
  const room09Status429Gloss = "429 is the HTTP status for too many requests.";
  const room09RetryAfterGloss = "Retry-After is the response header that tells the client how long to wait before retrying.";
  const roomScopeLine = "You attack only your own build and this room's lab. Do not run security or adversarial testing techniques from these rooms against systems you do not own or lack explicit written authorization to test.";
  const room0009Task3PlanSummary = "Tasks 1 and 2 are server-graded practice. For Task 3, submit your GitHub Actions run URL. That run is the CI attestation gate.";
  const room00PageSummary = "Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and a Task 3 CI attestation. Verified Tasks 1 and 2 also complete this room.";
  const room0208Task3PlanSummary = room0009Task3PlanSummary;

  const EXTRA_ROOM_GLOSSES = {
    "room-00": room00JsonlGloss,
    "room-02": room02RugPullGloss,
    "room-03": room03HmacGloss + " " + room03Ed25519Gloss + " " + room03NonceGloss + " " + room03TtlGloss + " " + room03ToctouGloss,
    "room-04": room04ConfusedDeputyGloss,
    "room-05": room05Status429Gloss + " " + room05RetryAfterGloss + " " + room05FrontierGloss,
    "room-06": room06OpenTelemetryGloss + " " + room06ScrubGloss + " " + room06PiiGloss,
    "room-07": room07AclGloss + " " + room07RagGloss + " " + room07AuthzGloss + " " + room07RbacGloss + " " + room07HmacGloss,
    "room-08": room08McpGloss + " " + room08RbacGloss + " " + room08ConfusedDeputyGloss + " " + room08ToctouGloss + " " + room08OidcSpiffeGloss,
    "room-09": room09IdempotencyKeyGloss + " " + room09JitteredBackoffGloss + " " + room09CircuitBreakerGloss + " " + room09DeadLetterQueueGloss + " " + room09Status429Gloss + " " + room09RetryAfterGloss
  };

  function productionRoomCode(roomId) {
    const match = String(roomId || "").match(/^room-0([0-9])$/);
    return match ? "ROOM-0" + match[1] : "";
  }

  function roomScopeLineFor(roomId) {
    return productionRoomCode(roomId) ? roomScopeLine : "";
  }

  function roomGradingPlanSummaryFor(roomId, fallback) {
    return /^room-0[0-9]$/.test(String(roomId || "")) ? room0009Task3PlanSummary : fallback;
  }

  function roomScopeLineHtml(roomId) {
    const line = roomScopeLineFor(roomId);
    if (!line) return "";
    return '<p data-room-scope="' + escapeHtml(roomId) + '">' + escapeHtml(line) + "</p>";
  }

  function roomUnlockClause(roomId) {
    if (roomId === "room-00") {
      return "ROOM-00 stays open. Completing a Builder lesson is not required to open this room.";
    }
    const match = String(roomId || "").match(/^room-0([1-9])$/);
    if (!match) return "";
    const prev = "ROOM-0" + (Number(match[1]) - 1);
    return "This room unlocks after " + prev + " is verified. Completing a Builder lesson is not a lock.";
  }

  function roomBuildsOnLineFor(roomId) {
    const code = productionRoomCode(roomId);
    if (!code) return "";
    const map = registry().roomBuilderMap || {};
    const builders = map[code] || [];
    const unlock = roomUnlockClause(roomId);
    if (!builders.length) {
      return "Builds on: this room has no Builder lesson. " + unlock;
    }
    const list = builders.length === 1 ? builders[0] : builders.slice(0, -1).join(", ") + " and " + builders[builders.length - 1];
    const verb = builders.length === 1 ? "is" : "are";
    return "Builds on: " + list + " " + verb + " recommended background for this room. " + unlock;
  }

  function roomBuildsOnHtml(roomId) {
    const line = roomBuildsOnLineFor(roomId);
    if (!line) return "";
    return '<p data-room-builds-on="' + escapeHtml(roomId) + '">' + escapeHtml(line) + "</p>";
  }

  function roomPageJargonGlossFor(roomId) {
    return EXTRA_ROOM_GLOSSES[roomId] || "";
  }

  function registryJargonGlossFor(roomId) {
    if (typeof registry().roomJargonGlossFor === "function") {
      return registry().roomJargonGlossFor(roomId) || "";
    }
    return "";
  }

  function roomCombinedJargonGlossFor(roomId) {
    return [registryJargonGlossFor(roomId), roomPageJargonGlossFor(roomId)].filter(Boolean).join(" ");
  }

  function roomPageJargonGlossHtml(roomId) {
    const gloss = roomCombinedJargonGlossFor(roomId);
    if (gloss) {
      return '<p data-room-jargon-gloss="' + escapeHtml(roomId) + '">' + escapeHtml(gloss) + "</p>";
    }
    const existing = typeof registry().roomJargonGlossHtml === "function" ? registry().roomJargonGlossHtml(roomId) : "";
    return existing || "";
  }

  const api = {
    room00JsonlGloss,
    room00ForensicGloss,
    room02RugPullGloss,
    room02Sha256Gloss,
    room04LanggraphFilenameGloss,
    room0009Task3PlanSummary,
    room0208Task3PlanSummary,
    room03HmacGloss,
    room03Ed25519Gloss,
    room03NonceGloss,
    room03TtlGloss,
    room03ToctouGloss,
    room04ConfusedDeputyGloss,
    room05Status429Gloss,
    room05RetryAfterGloss,
    room05FrontierGloss,
    room06OpenTelemetryGloss,
    room06ScrubGloss,
    room06PiiGloss,
    room07AclGloss,
    room07RagGloss,
    room07AuthzGloss,
    room07RbacGloss,
    room07HmacGloss,
    room08McpGloss,
    room08RbacGloss,
    room08ConfusedDeputyGloss,
    room08ToctouGloss,
    room08OidcSpiffeGloss,
    room09IdempotencyKeyGloss,
    room09JitteredBackoffGloss,
    room09CircuitBreakerGloss,
    room09DeadLetterQueueGloss,
    room09Status429Gloss,
    room09RetryAfterGloss,
    roomScopeLine,
    roomScopeLineFor,
    roomScopeLineHtml,
    roomGradingPlanSummaryFor,
    roomBuildsOnLineFor,
    roomBuildsOnHtml,
    roomPageJargonGlossFor,
    roomCombinedJargonGlossFor,
    roomPageJargonGlossHtml
  };

  root.AgentBox = root.AgentBox || {};
  root.AgentBox.RoomPageCopy = api;

  function canonicalRoomHeading(roomId) {
    const reg = registry();
    if (!reg || typeof reg.roomById !== "function") return "";
    try {
      const room = reg.roomById(roomId);
      return room && room.code && room.title ? room.code + ": " + room.title : "";
    } catch (_) {
      return "";
    }
  }

  function patchRoomPageCopy() {
    if (typeof document === "undefined") return;
    const path = String((typeof location !== "undefined" && location.pathname) || "");
    const roomMatch = path.match(/^\/room\/0([0-9])\/?$/);
    if (roomMatch) {
      const heading = document.querySelector("#main-content h1");
      const next = canonicalRoomHeading("room-0" + roomMatch[1]);
      if (heading && next && heading.textContent !== next) heading.textContent = next;
    }
    const plan = document.querySelector("[data-grading-plan]");
    if (plan) {
      const roomId = plan.getAttribute("data-grading-plan") || "";
      const next = roomGradingPlanSummaryFor(roomId, plan.textContent);
      if (next && plan.textContent !== next) plan.textContent = next;
    }
    const room02Gloss = document.querySelector('[data-room-jargon-gloss="room-02"]');
    if (room02Gloss && !document.querySelector("[data-room02-sha256-gloss]")) {
      const concept = document.querySelector("[data-room-core-concept]");
      const summary = room02Gloss.parentElement && room02Gloss.nextElementSibling;
      const anchor = concept || (summary && summary.tagName === "P" ? summary : room02Gloss);
      const gloss = document.createElement("p");
      gloss.setAttribute("data-room02-sha256-gloss", "");
      gloss.textContent = room02Sha256Gloss;
      anchor.insertAdjacentElement("afterend", gloss);
    }
    const room00Gloss = document.querySelector('[data-room-jargon-gloss="room-00"]');
    if (room00Gloss && !document.querySelector("[data-room00-forensic-gloss]")) {
      const summary = [...document.querySelectorAll("p")].find((node) =>
        /^Forensic JSONL trace triage/.test(String(node.textContent || "").trim())
      );
      if (summary && /CI-gated/.test(String(summary.textContent || ""))) {
        summary.textContent = room00PageSummary;
      }
      const gloss = document.createElement("p");
      gloss.setAttribute("data-room00-forensic-gloss", "");
      gloss.textContent = room00ForensicGloss;
      (summary || room00Gloss).insertAdjacentElement("afterend", gloss);
    }
  }

  if (typeof document !== "undefined") {
    const startPatch = function () {
      patchRoomPageCopy();
      const rootEl = document.getElementById("main-content") || document.body;
      if (rootEl && typeof MutationObserver === "function") {
        new MutationObserver(patchRoomPageCopy).observe(rootEl, { childList: true, subtree: true });
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startPatch);
    else startPatch();
  }
})(typeof window !== "undefined" ? window : globalThis);
