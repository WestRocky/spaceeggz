/* ==========================================================================
   AGENTBOX // Presentation mode flag (single source of truth)
   "dossier"  = recruiter-facing public ledger (#/operator/reference, #/operator/<handle>)
   "practice" = private local practice / learning surfaces (everything else)
   ========================================================================== */

(function (root) {
  function getViewMode(hashRoute) {
    const normalized = String(hashRoute || '').toLowerCase();
    if (
      normalized.startsWith('#/operator/reference') ||
      (normalized.startsWith('#/operator/') && !normalized.startsWith('#/operator/me'))
    ) {
      return 'dossier';
    }
    return 'practice';
  }

  root.AgentBox = root.AgentBox || {};
  root.AgentBox.getViewMode = getViewMode;
  root.AgentBox.ViewMode = { getViewMode };
})(typeof window !== 'undefined' ? window : globalThis);
