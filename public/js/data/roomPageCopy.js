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

  const room02RugPullGloss = "A rug-pull is a change to a reviewed MCP tool spec after approval: the schema, a default, a description, or the server version. This room pins the reviewed spec and fails closed when that pin no longer matches, including a mid-session change.";
  const room05Status429Gloss = "429 is the HTTP status for too many requests.";
  const room05RetryAfterGloss = "Retry-After is the response header that tells the client how long to wait before retrying.";
  const room05FrontierGloss = "frontier means this room's larger, higher-cost reasoning tier, frontier-reasoning, as opposed to the small-fast tier.";
  const roomScopeLine = "You attack only your own build and this room's lab. Do not run security or adversarial testing techniques from these rooms against systems you do not own or lack explicit written authorization to test.";

  const EXTRA_ROOM_GLOSSES = {
    "room-02": room02RugPullGloss,
    "room-05": room05Status429Gloss + " " + room05RetryAfterGloss + " " + room05FrontierGloss
  };

  function productionRoomCode(roomId) {
    const match = String(roomId || "").match(/^room-0([0-9])$/);
    return match ? "ROOM-0" + match[1] : "";
  }

  function roomScopeLineFor(roomId) {
    return productionRoomCode(roomId) ? roomScopeLine : "";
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

  function roomPageJargonGlossHtml(roomId) {
    const existing = typeof registry().roomJargonGlossHtml === "function" ? registry().roomJargonGlossHtml(roomId) : "";
    if (existing) return existing;
    const gloss = roomPageJargonGlossFor(roomId);
    if (!gloss) return "";
    return '<p data-room-jargon-gloss="' + escapeHtml(roomId) + '">' + escapeHtml(gloss) + "</p>";
  }

  const api = {
    room02RugPullGloss,
    room05Status429Gloss,
    room05RetryAfterGloss,
    room05FrontierGloss,
    roomScopeLine,
    roomScopeLineFor,
    roomScopeLineHtml,
    roomBuildsOnLineFor,
    roomBuildsOnHtml,
    roomPageJargonGlossFor,
    roomPageJargonGlossHtml
  };

  root.AgentBox = root.AgentBox || {};
  root.AgentBox.RoomPageCopy = api;
})(typeof window !== "undefined" ? window : globalThis);
