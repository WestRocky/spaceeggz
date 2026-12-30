/* ==========================================================================
   AGENTBOX // Cloud progress sync for authenticated operators
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.CloudSync = (function () {
  const DEBOUNCE_MS = 700;
  let timer = null;
  let user = null;
  let status = 'guest'; // guest | syncing | synced | error | offline
  let lastError = '';

  function setStatus(next, err = '') {
    status = next;
    lastError = err;
    window.AgentBox.Auth && window.AgentBox.Auth.renderChrome && window.AgentBox.Auth.renderChrome();
  }

  function getStatus() {
    return { status, lastError, user };
  }

  function setUser(nextUser) {
    user = nextUser || null;
    if (!user) {
      clearTimeout(timer);
      timer = null;
      setStatus('guest');
    }
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }
    return { res, data };
  }

  function mergeStates(localState, cloudState) {
    if (!cloudState) return localState;
    if (!localState) return cloudState;

    const rank = { 'Not started': 0, 'In progress': 1, Done: 2 };
    const milestones = { ...(cloudState.milestones || {}) };
    Object.entries(localState.milestones || {}).forEach(([id, value]) => {
      const current = milestones[id] || 'Not started';
      milestones[id] = (rank[value] || 0) >= (rank[current] || 0) ? value : current;
    });

    const badges = { ...(cloudState.unlockedBadges || {}) };
    Object.entries(localState.unlockedBadges || {}).forEach(([id, ts]) => {
      if (!badges[id] || String(ts) < String(badges[id])) badges[id] = ts;
    });

    const experimentsById = {};
    [...(cloudState.experiments || []), ...(localState.experiments || [])].forEach((exp) => {
      if (exp && exp.id) experimentsById[exp.id] = exp;
    });

    const verifiedArtifacts = {
      ...(cloudState.verifiedArtifacts || {}),
      ...(localState.verifiedArtifacts || {})
    };

    const reviewsById = {};
    [...(cloudState.weeklyReviews || []), ...(localState.weeklyReviews || [])].forEach((rev) => {
      if (rev && rev.id) reviewsById[rev.id] = rev;
    });

    const localDate = localState.lastActiveDate || '';
    const cloudDate = cloudState.lastActiveDate || '';

    return {
      ...cloudState,
      ...localState,
      xp: Math.max(localState.xp || 0, cloudState.xp || 0),
      solvedQuestions: { ...(cloudState.solvedQuestions || {}), ...(localState.solvedQuestions || {}) },
      revealedHints: { ...(cloudState.revealedHints || {}), ...(localState.revealedHints || {}) },
      unlockedBadges: badges,
      milestones,
      experiments: Object.values(experimentsById),
      verifiedArtifacts,
      weeklyReviews: Object.values(reviewsById).sort((a, b) => String(b.date).localeCompare(String(a.date))),
      targetChecks: {
        routines3: !!(localState.targetChecks && localState.targetChecks.routines3) || !!(cloudState.targetChecks && cloudState.targetChecks.routines3),
        evalsAndCost: !!(localState.targetChecks && localState.targetChecks.evalsAndCost) || !!(cloudState.targetChecks && cloudState.targetChecks.evalsAndCost),
        rebuiltOne: !!(localState.targetChecks && localState.targetChecks.rebuiltOne) || !!(cloudState.targetChecks && cloudState.targetChecks.rebuiltOne)
      },
      streakDays: Math.max(localState.streakDays || 1, cloudState.streakDays || 1),
      lastActiveDate: localDate > cloudDate ? localDate : cloudDate,
      soundEnabled: localState.soundEnabled !== undefined ? localState.soundEnabled : cloudState.soundEnabled
    };
  }

  async function saveNow(state) {
    if (!user) return;
    setStatus('syncing');
    try {
      const { res, data } = await api('/api/progress', {
        method: 'PUT',
        body: JSON.stringify({ progress: state })
      });
      if (!res.ok) throw new Error((data && data.error) || 'Cloud save failed');
      setStatus('synced');
    } catch (err) {
      setStatus('error', err.message || 'Cloud save failed');
    }
  }

  function onLocalSave(state) {
    if (!user) return;
    clearTimeout(timer);
    setStatus('syncing');
    timer = setTimeout(() => {
      saveNow(state || window.AgentBox.Store.exportState());
    }, DEBOUNCE_MS);
  }

  async function pullAndMerge() {
    if (!user) return;
    setStatus('syncing');
    const Store = window.AgentBox.Store;
    const local = Store.exportState();
    try {
      const { res, data } = await api('/api/progress');
      if (!res.ok) throw new Error((data && data.error) || 'Cloud load failed');
      const cloud = data && data.progress;
      let next = local;
      if (cloud && Store.hasMeaningfulProgress(local)) {
        next = mergeStates(local, cloud);
      } else if (cloud) {
        next = cloud;
      }
      Store.hydrate(next);
      if (data && data.verifiedSolves && typeof Store.applyVerifiedSolves === 'function') {
        Store.applyVerifiedSolves(data.verifiedSolves);
      }
      await saveNow(Store.exportState());
      window.AgentBox.App && window.AgentBox.App.render && window.AgentBox.App.render();
    } catch (err) {
      setStatus('error', err.message || 'Cloud load failed');
    }
  }

  return {
    setUser,
    getStatus,
    onLocalSave,
    pullAndMerge,
    saveNow,
    mergeStates
  };
})();
