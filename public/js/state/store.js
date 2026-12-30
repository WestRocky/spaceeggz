/* ==========================================================================
   AGENTBOX // Persistent State Store, XP/Rank Engine & Tactical Audio FX
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.Sound = (function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    return ctx;
  }

  function beep(freq, duration, type = 'sine', gainVal = 0.05, delay = 0) {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime + delay);
      gain.gain.setValueAtTime(gainVal, ac.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(ac.currentTime + delay);
      osc.stop(ac.currentTime + delay + duration);
    } catch (_) {}
  }

  function play(kind) {
    if (!enabled) return;
    if (kind === 'click') {
      beep(520, 0.045, 'triangle', 0.035);
    } else if (kind === 'success') {
      beep(523.25, 0.09, 'triangle', 0.05, 0);
      beep(659.25, 0.09, 'triangle', 0.05, 0.08);
      beep(783.99, 0.16, 'triangle', 0.06, 0.16);
    } else if (kind === 'badge') {
      beep(440, 0.08, 'sine', 0.05, 0);
      beep(554.37, 0.08, 'sine', 0.05, 0.07);
      beep(659.25, 0.08, 'sine', 0.05, 0.14);
      beep(880, 0.22, 'triangle', 0.06, 0.21);
    } else if (kind === 'error') {
      beep(210, 0.11, 'sawtooth', 0.04, 0);
      beep(165, 0.14, 'sawtooth', 0.04, 0.09);
    }
  }

  return {
    play,
    isEnabled: () => enabled,
    setEnabled: v => { enabled = !!v; }
  };
})();

window.AgentBox.Store = (function () {
  const STORAGE_KEY = 'agentbox_2027_playbook_v1';

  function defaultState() {
    const milestones = {};
    const milestoneRows = window.AgentBox.DATA && Array.isArray(window.AgentBox.DATA.milestones)
      ? window.AgentBox.DATA.milestones
      : [];
    milestoneRows.forEach(m => {
      if (m && m.id) milestones[m.id] = m.defaultStatus;
    });
    return {
      xp: 0,
      solvedQuestions: {},   // questionId -> true
      solvedChoices: {},     // questionId -> selected MCQ index after a server-verified solve
      solvedSubmissions: {}, // questionId -> digest text after a server-verified solve
      verifiedSolves: {},    // questionId -> true from /api/grade
      gradeExplanations: {}, // questionId -> explanation returned after grading
      revealedHints: {},     // questionId -> true
      unlockedBadges: {},    // badgeId -> ISO timestamp
      milestones,
      experiments: Array.isArray(window.AgentBox.INITIAL_WATCHDOG_ITEMS)
        ? window.AgentBox.INITIAL_WATCHDOG_ITEMS.map((item) => ({ ...item }))
        : [],
      weeklyReviews: [],
      verifiedArtifacts: {},
      targetChecks: {
        routines3: false,
        evalsAndCost: false,
        rebuiltOne: false
      },
      streakDays: 1,
      lastActiveDate: new Date().toISOString().slice(0, 10),
      soundEnabled: true
    };
  }

  let state = load();
  let suppressCloudSync = false;

  function normalizeRoom00Progress(candidate) {
    const LEGACY_KEY_MAPS = [
      ['r0-q1', 'r00-t1-audit'],
      ['r0-q2', 'r00-t2-digest'],
      ['r0-q3', 'r00-t3-pow'],
      ['r3-q1', 'r03-t1-audit'],
      ['r3-q2', 'r03-t2-digest'],
      ['r3-q3', 'r03-t3-pow'],
      ['r5-q1', 'r05-t1-audit'],
      ['r5-q2', 'r05-t2-digest'],
      ['r5-q3', 'r05-t3-pow'],
      ['r2-q1', 'r02-t1-audit'],
      ['r2-q2', 'r02-t2-digest'],
      ['r2-q3', 'r02-t3-pow'],
      ['r7-q1', 'r07-t1-audit'],
      ['r7-q2', 'r07-t2-digest'],
      ['r7-q3', 'r07-t3-pow'],
      ['r8-q1', 'r08-t1-audit'],
      ['r8-q2', 'r08-t2-digest'],
      ['r8-q3', 'r08-t3-pow'],
      ['r1-q1', 'r01-t1-audit'],
      ['r1-q2', 'r01-t2-digest'],
      ['r1-q3', 'r01-t3-pow'],
      ['r01-q1', 'r01-t1-audit'],
      ['r1-t1', 'r01-t1-audit'],
      ['r01-q2', 'r01-t2-digest'],
      ['r1-t2', 'r01-t2-digest'],
      ['r01-q3', 'r01-t3-pow'],
      ['r1-t3', 'r01-t3-pow'],
      ['r4-q1', 'r04-t1-audit'],
      ['r4-q2', 'r04-t2-digest'],
      ['r4-q3', 'r04-t3-pow'],
      ['r04-q1', 'r04-t1-audit'],
      ['r4-t1', 'r04-t1-audit'],
      ['r04-q2', 'r04-t2-digest'],
      ['r4-t2', 'r04-t2-digest'],
      ['r04-q3', 'r04-t3-pow'],
      ['r4-t3', 'r04-t3-pow'],
      ['r6-q1', 'r06-t1-audit'],
      ['r6-q2', 'r06-t1-audit'],
      ['r6-q3', 'r06-t2-digest'],
      ['r06-q1', 'r06-t1-audit'],
      ['r06-q2', 'r06-t1-audit'],
      ['r06-q3', 'r06-t2-digest'],
      ['r9-q1', 'r09-t1-audit'],
      ['r9-q2', 'r09-t1-audit'],
      ['r9-q3', 'r09-t2-digest'],
      ['r09-q1', 'r09-t1-audit'],
      ['r09-q2', 'r09-t1-audit'],
      ['r09-q3', 'r09-t2-digest']
    ];
    if (!candidate || typeof candidate !== 'object') return candidate;
    const rawSolved = candidate.solvedQuestions && typeof candidate.solvedQuestions === 'object'
      ? { ...candidate.solvedQuestions }
      : {};
    const rawHints = candidate.revealedHints && typeof candidate.revealedHints === 'object'
      ? { ...candidate.revealedHints }
      : {};

    LEGACY_KEY_MAPS.forEach(([legacyKey, nextKey]) => {
      if (rawSolved[legacyKey]) {
        rawSolved[nextKey] = true;
      }
      if (Object.prototype.hasOwnProperty.call(rawSolved, legacyKey)) {
        delete rawSolved[legacyKey];
      }
      if (rawHints[legacyKey]) {
        rawHints[nextKey] = true;
      }
      if (Object.prototype.hasOwnProperty.call(rawHints, legacyKey)) {
        delete rawHints[legacyKey];
      }
    });

    const solvedKeys = Object.keys(rawSolved).filter((k) => rawSolved[k]);
    const hasPostRoom00 = solvedKeys.some((k) => /^r(?:0?[1-9])-(?:q|t)/i.test(k));
    if (hasPostRoom00) {
      rawSolved['r00-t1-audit'] = true;
      rawSolved['r00-t2-digest'] = true;
      rawSolved['r00-t3-pow'] = true;
    }
    const hasPostRoom03 = solvedKeys.some((k) => /^r(?:0?[4-9])-(?:q|t)/i.test(k));
    if (hasPostRoom03) {
      rawSolved['r03-t1-audit'] = true;
      rawSolved['r03-t2-digest'] = true;
      rawSolved['r03-t3-pow'] = true;
    }
    const hasPostRoom05 = solvedKeys.some((k) => /^r(?:0?[6-9])-(?:q|t)/i.test(k));
    if (hasPostRoom05) {
      rawSolved['r05-t1-audit'] = true;
      rawSolved['r05-t2-digest'] = true;
      rawSolved['r05-t3-pow'] = true;
    }

    // Preserve sequential access for learners who already progressed beyond an upgraded room.
    [1, 2, 4, 6, 7, 8, 9].forEach((n) => {
      const hasLaterProgress = solvedKeys.some((k) => {
        const match = /^r0?([1-9])-(?:q|t)/i.exec(k);
        return match && Number(match[1]) > n;
      });
      if (hasLaterProgress) {
        rawSolved['r0' + n + '-t1-audit'] = true;
        rawSolved['r0' + n + '-t2-digest'] = true;
        rawSolved['r0' + n + '-t3-pow'] = true;
      }
    });

    const rawVerified = candidate.verifiedSolves && typeof candidate.verifiedSolves === 'object'
      ? { ...candidate.verifiedSolves }
      : {};
    LEGACY_KEY_MAPS.forEach(([legacyKey, nextKey]) => {
      if (rawVerified[legacyKey]) rawVerified[nextKey] = true;
      if (Object.prototype.hasOwnProperty.call(rawVerified, legacyKey)) delete rawVerified[legacyKey];
    });

    return {
      ...candidate,
      solvedQuestions: rawSolved,
      verifiedSolves: rawVerified,
      revealedHints: rawHints
    };
  }

  function distrustVerifiedArtifacts(artifacts) {
    const source = artifacts && typeof artifacts === 'object' ? artifacts : {};
    const next = {};
    Object.entries(source).forEach(([roomId, item]) => {
      if (!item || typeof item !== 'object') return;
      next[roomId] = {
        ...item,
        receiptVerified: null,
        status: item.receipt ? 'unverified' : (item.status === 'verified' ? 'unverified' : (item.status || 'unverified'))
      };
    });
    return next;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const migrated = window.AgentBox.DrillCheckpoint && typeof window.AgentBox.DrillCheckpoint.migrateState === 'function'
        ? window.AgentBox.DrillCheckpoint.migrateState(JSON.parse(raw))
        : JSON.parse(raw);
      const parsed = normalizeRoom00Progress(migrated && typeof migrated === 'object' ? migrated : {});
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        milestones: { ...base.milestones, ...((parsed && parsed.milestones) || {}) },
        targetChecks: { ...base.targetChecks, ...(parsed.targetChecks || {}) },
        experiments: Array.isArray(parsed.experiments) ? parsed.experiments : base.experiments,
        verifiedArtifacts: distrustVerifiedArtifacts({ ...base.verifiedArtifacts, ...(parsed.verifiedArtifacts || {}) })
      };
    } catch (_) {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    if (!suppressCloudSync && window.AgentBox.CloudSync && typeof window.AgentBox.CloudSync.onLocalSave === 'function') {
      window.AgentBox.CloudSync.onLocalSave(state);
    }
  }

  function cloneState(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function hydrate(nextState) {
    const base = defaultState();
    const incoming = nextState && typeof nextState === 'object' ? nextState : {};
    const migrated = window.AgentBox.DrillCheckpoint && typeof window.AgentBox.DrillCheckpoint.migrateState === 'function'
      ? window.AgentBox.DrillCheckpoint.migrateState(incoming)
      : incoming;
    const parsed = normalizeRoom00Progress(migrated);
    state = {
      ...base,
      ...parsed,
      milestones: { ...base.milestones, ...(parsed.milestones || {}) },
      solvedChoices: { ...base.solvedChoices, ...(parsed.solvedChoices || {}) },
      solvedSubmissions: { ...base.solvedSubmissions, ...(parsed.solvedSubmissions || {}) },
      verifiedSolves: { ...base.verifiedSolves, ...(parsed.verifiedSolves || {}) },
      gradeExplanations: { ...base.gradeExplanations, ...(parsed.gradeExplanations || {}) },
      targetChecks: { ...base.targetChecks, ...(parsed.targetChecks || {}) },
      experiments: Array.isArray(parsed.experiments) ? parsed.experiments : base.experiments,
      verifiedArtifacts: distrustVerifiedArtifacts({ ...base.verifiedArtifacts, ...(parsed.verifiedArtifacts || {}) })
    };
    suppressCloudSync = true;
    save();
    suppressCloudSync = false;
    window.AgentBox.Sound.setEnabled(state.soundEnabled);
  }

  function distrustClientReceiptFlags() {
    state.verifiedArtifacts = distrustVerifiedArtifacts(state.verifiedArtifacts);
    save();
  }

  function updateStreak() {
    const today = new Date().toISOString().slice(0, 10);
    if (state.lastActiveDate !== today) {
      const prev = new Date(state.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / 86400000);
      state.streakDays = diffDays === 1 ? state.streakDays + 1 : 1;
      state.lastActiveDate = today;
      save();
    }
  }

  function normalizeRoomId(roomId) {
    const raw = String(roomId || '').trim().toLowerCase();
    if (/^beginner-0[1-9]$/.test(raw)) return raw;
    const beginner = raw.match(/^beginner-?0([1-9])$/);
    if (beginner) return `beginner-0${beginner[1]}`;
    if (/^builder-0[1-9]$/.test(raw)) return raw;
    const builder = raw.match(/^builder-?0([1-9])$/);
    if (builder) return `builder-0${builder[1]}`;
    const match = raw.match(/^(?:room-)?0([0-9])$/);
    return match ? `room-0${match[1]}` : null;
  }

  function reloadFromStorage() {
    if (typeof localStorage === 'undefined') return state;
    state = load();
    return state;
  }

  function getRoomProgressForState(room, progress) {
    if (!room) return { solved: 0, total: 3, pct: 0, complete: false };
    if (progress && typeof progress === 'object' && !progress.solvedQuestions) {
      const shortKey = String(room.id || '').replace(/^room-/, '');
      const entry = progress[room.id] || progress[shortKey];
      if (entry && typeof entry === 'object') {
        const total = Number.isFinite(Number(entry.total)) ? Number(entry.total) : 3;
        const solvedRaw = Number.isFinite(Number(entry.solved))
          ? Number(entry.solved)
          : (Number.isFinite(Number(entry.completed)) ? Number(entry.completed) : 0);
        const solved = Math.max(0, Math.min(total, solvedRaw));
        return {
          solved,
          total,
          pct: total ? Math.round((solved / total) * 100) : 0,
          complete: total > 0 && solved >= total
        };
      }
    }
    const normalizedProgress = (progress && typeof progress === 'object' && progress.solvedQuestions)
      ? normalizeRoom00Progress(progress)
      : null;
    const solvedMap = normalizedProgress
      ? normalizedProgress.solvedQuestions
      : (state.solvedQuestions || {});
    let total = 0;
    let solved = 0;
    (room.tasks || []).forEach(t => {
      (t.questions || []).forEach(q => {
        total++;
        if (solvedMap[q.id]) solved++;
      });
    });
    return { solved, total, pct: total ? Math.round((solved / total) * 100) : 0, complete: total > 0 && solved === total };
  }

  function roomHasVerifiedAttestation(room, progress) {
    const artifacts = (progress && progress.verifiedArtifacts) || state.verifiedArtifacts || {};
    const saved = room && artifacts[room.id];
    return Boolean(saved && saved.receipt && saved.receipt.signature && saved.receiptVerified === true);
  }

  function gradedQuestionIdsForRoom(room) {
    const registry = window.AgentBox && window.AgentBox.ROOM_REGISTRY;
    if (registry && typeof registry.gradedQuestionIdsFor === 'function') {
      const ids = registry.gradedQuestionIdsFor(room && room.id);
      if (ids.length) return ids;
    }
    const ids = [];
    (room && room.tasks ? room.tasks : []).forEach((task) => {
      (task.questions || []).forEach((question) => {
        if (question && question.id && question.type !== 'pow') ids.push(question.id);
      });
    });
    if (room && String(room.id || '').startsWith('beginner-')) {
      ids.push(String(room.id).replace('beginner-', 'b') + '-lab');
    }
    return ids;
  }

  function getVerifiedRoomProgressForState(room, progress) {
    if (!room) return { solved: 0, total: 0, pct: 0, complete: false };
    const required = gradedQuestionIdsForRoom(room);
    if (roomHasVerifiedAttestation(room, progress)) {
      const total = required.length || 2;
      return { solved: total, total, pct: 100, complete: true };
    }
    const verified = (progress && progress.verifiedSolves) || state.verifiedSolves || {};
    let solved = 0;
    required.forEach((id) => {
      if (verified[id]) solved += 1;
    });
    const total = required.length;
    return { solved, total, pct: total ? Math.round((solved / total) * 100) : 0, complete: total > 0 && solved === total };
  }

  function getRoomProgress(room) {
    return getRoomProgressForState(room, state);
  }

  function getRoomGateState(roomId, progress) {
    const normalized = normalizeRoomId(roomId);
    const rooms = (window.AgentBox && window.AgentBox.DATA && Array.isArray(window.AgentBox.DATA.rooms))
      ? window.AgentBox.DATA.rooms
      : [];
    const room = normalized ? rooms.find(r => r.id === normalized) : null;
    if (!normalized || !room) {
      return { status: 'LOCKED', blockedByRoomId: null, completed: 0, total: 3, remaining: 3 };
    }
    const own = getVerifiedRoomProgressForState(room, progress);
    if (normalized.startsWith('beginner-') || normalized.startsWith('builder-')) {
      const completed = own.solved;
      const total = own.total;
      const remaining = Math.max(0, total - completed);
      return {
        status: (total > 0 && completed >= total) ? 'COMPLETE' : 'UNLOCKED',
        blockedByRoomId: null,
        completed,
        total,
        remaining
      };
    }
    if (normalized === 'room-00') {
      const completed = own.solved;
      const total = own.total;
      const remaining = Math.max(0, total - completed);
      return {
        status: (total > 0 && completed >= total) ? 'COMPLETE' : 'UNLOCKED',
        blockedByRoomId: null,
        completed,
        total,
        remaining
      };
    }
    const num = parseInt(normalized.slice(-2), 10);
    const prevId = `room-0${num - 1}`;
    const prevRoom = rooms.find(r => r.id === prevId);
    const prev = getVerifiedRoomProgressForState(prevRoom, progress);
    if (!(prev.total > 0 && prev.solved >= prev.total)) {
      const completed = prev.solved;
      const total = prev.total;
      const remaining = Math.max(0, total - completed);
      return {
        status: 'LOCKED',
        blockedByRoomId: prevId,
        completed,
        total,
        remaining
      };
    }
    const completed = own.solved;
    const total = own.total;
    const remaining = Math.max(0, total - completed);
    return {
      status: (total > 0 && completed >= total) ? 'COMPLETE' : 'UNLOCKED',
      blockedByRoomId: null,
      completed,
      total,
      remaining
    };
  }

  function getOverallProgress() {
    const rooms = (window.AgentBox.DATA && window.AgentBox.DATA.rooms) || [];
    let totalQ = 0;
    let solvedQ = 0;
    let completedRooms = 0;
    rooms.forEach(r => {
      const p = getRoomProgress(r);
      totalQ += p.total;
      solvedQ += p.solved;
      if (p.complete) completedRooms++;
    });
    return {
      solvedQ,
      totalQ,
      completedRooms,
      totalRooms: rooms.length,
      pct: totalQ ? Math.round((solvedQ / totalQ) * 100) : 0
    };
  }

  function getRankInfo() {
    const ranks = (window.AgentBox.DATA && window.AgentBox.DATA.ranks) || [{ badge: '', name: 'Observer', minXp: 0 }];
    let current = ranks[0];
    let next = ranks[1] || null;
    for (let i = 0; i < ranks.length; i++) {
      if (state.xp >= ranks[i].minXp) {
        current = ranks[i];
        next = ranks[i + 1] || null;
      }
    }
    let pctToNext = 100;
    if (next) {
      const span = next.minXp - current.minXp;
      pctToNext = Math.min(100, Math.max(0, Math.round(((state.xp - current.minXp) / span) * 100)));
    }
    return { current, next, pctToNext };
  }

  function awardBadge(badgeId) {
    if (state.unlockedBadges[badgeId]) return null;
    const badge = ((window.AgentBox.DATA && window.AgentBox.DATA.badges) || []).find(b => b.id === badgeId);
    if (!badge) return null;
    state.unlockedBadges[badgeId] = new Date().toISOString();
    state.xp += badge.xp;
    save();
    window.AgentBox.Sound.play('badge');
    window.AgentBox.App && window.AgentBox.App.toast(`🏆 Badge Unlocked: ${badge.name}`, badge.desc);
    return badge;
  }

  function applyVerifiedSolves(verified) {
    const incoming = verified && typeof verified === 'object' ? verified : {};
    state.verifiedSolves = {};
    Object.keys(incoming).forEach((id) => {
      if (incoming[id]) {
        state.verifiedSolves[id] = true;
        state.solvedQuestions[id] = true;
      }
    });
    save();
  }

  function markQuestionSolved(question, room, meta = {}) {
    if (room && typeof getRoomGateState === 'function') {
      const gate = getRoomGateState(room.id);
      if (gate && gate.status === 'LOCKED') {
        window.AgentBox.App && window.AgentBox.App.toast
          && window.AgentBox.App.toast('Read-only preview', 'Submission stays locked until the previous room is complete.', 'err');
        return false;
      }
    }
    if (state.solvedQuestions[question.id]) return false;
    state.solvedQuestions[question.id] = true;
    if (meta && Number.isInteger(meta.selectedIndex)) {
      state.solvedChoices = state.solvedChoices || {};
      state.solvedChoices[question.id] = meta.selectedIndex;
    }
    if (meta && typeof meta.submission === 'string') {
      state.solvedSubmissions = state.solvedSubmissions || {};
      state.solvedSubmissions[question.id] = meta.submission;
    }
    if (meta && meta.verified) {
      state.verifiedSolves = state.verifiedSolves || {};
      state.verifiedSolves[question.id] = true;
    }
    const hintPenalty = state.revealedHints[question.id] ? 10 : 0;
    const earned = Math.max(10, question.xp - hintPenalty);
    state.xp += earned;
    save();
    window.AgentBox.Sound.play('success');
    const readiness = question && question.type === 'readiness';
    window.AgentBox.App && window.AgentBox.App.toast(
      readiness ? '✓ Conceptual readiness confirmed' : '✓ Target Captured',
      readiness
        ? 'Checking boxes only confirms readiness prior to cloning the repo.'
        : 'Checkpoint recorded locally.'
    );

    // First blood badge
    awardBadge('first-blood');

    // Practice completion stays local. Verified room badges unlock only from CI receipts.
    maybeAwardVerifiedBadges();
    return true;
  }

  function revealHint(questionId) {
    if (!state.revealedHints[questionId]) {
      state.revealedHints[questionId] = true;
      save();
    }
  }

  function setMilestoneStatus(id, status) {
    state.milestones[id] = status;
    save();
  }

  function setTargetCheck(key, val) {
    state.targetChecks[key] = !!val;
    save();
  }

  function addExperiment(name) {
    if (!name.trim()) return;
    state.experiments.unshift({
      id: 'exp-' + Date.now(),
      name: name.trim(),
      lastProgress: new Date().toISOString().slice(0, 10),
      status: 'Active'
    });
    save();
  }

  function touchExperiment(id, status) {
    const exp = state.experiments.find(e => e.id === id);
    if (!exp) return;
    if (status) exp.status = status;
    if (status !== 'Dead') exp.lastProgress = new Date().toISOString().slice(0, 10);
    save();
  }

  function deleteExperiment(id) {
    state.experiments = state.experiments.filter(e => e.id !== id);
    save();
  }

  function roomHasVerifiedReceipt(roomId) {
    const item = state.verifiedArtifacts && state.verifiedArtifacts[roomId];
    return Boolean(item && item.receipt && item.receipt.signature && item.receiptVerified === true && item.url);
  }

  function maybeAwardVerifiedBadges() {
    const rooms = (window.AgentBox.DATA && window.AgentBox.DATA.rooms) || [];
    rooms.forEach((room) => {
      if (room.badgeId && roomHasVerifiedReceipt(room.id)) awardBadge(room.badgeId);
    });
    const ciRooms = rooms.filter((room) => /^room-0[0-9]$/.test(String(room.id || '')));
    if (ciRooms.length && ciRooms.every((room) => roomHasVerifiedReceipt(room.id))) {
      awardBadge('playbook-master');
    }
  }

  function setVerifiedArtifact(roomId, artifact) {
    if (!roomId || !artifact || !artifact.url) return;
    state.verifiedArtifacts = state.verifiedArtifacts || {};
    state.verifiedArtifacts[roomId] = {
      url: String(artifact.url),
      repoUrl: String(artifact.repoUrl || ''),
      workflowRunUrl: String(artifact.workflowRunUrl || artifact.url),
      commitSha: String(artifact.commitSha || ''),
      type: String(artifact.type || 'workflow'),
      verifiedAt: artifact.verifiedAt || new Date().toISOString(),
      status: artifact.receipt ? 'verified' : 'unverified',
      receipt: artifact.receipt || null,
      receiptVerified: artifact.receiptVerified === true ? true : (artifact.receiptVerified === false ? false : null),
      owner: String(artifact.owner || ''),
      repo: String(artifact.repo || ''),
      runId: String(artifact.runId || '')
    };
    maybeAwardVerifiedBadges();
    save();
  }

  function getVerifiedArtifact(roomId) {
    return (state.verifiedArtifacts && state.verifiedArtifacts[roomId]) || null;
  }

  function addWeeklyReview(review) {
    state.weeklyReviews.unshift({
      id: 'rev-' + Date.now(),
      date: new Date().toISOString().slice(0, 10),
      ...review
    });
    state.xp += 40;
    save();
    window.AgentBox.Sound.play('success');
    window.AgentBox.App && window.AgentBox.App.toast('Sunday Review Logged', 'Operating rhythm maintained.');
  }

  function generateChiefOfStaffMarkdown() {
    const rank = getRankInfo();
    const overall = getOverallProgress();
    const lines = [
      `# SpaceEggz Status Update (Operator)`,
      `- **Date:** ${new Date().toISOString().slice(0, 10)}`,
      `- **SpaceEggz progress:** ${rank.current.name} (${overall.completedRooms}/${overall.totalRooms} Rooms Complete)`,
      ``,
      `## Progress Tracker`,
      ...((window.AgentBox.DATA && window.AgentBox.DATA.milestones) || []).map(m => {
        const room = ((window.AgentBox.DATA && window.AgentBox.DATA.rooms) || []).find((r) => r.id === m.roomId);
        const progress = room ? getRoomProgress(room) : { solved: 0, complete: false };
        const st = progress.complete ? 'Done' : (progress.solved > 0 ? 'In progress' : 'Not started');
        const box = st === 'Done' ? '[x]' : '[ ]';
        return m.due
          ? `- ${box} **${m.title}** (Due ${m.due}) — _${st}_`
          : `- ${box} **${m.title}** — _${st}_`;
      }),
      ``,
      `## 1% Target Readiness`,
      `- [${state.targetChecks.routines3 ? 'x' : ' '}] Three routines used weekly, each with a real harness`,
      `- [${state.targetChecks.evalsAndCost ? 'x' : ' '}] Each routine has an eval set, pass mark, and known cost per successful run`,
      `- [${state.targetChecks.rebuiltOne ? 'x' : ' '}] At least one routine rebuilt/improved due to eval or telemetry`
    ];
    if (state.weeklyReviews.length) {
      const latest = state.weeklyReviews[0];
      lines.push(
        ``,
        `## Latest Weekly Engineering Review (${latest.date})`,
        `- **Built:** ${latest.built}`,
        `- **What Broke:** ${latest.broke}`,
        `- **Cost & Retries:** ${latest.costRetries}`,
        `- **Next Week Target:** ${latest.nextTarget}`
      );
    }
    return lines.join('\n');
  }

  function exportJson() {
    return JSON.stringify(state, null, 2);
  }

  function importJson(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    const base = defaultState();
    hydrate({ ...base, ...parsed });
    distrustClientReceiptFlags();
    if (window.AgentBox.CloudSync && typeof window.AgentBox.CloudSync.onLocalSave === 'function') {
      window.AgentBox.CloudSync.onLocalSave(state);
    }
    if (window.AgentBox.App && typeof window.AgentBox.App.hydrateLocalReceipts === 'function') {
      window.AgentBox.App.hydrateLocalReceipts(true);
    }
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  function hasMeaningfulProgress(candidate = state) {
    if (!candidate) return false;
    return Boolean(
      (candidate.xp || 0) > 0 ||
      Object.keys(candidate.solvedQuestions || {}).length ||
      Object.keys(candidate.unlockedBadges || {}).length ||
      (candidate.weeklyReviews || []).length ||
      Object.values(candidate.targetChecks || {}).some(Boolean) ||
      Object.keys(candidate.verifiedArtifacts || {}).length
    );
  }

  // Init streak & audio
  updateStreak();
  window.AgentBox.Sound.setEnabled(state.soundEnabled);

  return {
    getState: () => state,
    exportState: () => cloneState(state),
    hydrate,
    distrustClientReceiptFlags,
    hasMeaningfulProgress,
    save,
    normalizeRoomId,
    normalizeRoom00Progress,
    reloadFromStorage,
    getRoomProgress,
    getRoomGateState,
    getVerifiedRoomProgressForState,
    getOverallProgress,
    getRankInfo,
    awardBadge,
    markQuestionSolved,
    applyVerifiedSolves,
    revealHint,
    setMilestoneStatus,
    setTargetCheck,
    addExperiment,
    touchExperiment,
    deleteExperiment,
    setVerifiedArtifact,
    getVerifiedArtifact,
    roomHasVerifiedReceipt,
    addWeeklyReview,
    formatDaysAgo: window.AgentBox.formatDaysAgo,
    generateChiefOfStaffMarkdown,
    exportJson,
    importJson,
    resetAll,
    toggleSound: () => {
      state.soundEnabled = !state.soundEnabled;
      window.AgentBox.Sound.setEnabled(state.soundEnabled);
      save();
      return state.soundEnabled;
    }
  };
})();

window.AgentBox.getRoomGateState = window.AgentBox.Store.getRoomGateState;
