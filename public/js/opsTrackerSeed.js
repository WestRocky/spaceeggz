/* ==========================================================================
   AGENTBOX // Ops Tracker watchdog seed helpers
   Classic script (no bundler / ESM) so it loads cleanly from index.html.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.OpsTracker = (function () {
  const INITIAL_WATCHDOG_ITEMS = [];
  const WATCHDOG_INPUT_PLACEHOLDER = 'e.g., Automated PR Eval Gate (Day 1 baseline)';

  function formatDaysAgo(isoDate) {
    if (isoDate == null || isoDate === '') return 'unknown';
    const then = new Date(isoDate).getTime();
    if (!Number.isFinite(then)) return 'unknown';
    const diffMs = Date.now() - then;
    const days = Math.max(0, Math.floor(diffMs / 86_400_000));
    return days === 0 ? 'today' : `${days}d ago`;
  }

  return {
    formatDaysAgo,
    INITIAL_WATCHDOG_ITEMS,
    WATCHDOG_INPUT_PLACEHOLDER
  };
})();
