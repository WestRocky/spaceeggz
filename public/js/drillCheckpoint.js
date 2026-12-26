/* ==========================================================================
   AGENTBOX // Local drill-checkpoint tokens (not hiring evidence)
   Accepts legacy FLAG{...} submissions and displays DRILL-CHECKPOINT{...}.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.DrillCheckpoint = (function () {
  const TOKEN_RE = /^(?:FLAG|DRILL-CHECKPOINT)\{([^}]+)\}$/i;
  const EMBEDDED_RE = /(?:FLAG|DRILL-CHECKPOINT)\{([^}]+)\}/gi;

  function inner(token) {
    const match = String(token || '').trim().match(TOKEN_RE);
    return match ? match[1] : null;
  }

  function display(token) {
    const payload = inner(token);
    return payload ? `DRILL-CHECKPOINT{${payload}}` : String(token || '');
  }

  function legacy(token) {
    const payload = inner(token);
    return payload ? `FLAG{${payload}}` : String(token || '');
  }

  function matches(submitted, expected) {
    const left = inner(submitted);
    const right = inner(expected);
    if (left && right) return left.toUpperCase() === right.toUpperCase();
    return String(submitted || '').trim().toUpperCase() === String(expected || '').trim().toUpperCase();
  }

  function migrateText(value) {
    return String(value || '').replace(EMBEDDED_RE, (_, payload) => `DRILL-CHECKPOINT{${payload}}`);
  }

  function migrateState(state) {
    if (!state || typeof state !== 'object') return state;
    const next = { ...state };
    if (typeof next.notes === 'string') next.notes = migrateText(next.notes);
    if (Array.isArray(next.weeklyReviews)) {
      next.weeklyReviews = next.weeklyReviews.map((review) => {
        if (!review || typeof review !== 'object') return review;
        const copy = { ...review };
        ['built', 'broke', 'costRetries', 'nextTarget'].forEach((key) => {
          if (typeof copy[key] === 'string') copy[key] = migrateText(copy[key]);
        });
        return copy;
      });
    }
    return next;
  }

  return { inner, display, legacy, matches, migrateText, migrateState };
})();
