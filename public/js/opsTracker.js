/* ==========================================================================
   AGENTBOX // Ops Tracker watchdog helpers
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.INITIAL_WATCHDOG_ITEMS = [];
window.AgentBox.WATCHDOG_INPUT_PLACEHOLDER = 'e.g., Automated PR Eval Gate (Day 1 baseline)';

window.AgentBox.formatDaysAgo = function formatDaysAgo(isoDate) {
  if (isoDate == null || isoDate === '') return 'unknown';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'unknown';
  const start = Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.max(0, Math.floor((today - start) / 86400000));
  if (days === 0) return 'today';
  return `${days}d ago`;
};
