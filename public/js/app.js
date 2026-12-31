/* ==========================================================================
   AGENTBOX // Main SPA Router & View Renderer
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.App = (function () {
  let currentView = 'dashboard';
  let activeRoomId = 'room-01';
  let powRoomId = 'room-00';
  let operatorHandle = 'me';
  let operatorProfileState = { loading: false, error: '', profile: null };
  let difficultyFilter = 'All';
  let codexFilter = 'All';
  const collapsedTasks = {};
  let applyingRoute = false;
  let renderedRoute = null;
  let pendingProgrammaticRoute = null;
  let routeCleanupCount = 0;
  let gateLockBanner = null;
  let activeTrack = null;
  let roomPreviewLocked = false;
  let labLoadError = null;
  let moduleLoadInFlight = null;
  const loadedScripts = {};

  function formatRoomCode(roomId) {
    const raw = String(roomId || '').trim().toLowerCase();
    const beginner = raw.match(/^beginner-0([1-9])$/);
    if (beginner) return `BEGINNER-0${beginner[1]}`;
    const match = raw.match(/^(?:room-)?0([0-9])$/);
    return match ? `ROOM-0${match[1]}` : String(roomId || '').toUpperCase();
  }

  function registryApi() {
    return window.AgentBox.ROOM_REGISTRY || null;
  }

  function learningPathEffortLabel() {
    const reg = registryApi();
    const hours = (reg && typeof reg.curriculumHours === 'function') ? reg.curriculumHours() : null;
    const beginnerCount = (reg && typeof reg.roomsForTrack === 'function') ? reg.roomsForTrack('beginner').length : 3;
    const builderCount = (reg && typeof reg.roomsForTrack === 'function') ? reg.roomsForTrack('builder').length : 8;
    const foundationsCount = (reg && reg.foundationsStage && reg.foundationsStage.moduleCount) || 5;
    const parts = [
      `${beginnerCount} Beginner Lessons`,
      `${foundationsCount} Foundations Primer Modules`,
      `${builderCount} Builder Lessons`,
      '10 Production Rooms (ROOM-00–09)'
    ];
    if (hours && hours.beginnerTotalMinutes) {
      parts.push(`Beginner lessons: about ${hours.beginnerTotalMinutes[0]}–${hours.beginnerTotalMinutes[1]} minutes`);
    }
    if (hours && hours.builderTotalMinutes) {
      parts.push(`Builder lessons: about ${hours.builderTotalMinutes[0]}–${hours.builderTotalMinutes[1]} minutes`);
    }
    if (hours && hours.productionTotalHours) {
      parts.push(`Security rooms ROOM-00 through ROOM-09: about ${hours.productionTotalHours[0]}–${hours.productionTotalHours[1]} hours`);
    }
    return parts.join(' · ');
  }

  function registryRoom(roomId) {
    const reg = registryApi();
    if (!reg || typeof reg.roomById !== 'function') return null;
    try {
      return reg.roomById(roomId);
    } catch (_) {
      return null;
    }
  }

  function roomRoute(roomId) {
    const room = registryRoom(roomId);
    if (room && room.routes && room.routes.room) return room.routes.room;
    const beginner = String(roomId || '').match(/^beginner-0([1-9])$/);
    if (beginner) return `/beginner/0${beginner[1]}`;
    const builder = String(roomId || '').match(/^builder-0([1-9])$/);
    if (builder) return `/builder/0${builder[1]}`;
    const num = String(roomId || 'room-00').replace('room-', '');
    return `/room/${num}`;
  }

  function isBeginnerRoom(roomId) {
    return String(roomId || '').startsWith('beginner-');
  }

  function isBuilderRoom(roomId) {
    return String(roomId || '').startsWith('builder-');
  }

  function isPracticeRoom(roomId) {
    return isBeginnerRoom(roomId) || isBuilderRoom(roomId);
  }

  function catalogRooms() {
    const DATA = window.AgentBox.DATA || {};
    const reg = registryApi();
    if (reg && Array.isArray(reg.rooms)) {
      return reg.rooms.map((identity) => {
        const content = (DATA.rooms || []).find((room) => room.id === identity.id) || {};
        return {
          ...content,
          ...identity,
          title: identity.title,
          subtitle: identity.summary || content.subtitle,
          durationLabel: identity.durationLabel || content.durationLabel,
          disclaimer: identity.disclaimer || content.disclaimer,
          careerCard: content.careerCard
            ? {
                ...content.careerCard,
                resumeBullet: identity.careerTemplate || content.careerCard.resumeBullet
              }
            : content.careerCard
        };
      });
    }
    return DATA.rooms || [];
  }

  function registryRow(roomId, surface) {
    return typeof window.AgentBox.roomProject === 'function'
      ? window.AgentBox.roomProject(roomId, surface)
      : null;
  }

  function registryTitle(room, surface) {
    const row = room && registryRow(room.id || room, surface || 'learning-path');
    return (row && row.title) || (room && room.title) || '';
  }

  function registryPillar(room) {
    const row = room && registryRow(room.id, 'learning-path');
    return (row && row.pillar) || (room && room.pillar) || '';
  }

  function milestoneTitle(milestone) {
    const row = milestone && registryRow(milestone.roomId, 'milestone');
    if (row && row.title) {
      const room = window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.roomById(milestone.roomId);
      if (room) {
        return room.track === 'beginner'
          ? `${room.code}: ${room.title}`
          : `Room ${String(room.order).padStart(2, '0')}: ${room.title}`;
      }
    }
    return milestone && milestone.title ? milestone.title : '';
  }

  function buildGateLockMessage(targetRoomId, gate) {
    if (!gate || !gate.blockedByRoomId) {
      return 'Unknown room route. Choose an unlocked room on the Learning Path to continue sequentially.';
    }
    const targetCode = formatRoomCode(targetRoomId);
    const prevCode = formatRoomCode(gate.blockedByRoomId);
    return `${targetCode} is locked. Complete ${prevCode} (${gate.completed}/${gate.total} done — ${gate.remaining}/${gate.total} remaining) to continue sequentially.`;
  }

  // Optional private privacy-request inbox. Leave empty until configured;
  // when non-empty, #/privacy renders a private mailto link automatically.
  const PRIVACY_CONTACT_EMAIL = 'privacy@spaceeggz.com';
  // Governing law jurisdiction for #/terms (adjust here if needed).
  const TERMS_GOVERNING_LAW = 'State of Colorado, United States';

  const HASH_VIEWS = {
    'command-hq': 'dashboard',
    'start-here': 'start',
    'learning-path': 'rooms',
    rooms: 'rooms',
    beginner: 'rooms',
    builder: 'rooms',
    intermediate: 'rooms',
    mastery: 'rooms',
    'ops-tracker': 'tracker',
    tracker: 'tracker',
    'field-manual': 'codex',
    badges: 'codex',
    codex: 'codex',
    foundations: 'foundations',
    primer: 'foundations',
    capstone: 'capstone',
    privacy: 'privacy',
    terms: 'terms',
    contact: 'contact',
    about: 'about',
    faq: 'faq',
    glossary: 'glossary',
    placement: 'placement',
    portfolio: 'portfolio'
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const optionOrders = {};
  function optionOrder(q) {
    if (!optionOrders[q.id]) {
      const order = q.options.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      optionOrders[q.id] = order;
    }
    return optionOrders[q.id];
  }

  function formatDueTag(due) {
    const raw = String(due || '').trim();
    if (!raw) return '';
    if (/^jun 30 target$/i.test(raw)) return 'DUE JUN 30, 2027';
    const months = {
      jan: 'JAN', feb: 'FEB', mar: 'MAR', apr: 'APR', may: 'MAY', jun: 'JUN',
      jul: 'JUL', aug: 'AUG', sep: 'SEP', oct: 'OCT', nov: 'NOV', dec: 'DEC'
    };
    const formatted = raw.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi, (token) => {
      return months[token.slice(0, 3).toLowerCase()] || token.toUpperCase();
    });
    return `DUE ${formatted.toUpperCase()}`;
  }

  function normalizePath(route) {
    let raw = String(route || '');
    const hashIdx = raw.indexOf('#');
    if (hashIdx >= 0) raw = raw.slice(0, hashIdx);
    const queryIdx = raw.indexOf('?');
    if (queryIdx >= 0) raw = raw.slice(0, queryIdx);
    if (raw.startsWith('#')) raw = raw.slice(1);
    raw = raw.replace(/^\/+/, '').replace(/\/+$/, '');
    return raw ? `/${raw}` : '/';
  }

  function parseHash(hash) {
    const path = String(hash || '')
      .replace(/^#/, '')
      .replace(/^\//, '')
      .split('?')[0]
      .replace(/\/+$/, '');
    if (!path) return { view: 'dashboard', roomId: null, handle: null, track: null };
    const beginnerMatch = path.match(/^beginner\/0([1-3])$/);
    if (beginnerMatch) return { view: 'room', roomId: `beginner-0${beginnerMatch[1]}`, handle: null, track: 'beginner' };
    if (/^beginner(?:\/|$)/i.test(path) && path !== 'beginner') {
      return { view: 'not-found', roomId: null, handle: null, track: 'beginner' };
    }
    const builderMatch = path.match(/^builder\/0([1-8])$/);
    if (builderMatch) return { view: 'room', roomId: `builder-0${builderMatch[1]}`, handle: null, track: 'builder' };
    if (/^builder(?:\/|$)/i.test(path) && path !== 'builder') {
      return { view: 'not-found', roomId: null, handle: null, track: 'builder' };
    }
    const powMatch = path.match(/^room\/(?:room-)?0([0-9])\/pow$/);
    if (powMatch) return { view: 'pow', roomId: `room-0${powMatch[1]}`, handle: null, track: null };
    const roomMatch = path.match(/^room\/(?:room-)?0([0-9])$/);
    if (roomMatch) return { view: 'room', roomId: `room-0${roomMatch[1]}`, handle: null, track: null };
    if (/^room(?:\/|$)/i.test(path)) return { view: 'not-found', roomId: null, handle: null, track: null };
    const operatorMatch = path.match(/^operator\/([^/]+)$/);
    if (operatorMatch) {
      return { view: 'operator', roomId: null, handle: decodeURIComponent(operatorMatch[1]) };
    }
    const publicMatch = path.match(/^u\/([^/]+)$/);
    if (publicMatch) return { view: 'public-profile', roomId: null, handle: decodeURIComponent(publicMatch[1]) };
    if (HASH_VIEWS[path]) {
      const track = (path === 'beginner' || path === 'builder' || path === 'intermediate' || path === 'mastery') ? path : null;
      return { view: HASH_VIEWS[path], roomId: null, handle: null, track };
    }
    return { view: 'not-found', roomId: null, handle: null, track: null };
  }

  function pathForState() {
    if (currentView === 'pow') {
      const room = registryRoom(powRoomId || activeRoomId || 'room-00');
      if (room && room.routes && room.routes.pow) return room.routes.pow;
      const num = String(powRoomId || activeRoomId || 'room-00').replace('room-', '');
      return `/room/${num}/pow`;
    }
    if (currentView === 'room') {
      return roomRoute(activeRoomId || 'room-00');
    }
    if (currentView === 'start') return '/start-here';
    if (currentView === 'faq') return '/faq';
    if (currentView === 'about') return '/about';
    if (currentView === 'glossary') return '/glossary';
    if (currentView === 'placement') return '/placement';
    if (currentView === 'portfolio') return '/portfolio';
    if (currentView === 'public-profile') return `/u/${encodeURIComponent(operatorHandle || '')}`;
    if (currentView === 'rooms') {
      if (activeTrack === 'beginner') return '/beginner';
      if (activeTrack === 'builder') return '/builder';
      if (activeTrack === 'intermediate') return '/intermediate';
      if (activeTrack === 'mastery') return '/mastery';
      return '/learning-path';
    }
    if (currentView === 'tracker') return '/ops-tracker';
    if (currentView === 'codex') return '/field-manual';
    if (currentView === 'foundations') return '/foundations';
    if (currentView === 'capstone') return '/capstone';
    if (currentView === 'operator') return `/operator/${encodeURIComponent(operatorHandle || 'me')}`;
    if (currentView === 'privacy') return '/privacy';
    if (currentView === 'terms') return '/terms';
    if (currentView === 'contact') return '/contact';
    if (currentView === 'not-found') return normalizePath(readRoute() || '/');
    return '/';
  }

  function hashForState() {
    return pathForState();
  }

  function readRoute() {
    const hash = String((window.location && window.location.hash) || '');
    if (hash.startsWith('#/')) return hash.slice(1);
    return (window.location && window.location.pathname) || '/';
  }

  function currentSearch() {
    return String((window.location && window.location.search) || '');
  }

  function historyApi() {
    return window.history || (typeof history !== 'undefined' ? history : null);
  }

  function applyHistoryUrl(url, replace) {
    const hist = historyApi();
    if (!hist) return;
    if (!replace && typeof hist.pushState === 'function') {
      hist.pushState(null, '', url);
      return;
    }
    if (typeof hist.replaceState === 'function') hist.replaceState(null, '', url);
    else if (typeof hist.pushState === 'function') hist.pushState(null, '', url);
  }

  function writeRoute() {
    if (applyingRoute) return;
    const next = pathForState();
    const current = normalizePath(readRoute());
    if (current !== next || String(window.location.hash || '').startsWith('#/')) {
      pendingProgrammaticRoute = next;
      applyHistoryUrl(next + currentSearch(), false);
    }
  }

  function writeHash() {
    writeRoute();
  }

  function redirectLegacyHash() {
    const hash = String((window.location && window.location.hash) || '');
    if (!hash.startsWith('#/')) return false;
    const rest = hash.slice(1);
    const q = rest.indexOf('?');
    const path = q === -1 ? rest : rest.slice(0, q);
    const hashQuery = q === -1 ? '' : rest.slice(q);
    const search = hashQuery || currentSearch();
    applyHistoryUrl(path + search, true);
    return true;
  }

  function isRecruiterPath(route) {
    const path = normalizePath(route).toLowerCase();
    return path === '/' ||
      path === '/command-hq' ||
      path.startsWith('/capstone') ||
      path.startsWith('/privacy') ||
      path.startsWith('/terms') ||
      path.startsWith('/contact') ||
      (path.startsWith('/operator/') && !path.startsWith('/operator/me'));
  }

  function isStaticPassthrough(pathname) {
    const path = String(pathname || '');
    return path.startsWith('/api/') ||
      path.startsWith('/data/') ||
      path.startsWith('/js/') ||
      path.startsWith('/styles/') ||
      path.startsWith('/.well-known/') ||
      path === '/llms.txt' ||
      path === '/sitemap.xml' ||
      path === '/favicon.ico' ||
      path === '/favicon.svg' ||
      path === '/favicon.png';
  }

  function navigateTo(path, options = {}) {
    const raw = String(path || '/');
    const clean = raw.startsWith('#/') ? raw.slice(1) : raw;
    const next = clean.startsWith('/') ? clean : `/${clean}`;
    pendingProgrammaticRoute = normalizePath(next);
    applyHistoryUrl(next, !!options.replace);
    applyRoute();
  }

  function closeMobileNav() {
    const nav = document.getElementById('primary-nav');
    const toggle = document.getElementById('nav-toggle');
    nav?.classList.remove('is-open');
    toggle?.setAttribute('aria-expanded', 'false');
  }

  function toast(title, body, variant = '') {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const el = document.createElement('div');
    el.className = `toast ${variant}`;
    el.innerHTML = `<div class="toast-title">${title}</div><div>${body}</div>`;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  function syncSoundButton(enabled) {
    const icon = document.getElementById('sound-icon');
    const btn = document.getElementById('toggle-sound');
    if (icon) icon.textContent = enabled ? '🔊' : '🔇';
    if (btn) {
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.setAttribute('aria-label', enabled ? 'Audio on' : 'Audio off');
      btn.setAttribute('title', enabled ? 'Audio on' : 'Audio off');
    }
  }

  function navIsActive(view) {
    const registry = registryApi();
    const path = normalizePath(readRoute() || pathForState());
    if (registry && typeof registry.navViewForPath === 'function') {
      return registry.navViewForPath(path) === view;
    }
    if (view === 'dashboard') return currentView === 'dashboard';
    if (view === 'beginner') return activeTrack === 'beginner' || String(activeRoomId || '').startsWith('beginner-');
    if (view === 'builder') return activeTrack === 'builder' || String(activeRoomId || '').startsWith('builder-');
    if (view === 'intermediate') {
      const room = registryRoom(activeRoomId);
      return activeTrack === 'intermediate' || (room && room.track === 'intermediate' && (currentView === 'room' || currentView === 'pow'));
    }
    if (view === 'mastery') {
      const room = registryRoom(activeRoomId);
      return activeTrack === 'mastery' || (room && room.track === 'mastery' && (currentView === 'room' || currentView === 'pow'));
    }
    if (view === 'rooms') {
      return (currentView === 'rooms' && !activeTrack) || currentView === 'start' || currentView === 'placement';
    }
    if (view === 'codex') return currentView === 'codex' || currentView === 'glossary';
    if (view === 'capstone') return currentView === 'capstone';
    if (view === 'operator') return currentView === 'operator';
    return view === currentView;
  }

  function syncNavActive() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      const on = navIsActive(btn.dataset.view);
      btn.classList.toggle('active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function pinMobileStylesheet() {
    const link = document.querySelector('link[rel="stylesheet"][href="/styles/mobile.css"]');
    if (link && link.parentNode) link.parentNode.appendChild(link);
  }

  function refreshHud() {
    const Store = window.AgentBox.Store;
    const st = Store.getState();
    const rank = Store.getRankInfo();

    applyViewMode();
    document.body?.classList.toggle('route-learning-path', currentView === 'rooms');
    document.body?.classList.toggle('route-ops-tracker', currentView === 'tracker');
    const activePath = normalizePath(readRoute() || pathForState());
    const isRecruiterRoute = isRecruiterPath(activePath);
    const showPracticePills = isSignedIn() && currentViewMode() !== 'dossier' && !isRecruiterRoute;
    if (!showPracticePills) {
      syncSoundButton(st.soundEnabled);
      document.body?.classList.toggle('dossier-view', currentView === 'operator' || currentView === 'pow');
      syncNavActive();
      return;
    }
    const streakEl = document.getElementById('hud-streak');
    const rankEl = document.getElementById('hud-rank');
    const xpEl = document.getElementById('hud-xp');
    const xpFillEl = document.getElementById('hud-xp-fill');
    if (streakEl) streakEl.textContent = `${st.streakDays}d`;
    const verifiedLocal = Object.values(st.verifiedArtifacts || {}).some((item) => item && item.receipt && item.receiptVerified === true);
    const hideCommander = currentView === 'operator' && operatorHandle === 'me' && !verifiedLocal;
    if (rankEl) {
      rankEl.textContent = hideCommander
        ? 'Unverified'
        : `${rank.current.badge} ${rank.current.name}`;
    }
    if (xpEl) xpEl.textContent = 'Local progress';
    if (xpFillEl) xpFillEl.style.width = `${rank.pctToNext}%`;
    syncSoundButton(st.soundEnabled);
    document.body?.classList.toggle('dossier-view', currentView === 'operator' || currentView === 'pow');

    syncNavActive();
  }

  function scrollViewToTop() {
    window.scrollTo(0, 0);
  }

  function isSignedIn() {
    return !!(window.AgentBox.Auth && window.AgentBox.Auth.getUser && window.AgentBox.Auth.getUser());
  }

  function currentViewMode() {
    const getViewMode = window.AgentBox.getViewMode;
    const route = readRoute() || pathForState();
    if (typeof getViewMode === 'function') return getViewMode(route);
    const normalized = normalizePath(route).toLowerCase();
    if (
      normalized.startsWith('/operator/reference') ||
      (normalized.startsWith('/operator/') && !normalized.startsWith('/operator/me'))
    ) {
      return 'dossier';
    }
    return 'practice';
  }

  // Saved practice pill markup lives in memory only, never in DOM attributes,
  // so dossier routes carry no streak / rank / XP strings anywhere in the DOM.
  const practicePillMarkup = new WeakMap();

  function applyViewMode() {
    const mode = currentViewMode();
    const dossier = mode === 'dossier';
    const authenticated = isSignedIn();
    const activePath = normalizePath(readRoute() || pathForState());
    const recruiterRoute = isRecruiterPath(activePath);
    const hidePracticePills = dossier || recruiterRoute || !authenticated;
    if (document.body) {
      document.body.dataset.viewMode = mode;
      document.body.classList.toggle('view-mode-dossier', dossier);
      document.body.classList.toggle('is-authenticated', authenticated);
      document.body.classList.toggle('practice-pills-hidden', hidePracticePills);
    }
    // Hide the "1% OPS" brand subtitle for unauthenticated / recruiter-facing views.
    document.querySelectorAll('.brand-sub').forEach((el) => {
      el.hidden = hidePracticePills;
      if (hidePracticePills) el.setAttribute('aria-hidden', 'true');
      else el.removeAttribute('aria-hidden');
    });
    // Top-nav streak / rank / local progress pills render only for signed-in users outside dossier routes.
    document.querySelectorAll('.topbar-right .streak-pill, .topbar-right .rank-pill').forEach((pill) => {
      pill.hidden = hidePracticePills;
      pill.removeAttribute('data-practice-pill-html');
      pill.removeAttribute('data-practice-pill-title');
      if (hidePracticePills) {
        pill.setAttribute('aria-hidden', 'true');
        if (!practicePillMarkup.has(pill)) {
          practicePillMarkup.set(pill, { html: pill.innerHTML, title: pill.getAttribute('title') || '' });
        }
        pill.innerHTML = '';
        pill.removeAttribute('title');
      } else {
        pill.removeAttribute('aria-hidden');
        const saved = practicePillMarkup.get(pill);
        if (saved) {
          pill.innerHTML = saved.html;
          if (saved.title) pill.setAttribute('title', saved.title);
          practicePillMarkup.delete(pill);
        }
      }
    });
    return mode;
  }

  function publicDossierHandle() {
    return isSignedIn() ? 'me' : 'reference';
  }

  function diffTagClass(diff) {
    if (diff === 'Easy') return 'tag-green';
    if (diff === 'Medium') return 'tag-cyan';
    if (diff === 'Hard') return 'tag-amber';
    return 'tag-red';
  }

  function verifiedArtifactUrl(roomId, state) {
    const saved = state && state.verifiedArtifacts && state.verifiedArtifacts[roomId];
    if (saved && saved.receipt && saved.receiptVerified === true && saved.url) return saved.url;
    return '';
  }

  function powHref(roomId) {
    const room = registryRoom(roomId);
    if (room && room.routes && room.routes.pow) return room.routes.pow;
    if (isPracticeRoom(roomId)) return '';
    const num = String(roomId || 'room-00').replace('room-', '');
    return `/room/${num}/pow`;
  }

  function renderPowButton(room) {
    if (isPracticeRoom(room.id) || !powHref(room.id)) {
      return `<span class="tag tag-muted" data-beginner-no-pow="${escapeHtml(room.id)}">No CI attestation</span>`;
    }
    return `<a class="btn btn-sm btn-cyan" data-view-pow="${escapeHtml(room.id)}" href="${escapeHtml(powHref(room.id))}">View PoW Artifact</a>`;
  }

  /* ========================================================================
     VIEW 1: COMMAND HQ (DASHBOARD)
     ======================================================================== */
  const HOMEPAGE_TRACK_KEY = 'spaceeggz-homepage-track';

  function homepageTrackChoice() {
    try {
      const stored = localStorage.getItem(HOMEPAGE_TRACK_KEY);
      if (stored === 'beginner' || stored === 'intermediate' || stored === 'mastery') return stored;
    } catch (_) {}
    return 'beginner';
  }

  function rememberHomepageTrack(trackId) {
    if (trackId !== 'beginner' && trackId !== 'intermediate' && trackId !== 'mastery') return;
    try { localStorage.setItem(HOMEPAGE_TRACK_KEY, trackId); } catch (_) {}
  }

  function rememberExplanation(questionId, explanation) {
    const Store = window.AgentBox.Store;
    if (!Store || !questionId) return;
    const state = Store.getState();
    state.gradeExplanations = state.gradeExplanations || {};
    state.gradeExplanations[questionId] = String(explanation || '');
    Store.save();
  }

  function homepageTrackCards() {
    const reg = registryApi();
    const tracks = (reg && Array.isArray(reg.tracks)) ? reg.tracks : [];
    const order = (reg && Array.isArray(reg.learningPathOrder) && reg.learningPathOrder.length)
      ? reg.learningPathOrder
      : ['beginner', 'foundations', 'builder', 'intermediate', 'mastery'];
    return order.map((id) => {
      if (id === 'foundations') {
        return `
          <a class="hq-track-card" href="/foundations" data-homepage-choice="foundations" data-foundations-bridge-card>
            <span class="hq-track-choice">Bridge after Beginner</span>
            <strong>Foundations Primer</strong>
            <span class="muted">Python, pytest, Pydantic, HTTP/LLM APIs, CLI forensics, and Git/CI. Take this after Beginner and before Builder; it also prepares you for ROOM-00.</span>
            <span class="mono hq-track-start">5 modules · recommended unless you already know the prerequisites</span>
          </a>
        `;
      }
      const track = tracks.find((item) => item.id === id);
      if (!track) return '';
      const start = registryRow(track.startRoomId, 'learning-path');
      const startTitle = (start && start.title) || '';
      return `
        <a class="hq-track-card" href="${escapeHtml(track.route)}" data-homepage-choice="${escapeHtml(track.id)}" data-homepage-track="${escapeHtml(track.id)}">
          <span class="hq-track-choice">${escapeHtml(track.homepageChoice)}</span>
          <strong>${escapeHtml(track.label)}</strong>
          <span class="muted">${escapeHtml(track.summary)}</span>
          <span class="mono hq-track-start">Starts at ${escapeHtml((start && start.code) || track.startRoomId)} · ${escapeHtml(startTitle)}</span>
        </a>
      `;
    }).join('');
  }

  function renderHomepageChooser() {
    const cards = homepageTrackCards();
    if (!cards.trim()) return '';
    return `
      <section class="hq-track-chooser" data-homepage-chooser>
        <div class="eyebrow">CHOOSE YOUR STARTING TRACK</div>
        <div class="hq-track-grid">
          ${cards}
        </div>
        <p class="muted" data-foundations-chooser-note>After Beginner, complete the <a href="/foundations">Engineering Foundations Primer</a> and the <a href="/builder">Builder track</a> before Intermediate ROOM-00 unless you already know the prerequisites. Use the <a href="/placement">placement diagnostic</a> for an untimed recommendation. It does not unlock rooms.</p>
      </section>
    `;
  }

  function renderDashboard() {
    const t = window.AgentBox.REFERENCE_TELEMETRY || {};
    const cmp = t.comparison || {};
    const pct = (pair, fallbackBase, fallbackHard) => String((pair && pair.baseline) || fallbackBase) + ' <span class="showcase-arrow" aria-hidden="true">→</span> ' + String((pair && pair.hardened) || fallbackHard);
    const usd = (v) => '$' + Number(v).toFixed(6);
    const cost = cmp.costPerTaskUsd || { baseline: 0.004209, hardened: 0.001856 };
    const hwPair = cmp.harnessWallClockP95Ms;
    const hwHardened = Number(t.harnessWallClockP95Ms ?? 17.105).toFixed(3);
    const hwVal = hwPair && Number.isFinite(Number(hwPair.baseline))
      ? Number(hwPair.baseline).toFixed(3) + ' ms <span class="showcase-arrow" aria-hidden="true">→</span> ' + hwHardened + ' ms'
      : hwHardened + ' ms';
    const voPair = cmp.verifierOverheadP95Ms;
    const voHardened = Number(t.verifierOverheadP95Ms ?? 16.961).toFixed(3);
    const voVal = voPair && Number.isFinite(Number(voPair.baseline))
      ? Number(voPair.baseline).toFixed(3) + ' ms <span class="showcase-arrow" aria-hidden="true">→</span> ' + voHardened + ' ms'
      : voHardened + ' ms';
    const lb = t.liveBenchmark;
    const lbRecorded = !!(lb && lb.recorded && Number.isFinite(Number(lb.p95LatencyMs)));
    const lbSubtext = lbRecorded
      ? `${escapeHtml(lb.provider)} · ${escapeHtml(lb.modelId)} · n=${escapeHtml(String(lb.sampleSize))}`
      : 'Pending live API benchmark run (model, tokens, network I/O)';
    const lbValue = lbRecorded ? `P50 ${Number(lb.p50LatencyMs).toFixed(0)} · P95 ${Number(lb.p95LatencyMs).toFixed(0)} · P99 ${Number(lb.p99LatencyMs ?? lb.p95LatencyMs).toFixed(0)} ms` : 'Not recorded';
    const suites = (lb && lb.suites) || [];
    const structured = suites.find((s) => s.suiteId === 'structured_agentic_payload') || null;
    const structuredSubtext = structured
      ? `${escapeHtml(structured.provider)} · ${escapeHtml(structured.modelId)} · n=${escapeHtml(String(structured.sampleSize))} · avg ${Number(structured.avgCompletionTokens).toFixed(2)} completion tokens · schema pass ${Number(structured.schemaPassRatePct).toFixed(0)}% · harness structured blocks ${Number(structured.injectionBlockRatePct).toFixed(0)}% (${Number(structured.injectionStructuredBlockCount)}/${Number(structured.adversarialCases)}) · ${Math.round(100 * (Number(structured.adversarialCases) - Number(structured.injectionAllowCount)) / Number(structured.adversarialCases))}% contained w/ ${Number(structured.injectionRefusalCount)} upstream refusals · 429 retries ${escapeHtml(String(structured.rateLimitRetries))} · $${Number(structured.costPer1kSuccessUsd).toFixed(4)} / 1K runs`
      : 'Structured agentic payload not recorded';
    const structuredValue = structured
      ? `P50 ${Number(structured.p50LatencyMs).toFixed(1)} · P95 ${Number(structured.p95LatencyMs).toFixed(0)} · P99 ${Number(structured.p99LatencyMs).toFixed(0)} ms`
      : 'Not recorded';
    const pm = window.AgentBox.provenance_manifest || {};
    const runId = escapeHtml(pm.workflowRunId || t.workflowRunId || '');
    const runUrl = escapeHtml(pm.workflowRunUrl || t.workflowRunUrl || '');
    const hardenedCases = escapeHtml(cmp.hardenedCases || '60/60');
    const pytestSummary = escapeHtml(window.AgentBox.Provenance ? window.AgentBox.Provenance.pytestSummary() : 'Pending CI Run');
    const shortSha = escapeHtml(String(pm.commitSha || t.commitSha || '').slice(0, 7));
    const cosignUrl = escapeHtml(pm.signingJobUrl || t.cosignProvenanceJobUrl || '');

    const heroStats = `
      <div class="reference-showcase-strip">
        <div class="showcase-live-card" data-live-model-card>
          <div class="showcase-live-header">
            <span class="showcase-kicker">LIVE-MODEL EVALUATION // MEASURED ENDPOINT</span>
            <span class="tag tag-cyan">LIVE API</span>
          </div>
          ${window.AgentBox.Provenance ? window.AgentBox.Provenance.renderBenchmarkSummary() : ''}
          <div class="showcase-metric" data-telemetry="live_model_structured_agentic">
            <div class="showcase-metric-copy">
              <div class="stat-label">STRUCTURED AGENTIC PAYLOAD (AVG 150–350 TOK)</div>
              <div class="showcase-subtext">${structuredSubtext}</div>
            </div>
            <div class="showcase-value showcase-value-wrap">${structuredValue}</div>
          </div>
          <div class="showcase-metric" data-telemetry="live_model_e2e_p95">
            <div class="showcase-metric-copy">
              <div class="stat-label">INGRESS BINARY GATE PROBE (AVG 2 TOK)</div><div class="stat-label">LIVE-MODEL E2E LATENCY</div>
              <div class="showcase-subtext">${lbSubtext}</div>
            </div>
            <div class="showcase-value">${lbValue}</div>
          </div>
        </div>

        <div class="hero-stats reference-showcase" data-reference-showcase>
          <div class="showcase-kicker">DETERMINISTIC FIXTURE COVERAGE // BASELINE VS. HARDENED</div>
          <p class="showcase-note">CI harness telemetry from WestRocky/agentbox-capstone-template run ${runId} at commit ${shortSha} (signed via keyless GitHub OIDC + Sigstore Cosign). Deterministic mocked pytest fixtures — no live LLM API variance. Reference Provenance · Keyless OIDC + Cosign: self-maintained reference pipeline. Not a visitor score.</p>
          ${window.AgentBox.Provenance ? window.AgentBox.Provenance.renderTotals() : ''}
          <div class="showcase-metric" data-telemetry="schema_pass_rate">
            <div class="showcase-metric-copy">
              <div class="stat-label">FIXTURE SCHEMA ASSERTION RATE (MOCKED CORPUS)</div>
              <div class="showcase-subtext">Deterministic fixture corpus: baseline (naive verifier) → hardened</div>
            </div>
            <div class="showcase-value">${pct(cmp.schemaPassRate, '0%', '100%')}</div>
          </div>
          <div class="showcase-metric" data-telemetry="injection_resistance">
            <div class="showcase-metric-copy">
              <div class="stat-label">FIXTURE INJECTION CATCH RATE (MOCKED CORPUS)</div>
              <div class="showcase-subtext">Deterministic fixture corpus: baseline (naive verifier) → hardened</div>
            </div>
            <div class="showcase-value">${pct(cmp.injectionResistance, '25%', '100%')}</div>
          </div>
          <div class="showcase-metric" data-telemetry="hardened_cases">
            <div class="showcase-metric-copy">
              <div class="stat-label">DETERMINISTIC FIXTURE SUITE</div>
              <div class="showcase-subtext">Mocked eval cases, pytest tests &amp; static assertions (run ${runId})</div>
            </div>
            <div class="showcase-value showcase-value-wrap">${hardenedCases} deterministic eval cases (schema_structured_output 15/15, prompt_injection_boundary 20/20, fail_closed_connector 15/15, idempotency_concurrency 10/10) · ${pytestSummary}</div>
          </div>
          <div class="showcase-metric" data-telemetry="harness_wall_clock_p95">
            <div class="showcase-metric-copy">
              <div class="stat-label">HARNESS WALL-CLOCK (P95)</div>
              <div class="showcase-subtext">Deterministic in-memory fixture runtime (no live LLM or network I/O)</div>
            </div>
            <div class="showcase-value">${hwVal}</div>
          </div>
          <div class="showcase-metric" data-telemetry="verifier_overhead_p95">
            <div class="showcase-metric-copy">
              <div class="stat-label">VERIFIER OVERHEAD (P95)</div>
              <div class="showcase-subtext">Schema + policy assertion cost per mocked case</div>
            </div>
            <div class="showcase-value">${voVal}</div>
          </div>
          <div class="hero-actions showcase-links">
            <a class="btn btn-sm btn-cyan" href="${runUrl}" target="_blank" rel="noopener noreferrer">Open Workflow Run</a>
            <a class="btn btn-sm" href="${cosignUrl}" target="_blank" rel="noopener noreferrer">OIDC/Cosign Proof</a>
            <button type="button" class="btn btn-sm" data-nav="capstone">Open Capstone</button>
          </div>
        </div>

        <p class="telemetry-disclaimer" data-telemetry-disclaimer>Telemetry note: Run ${runId} executes deterministic, mocked pytest fixtures (${hardenedCases} deterministic eval cases (schema_structured_output 15/15, prompt_injection_boundary 20/20, fail_closed_connector 15/15, idempotency_concurrency 10/10) · ${pytestSummary}) to verify fail-closed logic and schema enforcement without live LLM API variance. Live-model endpoint latency is measured separately above.</p>
      </div>
    `;

    const Store = window.AgentBox.Store;
    const split = (registryApi() && typeof registryApi().curriculumSplit === 'function')
      ? registryApi().curriculumSplit()
      : { sentence: 'Beginner, then Foundations Primer, then Builder, then the security tracks (Intermediate ROOM-00–03, Mastery ROOM-04–09): 3 beginner lessons, 5 Foundations Primer modules, 8 builder lessons, 4 intermediate rooms, and 6 mastery rooms' };
    const chosenTrackId = homepageTrackChoice();
    const chosenTrack = ((registryApi() && registryApi().tracks) || []).find((track) => track.id === chosenTrackId)
      || ((registryApi() && registryApi().tracks) || [])[0]
      || { id: 'beginner', startRoomId: 'beginner-01', label: 'Beginner' };
    const startRoom = registryRoom(chosenTrack.startRoomId) || registryRoom('beginner-01') || { id: 'beginner-01', code: 'BEGINNER-01' };
    const startGate = Store && typeof Store.getRoomGateState === 'function'
      ? Store.getRoomGateState(startRoom.id)
      : { completed: 0, total: 3 };
    const heroRoomTarget = startRoom.id || 'beginner-01';
    const heroRoomLabel = startGate.completed > 0
      ? `Continue ${startRoom.code} (${startGate.completed}/${startGate.total}) →`
      : `Enter ${startRoom.code} →`;
    const postmortemRoomTarget = heroRoomTarget;
    const postmortemRoomLabel = heroRoomLabel;
    const homepageValue = (registryApi() && registryApi().homepageValueLine)
      || 'Free. Learn to build AI agents, then attack what you built. Beginner runs in your browser. Foundations is a local walkthrough. BUILDER-01 and BUILDER-02 stay in the browser; BUILDER-03 through BUILDER-08 run in your own GitHub repo with CI. After Builder, the security rooms attack the Builder pieces they map to.';
    const homepageStart = (registryApi() && registryApi().homepageStartLine) || 'Start with BEGINNER-01.';
    const homepageHours = (registryApi() && typeof registryApi().curriculumHoursLabel === 'function')
      ? registryApi().curriculumHoursLabel()
      : ((registryApi() && registryApi().curriculumLabel && registryApi().curriculumLabel()) || '');

    return `
      <section class="hero-banner">
        <div class="hero-copy">
          <div class="eyebrow">FREE HANDS-ON ROOMS</div>
          <h1>Learn to build AI agents, then attack them.</h1>
          <p data-homepage-value>${escapeHtml(homepageValue)}</p>
          <p data-homepage-start-line>${escapeHtml(homepageStart)}</p>
          <p data-homepage-track-sequence>${escapeHtml(split.sentence)}</p>
          <p class="muted" data-curriculum-hours>${escapeHtml(homepageHours)}</p>
          <p class="muted" data-completions-practice-records>Completions are practice records, not a certification.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(roomRoute(heroRoomTarget))}" data-open-room="${heroRoomTarget}" data-hq-hero-room-cta>${heroRoomLabel}</a>
          </div>
          <p class="hero-secondary-links">
            <a href="/operator/${escapeHtml(publicDossierHandle())}" data-open-dossier="${publicDossierHandle()}">View example portfolio</a>
            <a href="/portfolio" data-example-completion-record-link>View example completion record</a>
          </p>
          ${renderHomepageChooser()}
          <a class="hero-start-link" href="/start-here">New to SpaceEggz? Start the 4-step orientation →</a>
          <section class="panel hq-prereq-strip" data-hq-prereq-strip>
            <span class="mono">PREREQUISITES:</span> Python 3.12+ · Git &amp; GitHub Actions · JSON Schema / Pydantic · basic REST/LLM API error handling · CLI debugging
            <a class="dossier-link" href="/start-here">Full checklist on Start Here →</a>
            <a class="dossier-link" href="/foundations" data-foundations-offramp>Missing any of these? Complete the Engineering Foundations Primer →</a>
          </section>
          <section class="hq-arch-summary" data-hq-arch-summary>
            <div class="eyebrow">ARCHITECTURAL SUMMARY</div>
            <ul>
              <li><strong>Fail-closed verification.</strong> Eval gates reject skipped, malformed, or unapproved agent actions instead of letting them pass.</li>
              <li><strong>Harnessed tool use.</strong> Approvals, secret hygiene, cryptographic approval gates, and sandbox boundaries sit outside the model so a prompt cannot bypass them.</li>
              <li><strong>Auditable telemetry.</strong> Pass rate, latency, metered eval telemetry, and cost are recorded from CI artifacts so a reviewer can reproduce the result.</li>
            </ul>
          </section>
        </div>

        ${heroStats}
      </section>

      ${window.AgentBox.Capstone ? window.AgentBox.Capstone.renderCallout() : ''}

      <section class="panel" data-completion-records>
        <div class="eyebrow">COMPLETION RECORDS</div>
        <p class="muted">Loading completion records…</p>
      </section>

      <section class="panel postmortem-card" data-postmortem-card>
        <div class="panel-header">
          <div>
            <div class="eyebrow">FAILURE POST-MORTEM // SILENT-SKIP UPSTREAM CONNECTOR BUG</div>
            <h2>Architectural post-mortem</h2>
          </div>
          <span class="tag tag-amber">FAIL-CLOSED</span>
        </div>
        <dl class="postmortem-grid">
          <div>
            <dt>Root Cause</dt>
            <dd>An enterprise upstream ingestion connector returned HTTP <code>401</code>/<code>503</code> or timed out on a degraded/revoked OAuth or API token, and the wrapper coerced the transport fault into <code>items: []</code>—conflating a failed connector with an empty queue.</dd>
          </div>
          <div>
            <dt>Detection Gap &amp; Blast Radius Boundary</dt>
            <dd>Unscanned ingestion window with a false-green health report and zero operator alert; high-severity upstream events went unprocessed while downstream summaries reported normal completion.</dd>
          </div>
          <div>
            <dt>Fail-Closed Invariant</dt>
            <dd>Explicitly separate <code>CONNECTOR_UNREACHABLE</code> / auth-transport faults (<code>status == "BLOCKED"</code>, immediate fail-closed halt + operator alert) from a verified zero-record poll (<code>status == "OK_EMPTY"</code> backed by an authenticated cursor receipt).</dd>
          </div>
          <div>
            <dt>Regression Test</dt>
            <dd>Deterministic disconnect-simulation eval injecting HTTP <code>401</code>, <code>503</code>, and socket timeouts, asserting <code>status == "BLOCKED"</code> (<code>CONNECTOR_UNREACHABLE</code>) while permitting <code>status == "OK_EMPTY"</code> only with a valid authenticated cursor receipt.</dd>
          </div>
        </dl>
        <a class="btn btn-sm" href="${escapeHtml(roomRoute(postmortemRoomTarget))}" data-open-room="${postmortemRoomTarget}" data-hq-postmortem-room-cta>${postmortemRoomLabel}</a>
      </section>

      <section class="panel hq-cta-panel" data-hq-direct-ctas>
        <div>
          <div class="eyebrow">CONTINUE // EXPLORE OR AUDIT</div>
          <h2>Inspect the Proof of Work or start the Learning Path</h2>
          <p class="muted">Review CI-verified artifacts, live-model benchmarks, and control mappings in the Example portfolio, or follow Beginner, Foundations, Builder, and 10 Production Rooms (ROOM-00–09).</p>
        </div>
        <div class="hero-actions hq-continue-actions">
          <a class="btn" href="/start-here" data-nav="start">Start Here Orientation →</a>
          <a class="btn btn-cyan" href="/learning-path" data-nav="rooms">Learning Path →</a>
          <a class="btn" href="/operator/${escapeHtml(publicDossierHandle())}" data-open-dossier="${publicDossierHandle()}">Example portfolio</a>
          <button type="button" class="btn" id="dash-open-attackbox"><kbd>\`</kbd> Open QuickNav</button>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     VIEW 2: LEARNING PATH / ROOMS CATALOG
     ======================================================================== */
  function builderVerifiedRunComplete(room, state) {
    const match = String(room && room.id || '').match(/^builder-0([3-8])$/);
    if (!match) return false;
    const ciId = `bld0${match[1]}-ci`;
    const solved = (state && state.solvedQuestions) || {};
    const verified = (state && state.verifiedSolves) || {};
    if (solved[ciId] || verified[ciId]) return true;
    const Store = window.AgentBox.Store;
    if (Store && typeof Store.getVerifiedRoomProgressForState === 'function') {
      const progress = Store.getVerifiedRoomProgressForState(room, state);
      return Boolean(progress && progress.complete);
    }
    return false;
  }

  function learningPathItemComplete(room) {
    const Store = window.AgentBox.Store;
    if (!Store || !room) return false;
    if (typeof Store.reloadFromStorage === 'function') Store.reloadFromStorage();
    const state = typeof Store.getState === 'function' ? Store.getState() : {};
    if (/^builder-0[3-8]$/.test(String(room.id || ''))) {
      return builderVerifiedRunComplete(room, state);
    }
    if (typeof Store.getRoomProgress !== 'function') return false;
    const progress = Store.getRoomProgress(room);
    return Boolean(progress && progress.complete);
  }

  function nextLearningPathItem() {
    const rooms = catalogRooms();
    if (!rooms.length) return null;
    let anyComplete = false;
    for (const room of rooms) {
      if (learningPathItemComplete(room)) {
        anyComplete = true;
        continue;
      }
      return { room, started: anyComplete };
    }
    return null;
  }

  function applyLearningPathContinueMarker(main) {
    if (!main || typeof main.querySelector !== 'function' || typeof main.insertBefore !== 'function' || typeof document.createElement !== 'function') return;
    if (typeof main.querySelectorAll === 'function') {
      main.querySelectorAll('[data-lp-continue-marker]').forEach((node) => node.remove());
      main.querySelectorAll('.is-continue-target').forEach((node) => node.classList.remove('is-continue-target'));
    }
    const next = nextLearningPathItem();
    if (!next || !next.room) return;
    const href = (next.room.routes && next.room.routes.room) || roomRoute(next.room.id);
    const label = `${next.started ? 'Continue' : 'Start'}: ${next.room.code}`;
    const marker = document.createElement('p');
    marker.setAttribute('data-lp-continue-marker', next.room.id);
    marker.className = 'lp-continue-marker';
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    marker.appendChild(link);
    const saveLine = main.querySelector('[data-lp-progress-save]');
    if (saveLine && saveLine.parentNode) saveLine.parentNode.insertBefore(marker, saveLine.nextSibling);
    else main.insertBefore(marker, main.firstChild);
    const card = main.querySelector(`[data-room-id="${next.room.id}"]`);
    if (card && card.classList && typeof card.classList.add === 'function') {
      card.classList.add('is-continue-target');
    }
  }

  function renderRoomsCatalog() {
    const Store = window.AgentBox.Store;
    const DATA = window.AgentBox.DATA;
    const rooms = catalogRooms();
    const filters = ['All', 'Easy', 'Medium', 'Hard', 'Principal'];
    const trackRooms = activeTrack ? rooms.filter((room) => room.track === activeTrack) : rooms;
    const filtered = difficultyFilter === 'All'
      ? trackRooms
      : trackRooms.filter(r => r.difficulty === difficultyFilter);
    const reg = registryApi();
    const tracks = (reg && Array.isArray(reg.tracks)) ? reg.tracks : [];

    const bannerHtml = gateLockBanner ? `
      <div class="gate-lock-banner" role="alert" data-gate-lock-banner>
        <div class="gate-lock-banner-copy">
          <strong>Sequential Gate Active:</strong> ${escapeHtml(gateLockBanner)}
        </div>
        <button type="button" class="btn btn-sm" data-dismiss-gate-banner aria-label="Dismiss lock notice">Dismiss</button>
      </div>
    ` : '';

    return `
      <div class="page-header">
        <div>
          <div class="eyebrow">LEARNING PATH // 3 BEGINNER · FOUNDATIONS · 10 PRODUCTION</div>
          <h1>${activeTrack ? `${escapeHtml((tracks.find((track) => track.id === activeTrack) || {}).label || 'Learning Path')} Track` : 'Learning Path'}</h1>
          <p class="mono lp-effort-summary" data-lp-effort-summary data-curriculum-hours style="margin:6px 0 0;font-size:12.5px;color:var(--neon-cyan);">
            <strong>${escapeHtml(learningPathEffortLabel())}</strong>
          </p>
          <p data-lp-start-instruction style="margin:6px 0 0;font-size:13px;">Start at <a href="/beginner/01">BEGINNER-01</a>. Then the <a href="/foundations">Foundations Primer</a>, <a href="/builder">Builder</a>, the security rooms (<a href="/room/00">ROOM-00</a> through <a href="/room/09">ROOM-09</a>), and the <a href="/capstone">capstone</a>. <a href="/builder/live">BUILDER-LIVE</a> is optional and not required.</p>
          <p class="muted" data-lp-progress-save style="margin:6px 0 0;font-size:13px;">Guest progress stays in this browser. Sign in to save it to your account.</p>
          <p class="muted" style="margin:6px 0 0;font-size:13px;">
            Beginner rooms and BUILDER-01 through BUILDER-02 stay unlocked for practice and have no CI attestation. BUILDER-03 through BUILDER-08 require verified practice CI runs, which are not Cosign attestations. After BEGINNER-03, complete the Engineering Foundations Primer and Builder track before ROOM-00 unless you already know the prerequisites. Sequential pacing guardrails keep ROOM-01 through ROOM-09 submission and attestation locked until the previous production room has server-verified grades or a verified CI attestation. Locked production rooms can still be opened as a read-only preview. Tamper-evident verification runs separately via GitHub PoW CI receipts.
          </p>
          <p class="muted" data-not-in-path style="margin:6px 0 0;font-size:13px;">Not in this path: streaming, latency budgets beyond the BUILDER-07 basics, production vector search, multi-instance deploy.</p>
          <nav class="track-switcher" aria-label="Learning tracks" data-track-switcher>
            <a class="btn btn-sm ${!activeTrack ? 'btn-primary' : ''}" href="/learning-path">All tracks</a>
            ${((reg && Array.isArray(reg.learningPathOrder)) ? reg.learningPathOrder : ['beginner', 'foundations', 'builder', 'intermediate', 'mastery']).map((id) => {
              if (id === 'foundations') return `<a class="btn btn-sm" href="/foundations" data-track-link="foundations">Foundations Primer</a>`;
              const track = tracks.find((item) => item.id === id);
              if (!track) return '';
              return `<a class="btn btn-sm ${activeTrack === track.id ? 'btn-primary' : ''}" href="${escapeHtml(track.route)}" data-track-link="${escapeHtml(track.id)}">${escapeHtml(track.label)}</a>`;
            }).join('')}
          </nav>
        </div>
      </div>

      ${bannerHtml}

      ${(activeTrack ? [activeTrack] : ((reg && Array.isArray(reg.learningPathOrder)) ? reg.learningPathOrder : (tracks.length ? tracks.map((track) => track.id) : [null]))).map((trackId) => {
        const track = tracks.find((item) => item.id === trackId);
        const trackFiltered = trackId && trackId !== 'foundations' ? filtered.filter((room) => room.track === trackId) : filtered;
        if (trackId === 'foundations') {
          const foundations = registryApi() && registryApi().foundationsStage;
          if (activeTrack || !foundations) return '';
          return `
      <section class="track-section" data-track-section="foundations">
        <div class="track-section-header">
          <h2>${escapeHtml(foundations.label)}</h2>
          <p class="muted">${escapeHtml(foundations.summary)}</p>
        </div>
        <article class="room-card" data-foundations-bridge>
          <div class="room-title">Engineering Foundations Primer</div>
          <p class="room-desc">Bridge from beginner concepts to ROOM-00: Python 3.12+ and pytest, JSON Schema and Pydantic, resilient HTTP/LLM calls, CLI forensics, Git/CI, and a first tool-calling agent loop.</p>
          <div class="room-card-actions">
            <a class="btn btn-sm btn-primary" href="/foundations">Open Foundations Primer</a>
            <a class="btn btn-sm" href="/room/00">Skip to ROOM-00 if you already know Python, pytest, and Git</a>
          </div>
        </article>
      </section>`;
        }
        if (!trackFiltered.length) return '';
        return `
      <section class="track-section" data-track-section="${escapeHtml(trackId)}">
        <div class="track-section-header">
          <h2>${escapeHtml((track && track.label) || trackId)}</h2>
          <p class="muted">${escapeHtml((track && track.summary) || '')}</p>
        </div>
      <div class="rooms-grid">
        ${trackFiltered.map(r => {
          const p = Store.getRoomProgress(r);
          const gate = Store.getRoomGateState(r.id);
          const isLocked = gate.status === 'LOCKED';
          const prevCode = gate.blockedByRoomId ? formatRoomCode(gate.blockedByRoomId) : '';
          const deliverableItems = (r.tasks || []).map(t => `<li>${escapeHtml(t.title)}</li>`).join('');

          return `
            <article class="room-card ${gate.status === 'COMPLETE' ? 'completed' : ''} ${isLocked ? 'is-locked' : ''}" ${isLocked ? '' : `data-open-room="${r.id}"`} data-room-id="${r.id}" data-room-gate-status="${gate.status}">
              <div>
                <div class="room-card-top">
                  <div class="room-icon-box">${r.icon}</div>
                  <div class="room-meta-row">
                    <span class="tag tag-muted">${r.durationLabel || `${r.estimatedMin}m`}</span>
                    ${isLocked ? '<span class="tag tag-locked">🔒 LOCKED</span>' : ''}
                    ${gate.status === 'COMPLETE' ? '<span class="tag tag-green">✓ CLEARED</span>' : ''}
                  </div>
                </div>
                <div class="mono" style="font-size:11px;color:var(--cyan);margin-top:12px;">${escapeHtml(r.trackBadge || `${r.code} // ${String(r.pillar || '').toUpperCase()}`)}${r.due ? ` · ${formatDueTag(r.due)}` : ''}</div>
                <div class="room-title">${escapeHtml(registryTitle(r, 'learning-path'))}</div>
                <p class="room-desc">${r.subtitle}</p>
                <span class="tag tag-muted">${escapeHtml(registryPillar(r))}</span>
                ${(r.buildsOn && r.buildsOn.length) ? `<p class="muted" data-builds-on="${escapeHtml(r.id)}">Builds on ${r.buildsOn.map((id) => escapeHtml(formatRoomCode(id))).join(', ')}</p>` : ''}
              </div>

              <div class="room-progress-wrap">
                <div class="room-progress-meta">
                  <span class="room-progress-label">${r.labTitle}</span>
                  <span class="room-progress-count">${isLocked ? `Requires ${prevCode} (${gate.completed}/${gate.total})` : `${p.solved}/${p.total} (${p.pct}%)`}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${isLocked ? 0 : p.pct}%"></div>
                </div>
              </div>

              ${isLocked ? `
                <details class="room-syllabus-drawer" data-locked-syllabus="${r.id}">
                  <summary>Prerequisites &amp; Syllabus</summary>
                  <div class="room-syllabus-body">
                    <p><strong>Prerequisite:</strong> Complete <code>${escapeHtml(prevCode)}</code> (${gate.completed}/${gate.total} done — ${gate.remaining}/${gate.total} remaining).</p>
                    <p><strong>Category:</strong> <span class="tag tag-muted">${escapeHtml(r.pillar)}</span></p>
                    ${r.durationLabel ? `<p><strong>Estimated effort:</strong> <span class="tag tag-muted">${escapeHtml(r.durationLabel)}</span></p>` : ''}
                    <p><strong>Core concept:</strong> ${escapeHtml(r.subtitle)}</p>
                    <p><strong>Lab focus:</strong> ${escapeHtml(r.labTitle)}</p>
                    <div class="room-syllabus-list-label">Deliverables</div>
                    <ul>${deliverableItems}</ul>
                  </div>
                </details>
              ` : ''}

              <div class="room-card-actions">
                ${isLocked
                  ? `<button type="button" class="btn btn-sm room-locked-btn" disabled aria-disabled="true" data-room-locked-cta="${r.id}">LOCKED · Complete ${escapeHtml(prevCode)} (${gate.remaining}/${gate.total} remaining)</button>
                     <a class="btn btn-sm" href="${escapeHtml(roomRoute(r.id))}" data-open-room="${escapeHtml(r.id)}" data-room-preview-cta="${escapeHtml(r.id)}">Preview brief (Read-Only) →</a>
                     <a class="btn btn-sm btn-cyan" data-view-pow="${escapeHtml(r.id)}" data-pow-reviewer-preview="${escapeHtml(r.id)}" href="${escapeHtml(powHref(r.id))}">Reviewer Preview (Read-Only) →</a>`
                  : `<a class="btn btn-sm btn-primary" href="${escapeHtml(roomRoute(r.id))}" data-open-room="${r.id}">Enter Room</a>
                     ${renderPowButton(r)}`
                }
              </div>
            </article>
          `;
        }).join('')}
      </div>
      </section>
        `;
      }).join('')}
    `;
  }

  /* ========================================================================
     VIEW 3: ROOM WORKSPACE (AGENTBOX SPLIT PANE)
     ======================================================================== */
  function renderQuestionBox(q, st) {
    const solved = !!st.solvedQuestions[q.id];
    const hintShown = !!st.revealedHints[q.id];
    return `
      <div class="question-box ${solved ? 'correct' : ''}" data-qbox="${q.id}">
        <div class="question-prompt">
          <span>${q.prompt}</span>
          <span class="tag practice-xp-muted ${solved ? 'tag-green' : 'tag-muted'}" style="flex-shrink:0;">
            ${solved ? '✓ SOLVED' : 'OPEN'}
          </span>
        </div>

        ${q.type === 'mcq' ? `
          <fieldset class="mcq-options" role="radiogroup" aria-labelledby="prompt-${escapeHtml(q.id)}">
            <legend class="sr-only" id="prompt-${escapeHtml(q.id)}">${q.prompt}</legend>
            ${optionOrder(q).map((optIdx, position) => {
              const opt = q.options[optIdx];
              const checked = solved && Number(st.solvedChoices && st.solvedChoices[q.id]) === optIdx;
              return `
              <button
                type="button"
                class="mcq-btn ${checked ? 'selected-correct' : ''}"
                data-mcq-qid="${q.id}"
                data-mcq-idx="${optIdx}"
                role="radio"
                aria-checked="${checked ? 'true' : 'false'}"
                ${solved || roomPreviewLocked ? 'disabled' : ''}
              >
                <span class="mono" style="opacity:0.6;margin-right:6px;">[${String.fromCharCode(65 + position)}]</span>
                ${opt}
              </button>
            `;
            }).join('')}
          </fieldset>
        ` : q.type === 'lab' ? `
          <p class="muted" data-optional-lab-prompt>${/^bld0[3-8]-lab$/.test(q.id) ? 'Optional practice check. This does not complete the lesson. Use Check practice answer in the hands-on lab. The only completion control is the GitHub run URL in the CI panel.' : 'Use the hands-on lab for this practice check.'}</p>
        ` : `
          <form class="flag-form" data-flag-qid="${q.id}">
            <input
              type="text"
              class="text-input"
              placeholder="${q.placeholder || 'DRILL-CHECKPOINT{...}'}"
              value="${solved ? escapeHtml((st.solvedSubmissions && st.solvedSubmissions[q.id]) || q.placeholder || '') : ''}"
              ${solved ? 'disabled' : ''}
              spellcheck="false"
            />
            <button type="submit" class="btn btn-primary btn-sm" ${solved ? 'disabled' : ''}>
              ${solved ? 'Captured' : 'Submit'}
            </button>
          </form>
        `}

        <div class="question-footer">
          <button type="button" class="hint-btn" data-hint-qid="${q.id}">
            ${hintShown ? 'Hint unlocked' : 'Show hint'}
          </button>
          ${solved ? '<span class="mono" style="color:var(--neon-cyan);font-size:11px;">PRACTICE</span>' : ''}
        </div>
        ${hintShown ? `<div class="hint-box">💡 ${q.hint}</div>` : ''}
        ${solved && st.gradeExplanations && st.gradeExplanations[q.id] ? `<div class="answer-rationale" data-answer-rationale="${q.id}"><strong>Explanation:</strong> ${escapeHtml(st.gradeExplanations[q.id])}</div>` : ''}
      </div>
    `;
  }

  function renderEngineeringPrereqs() {
    return `
      <section class="panel engineering-prereqs" data-engineering-prereqs>
        <div class="panel-header">
          <div>
            <div class="eyebrow">ENGINEERING PREREQUISITES</div>
            <h2>Beginner needs only a browser</h2>
          </div>
          <span class="tag tag-amber">NOT A WEEKEND CHECKLIST</span>
        </div>
        <p>BEGINNER-01 through BEGINNER-03 run in the browser. You do not need Python, Git, or Pydantic to start.</p>
        <h2>Before Builder</h2>
        <p class="prereq-inline" data-prereq-inline>
          <span>Python 3.12+</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>Git &amp; GitHub Actions</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>JSON Schema / Pydantic</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>CLI debugging</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>basic REST/LLM API error handling</span>
        </p>
        <p>The <a href="/foundations">Foundations walkthrough</a> teaches those tools step by step: terminal, uv, pytest, Pydantic, httpx, Git, and a GitHub Actions pytest workflow. BUILDER-01 and BUILDER-02 stay in the browser. BUILDER-03 is the first Builder lab that needs a local Python repository.</p>
        <p class="muted">Builder rooms assume you can write tests, read a failing CI log, and debug a schema or HTTP error without a no-code shortcut.</p>
      </section>
    `;
  }

  function renderArtifactGate(room, st) {
    const saved = (st.verifiedArtifacts && st.verifiedArtifacts[room.id]) || null;
    const receiptOk = Boolean(saved && saved.receipt && saved.receipt.signature && saved.receiptVerified === true);
    const statusText = receiptOk
      ? `VERIFIED (CI + SHA) · ${saved.commitSha || ''} · ${saved.url}`
      : (saved ? 'UNVERIFIED / SELF-REPORTED — a signed CI receipt is required.' : 'No CI-verified artifact linked yet.');
    return `
      <section class="poW-gate" data-room-id="${escapeHtml(room.id)}">
        <h4>Verified Artifact Gate (Required for Public Profile)</h4>
        ${room.id === 'room-00' && window.AgentBox.Room00Lab && window.AgentBox.Room00Lab.renderGateContract ? `<p class="poW-gate-copy"><strong>Local reward contract:</strong> The deterministic local verifier digest <code>bare digest</code> is a local pacing checkpoint only. It is not hiring evidence. A passing candidate-owned GitHub Actions run is <strong>Tier 1 — CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested</strong>. <code>POST /api/verify-artifact</code> checks a passing push or pull_request run and the canonical hashes for the workflow and <code>scripts/enforce_eval_gate.py</code>. <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on <code>WestRocky/agentbox-capstone-template</code>. <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>).</p>` + window.AgentBox.Room00Lab.renderGateContract() : ``}
        ${ room.id === 'room-00' && window.AgentBox.Room00Lab && window.AgentBox.Room00Lab.renderGateContract ? '' : `<p class="poW-gate-copy">${(room.tasks.some((t) => t.questions.some((q) => q.type === 'readiness')) || ['room-01', 'room-02', 'room-04', 'room-07', 'room-08'].includes(room.id))
          ? '<strong>Local reward contract:</strong> The Phase 1 Pre-Flight Design Review confirms conceptual readiness only. It does <strong>not</strong> mint <code>DRILL-CHECKPOINT{...}</code> or <code>VERIFIED</code> hiring credentials. Real <code>VERIFIED</code> Proof of Work requires a passing GitHub Actions run executing <code>scripts/enforce_eval_gate.py</code>.'
          : 'The Interactive Sandbox / Pre-Flight Drill mints a local DRILL-CHECKPOINT only. It is not hiring evidence.'} A passing candidate-owned GitHub Actions run is <strong>Tier 1 — CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested</strong>. <code>POST /api/verify-artifact</code> checks a passing push or pull_request run of the room workflow from the canonical registry (ROOM-09 keeps <code>eval-verify.yml</code>), with canonical hashes for the workflow and <code>scripts/enforce_eval_gate.py</code> (≥ 50 tests, 100% passes on <code>test_schema</code> / <code>test_injection</code> / <code>test_fail_closed</code>, and zero skips; probabilistic eval metrics reported separately with confidence intervals). Keyless GitHub OIDC + Sigstore/Cosign provenance is live in <code>WestRocky/agentbox-capstone-template</code> (signing JUnit XML + eval JSON per commit). <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo. <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>).</p>` }

        <div class="poW-gate-fields">
          <label>GitHub Actions Workflow Run URL
            <input id="artifact-run-url" class="text-input" type="url" placeholder="github.com/.../actions/runs/123" value="${saved ? escapeHtml(saved.workflowRunUrl || saved.url || '') : ''}" />
          </label>
          <label>Claimed GitHub username
            <input id="artifact-github-username" class="text-input" type="text" maxlength="39" placeholder="github-username" value="${saved ? escapeHtml(saved.owner || '') : ''}" required />
          </label>
          <button type="button" class="btn btn-cyan btn-sm" id="verify-artifact-btn">Verify CI Artifact</button>
        </div>
        <p id="artifact-status" class="poW-gate-status" aria-live="polite" data-state="${receiptOk ? 'verified' : ''}">${escapeHtml(statusText)}</p>
      </section>
    `;
  }

  function renderFlagDock(room, st) {
    if (isPracticeRoom(room.id)) {
      return `
      <section class="panel" data-beginner-no-ci="${escapeHtml(room.id)}">
        <div class="panel-header">
          <div>
            <div class="eyebrow">${room.track === 'builder' || String(room.id).startsWith('builder-') ? 'BUILDER PRACTICE' : 'BEGINNER PRACTICE'}</div>
            <h3>No CI artifact gate</h3>
          </div>
          <span class="tag tag-muted">UNATTESTED</span>
        </div>
        <p class="muted">${room.id === 'builder-03' ? 'Answer the checks in this room and verify a passing GitHub Actions run of your BUILDER-03 template. This practice gate is not Cosign-attested hiring evidence and it does not count toward CI-Verified Rooms. ROOM-00 stays reachable without it.' : 'Answer the checks in this room to record local progress. This practice room has no CI attestation, no Cosign signature, and it does not count toward CI-Verified Rooms.'}</p>
      </section>
    `;
    }
    const flagQuestions = room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'flag'));
    const readinessQuestions = room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'readiness'));
    const localChecks = flagQuestions.length ? `
      <section class="flag-dock" aria-label="Drill checkpoint submission">
        <div class="flag-dock-header">
          <div>
            <div class="flag-dock-kicker">PRE-FLIGHT CHECK</div>
            <h3 class="flag-dock-title">Drill Checkpoint Submission</h3>
          </div>
          <span class="tag tag-cyan">LOCAL CHECKPOINT</span>
        </div>
        <p class="flag-dock-copy">Copy the local DRILL-CHECKPOINT minted by the Interactive Sandbox / Pre-Flight Drill, then submit it here to record a local checkpoint. These checkpoints stay in this browser and are not hiring evidence. VERIFIED standing comes only from the CI Artifact Gate.</p>
        <div class="question-list flag-dock-list">
          ${flagQuestions.map((q) => renderQuestionBox(q, st)).join('')}
        </div>
      </section>
    ` : '';
    const readiness = readinessQuestions.length ? `
      <section class="flag-dock" aria-label="Architecture readiness gate">
        <div class="flag-dock-header">
          <div>
            <div class="flag-dock-kicker">ARCHITECTURE READINESS GATE</div>
            <h3 class="flag-dock-title">Conceptual readiness only</h3>
          </div>
          <span class="tag tag-amber">NOT HIRING EVIDENCE</span>
        </div>
        <p class="flag-dock-copy"><strong>Local reward contract:</strong> The Phase 1 Pre-Flight Design Review confirms conceptual readiness only. It does <strong>not</strong> mint <code>DRILL-CHECKPOINT{...}</code> or <code>VERIFIED</code> hiring credentials. Real <code>VERIFIED</code> Proof of Work requires a passing GitHub Actions run executing <code>scripts/enforce_eval_gate.py</code>.</p>
        <div class="question-list flag-dock-list">
          ${readinessQuestions.map((q) => {
            const solved = !!st.solvedQuestions[q.id];
            return `<div class="question-box ${solved ? 'correct' : ''}" data-qbox="${q.id}"><div class="question-prompt"><span>${escapeHtml(q.prompt)}</span><span class="tag ${solved ? 'tag-green' : 'tag-muted'}">${solved ? 'READY' : 'PENDING'}</span></div></div>`;
          }).join('')}
        </div>
      </section>
    ` : '';
    return `${localChecks}${readiness}${renderArtifactGate(room, st)}`;
  }

  function builderSetupHtml(roomId) {
    if (window.AgentBox.BuilderHandsOn && typeof window.AgentBox.BuilderHandsOn.setupHtml === 'function') {
      return window.AgentBox.BuilderHandsOn.setupHtml(roomId);
    }
    return '';
  }

  function renderRoomWorkspace() {
    const Store = window.AgentBox.Store;
    const DATA = window.AgentBox.DATA;
    const st = Store.getState();
    const rooms = catalogRooms();
    const room = rooms.find(r => r.id === activeRoomId) || ((DATA && DATA.rooms) || []).find(r => r.id === activeRoomId) || ((DATA && DATA.rooms) || [])[0];
    const labModule = registryApi() && typeof registryApi().labModuleForRoom === 'function'
      ? registryApi().labModuleForRoom(room.id)
      : null;
    if (labModule && !moduleGlobalReady(labModule.globalName)) {
      return renderLabLoadState('error');
    }
    const prog = Store.getRoomProgress(room);
    const roomIdx = rooms.findIndex(r => r.id === room.id);
    const prevRoom = rooms[roomIdx - 1];
    const nextRoom = rooms[roomIdx + 1];
    const gate = checkRoomGate(room.id);
    roomPreviewLocked = gate.status === 'LOCKED';
    const nextHref = room.id === 'beginner-03' ? '/foundations' : room.id === 'builder-08' ? '/room/00' : (nextRoom ? roomRoute(nextRoom.id) : '');
    const nextLabel = room.id === 'beginner-03' ? 'Next: Foundations Primer ›' : room.id === 'builder-08' ? 'Next: ROOM-00 ›' : 'Next ›';
    const prevHref = room.id === 'room-00' ? '/builder/08' : room.id === 'builder-01' ? '/foundations' : (prevRoom ? roomRoute(prevRoom.id) : '');

    return `
      <div class="room-topbar">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          <a class="btn btn-sm" href="/learning-path" data-nav="rooms" aria-label="All rooms">← All Rooms</a>
          <div class="room-icon-box">${room.icon}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="mono" style="font-size:11.5px;color:var(--neon-cyan);font-weight:800;">${room.trackBadge || room.code}</span>
              ${room.id === 'room-00' ? '' : `<span class="tag tag-cyan">${room.pillar}</span>`}
              ${room.durationLabel ? `<span class="tag tag-muted">${room.durationLabel}</span>` : ''}
              ${room.due ? `<span class="tag tag-muted">${formatDueTag(room.due)}</span>` : ''}
            </div>
            <h1 style="margin-top:3px;">${escapeHtml(registryTitle(room, 'learning-path'))}</h1>
            ${window.AgentBox && window.AgentBox.RoomPageCopy && typeof window.AgentBox.RoomPageCopy.roomScopeLineHtml === 'function' ? window.AgentBox.RoomPageCopy.roomScopeLineHtml(room.id) : ''}
            ${window.AgentBox && window.AgentBox.RoomPageCopy && typeof window.AgentBox.RoomPageCopy.roomPageJargonGlossHtml === 'function' ? window.AgentBox.RoomPageCopy.roomPageJargonGlossHtml(room.id) : (registryApi() && typeof registryApi().roomJargonGlossHtml === 'function' ? registryApi().roomJargonGlossHtml(room.id) : '')}
            ${window.AgentBox && window.AgentBox.RoomPageCopy && typeof window.AgentBox.RoomPageCopy.roomBuildsOnHtml === 'function' ? window.AgentBox.RoomPageCopy.roomBuildsOnHtml(room.id) : ''}
            ${(() => {
              const plan = registryApi() && typeof registryApi().gradingPlanFor === 'function'
                ? registryApi().gradingPlanFor(room.id)
                : null;
              return plan ? `<p class="muted" data-grading-plan="${escapeHtml(room.id)}">${escapeHtml(plan.summary)}</p>` : '';
            })()}
            ${['room-01', 'room-02', 'room-04', 'room-07', 'room-08'].includes(room.id) ? '<p class="mono muted" data-room-lab-focus style="margin:6px 0 0;font-size:12px;overflow-wrap:anywhere;">' + escapeHtml(room.labTitle) + '</p><p class="muted" data-room-core-concept style="margin:6px 0 0;font-size:13px;overflow-wrap:anywhere;">' + escapeHtml(room.subtitle) + '</p>' : ''}
            
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:12px;">
          <div style="min-width:140px;">
            <div class="room-progress-meta" style="margin-bottom:4px;">
              <span>ROOM PROGRESS</span>
              <span style="color:var(--amber-bright);font-weight:700;">${prog.pct}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${prog.pct}%"></div>
            </div>
          </div>
          ${prevHref ? `<a class="btn btn-sm" href="${escapeHtml(prevHref)}" ${prevRoom && room.id !== 'room-00' ? `data-open-room="${prevRoom.id}"` : ''} title="${prevRoom ? prevRoom.title : 'Foundations Primer'}" aria-label="Previous room ‹ Prev">‹ Prev</a>` : ''}
          ${nextHref ? `<a class="btn btn-cyan btn-sm" href="${escapeHtml(nextHref)}" ${nextRoom && room.id !== 'beginner-03' ? `data-open-room="${nextRoom.id}"` : ''} title="${room.id === 'beginner-03' ? 'Foundations Primer' : (nextRoom && nextRoom.title) || ''}" aria-label="Next room">${nextLabel}</a>` : ''}
        </div>
      </div>

      ${roomPreviewLocked ? `
        <section class="panel pow-readonly-banner" role="note" data-room-preview-banner="${escapeHtml(room.id)}">
          <div class="panel-header">
            <div>
              <div class="eyebrow">READ-ONLY PREVIEW</div>
              <h2>Sequential submission lock active</h2>
            </div>
            <span class="tag tag-cyan">READ-ONLY</span>
          </div>
          <p>${escapeHtml(buildGateLockMessage(room.id, gate))} You can read this brief and inspect the interactive drill. Task submission, progress credit, and Proof of Work attestation stay locked.</p>
        </section>
      ` : ''}

      ${room.id === 'beginner-03' ? '<p class="muted" data-foundations-skip>Next is the <a href="/foundations">Foundations walkthrough</a>, the bridge to Builder. It teaches the terminal, uv, Python 3.12, pytest, Pydantic, httpx, Git, and GitHub Actions. Then continue to the <a href="/builder">Builder track</a>. BUILDER-03 is the first Builder lab that needs a local Python repository. <a href="/room/00">Skip to ROOM-00 if you already know Python, pytest, Git, and agent loops</a>.</p>' : ''}
      ${room.id === 'builder-01' ? '<section class="panel" data-foundations-skip-note><p>This BUILDER-01 lab runs in the browser. It needs only the Beginner loop from BEGINNER-01 through BEGINNER-03. Python, pytest, Pydantic, HTTP, Git, and CI are not required for BUILDER-01 or BUILDER-02. <a href="/foundations">Open the Foundations walkthrough</a>.</p><p>Python, pytest, Pydantic, HTTP, Git, and CI are needed from BUILDER-03, the first Builder lab that uses a local Python repository and a GitHub Actions workflow. Complete the Foundations walkthrough before BUILDER-03. Foundations is ungraded. If you skip it and the first local pytest run in BUILDER-03 fails, the Foundations walkthrough is the place to go back to. <a href="/foundations">Open the Foundations walkthrough</a>.</p></section>' : ''}
      ${room.id === 'builder-01' ? `<section class="panel" data-builder01-tool-arg-safety><p>${escapeHtml((registryApi() && registryApi().builder01ToolArgSafetyNote) || '')}</p><p data-builder01-schema-guidance>${escapeHtml((registryApi() && registryApi().builder01SchemaGuidanceSentence) || '')}</p><p class="muted" data-builder01-optional-tool-arg-walkthrough>${escapeHtml((registryApi() && registryApi().builder01OptionalToolArgWalkthrough) || '')}</p></section>` : ''}
      ${window.AgentBox && typeof window.AgentBox.renderRoomDefenseWalkthroughHtml === 'function' ? window.AgentBox.renderRoomDefenseWalkthroughHtml(room.id) : ''}
      ${room.id === 'room-01' ? `<p data-room01-builder-attack>${escapeHtml((registryApi() && registryApi().room01BuilderAttackLine) || '')}</p>` : ''}
      ${(() => {
        const folders = {
          'builder-03': 'templates/builder-03-evals/',
          'builder-04': 'templates/builder-04-memory/',
          'builder-05': 'templates/builder-05-mcp-server/',
          'builder-06': 'templates/builder-06-orchestration/',
          'builder-07': 'templates/builder-07-tracing/',
          'builder-08': 'templates/builder-08-deploy/'
        };
        const folder = folders[room.id];
        if (!folder) return '';
        const n = room.id.slice(-2);
        const questionsDone = [`bld${n}-q1`, `bld${n}-q2`, `bld${n}-q3`].every((id) => st.solvedQuestions[id]);
        const href = `https://github.com/WestRocky/spaceeggz/tree/main/${folder.replace(/\/$/, '')}`;
        return `<section class="panel" data-builder-completion-checklist="${escapeHtml(room.id)}">
          <div class="eyebrow">HOW TO COMPLETE THIS LESSON</div>
          <ol class="start-plain-list">
            <li data-check-step="ci">Verify a GitHub Actions run of your copy of the lesson template. Status: ${st.solvedQuestions[`bld${n}-ci`] ? 'complete' : 'not complete'}.</li>
          </ol>
          <p class="muted" data-optional-practice>Optional practice. Doesn't complete this lesson. Concept checks: ${questionsDone ? 'recorded' : 'not recorded'}. Browser lab: ${st.solvedQuestions[`bld${n}-lab`] ? 'recorded' : 'not recorded'}.</p>
          <p><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Open ${escapeHtml(folder)} on GitHub</a></p>
        </section>
        ${room.id === 'builder-03' ? '<p data-builder-03-foundations-p5>If you are new to git push or GitHub Actions, follow the <a href="/foundations#p5">Foundations Git and Actions steps (P5)</a>.</p>' : ''}
        ${builderSetupHtml(room.id)}
        ${window.AgentBox && typeof window.AgentBox.renderLessonWalkthroughHtml === 'function' ? window.AgentBox.renderLessonWalkthroughHtml(room.id) : ''}
        ${room.disclaimer ? `<p>${escapeHtml(room.disclaimer)}</p>` : ''}
        <p data-repo-allowlist>${escapeHtml((registryApi() && ((registryApi().repoAllowlistSentenceFor && registryApi().repoAllowlistSentenceFor(room.id)) || registryApi().repoAllowlistSentence)) || '')}</p>
        <section class="panel" data-verified-run-looks-like="${escapeHtml(room.id)}">
          <h2>What a verified run looks like</h2>
          <p>No public example run is published yet. The verifier checks that the repository is public, the pinned workflow hash at the run <code>head_sha</code> matches the template, the <code>eval-results</code> JUnit artifact is present, the exact required test IDs are present, skips and failures are zero, and the run is a recent successful run. After success, the lesson is marked complete from that verified CI run. That completion is not a certification. Control Mapping Targets only — not a certification.</p>
        </section>`;
      })()}
      ${room.id === 'room-04' ? `<section class="panel" data-room04-role-map>
        <div class="eyebrow">ROLE NAMES</div>
        <h2>planner → worker → reviewer</h2>
        <p>ROOM-04 uses the same BUILDER-06 roles. Some graded files still store the original node ids so existing digests and submissions stay valid.</p>
        <table>
          <thead><tr><th>Canonical role</th><th>Legacy node id</th></tr></thead>
          <tbody>
            <tr><td>planner</td><td>Researcher</td></tr>
            <tr><td>worker</td><td>Builder</td></tr>
            <tr><td>reviewer</td><td>Verifier</td></tr>
          </tbody>
        </table>
      </section>` : ''}

      ${window.AgentBox.renderRoomPrimer ? window.AgentBox.renderRoomPrimer(room.id) : ''}

      ${window.AgentBox.RoomPhase ? window.AgentBox.RoomPhase.renderRoomPhaseBanner(window.AgentBox.RoomPhase.phaseConfigForRoom(room), window.AgentBox.RoomPhase.POW_ANCHOR_ID) : ''}

      ${(room.id === 'room-00' && window.AgentBox.Room00Lab)
        ? window.AgentBox.Room00Lab.renderWorkspace(room, st, { renderArtifactGate })
        : (room.id === 'room-01' && window.AgentBox.Room01Lab)
          ? window.AgentBox.Room01Lab.renderWorkspace(room, st, { renderArtifactGate })
        : (room.id === 'room-04' && window.AgentBox.Room04Lab)
          ? window.AgentBox.Room04Lab.renderWorkspace(room, st, { renderArtifactGate })
        : (room.id === 'room-02' && window.AgentBox.Room02Lab)
          ? window.AgentBox.Room02Lab.renderWorkspace(room, st, { renderArtifactGate })
        : (room.id === 'room-07' && window.AgentBox.Room07Lab)
          ? window.AgentBox.Room07Lab.renderWorkspace(room, st, { renderArtifactGate })
        : (room.id === 'room-08' && window.AgentBox.Room08Lab)
          ? window.AgentBox.Room08Lab.renderWorkspace(room, st, { renderArtifactGate })
        : (room.id === 'room-03' && window.AgentBox.Room03Lab)
          ? window.AgentBox.Room03Lab.renderWorkspace(room, st, { renderArtifactGate })
            : (room.id === 'room-05' && window.AgentBox.Room05Lab)
            ? window.AgentBox.Room05Lab.renderWorkspace(room, st, { renderArtifactGate })
          : (room.id === 'room-06' && window.AgentBox.Room06Lab)
            ? window.AgentBox.Room06Lab.renderWorkspace(room, st, { renderArtifactGate })
          : (room.id === 'room-09' && window.AgentBox.Room09Lab)
            ? window.AgentBox.Room09Lab.renderWorkspace(room, st, { renderArtifactGate })
            : `
      <div class="room-workspace">
        <!-- LEFT COLUMN: Tasks, Briefings & MCQs -->
        <div class="tasks-column">
          ${room.tasks.map((task, idx) => {
            const taskSolved = task.questions.every(q => st.solvedQuestions[q.id]);
            const isCollapsed = !!collapsedTasks[task.id];
            const taskQuestions = task.questions.filter((q) => q.type !== 'flag' && q.type !== 'readiness');
            return `
              <section class="task-accordion ${taskSolved ? 'solved' : ''}">
                <button type="button" class="task-header" data-toggle-task="${task.id}">
                  <span class="task-header-left">
                    <span class="task-status-dot">${taskSolved ? '✓' : idx + 1}</span>
                    <span>${task.title}</span>
                  </span>
                  <span class="tag practice-xp-muted ${taskSolved ? 'tag-green' : 'tag-muted'}">${taskSolved ? 'COMPLETED' : `OPEN`}</span>
                  ${(() => {
                    const plan = registryApi() && typeof registryApi().gradingPlanFor === 'function'
                      ? registryApi().gradingPlanFor(room.id)
                      : null;
                    if (!plan) return '';
                    const ciTask = plan.ciGate && plan.ciLabel === 'CI attestation gate' && idx === room.tasks.length - 1;
                    return `<span class="tag ${ciTask ? 'tag-cyan' : 'tag-muted'}" data-task-grade-kind="${ciTask ? 'ci' : 'server'}">${ciTask ? plan.ciLabel : plan.practiceLabel}</span>`;
                  })()}
                </button>
                <div class="task-body ${isCollapsed ? 'collapsed' : ''}">
                  <div class="intel-prose">${task.intel}</div>
                  ${taskQuestions.length ? `
                    <div class="question-list">
                      ${taskQuestions.map((q) => renderQuestionBox(q, st)).join('')}
                    </div>
                  ` : ''}
                </div>
              </section>
            `;
          }).join('')}
        </div>

        <!-- RIGHT COLUMN: Interactive Sandbox / Pre-Flight Drill + Drill Checkpoint Submission -->
        <div class="lab-column">
          <div class="lab-shell">
            <div class="lab-chrome">
              <div class="lab-chrome-title">
                <span class="terminal-dot"></span>
                <span>${room.id === 'room-08' ? 'Phase 1 · Pre-Flight Design Review (Unattested)' : room.labTitle}</span>
              </div>
              <span class="tag tag-cyan">${isBeginnerRoom(room.id) ? 'BEGINNER PRACTICE' : 'INTERACTIVE SANDBOX / PRE-FLIGHT DRILL'}</span>
            </div>
            <div class="lab-body" id="active-lab-body">
              ${window.AgentBox.Labs && window.AgentBox.Labs.render ? window.AgentBox.Labs.render(room.labId) : ''}
            </div>
          </div>
          ${renderFlagDock(room, st)}
        </div>
      </div>
      `}

      ${window.AgentBox.RoomPhase ? window.AgentBox.RoomPhase.renderEngineeringPhaseSection(room) : ''}

      ${room.starterArtifact && window.AgentBox.renderLabArtifact ? `
        <section class="panel lab-artifact-panel">
          <div class="panel-header">
            <div>
              <div class="eyebrow">DOWNLOADABLE STARTER ARTIFACT</div>
              <h3>${escapeHtml((window.AgentBox.LAB_ARTIFACTS[room.starterArtifact] || {}).title || 'Lab artifact')}</h3>
            </div>
          </div>
          ${window.AgentBox.renderLabArtifact(room.starterArtifact)}
        </section>
      ` : ''}
      ${/^room-0[0-9]$/.test(room.id) && window.AgentBox && typeof window.AgentBox.renderRoomStuckHintsHtml === 'function' ? window.AgentBox.renderRoomStuckHintsHtml(room.id) : ''}
      ${window.AgentBox.renderRoomVideosSection ? window.AgentBox.renderRoomVideosSection(room.id) : ''}
      ${room.id === 'builder-02' ? '<section class="panel" data-builder-02-next><p><strong>Next: BUILDER-03.</strong> BUILDER-03 is the first lab that needs a public GitHub repo and a GitHub Actions run. If you have not done the Git and Actions steps, open the <a href="/foundations#p5">Foundations walkthrough</a>.</p></section>' : ''}
      ${renderCareerCard(room)}
      <p><a class="btn btn-primary" href="/learning-path">Open the learning path →</a></p>
      ${registryApi() && typeof registryApi().trackNextFooterHtml === 'function' ? registryApi().trackNextFooterHtml(roomRoute(room.id)) : ''}
    `;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCareerCard(room) {
    const card = room && room.careerCard;
    if (!card) return '';
    const points = Array.isArray(card.interviewTalkingPoints) ? card.interviewTalkingPoints : [];
    return `
      <details class="career-card">
        <summary class="career-card-summary">${escapeHtml(card.heading || 'Career Translation // Proof of Work')}</summary>
        <div class="career-card-body">
          ${card.resumeBullet ? `<div class="career-card-block">
            <div class="career-card-label">Resume bullet template</div>
            <p class="muted" style="margin:0 0 8px;">Fill in your own measured failure mode, mitigation, latency/cost delta, and CI link. Do not paste a pre-written claim.</p>
            <p class="career-card-bullet" data-career-bullet>${escapeHtml(card.resumeBullet || '')}</p>
            <button type="button" class="btn btn-sm btn-cyan" data-copy-career-bullet>Copy Template</button>
          </div>` : '<p class="muted">Beginner lessons do not include resume-bullet templates. Local concept checks are not hiring evidence.</p>'}
          <div class="career-card-block">
            <div class="career-card-label">Interview question</div>
            <p>${escapeHtml(card.interviewQuestion || '')}</p>
          </div>
          <div class="career-card-block">
            <div class="career-card-label">Talking points</div>
            <ul>
              ${points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </details>
    `;
  }

  /* ========================================================================
     VIEW 4: 2027 OPS TRACKER & WEEKLY ENGINEERING REVIEW
     ======================================================================== */
  function derivedRoomStatus(roomId) {
    const Store = window.AgentBox.Store;
    const rooms = (window.AgentBox.DATA && window.AgentBox.DATA.rooms) || [];
    const room = rooms.find((r) => r.id === roomId);
    if (!room || !Store || typeof Store.getRoomProgress !== 'function') return 'Not started';
    const progress = Store.getRoomProgress(room);
    if (progress.complete) return 'Done';
    if (progress.solved > 0) return 'In progress';
    return 'Not started';
  }

  function renderOpsTracker() {
    const Store = window.AgentBox.Store;
    const DATA = window.AgentBox.DATA;
    const st = Store.getState();
    const today = new Date();

    return `
      <div class="page-header">
        <div>
          <div class="eyebrow">REAL-WORLD EXECUTION // SELF-PACED</div>
          <h1>Ops Tracker</h1>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="copy-cos-btn">📋 Copy Weekly Status Report</button>
        </div>
      </div>

      <div class="personal-pacing-banner local-practice-save-bar" data-personal-pacing-notice>
        <div class="local-practice-copy">
          <span class="tag tag-muted">LOCAL / PRACTICE</span>
          <span><strong>Personal Study Pacing (Browser <code>localStorage</code>):</strong> Milestone toggles, weekly reviews, and Export / Import Save JSON are mutable local study state only — visually and architecturally separate from CI-backed Proof of Work on your Operator portfolio.</span>
        </div>
        <div class="local-practice-actions">
          <button type="button" class="btn btn-sm" data-legacy-export>⬇ Export Save JSON · LOCAL</button>
          <label class="btn btn-sm" style="cursor:pointer;">
            ⬆ Import Save JSON · PRACTICE
            <input type="file" data-legacy-import accept="application/json" style="display:none;" />
          </label>
        </div>
      </div>

      <div class="dash-grid">
        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="panel">
            <div class="panel-header">
              <h2>Milestone Progress Tracker</h2>
              <span class="tag tag-cyan tracker-sync-pill">SELF-PACED MILESTONES</span>
            </div>
            <div class="table-scroll tracker-table-scroll" style="max-height:none;">
              <table class="data-table tracker-table">
                <thead>
                  <tr>
                    <th class="tracker-milestone">Milestone</th>
                    ${((DATA && DATA.milestones) || []).some((m) => m.due) ? '<th>Due</th>' : ''}
                    <th>Status</th>
                    <th class="tracker-lab-col">Lab</th>
                  </tr>
                </thead>
                <tbody>
                  ${((DATA && DATA.milestones) || []).map(m => {
                    const status = derivedRoomStatus(m.roomId);
                    return `
                      <tr>
                        <td class="tracker-milestone" style="font-weight:600;">${escapeHtml(milestoneTitle(m))}</td>
                        ${m.due ? `<td class="mono" style="white-space:nowrap;color:var(--text-secondary);">${m.due}</td>` : ''}
                        <td>
<span class="tracker-status-derived" data-room-status="${m.roomId}" data-status="${status}">${status}</span>
                        </td>
                        <td class="tracker-lab-col">
                          <button type="button" class="btn btn-sm tracker-train-btn" data-open-room="${m.roomId}">Train →</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <h2>Stale-Experiment Watchdog (7-Day Sunset)</h2>
              <span class="tag tag-amber">NO PROGRESS 7D → DEAD OR RESTART</span>
            </div>
            <form id="add-exp-form" style="display:flex;gap:8px;margin-bottom:14px;">
              <input type="text" id="new-exp-input" class="text-input" placeholder="${escapeHtml(window.AgentBox.WATCHDOG_INPUT_PLACEHOLDER || 'e.g., Automated PR Eval Gate (Day 1 baseline)')}" />
              <button type="submit" class="btn btn-cyan btn-sm">Add</button>
            </form>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${st.experiments.length ? st.experiments.map(exp => {
                const parsed = new Date(exp.lastProgress);
                const days = Number.isNaN(parsed.getTime()) ? 0 : Math.max(0, Math.floor((today - parsed) / 86400000));
                const age = window.AgentBox.formatDaysAgo ? window.AgentBox.formatDaysAgo(exp.lastProgress) : `${days}d ago`;
                const stale = days >= 7 && exp.status !== 'Dead';
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:6px;background:var(--bg-input);border:1px solid ${stale ? 'var(--crimson)' : 'var(--border-subtle)'};">
                    <div>
                      <div style="font-weight:700;font-size:13.5px;">${escapeHtml(exp.name)}</div>
                      <div class="mono" style="font-size:11px;color:${stale ? 'var(--crimson)' : 'var(--text-muted)'};">
                        Last progress: ${escapeHtml(exp.lastProgress)} (${escapeHtml(age)}) · Status: ${escapeHtml(exp.status)}
                        ${stale ? ' — ⚠️ EXCEEDED 7-DAY RULE!' : ''}
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="mini-btn" data-exp-touch="${exp.id}" data-exp-status="Active">Log Progress</button>
                      <button type="button" class="mini-btn danger" data-exp-touch="${exp.id}" data-exp-status="Dead">Mark Dead</button>
                      <button type="button" class="mini-btn danger" data-exp-del="${exp.id}">✕</button>
                    </div>
                  </div>
                `;
              }).join('') : '<div class="watchdog-empty">No experiments yet. Add the first routine you want the 7-day watchdog to track.</div>'}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2>Weekly Engineering Review</h2>
            <span class="tag tag-muted practice-xp-muted">LOCAL LOG</span>
          </div>
          <form id="sunday-review-form" style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
            <div>
              <label class="mono" style="font-size:11px;color:var(--text-secondary);">WHAT WAS BUILT / TESTED THIS WEEK?</label>
              <input type="text" name="built" class="text-input" placeholder="e.g., Hardened inbox scan" required />
            </div>
            <div>
              <label class="mono" style="font-size:11px;color:var(--text-secondary);">WHAT BROKE?</label>
              <input type="text" name="broke" class="text-input" placeholder="e.g., OAuth token expired" required />
            </div>
            <div>
              <label class="mono" style="font-size:11px;color:var(--text-secondary);">COST &amp; RETRIES TELEMETRY</label>
              <input type="text" name="costRetries" class="text-input" placeholder="e.g., $0.08/run, 0.4 retries" required />
            </div>
            <div>
              <label class="mono" style="font-size:11px;color:var(--text-secondary);">NEXT WEEK’S TARGET</label>
              <input type="text" name="nextTarget" class="text-input" placeholder="e.g., Commit Room 02 skill" required />
            </div>
            <button type="submit" class="btn btn-primary">Log Weekly Review</button>
          </form>

          <h3 style="margin-bottom:10px;">Review Logbook (${st.weeklyReviews.length})</h3>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:300px;overflow-y:auto;">
            ${st.weeklyReviews.length ? st.weeklyReviews.map(r => `
              <div style="padding:10px 12px;border-radius:6px;background:var(--bg-input);border:1px solid var(--border-subtle);font-size:12.5px;">
                <div class="mono" style="color:var(--neon-cyan);font-size:11px;margin-bottom:4px;">${r.date}</div>
                <div><strong>Built:</strong> ${r.built}</div>
                <div><strong>Broke:</strong> ${r.broke}</div>
                <div><strong>Cost/Retries:</strong> ${r.costRetries}</div>
                <div><strong>Next:</strong> ${r.nextTarget}</div>
              </div>
            `).join('') : '<p class="muted" style="font-size:13px;">No weekly reviews logged yet. Finish your first hands-on session and log it here.</p>'}
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 5: BADGES, RANKS & SAVE CODEX
     ======================================================================== */
  function guestCatalogState() {
    const DATA = window.AgentBox.DATA || { badges: [], ranks: [] };
    return {
      xp: 0,
      unlockedBadges: {},
      ranks: DATA.ranks || []
    };
  }

  function guestCatalogState() {
    const DATA = window.AgentBox.DATA || { badges: [], ranks: [] };
    return {
      xp: 0,
      unlockedBadges: {},
      ranks: DATA.ranks || []
    };
  }

  // Remembers whether the visitor expanded the Local Practice Gamification section
  // across re-renders (e.g., Codex category filters). null = default by auth state.
  let practiceGamificationOpen = null;

  function renderCodexHeader(actions = '') {
    return `
      <div class="page-header">
        <div>
          <div class="eyebrow">FIELD MANUAL // PRODUCTION PATTERNS</div>
          <h1>Field Manual</h1>
        </div>
        ${actions}
      </div>
    `;
  }

  function githubOAuthCopy(text = 'You can also sign in with GitHub.') {
    const gh = window.AgentBox.GitHubPow;
    const status = gh && typeof gh.getStatus === 'function' ? gh.getStatus() : null;
    const available = !!(status && status.configured === true);
    return `<span data-github-oauth${available ? '' : ' hidden'}> ${text}</span>`;
  }

  function renderCodexFallback() {
    const st = guestCatalogState();
    const rankInfo = { current: (st.ranks && st.ranks[0]) || { badge: '', name: '' } };
    return `
      ${renderCodexHeader()}
      <div class="guest-preview-banner" data-badges-guest-banner>
        <strong>Guest preview.</strong>
        The Field Manual stays readable without an account. Browser drill checkpoints remain local to this device; sign in with email and password, or use Create Account, to sync progress to the cloud and attach Tier 1 (self-hosted CI) credentials to your own operator portfolio. GitHub PoW verifies your GitHub username and repository separately.${githubOAuthCopy()}
      </div>
      ${renderOperatorCodex()}
    `;
  }

  function renderCodex() {
    const DATA = window.AgentBox.DATA || { badges: [], ranks: [] };
    let st = guestCatalogState();
    let rankInfo = { current: (DATA.ranks && DATA.ranks[0]) || { badge: '', name: 'Observer' } };
    try {
      const Store = window.AgentBox.Store;
      if (Store && typeof Store.getState === 'function') st = Store.getState() || st;
      if (Store && typeof Store.getRankInfo === 'function') rankInfo = Store.getRankInfo() || rankInfo;
    } catch (_) {
      st = guestCatalogState();
    }
    const signedIn = isSignedIn();
    const guestBanner = signedIn ? '' : `
      <div class="guest-preview-banner" data-badges-guest-banner>
        <strong>Guest preview.</strong>
        The Field Manual stays readable without an account. Browser drill checkpoints remain local to this device; sign in with email and password, or use Create Account, to sync progress to the cloud and attach Tier 1 (self-hosted CI) credentials to your own operator portfolio. GitHub PoW verifies your GitHub username and repository separately.${githubOAuthCopy()}
      </div>
    `;

    const actions = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-cyan" id="preview-operator-btn">Preview Public Profile</button>
          <span class="tag tag-muted" data-codex-local-notice>LOCAL / PRACTICE</span>
          <span class="local-practice-inline-note">Browser <code>localStorage</code> only — not CI Proof of Work</span>
        </div>`;

    return `
      ${renderCodexHeader(actions)}
      ${guestBanner}

      ${renderOperatorCodex()}

    `;
  }

  function renderOperatorCodex() {
    const entries = window.AgentBox.CODEX_ENTRIES || [];
    const categories = ['All', 'Architecture', 'Threat Vector', 'RAG & Retrieval', 'Sandboxing', 'Observability', 'CI/CD & Evals', 'Reliability'];
    const visible = codexFilter === 'All' ? entries : entries.filter((entry) => entry.category === codexFilter);
    return `
      <div class="panel" id="operator-codex" data-operator-codex>
        <div class="panel-header">
          <div>
            <div class="eyebrow">FIELD MANUAL // PRODUCTION PATTERNS</div>
            <h2>Production Patterns</h2>
          </div>
          <span class="tag tag-cyan">${visible.length} ENTRIES</span>
        </div>
        <div class="codex-filters">
          ${categories.map((category) => `
            <button type="button" class="btn btn-sm ${codexFilter === category ? 'btn-primary' : ''}" data-codex-filter="${category}">${category}</button>
          `).join('')}
        </div>
        ${visible.map((entry) => `
          <article class="codex-entry" data-codex-id="${escapeHtml(entry.id)}">
            <span class="tag tag-amber">${escapeHtml(entry.category)}</span>
            <h3>${escapeHtml(entry.title)}</h3>
            <p class="codex-rule">${escapeHtml(entry.rule)}</p>
            <p class="codex-failure"><strong>Failure mode prevented:</strong> ${escapeHtml(entry.failureMode || '')}</p>
            <div class="codex-patterns">
              <div class="codex-pattern bad">
                <div class="codex-pattern-label">Bad Pattern</div>
                <pre>${escapeHtml(entry.badPattern)}</pre>
              </div>
              <div class="codex-pattern good">
                <div class="codex-pattern-label">Good Pattern</div>
                <pre>${escapeHtml(entry.goodPattern)}</pre>
              </div>
            </div>
            <a class="codex-room-link" href="/room/${escapeHtml(String(entry.roomId || '').replace('room-', ''))}">${escapeHtml(entry.room)}</a>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderOperatorView() {
    if (!window.AgentBox.OperatorProfile) {
      return '<section class="panel"><p>Operator profile renderer is unavailable.</p></section>';
    }
    if (operatorHandle === 'reference') {
      return window.AgentBox.OperatorProfile.render(window.AgentBox.OperatorProfile.referenceDossier());
    }
    if (operatorHandle === 'me') {
      hydrateLocalReceipts();
      return window.AgentBox.OperatorProfile.render(window.AgentBox.OperatorProfile.localDossier());
    }
    return window.AgentBox.OperatorProfile.render(operatorProfileState.profile, {
      loading: operatorProfileState.loading,
      error: operatorProfileState.error
    });
  }

  let receiptHydration = Promise.resolve();
  let receiptHydrationSettled = false;
  let receiptHydrationInFlight = false;
  function hydrateLocalReceipts(force = false) {
    const Store = window.AgentBox.Store;
    if (!Store) return receiptHydration;
    if (receiptHydrationInFlight) return receiptHydration;
    if (receiptHydrationSettled && !force) return receiptHydration;
    if (typeof Store.distrustClientReceiptFlags === 'function') {
      Store.distrustClientReceiptFlags();
    }
    const st = Store.getState();
    const pending = Object.entries(st.verifiedArtifacts || {}).filter(([, item]) => item && item.receipt);
    receiptHydrationSettled = false;
    if (!pending.length) {
      receiptHydrationSettled = true;
      return receiptHydration;
    }
    receiptHydrationInFlight = true;
    receiptHydration = Promise.all(pending.map(async ([roomId, item]) => {
      try {
        const res = await fetch('/api/verify-receipt', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ receipt: item.receipt })
        });
        const data = await res.json().catch(() => ({}));
        const ok = Boolean(res.ok && data && data.ok && data.payload);
        Store.setVerifiedArtifact(roomId, { ...item, receiptVerified: ok, status: ok ? 'verified' : 'unverified' });
      } catch (_) {
        Store.setVerifiedArtifact(roomId, { ...item, receiptVerified: false, status: 'unverified' });
      }
    })).then(() => {
      receiptHydrationInFlight = false;
      receiptHydrationSettled = true;
      if (currentView === 'operator' && operatorHandle === 'me') render();
    });
    return receiptHydration;
  }

  async function loadRemoteOperator(handle) {
    operatorProfileState = { loading: true, error: '', profile: null };
    render();
    try {
      const res = await fetch(`/api/operator/${encodeURIComponent(handle)}`, { credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.error) || 'Operator profile not found.');
      operatorProfileState = { loading: false, error: '', profile: data.operator };
    } catch (err) {
      operatorProfileState = { loading: false, error: err.message || 'Unable to load operator profile.', profile: null };
    }
    if (currentView === 'operator' && operatorHandle === handle) render();
  }

  /* ========================================================================
     VIEW: START HERE + FAQ
     ======================================================================== */
  function renderStartHere() {
    const faqs = [
      {
        q: 'Who should NOT start here?',
        a: 'This is not a weekend checklist. Beginner needs only a browser. Before Builder, use the Foundations walkthrough to learn Python 3.12+, Git and GitHub Actions, JSON Schema / Pydantic, CLI debugging, and basic REST/LLM API error handling. BUILDER-03 is the first Builder lab that needs a local Python repository.'
      },
      {
        q: 'Is SpaceEggz free?',
        a: 'Yes. The SpaceEggz rooms on spaceeggz.com are free to use. GitHub and the optional AI assistants have their own free plans if you choose to use them.'
      },
      {
        q: 'What is Proof of Work and why connect GitHub?',
        a: 'Proof of Work is a public record of the rooms you finished. Connecting GitHub lets SpaceEggz write that record to one portfolio repository you choose, so you can share what you completed.'
      },
      {
        q: 'Is connecting the SpaceEggz GitHub App safe?',
        a: 'Yes, when you install it on only one repository. Create a dedicated SpaceEggz portfolio repo such as agentbox-operator, then install the SpaceEggz GitHub App on that single repo. SpaceEggz does not get access to your other repositories.'
      },
      {
        q: 'Will syncing spoil checkpoint answers in my public repo?',
        a: 'No. Sync marks completed tasks as verified and never publishes the secret DRILL-CHECKPOINT strings. Your public repo shows progress, not the answers.'
      },
      {
        q: 'Do I need my own AI bot to do the rooms?',
        a: 'No. Any free assistant works alongside the rooms, including Grok at grok.com, ChatGPT, Claude, or Gemini. If you want a private setup, you can use local Ollama instead.'
      },
      {
        q: 'Where is my progress saved?',
        a: 'If you are browsing as a guest, progress stays in this browser. If you sign in with email and password, or use Create Account, progress also saves to your SpaceEggz cloud account so you can continue on another device.'
      },
      {
        q: 'What is the Capstone project?',
        a: 'The Capstone is your own portfolio project. You pick one everyday problem, then design, test, and write it up as you finish rooms. When you sync GitHub Proof of Work, the Capstone appears at the top of your portfolio repo.'
      }
    ];

    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">OPERATOR ORIENTATION // ENGINEERING PREREQUISITES REQUIRED</div>
          <h1>Start Here</h1>
          <p class="muted" style="margin:8px 0 0;max-width:720px;">
            Follow these four steps to get oriented. Study Bot is optional help, not a substitute for the engineering prerequisites listed below.
          </p>
          ${renderEngineeringPrereqs()}
        </div>
        <a class="btn btn-cyan" href="/faq">Open FAQ</a>
      </section>

      <ol class="start-steps">
        <li class="panel start-step">
          <div class="start-step-num">1</div>
          <div>
            <h2>Open BEGINNER-01</h2>
            <p>A browser is enough. BEGINNER-01 runs in the browser, and the site grades it without signing in. New learners start at <strong>BEGINNER-01</strong>, then the Foundations Primer, Builder, Intermediate, and Mastery. Experienced learners can go to ROOM-00. The <a href="/placement">placement diagnostic</a> only recommends a starting point and does not unlock rooms. Inside a lesson you will see:</p>
            <ul class="start-plain-list">
              <li><strong>Tasks</strong> ask you to audit forensic JSONL traces and code for security failures. Submit the local verifier digest <code>ROOMXX-VERIFIED:&lt;12-hex&gt;</code> to record a local checkpoint, and submit a passing GitHub Actions CI run to verify your repository.</li>
              <li><strong>Hints</strong> are optional. Use one if you are stuck.</li>
              <li><strong>The room workspace</strong> is a safe practice pane. Change the controls, run the check, and read the result.</li>
              <li><strong>Local verifier checks</strong> confirm your work offline. Run the room's local verifier and submit its deterministic digest, <code>ROOMXX-VERIFIED:&lt;12-hex&gt;</code>. A correct check marks the task complete locally.</li>
            </ul>
            <div class="hero-actions">
              <a class="btn btn-primary" href="/beginner/01">Open BEGINNER-01</a>
              <a class="btn" href="/learning-path" data-nav="rooms">Browse the learning path</a>
            </div>
          </div>
        </li>

        <li class="panel start-step">
          <div class="start-step-num">2</div>
          <div>
            <h2>Sign in</h2>
            <p>Signing in saves progress to your SpaceEggz cloud account so you can continue on another device. Open <strong>Sign In</strong> and choose <strong>Create Account</strong> to register with email and password.${githubOAuthCopy(' You can also use <strong>Sign in with GitHub</strong>.')} GitHub PoW is a separate step for verifying your GitHub username and repository.</p>
            <p class="muted">Guests can still start and grade BEGINNER-01. Guest progress stays in this browser until you sign in.</p>
            <div class="hero-actions">
              ${(() => {
                const user = window.AgentBox.Auth && window.AgentBox.Auth.getUser && window.AgentBox.Auth.getUser();
                if (user) {
                  return `<p class="start-signed-in">Signed in as ${escapeHtml(user.displayName)} ✓</p>`;
                }
                return `<button type="button" class="btn btn-primary" data-open-signin>Sign in</button>`;
              })()}
            </div>
          </div>
        </li>

        <li class="panel start-step">
          <div class="start-step-num">3</div>
          <div>
            <h2>Save Proof of Work to GitHub</h2>
            <p>When you want a public record of finished rooms:</p>
            <ol class="start-plain-list">
              <li>Sign in with email and password, or create an account.${githubOAuthCopy('You can also sign in with GitHub.')}</li>
              <li>Create one SpaceEggz portfolio repository on GitHub, for example <code>agentbox-operator</code>.</li>
              <li>Install the SpaceEggz GitHub App on <strong>only that single repo</strong>.</li>
              <li>Open GitHub PoW and click Sync.</li>
            </ol>
            <p>We never touch your other repositories, and we never publish secret checkpoint answers. Synced files mark tasks as verified without leaking the deterministic local verifier digests (<code>ROOMXX-VERIFIED:&lt;12-hex&gt;</code>).</p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary" data-open-pow>Open GitHub Proof of Work</button>
            </div>
          </div>
        </li>

        <li class="panel start-step">
          <div class="start-step-num">4</div>
          <div>
            <h2>Don't have your own AI bot?</h2>
            <p>You do not need one. Guests can try guided <strong>Study Bot</strong> walkthroughs immediately using the button in the corner, and signed-in members get full interactive queries. You can also use any free browser assistant next to the rooms:</p>
            <ul class="start-plain-list">
              <li><a href="https://grok.com" target="_blank" rel="noopener noreferrer">Grok</a> at grok.com</li>
              <li>ChatGPT, Claude, or Gemini in the browser</li>
              <li><a href="https://ollama.com" target="_blank" rel="noopener noreferrer">Ollama</a> if you want a private local setup</li>
            </ul>
            <p class="muted">The rooms themselves run in SpaceEggz. An assistant is optional help, not a requirement.</p>
          </div>
        </li>
      </ol>

      <section id="faq" class="faq-section">
        <div class="page-header">
          <div>
            <div class="eyebrow">FAQ // QUICK ANSWERS</div>
            <h2>Frequently asked questions</h2>
          </div>
        </div>
        <div class="faq-list">
          ${faqs.map((item, idx) => `
            <article class="faq-item">
              <button type="button" class="faq-toggle" data-faq-toggle aria-expanded="false" aria-controls="faq-panel-${idx}" id="faq-btn-${idx}">
                <span>${item.q}</span>
                <span class="faq-icon" aria-hidden="true">+</span>
              </button>
              <div class="faq-panel" id="faq-panel-${idx}" role="region" aria-labelledby="faq-btn-${idx}" hidden>
                <p>${item.a}</p>
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `;
  }

  function renderGovernancePage(kind) {
    if (kind === 'privacy') {
      const privateContactLine = PRIVACY_CONTACT_EMAIL
        ? `<li><strong>Unauthenticated Privacy Requests (Colorado Privacy Act / GDPR / CCPA):</strong> Email <a class="dossier-link" href="mailto:${escapeHtml(PRIVACY_CONTACT_EMAIL)}">${escapeHtml(PRIVACY_CONTACT_EMAIL)}</a> to submit data access, export, or deletion requests without signing in. Security disclosures are governed by <a class="dossier-link" href="/.well-known/security.txt">/.well-known/security.txt</a>.</li>`
        : '';
      return `
        <section class="panel governance-page" data-governance-page="privacy">
          <div class="panel-header">
            <div>
              <div class="eyebrow">GOVERNANCE // DATA HANDLING</div>
              <h1>Privacy Policy</h1>
            </div>
            <span class="tag tag-cyan">SPACEEGGZ v1.0.0</span>
          </div>
          <p class="mono muted"><strong>Effective Date:</strong> ${escapeHtml((registryApi() && registryApi().privacyPolicy && registryApi().privacyPolicy.effectiveDate) || 'December 31, 2026')} · <strong>Operator / Data Controller:</strong> ${escapeHtml((registryApi() && registryApi().privacyPolicy && registryApi().privacyPolicy.operator) || 'Space Eggz LLC (a Colorado limited liability company), operating SpaceEggz.')}</p>
          <p>${escapeHtml((registryApi() && registryApi().privacyPolicy && registryApi().privacyPolicy.intro) || '')}</p>
          <ul class="start-plain-list">
            ${(registryApi() && typeof registryApi().renderPrivacyPolicyList === 'function') ? registryApi().renderPrivacyPolicyList() : ''}
          </ul>
          <h2>Cookies</h2>
          <p>SpaceEggz sets cookies only for sign-in and security. These cookies are not used for advertising or analytics. A signed-out visit sets no cookie. Until you sign in, room drill progress, Foundations checks, milestone toggles, and weekly reviews stay in this browser via localStorage.</p>
          <ul class="start-plain-list">
            <li><strong>spaceeggz_session:</strong> Set when you sign in or create an account with email and password, and when GitHub sign-in or GitHub account linking succeeds. It is HttpOnly and SameSite=Lax, with Path=/. It is Secure in production (HTTPS) and omitted on local HTTP. It lasts 14 days (Max-Age=1209600). Sign-out and Delete Account &amp; Cloud Data clear it.</li>
            <li><strong>spaceeggz_github_oauth:</strong> Set when GitHub sign-in or GitHub account linking starts. It stores a short-lived OAuth state value for 10 minutes (Max-Age=600). It is HttpOnly and SameSite=Lax, with Path=/. It is Secure in production (HTTPS) and omitted on local HTTP. The GitHub callback clears it.</li>
          </ul>
          <p>SpaceEggz sets no other cookies.</p>
          <p>Cloudflare hosts and serves spaceeggz.com. As part of its service, Cloudflare may inject an email-obfuscation script (<code>/cdn-cgi/.../email-decode.min.js</code>) and Network Error Logging (NEL) reporting headers. These are not advertising or behavioral analytics. See the <a class="dossier-link" href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare Privacy Policy</a>.</p>
          <h2>Data Deletion &amp; Privacy Requests</h2>
          <p>You can manage or remove your data as follows:</p>
          <ul class="start-plain-list">
            <li><strong>Delete Account &amp; Cloud Data:</strong> Sign in, open <strong>Local state</strong> in the footer, and select <strong>Delete Account &amp; Cloud Data</strong>. After you confirm, SpaceEggz permanently deletes your account from Cloudflare D1, including your sessions, synced progress, GitHub connection, Study Bot usage records, capstone data, and attestations, and signs you out. This action cannot be undone. Data already saved in your browser or on GitHub is separate and can be removed as described below.</li>
            <li><strong>Delete Local Browser State Immediately:</strong> Open <strong>Local state</strong> in the footer and select <strong>Reset Progress</strong> to erase all local browser storage on this device.</li>
            <li><strong>Revoke GitHub Access:</strong> Revoke SpaceEggz OAuth access at any time in <a class="dossier-link" href="https://github.com/settings/applications" target="_blank" rel="noopener noreferrer">GitHub Settings → Applications</a>.</li>
            ${privateContactLine}
          </ul>
          <div class="hero-actions">
            <a class="btn btn-sm btn-cyan" href="/command-hq">← Back to Command HQ</a>
            <a class="btn btn-sm" href="/terms">Terms of Service</a>
            <a class="btn btn-sm" href="/contact">Contact &amp; Support</a>
          </div>
        </section>
      `;
    }
    if (kind === 'terms') {
      return `
        <section class="panel governance-page" data-governance-page="terms">
          <div class="panel-header">
            <div>
              <div class="eyebrow">GOVERNANCE // USAGE TERMS</div>
              <h1>Terms of Service</h1>
            </div>
            <span class="tag tag-cyan">MIT LICENSE</span>
          </div>
          <p class="mono muted"><strong>Effective Date:</strong> December 30, 2026 · <strong>Operator:</strong> Space Eggz LLC (Colorado, USA) · <strong>Open-Source License:</strong> MIT License (for repository code).</p>
          <h2>Open-Source License &amp; Scope</h2>
          <p>SpaceEggz rooms, reference harnesses, and public documentation are open-source under the MIT License for educational and engineering evaluation purposes.</p>
          <h2>Acceptable Use</h2>
          <ul class="start-plain-list">
            <li>Do not abuse, bypass, or flood Cloudflare Workers AI / Study Bot rate limits or authentication endpoints.</li>
            <li>Do not falsify, forge, or misrepresent Proof of Work receipts, commit SHAs, or external attestations.</li>
            <li>Do not run security or adversarial testing techniques from these rooms against systems you do not own or lack explicit written authorization to test.</li>
          </ul>
          <h2>Accounts &amp; Termination</h2>
          <p>Accounts are optional and may be suspended or terminated if used to abuse platform rate limits, submit forged attestations, or violate these terms. You may stop using the service at any time. You can delete your account and associated Cloudflare D1 progress at any time via <strong>Local state → Delete Account &amp; Cloud Data</strong>, and revoke GitHub OAuth access where enabled.</p>
          <h2>Attestation &amp; Control-Mapping Disclaimers</h2>
          <p>Self-hosted GitHub Actions receipts remain <strong>Tier 1 · Self-Verified / Unattested</strong> unless a Tier 2 external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>) verifies them. <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo. <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation. Regulatory tables (including NIST AI RMF, OWASP LLM Top 10, FedRAMP, and CMMC mappings) are <strong>Control Mapping &amp; Architectural Alignment Targets only — not a certification</strong> or formal audit opinion.</p>
          <h2>Disclaimer of Warranties</h2>
          <p>SpaceEggz is provided <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong>, without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, or non-infringement.</p>
          <h2>Limitation of Liability</h2>
          <p>To the maximum extent permitted by law, Space Eggz LLC, its maintainers, and contributors are not liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of data, profits, or revenue arising from your use of the site or rooms.</p>
          <h2>Governing Law</h2>
          <p>These terms are governed by the laws of the <strong>${escapeHtml(TERMS_GOVERNING_LAW)}</strong>, without regard to conflict-of-law principles.</p>
          <div class="hero-actions">
            <a class="btn btn-sm btn-cyan" href="/command-hq">← Back to Command HQ</a>
            <a class="btn btn-sm" href="/privacy">Privacy Policy</a>
            <a class="btn btn-sm" href="/contact">Contact &amp; Support</a>
          </div>
        </section>
      `;
    }
    return `
      <section class="panel governance-page" data-governance-page="contact">
        <div class="panel-header">
          <div>
            <div class="eyebrow">GOVERNANCE // SUPPORT &amp; SECURITY</div>
            <h1>Contact &amp; Support</h1>
          </div>
          <span class="tag tag-cyan">OPEN SOURCE</span>
        </div>
        <p class="mono muted"><strong>Platform Operator:</strong> Space Eggz LLC, operating SpaceEggz. The source repositories are hosted under the <code>WestRocky</code> GitHub namespace.</p>
        <h2>Private Security Disclosures</h2>
        <p><strong>Do not report security vulnerabilities in public GitHub Issues.</strong> Report suspected vulnerabilities privately through GitHub Private Vulnerability Reporting (Security Advisories) or via the out-of-band fallback below. Target initial acknowledgment SLA: <strong>72 hours</strong>.</p>
        <ul class="start-plain-list">
          <li><strong>Private Security Advisory (Preferred):</strong> <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz/security/advisories/new" target="_blank" rel="noopener noreferrer">github.com/WestRocky/spaceeggz/security/advisories/new</a></li>
          <li><strong>Out-of-Band Email Fallback (No GitHub Account Required):</strong> <a class="dossier-link" href="mailto:security@spaceeggz.com">security@spaceeggz.com</a></li>
          <li><strong>RFC 9116 Disclosure Metadata:</strong> <a class="dossier-link" href="/.well-known/security.txt">/.well-known/security.txt</a></li>
          <li><strong>Security Policy &amp; Scope:</strong> <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a></li>
        </ul>
        <h2>Public Bug Reports &amp; Engineering Questions</h2>
        <p>For non-sensitive bug reports and engineering questions about SpaceEggz and the <code>agentbox-capstone-template</code> eval harness:</p>
        <ul class="start-plain-list">
          <li><strong>Public Issue Tracker (non-sensitive bugs &amp; questions only):</strong> <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz/issues" target="_blank" rel="noopener noreferrer">github.com/WestRocky/spaceeggz/issues</a></li>
          <li><strong>Reference Capstone Template:</strong> <a class="dossier-link" href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">github.com/WestRocky/agentbox-capstone-template</a></li>
          <li><strong>Maintainer Profile:</strong> <a class="dossier-link" href="https://github.com/WestRocky" target="_blank" rel="noopener noreferrer">github.com/WestRocky</a> · <a class="dossier-link" href="https://x.com/west7lol" target="_blank" rel="noopener noreferrer">@west7lol</a></li>
        </ul>
        <div class="hero-actions">
          <a class="btn btn-sm btn-cyan" href="/command-hq">← Back to Command HQ</a>
          <a class="btn btn-sm" href="/privacy">Privacy Policy</a>
          <a class="btn btn-sm" href="/terms">Terms of Service</a>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     RENDER DISPATCH & EVENT BINDING
     ======================================================================== */
  function cleanupTransientRouteUi() {
    routeCleanupCount += 1;
    const AB = window.AgentBox || {};
    if (AB.Modals && typeof AB.Modals.closeAll === 'function') {
      AB.Modals.closeAll();
    } else {
      if (AB.Auth && typeof AB.Auth.closeModal === 'function') AB.Auth.closeModal();
      if (AB.GitHubPow && typeof AB.GitHubPow.close === 'function') AB.GitHubPow.close();
      ['local-state-modal', 'local-state-overlay'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      });
    }
    if (AB.AttackBox && typeof AB.AttackBox.resetForRouteChange === 'function') {
      AB.AttackBox.resetForRouteChange();
    }
  }

  function onPopState(event) {
    const before = routeCleanupCount;
    const pending = pendingProgrammaticRoute;
    pendingProgrammaticRoute = null;
    applyRoute();
    if (routeCleanupCount !== before) return;
    // Programmatic navigation already cleaned up during its synchronous render.
    if (pending !== null && pending === normalizePath(readRoute())) return;
    if (event && event.oldURL && event.newURL && event.oldURL === event.newURL) return;
    // A different path can still resolve to the same view, such as a locked-room redirect.
    cleanupTransientRouteUi();
  }

  function onHashChange() {
    if (redirectLegacyHash()) applyRoute();
  }

  function onDocumentClick(event) {
    if (event.defaultPrevented) return;
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target && event.target.closest ? event.target.closest('a') : null;
    if (!link) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href) return;
    if (link.hasAttribute('data-full-reload')) return;
    if (href.startsWith('#') && !href.startsWith('#/')) return;
    let url;
    try {
      url = new URL(link.href, window.location.origin);
    } catch (_) {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (isStaticPassthrough(url.pathname)) return;
    event.preventDefault();
    const next = (href.startsWith('#/') ? href.slice(1) : (url.pathname + url.search));
    navigateTo(next);
  }

  function upsertMeta(selector, attr, value) {
    if (!document.head) return;
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
      if (selector.includes('canonical')) el.setAttribute('rel', 'canonical');
      else if (selector.includes('og:')) el.setAttribute('property', selector.match(/property="([^"]+)"/)?.[1] || '');
      else if (selector.includes('name=')) el.setAttribute('name', selector.match(/name="([^"]+)"/)?.[1] || '');
      document.head.appendChild(el);
    }
    el.setAttribute(attr, value);
  }

  function applyPageMeta() {
    const reg = registryApi();
    const path = pathForState();
    const meta = currentView === 'not-found'
      ? {
          title: 'Page not found — SpaceEggz',
          description: 'That SpaceEggz route does not exist.',
          canonical: 'https://spaceeggz.com/'
        }
      : ((reg && typeof reg.pageMeta === 'function' && reg.pageMeta(path)) || {
          title: 'SpaceEggz — Fail-Closed AI Agent Engineering',
          description: 'Free, hands-on AI security-engineering curriculum built around fail-closed verifiers, cryptographic approval gates, and CI-verified proof of work.',
          canonical: 'https://spaceeggz.com/'
        });
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'content', meta.description);
    upsertMeta('link[rel="canonical"]', 'href', meta.canonical);
    upsertMeta('meta[property="og:title"]', 'content', meta.title);
    upsertMeta('meta[property="og:description"]', 'content', meta.description);
    upsertMeta('meta[property="og:url"]', 'content', meta.canonical);
    upsertMeta('meta[name="twitter:title"]', 'content', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'content', meta.description);
    setRobotsMeta(currentView === 'public-profile');
  }

  function setRobotsMeta(noindex) {
    if (!document.head) return;
    let robots = document.head.querySelector('meta[name="robots"]');
    if (noindex) {
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex,nofollow');
      return;
    }
    if (robots) robots.remove();
  }

  function renderNotFound() {
    return `
      <section class="page-header" data-not-found>
        <div>
          <div class="eyebrow">HTTP 404</div>
          <h1>Page not found</h1>
          <p class="muted">That route is not part of the SpaceEggz curriculum. Use the Learning Path or return to Command HQ.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="/">Command HQ</a>
            <a class="btn btn-cyan" href="/learning-path">Learning Path</a>
          </div>
        </div>
      </section>
    `;
  }

  function moduleGlobalReady(globalName) {
    return Boolean(window.AgentBox && window.AgentBox[globalName]);
  }

  function currentRouteModules() {
    const registry = registryApi();
    if (registry && typeof registry.routeModulesFor === 'function') {
      return registry.routeModulesFor(currentView, currentView === 'room' ? activeRoomId : null) || [];
    }
    return [];
  }

  function currentRouteModulesReady() {
    return currentRouteModules().every((item) => moduleGlobalReady(item.globalName));
  }

  function currentRouteStylesReady() {
    const registry = registryApi();
    if (!registry || typeof registry.stylesForRoute !== 'function') return true;
    return registry.stylesForRoute(pathForState()).every((href) => document.querySelector(`link[rel="stylesheet"][href="${href}"]`));
  }

  function loadClassicStyles(href) {
    const existing = document.querySelector(`link[rel="stylesheet"][href="${href}"]`);
    if (existing) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error(`Failed to load ${href}`));
      document.head.appendChild(link);
    });
  }

  function loadClassicScript(src) {
    if (loadedScripts[src]) return loadedScripts[src];
    loadedScripts[src] = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === '1' || document.readyState !== 'loading') {
          resolve();
          return;
        }
        existing.addEventListener('load', () => {
          existing.dataset.loaded = '1';
          resolve();
        }, { once: true });
        existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = () => {
        script.dataset.loaded = '1';
        resolve();
      };
      script.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(script);
    });
    return loadedScripts[src];
  }

  async function ensureCurrentRouteModules() {
    const registry = registryApi();
    const path = pathForState();
    if (registry && typeof registry.stylesForRoute === 'function') {
      for (const href of registry.stylesForRoute(path)) {
        await loadClassicStyles(href);
      }
      pinMobileStylesheet();
    }
    const modules = currentRouteModules();
    for (const item of modules) {
      if (moduleGlobalReady(item.globalName)) continue;
      await loadClassicScript(item.src);
      if (!moduleGlobalReady(item.globalName)) {
        throw new Error(`Loaded ${item.src} but ${item.globalName} is unavailable.`);
      }
    }
  }

  function renderLabLoadState(kind) {
    const path = pathForState();
    if (kind === 'error') {
      return `
        <section class="panel" data-lab-load-error role="alert">
          <div class="eyebrow">LAB MODULE</div>
          <h1>This lab could not be loaded</h1>
          <p class="muted">The lesson module failed to load, so the lab was not left empty. Reload this page to try again.</p>
          <p><a class="btn btn-primary" href="${escapeHtml(path)}" data-full-reload>Reload this page</a></p>
        </section>
      `;
    }
    return `
      <section class="panel" data-lab-load-pending role="status">
        <p class="muted">Loading this lesson…</p>
      </section>
    `;
  }

  function render() {
    const main = document.getElementById('main-content');
    if (!main) return;
    const route = hashForState();
    if (renderedRoute !== null && route !== renderedRoute) cleanupTransientRouteUi();
    renderedRoute = route;
    applyPageMeta();

    if (labLoadError) {
      main.innerHTML = renderLabLoadState('error');
      refreshHud();
      return;
    }
    if (!currentRouteModulesReady() || !currentRouteStylesReady()) {
      main.innerHTML = renderLabLoadState('pending');
      refreshHud();
      if (!moduleLoadInFlight) {
        const pendingView = currentView;
        const pendingRoom = activeRoomId;
        moduleLoadInFlight = ensureCurrentRouteModules()
          .then(() => {
            labLoadError = null;
          })
          .catch((err) => {
            labLoadError = err || new Error('Lab module failed to load.');
          })
          .finally(() => {
            moduleLoadInFlight = null;
            if (pendingView !== currentView || pendingRoom !== activeRoomId) {
              labLoadError = null;
            }
            render();
          });
      }
      return;
    }

    if (currentView === 'dashboard') main.innerHTML = renderDashboard();
    else if (currentView === 'start') main.innerHTML = renderStartHere();
    else if (currentView === 'faq') main.innerHTML = window.AgentBox.SitePages ? window.AgentBox.SitePages.renderFaq() : renderStartHere();
    else if (currentView === 'about') main.innerHTML = window.AgentBox.SitePages ? window.AgentBox.SitePages.renderAbout() : renderNotFound();
    else if (currentView === 'glossary') main.innerHTML = window.AgentBox.SitePages ? window.AgentBox.SitePages.renderGlossary() : renderNotFound();
    else if (currentView === 'placement') main.innerHTML = window.AgentBox.SitePages ? window.AgentBox.SitePages.renderPlacement() : renderNotFound();
    else if (currentView === 'portfolio') main.innerHTML = window.AgentBox.SitePages ? window.AgentBox.SitePages.renderPortfolioSettings() : renderNotFound();
    else if (currentView === 'public-profile') main.innerHTML = '<section class="panel"><p class="muted">Loading public profile…</p></section>';
    else if (currentView === 'rooms') main.innerHTML = renderRoomsCatalog();
    else if (currentView === 'room') main.innerHTML = renderRoomWorkspace();
    else if (currentView === 'tracker') main.innerHTML = renderOpsTracker();
    else if (currentView === 'codex') {
      try {
        main.innerHTML = renderCodex();
      } catch (_) {
        main.innerHTML = renderCodexFallback();
      }
    }
    else if (currentView === 'foundations') main.innerHTML = window.AgentBox.Foundations
      ? window.AgentBox.Foundations.render()
      : '<section class="panel"><p>Engineering Foundations Primer is unavailable.</p></section>';
    else if (currentView === 'capstone') main.innerHTML = window.AgentBox.Capstone.render();
    else if (currentView === 'operator') main.innerHTML = renderOperatorView();
    else if (currentView === 'pow') main.innerHTML = window.AgentBox.PowBlueprint
      ? window.AgentBox.PowBlueprint.render(powRoomId)
      : '<section class="panel"><p>Proof of Work blueprint renderer is unavailable.</p></section>';
    else if (currentView === 'privacy' || currentView === 'terms' || currentView === 'contact') {
      main.innerHTML = renderGovernancePage(currentView);
    }
    else if (currentView === 'not-found') {
      main.innerHTML = renderNotFound();
    }

    refreshHud();
    bindViewEvents(main);
    if (currentView === 'rooms') applyLearningPathContinueMarker(main);
    if (window.AgentBox.Provenance && window.AgentBox.Provenance.hydrateBenchmark) window.AgentBox.Provenance.hydrateBenchmark(main);
    if (currentView === 'foundations' && window.AgentBox.Foundations) window.AgentBox.Foundations.bind(main);
    if (currentView === 'placement' && window.AgentBox.SitePages) window.AgentBox.SitePages.bind(main);
    if (currentView === 'portfolio' && window.AgentBox.SitePages) window.AgentBox.SitePages.bindPortfolio(main);
    if (currentView === 'public-profile' && window.AgentBox.SitePages) {
      setRobotsMeta(true);
      fetch(`/api/u/${encodeURIComponent(operatorHandle || '')}`).then((res) => res.json()).then((data) => {
        const profile = data && data.profile;
        main.innerHTML = window.AgentBox.SitePages.renderPublicProfile(profile);
        setRobotsMeta(!(profile && profile.allowIndex === true));
      }).catch(() => {
        main.innerHTML = window.AgentBox.SitePages.renderPublicProfile(null);
        setRobotsMeta(true);
      });
    }
  }

  function bindViewEvents(root) {
    const Store = window.AgentBox.Store;
    if (currentView === 'dashboard') {
      const box = root.querySelector('[data-completion-records]');
      if (box) {
        fetch('/api/completion-records', { credentials: 'same-origin' }).then((res) => res.json()).then((data) => {
          const records = (data && data.records) || [];
          if (!records.length) {
            box.innerHTML = '<div class="eyebrow">COMPLETION RECORDS</div><p>No completion record is issued yet. Records appear only after server verification. A completion record is not a certification. Control Mapping Targets only — not a certification.</p>';
            return;
          }
          box.innerHTML = '<div class="eyebrow">COMPLETION RECORDS</div>' + records.map((record) => `<article class="panel"><h2>${escapeHtml(record.title)}</h2><p>${escapeHtml(record.standing)}</p><p>${escapeHtml(record.disclaimer)}</p>${record.prerequisiteNote ? `<p>${escapeHtml(record.prerequisiteNote)}</p>` : ''}${record.changedFilesNote ? `<p>${escapeHtml(record.changedFilesNote)}</p>` : ''}</article>`).join('');
        }).catch(() => {
          box.innerHTML = '<div class="eyebrow">COMPLETION RECORDS</div><p>Completion records are unavailable. Nothing was issued.</p>';
        });
      }
    }

    // Phase jump links scroll in place; never let href="#anchor" overwrite the SPA hash route.
    root.querySelectorAll('[data-phase-jump]').forEach(link => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const target = document.getElementById(link.dataset.phaseJump);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    const DATA = window.AgentBox.DATA;
    const Sound = window.AgentBox.Sound;

    root.querySelector('[data-dismiss-gate-banner]')?.addEventListener('click', (event) => {
      event.stopPropagation();
      gateLockBanner = null;
      const banner = root.querySelector('[data-gate-lock-banner]');
      if (banner) banner.remove();
    });

    // Navigation & open room buttons
    root.querySelectorAll('[data-homepage-track]').forEach((el) => {
      el.addEventListener('click', () => {
        rememberHomepageTrack(el.dataset.homepageTrack);
      });
    });

    root.querySelectorAll('[data-open-room]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        Sound.play('click');
        openRoom(el.dataset.openRoom);
      });
    });

    root.querySelectorAll('[data-view-pow]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        event.preventDefault();
        Sound.play('click');
        openPow(el.dataset.viewPow);
      });
    });

    root.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        Sound.play('click');
        navigate(el.dataset.nav);
      });
    });

    root.querySelectorAll('[data-open-dossier]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        Sound.play('click');
        openOperator(el.dataset.openDossier || publicDossierHandle());
      });
    });

    root.querySelector('#dash-open-attackbox')?.addEventListener('click', () => {
      window.AgentBox.AttackBox.toggle(true);
    });

    root.querySelector('[data-open-signin]')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      window.AgentBox.Auth && window.AgentBox.Auth.openModal('login');
    });

    root.querySelector('[data-open-pow]')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      const user = window.AgentBox.Auth && window.AgentBox.Auth.getUser();
      if (!user) {
        window.AgentBox.Auth && window.AgentBox.Auth.openModal('login');
        return;
      }
      window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.open();
    });

    root.querySelectorAll('[data-faq-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const panel = item && item.querySelector('.faq-panel');
        const icon = btn.querySelector('.faq-icon');
        const open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (item) item.classList.toggle('open', !open);
        if (panel) panel.hidden = open;
        if (icon) icon.textContent = open ? '+' : '–';
        window.AgentBox.Sound.play('click');
      });
    });

    if (currentView === 'faq') {
      document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (currentView === 'capstone' && window.AgentBox.Capstone) {
      window.AgentBox.Capstone.bind(root);
    }

    if (currentView === 'operator' && window.AgentBox.OperatorProfile && window.AgentBox.OperatorProfile.bind) {
      window.AgentBox.OperatorProfile.bind(root);
    }

    // Dashboard 1% target checkboxes
    root.querySelectorAll('[data-target-check]').forEach(el => {
      el.addEventListener('change', e => {
        Store.setTargetCheck(e.target.dataset.targetCheck, e.target.checked);
        Sound.play('click');
        render();
      });
    });

    // Rooms difficulty filter
    root.querySelectorAll('[data-filter-diff]').forEach(el => {
      el.addEventListener('click', () => {
        difficultyFilter = el.dataset.filterDiff;
        Sound.play('click');
        render();
      });
    });

    // Room Workspace Events
    if (currentView === 'room') {
      const room = catalogRooms().find(r => r.id === activeRoomId) || ((DATA && DATA.rooms) || []).find(r => r.id === activeRoomId) || ((DATA && DATA.rooms) || [])[0];

      // Task accordions
      root.querySelectorAll('[data-toggle-task]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tid = btn.dataset.toggleTask;
          collapsedTasks[tid] = !collapsedTasks[tid];
          Sound.play('click');
          render();
        });
      });

      // MCQ submissions — graded on the server. Fail closed if /api/grade errors.
      root.querySelectorAll('[data-mcq-qid]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const qid = btn.dataset.mcqQid;
          const idx = parseInt(btn.dataset.mcqIdx, 10);
          const q = findQuestion(room, qid);
          if (!q) return;
          if (roomPreviewLocked) {
            toast('Read-only preview', 'Submission stays locked until the previous room is complete.', 'err');
            return;
          }
          const grader = window.AgentBox.GradeClient;
          if (!grader || typeof grader.grade !== 'function') {
            toast('Grading unavailable', 'The submission was not accepted.', 'err');
            return;
          }
          const result = await grader.grade({ questionId: qid, kind: 'mcq', selectedIndex: idx });
          if (!result.ok) {
            Sound.play('error');
            toast('Grading unavailable', result.error || 'The submission was not accepted.', 'err');
            return;
          }
          rememberExplanation(qid, result.explanation);
          if (result.correct) {
            const accepted = typeof grader.acceptVerifiedSolve === 'function'
              ? await grader.acceptVerifiedSolve(qid)
              : false;
            if (accepted) Store.markQuestionSolved(q, room, { selectedIndex: idx, verified: true });
            else toast('Unlock stays closed', 'A correct grade needs a signed receipt or a signed-in account before it can unlock progress.', 'err');
            render();
          } else {
            btn.classList.add('selected-wrong');
            Sound.play('error');
            toast('Incorrect Answer', result.explanation || 'Check the task intel or reveal a hint and try again.', 'err');
          }
        });
      });

      // Flag submissions — graded on the server. Fail closed if /api/grade errors.
      root.querySelectorAll('[data-flag-qid]').forEach(form => {
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const qid = form.dataset.flagQid;
          const q = findQuestion(room, qid);
          const inp = form.querySelector('input');
          if (!q || !inp) return;
          if (roomPreviewLocked) {
            toast('Read-only preview', 'Submission stays locked until the previous room is complete.', 'err');
            return;
          }
          const val = inp.value.trim();
          const grader = window.AgentBox.GradeClient;
          if (!grader || typeof grader.grade !== 'function') {
            toast('Grading unavailable', 'The submission was not accepted.', 'err');
            return;
          }
          const result = await grader.grade({ questionId: qid, kind: 'digest', submission: val });
          if (!result.ok) {
            Sound.play('error');
            toast('Grading unavailable', result.error || 'The submission was not accepted.', 'err');
            return;
          }
          rememberExplanation(qid, result.explanation);
          if (result.correct) {
            const accepted = typeof grader.acceptVerifiedSolve === 'function'
              ? await grader.acceptVerifiedSolve(qid)
              : false;
            if (accepted) Store.markQuestionSolved(q, room, { submission: val, verified: true });
            else toast('Unlock stays closed', 'A correct grade needs a signed receipt or a signed-in account before it can unlock progress.', 'err');
            render();
          } else {
            Sound.play('error');
            toast('Invalid Drill Checkpoint', result.explanation || 'That local checkpoint does not match.', 'err');
          }
        });
      });

      // Hints
      root.querySelectorAll('[data-hint-qid]').forEach(btn => {
        btn.addEventListener('click', () => {
          Store.revealHint(btn.dataset.hintQid);
          Sound.play('click');
          render();
        });
      });

      // Bind Interactive Lab pane
      const labBody = root.querySelector('#active-lab-body');
      if (labBody) {
        const rerenderLab = () => {
          labBody.innerHTML = window.AgentBox.Labs.render(room.labId);
          window.AgentBox.Labs.bindEvents(labBody, room.id, rerenderLab);
        };
        window.AgentBox.Labs.bindEvents(labBody, room.id, rerenderLab);
      }

      const yamlText = () => {
        const registry = window.AgentBox.ROOM_REGISTRY;
        if (registry && typeof registry.workflowSnippet === 'function') return registry.workflowSnippet('room-06');
        return DATA.agentEvalsYml || root.querySelector('#agent-evals-yml')?.textContent || '';
      };
      const artifactById = (id) => (window.AgentBox.LAB_ARTIFACTS && window.AgentBox.LAB_ARTIFACTS[id]) || null;

      root.querySelectorAll('[data-copy-artifact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const artifact = artifactById(btn.dataset.copyArtifact);
          if (!artifact) return;
          navigator.clipboard && navigator.clipboard.writeText(artifact.content).catch(() => {});
          Sound.play('click');
          toast('Artifact Copied', `${artifact.filename} copied to clipboard.`);
        });
      });

      root.querySelectorAll('[data-download-artifact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const artifact = artifactById(btn.dataset.downloadArtifact);
          if (!artifact) return;
          const blob = new Blob([artifact.content], { type: artifact.mime || 'text/plain;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = artifact.filename;
          a.click();
          URL.revokeObjectURL(url);
          Sound.play('click');
          toast('Artifact Downloaded', `Saved ${artifact.filename} for your Proof of Work repo.`);
        });
      });

      root.querySelectorAll('[data-copy-yaml]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const text = yamlText();
          navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {});
          Sound.play('click');
          toast('Workflow Copied', '.github/workflows/room06-gate.yml copied to clipboard.');
        });
      });

      root.querySelectorAll('[data-download-yaml]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const blob = new Blob([yamlText()], { type: 'text/yaml;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'room06-gate.yml';
          a.click();
          URL.revokeObjectURL(url);
          Sound.play('click');
          toast('Workflow Downloaded', 'Saved room06-gate.yml for your Proof of Work repo.');
        });
      });

      root.querySelector('[data-copy-career-bullet]')?.addEventListener('click', () => {
        const bullet = room.careerCard && room.careerCard.resumeBullet;
        if (!bullet) return;
        navigator.clipboard && navigator.clipboard.writeText(bullet).catch(() => {});
        Sound.play('click');
        toast('Resume Bullet Copied', 'Career translation bullet copied to clipboard.');
      });

      if (room.id === 'room-00' && window.AgentBox.Room00Lab && typeof window.AgentBox.Room00Lab.bindWorkspace === 'function') {
        window.AgentBox.Room00Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-03' && window.AgentBox.Room03Lab && typeof window.AgentBox.Room03Lab.bindWorkspace === 'function') {
        window.AgentBox.Room03Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-05' && window.AgentBox.Room05Lab && typeof window.AgentBox.Room05Lab.bindWorkspace === 'function') {
        window.AgentBox.Room05Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-06' && window.AgentBox.Room06Lab && typeof window.AgentBox.Room06Lab.bindWorkspace === 'function') {
        window.AgentBox.Room06Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-09' && window.AgentBox.Room09Lab && typeof window.AgentBox.Room09Lab.bindWorkspace === 'function') {
        window.AgentBox.Room09Lab.bindWorkspace(root, { Store, Sound, room, render });
      }

      if (room.id === 'room-02' && window.AgentBox.Room02Lab && typeof window.AgentBox.Room02Lab.bindWorkspace === 'function') {
        window.AgentBox.Room02Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-07' && window.AgentBox.Room07Lab && typeof window.AgentBox.Room07Lab.bindWorkspace === 'function') {
        window.AgentBox.Room07Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-08' && window.AgentBox.Room08Lab && typeof window.AgentBox.Room08Lab.bindWorkspace === 'function') {
        window.AgentBox.Room08Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-01' && window.AgentBox.Room01Lab && typeof window.AgentBox.Room01Lab.bindWorkspace === 'function') {
        window.AgentBox.Room01Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-04' && window.AgentBox.Room04Lab && typeof window.AgentBox.Room04Lab.bindWorkspace === 'function') {
        window.AgentBox.Room04Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (roomPreviewLocked) {
        root.querySelectorAll('button, input, select, textarea').forEach((el) => {
          const label = `${el.textContent || ''} ${el.getAttribute('aria-label') || ''} ${el.id || ''}`;
          if (/verify|submit|confirm task|local-check|verify-artifact/i.test(label) || el.id === 'verify-artifact-btn') {
            el.disabled = true;
          }
        });
      }
      root.querySelector('#verify-artifact-btn')?.addEventListener('click', async () => {
        if (roomPreviewLocked) {
          toast('Read-only preview', 'Proof of Work attestation stays locked until the previous room is complete.', 'err');
          return;
        }
        const runInput = root.querySelector('#artifact-run-url');
        const userInput = root.querySelector('#artifact-github-username');
        const status = root.querySelector('#artifact-status');
        const githubRunUrl = runInput ? runInput.value.trim() : '';
        const claimedUsername = userInput ? userInput.value.trim() : '';
        if (!/^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/actions\/runs\/(\d+)\/?$/.test(githubRunUrl)) {
          if (status) {
            status.dataset.state = 'error';
            status.textContent = 'Invalid URL format. Use https://github.com/<owner>/<repo>/actions/runs/<run_id>.';
          }
          Sound.play('error');
          return;
        }
        if (!claimedUsername) {
          if (status) {
            status.dataset.state = 'error';
            status.textContent = 'claimed_github_username is required unless a GitHub OAuth session provides the username.';
          }
          Sound.play('error');
          return;
        }
        if (status) {
          status.dataset.state = '';
          status.textContent = 'Checking ownership, workflow integrity, and canonical file hashes…';
        }
        try {
          const res = await fetch('/api/verify-artifact', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              room_id: room.code,
              github_run_url: githubRunUrl,
              claimed_github_username: claimedUsername
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error((data && data.error) || 'Verification failed.');
          const payload = data.receipt && data.receipt.payload;
          if (!payload) throw new Error('Verification receipt missing.');
          Store.setVerifiedArtifact(room.id, {
            url: `https://github.com/${payload.owner}/${payload.repo}/actions/runs/${payload.run_id}`,
            repoUrl: `https://github.com/${payload.owner}/${payload.repo}`,
            workflowRunUrl: `https://github.com/${payload.owner}/${payload.repo}/actions/runs/${payload.run_id}`,
            commitSha: payload.head_sha,
            owner: payload.owner,
            type: 'workflow',
            verifiedAt: payload.verified_at,
            receipt: data.receipt,
            receiptVerified: true,
            status: 'verified'
          });
          const powQ = (room.tasks || []).flatMap((task) => task.questions || []).find((question) => String(question.id || '').endsWith('-t3-pow'));
          if (powQ) Store.markQuestionSolved(powQ, room, { verified: true });
          Sound.play('success');
          toast('Artifact Verified', `${room.code} now has a signed CI receipt.`);
          render();
        } catch (err) {
          if (status) {
            status.dataset.state = 'error';
            status.textContent = err.message || 'Verification failed.';
          }
          Sound.play('error');
        }
      });
    }

    // Ops Tracker Events
    if (currentView === 'tracker') {
      root.querySelectorAll('[data-milestone-id]').forEach(sel => {
        sel.addEventListener('change', e => {
          Store.setMilestoneStatus(e.target.dataset.milestoneId, e.target.value);
          Sound.play('click');
          toast('Milestone Updated', `Status saved as "${e.target.value}".`);
        });
      });

      root.querySelector('#add-exp-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const inp = root.querySelector('#new-exp-input');
        if (inp && inp.value.trim()) {
          Store.addExperiment(inp.value);
          Sound.play('click');
          render();
        }
      });

      root.querySelectorAll('[data-exp-touch]').forEach(btn => {
        btn.addEventListener('click', () => {
          Store.touchExperiment(btn.dataset.expTouch, btn.dataset.expStatus);
          Sound.play('click');
          render();
        });
      });

      root.querySelectorAll('[data-exp-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          Store.deleteExperiment(btn.dataset.expDel);
          render();
        });
      });

      root.querySelector('#sunday-review-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        Store.addWeeklyReview({
          built: fd.get('built'),
          broke: fd.get('broke'),
          costRetries: fd.get('costRetries'),
          nextTarget: fd.get('nextTarget')
        });
        render();
      });

      root.querySelector('#copy-cos-btn')?.addEventListener('click', () => {
        const md = Store.generateChiefOfStaffMarkdown();
        navigator.clipboard && navigator.clipboard.writeText(md).catch(() => {});
        toast('Weekly Status Report Copied', 'Markdown progress report copied to clipboard (also available via `export-cos` in QuickNav).');
      });
    }

    // Codex Save / Import / Reset Events (also bound on the local practice dossier #/operator/me)
    if (currentView === 'codex' || (currentView === 'operator' && operatorHandle === 'me')) {
      root.querySelector('#preview-operator-btn')?.addEventListener('click', () => {
        Sound.play('click');
        openOperator(publicDossierHandle());
      });

      root.querySelector('[data-local-practice-gamification]')?.addEventListener('toggle', (event) => {
        practiceGamificationOpen = !!event.currentTarget.open;
      });

      root.querySelectorAll('[data-codex-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          codexFilter = btn.dataset.codexFilter;
          Sound.play('click');
          render();
        });
      });

      root.querySelector('#export-save-btn')?.addEventListener('click', () => {
        const blob = new Blob([Store.exportJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'space-eggz-save.json';
        a.click();
        URL.revokeObjectURL(url);
        toast('Save Exported', 'Downloaded space-eggz-save.json');
      });

      root.querySelector('#import-save-input')?.addEventListener('change', e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            Store.importJson(String(reader.result));
            hydrateLocalReceipts(true);
            toast('Save Imported', 'Operator progress restored successfully.');
            render();
          } catch (_) {
            toast('Import Failed', 'Invalid JSON save file.', 'err');
          }
        };
        reader.readAsText(file);
      });

      root.querySelector('#reset-save-btn')?.addEventListener('click', () => {
        if (confirm('Reset local checkpoints and tracker logs?')) {
          Store.resetAll();
          toast('Progress Reset', 'Returned to Observer baseline.', 'warn');
          render();
        }
      });
    }
  }

  function findQuestion(room, qid) {
    for (const t of room.tasks) {
      for (const q of t.questions) {
        if (q.id === qid) return q;
      }
    }
    return null;
  }

  function checkRoomGate(roomId) {
    const Store = window.AgentBox.Store;
    if (Store && typeof Store.reloadFromStorage === 'function') {
      Store.reloadFromStorage();
    }
    if (Store && typeof Store.getRoomGateState === 'function') {
      return Store.getRoomGateState(roomId);
    }
    return { status: 'UNLOCKED', blockedByRoomId: null, completed: 0, total: 3, remaining: 3 };
  }

  function navigate(view) {
    labLoadError = null;
    if (view !== 'rooms') gateLockBanner = null;
    currentView = view;
    if (view === 'rooms') activeTrack = null;
    if (view === 'operator') operatorHandle = publicDossierHandle();
    closeMobileNav();
    writeRoute();
    render();
    if (view !== 'faq') scrollViewToTop();
  }

  function openOperator(handle) {
    gateLockBanner = null;
    operatorHandle = handle || 'me';
    currentView = 'operator';
    closeMobileNav();
    writeRoute();
    render();
    scrollViewToTop();
    if (operatorHandle && operatorHandle !== 'me' && operatorHandle !== 'reference') {
      loadRemoteOperator(operatorHandle);
    }
  }

  function openRoom(roomId) {
    labLoadError = null;
    const gate = checkRoomGate(roomId);
    roomPreviewLocked = gate.status === 'LOCKED';
    gateLockBanner = roomPreviewLocked ? buildGateLockMessage(roomId, gate) : null;
    activeRoomId = roomId;
    currentView = 'room';
    closeMobileNav();
    writeRoute();
    render();
    scrollViewToTop();
  }

  function openPow(roomId) {
    const target = roomId || 'room-00';
    gateLockBanner = null;
    powRoomId = target;
    const gate = checkRoomGate(target);
    if (gate.status !== 'LOCKED') {
      activeRoomId = powRoomId;
    }
    currentView = 'pow';
    closeMobileNav();
    writeRoute();
    render();
    scrollViewToTop();
  }

  function applyRoute() {
    labLoadError = null;
    redirectLegacyHash();
    const parsed = parseHash(readRoute());
    applyingRoute = true;
    let redirectedLocked = false;
    activeTrack = parsed.track || null;
    if (parsed.view === 'not-found' || parsed.view === 'room-invalid') {
      gateLockBanner = null;
      currentView = 'not-found';
    } else if (parsed.view === 'pow' && parsed.roomId) {
      // Read-only Proof-of-Work specifications are always inspectable by reviewers;
      // learner task execution and room workspaces remain sequentially gated below.
      gateLockBanner = null;
      powRoomId = parsed.roomId;
      const gate = checkRoomGate(parsed.roomId);
      if (gate.status !== 'LOCKED') {
        activeRoomId = parsed.roomId;
      }
      currentView = 'pow';
    } else if (parsed.view === 'room' && parsed.roomId) {
      const gate = checkRoomGate(parsed.roomId);
      roomPreviewLocked = gate.status === 'LOCKED';
      gateLockBanner = roomPreviewLocked ? buildGateLockMessage(parsed.roomId, gate) : null;
      activeRoomId = parsed.roomId;
      currentView = 'room';
    } else if (parsed.view === 'operator') {
      gateLockBanner = null;
      operatorHandle = parsed.handle || 'me';
      currentView = 'operator';
    } else if (parsed.view === 'public-profile') {
      gateLockBanner = null;
      operatorHandle = parsed.handle || '';
      currentView = 'public-profile';
    } else {
      if (parsed.view !== 'rooms') gateLockBanner = null;
      currentView = parsed.view;
    }
    closeMobileNav();
    window.AgentBox.AttackBox && window.AgentBox.AttackBox.close && window.AgentBox.AttackBox.close();
    const canonical = pathForState();
    if (redirectedLocked || normalizePath(readRoute()) !== canonical) {
      applyHistoryUrl(canonical + currentSearch(), true);
    }
    render();
    applyingRoute = false;
    if (parsed.view === 'operator' && operatorHandle && operatorHandle !== 'me' && operatorHandle !== 'reference') {
      loadRemoteOperator(operatorHandle);
    }
    if (parsed.view !== 'faq') scrollViewToTop();
  }

  function getStudyContext() {
    if (currentView === 'capstone') {
      return { label: 'Capstone Project Review' };
    }
    if (currentView === 'start' || currentView === 'faq') {
      return { label: 'Start Here Orientation' };
    }
    if (currentView === 'operator') {
      return { label: 'Public Operator Profile' };
    }
    if (currentView === 'pow') {
      return { label: `PoW Blueprint ${String(powRoomId || '').toUpperCase()}`, roomId: powRoomId };
    }
    if (currentView !== 'room') {
      return { label: 'General Study Help' };
    }
    const DATA = window.AgentBox.DATA;
    const Store = window.AgentBox.Store;
    const room = catalogRooms().find((item) => item.id === activeRoomId) || ((DATA && DATA.rooms) || []).find((item) => item.id === activeRoomId) || ((DATA && DATA.rooms) || [])[0];
    const study = registryRow(room.id, 'study-bot');
    const roomTitle = (study && study.title) || room.title;
    const state = Store.getState();
    const openTask = room.tasks.find((task) => task.questions.some((q) => !state.solvedQuestions[q.id])) || room.tasks[0];
    const rubric = room.careerCard && Array.isArray(room.careerCard.interviewTalkingPoints)
      ? room.careerCard.interviewTalkingPoints
      : [];
    return {
      label: `${room.code}: ${roomTitle}`,
      roomId: room.id,
      roomTitle,
      taskTitle: openTask ? openTask.title : '',
      rubric,
      ...(['room-01', 'room-02', 'room-04', 'room-07', 'room-08'].includes(room.id) ? {
        category: room.pillar,
        coreConcept: room.subtitle,
        labFocus: room.labTitle,
        durationLabel: room.durationLabel,
        deliverables: room.tasks.map((task) => task.title)
      } : {})
    };
  }

  async function init() {
    document.getElementById('brand-home')?.addEventListener('click', () => navigate('dashboard'));
    document.getElementById('nav-toggle')?.addEventListener('click', () => {
      const nav = document.getElementById('primary-nav');
      const toggle = document.getElementById('nav-toggle');
      const open = !(nav && nav.classList.contains('is-open'));
      nav?.classList.toggle('is-open', open);
      toggle?.setAttribute('aria-expanded', open ? 'true' : 'false');
      window.AgentBox.Sound.play('click');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (event) => {
        window.AgentBox.Sound.play('click');
        if (btn.tagName === 'A') return;
        event.preventDefault();
        navigate(btn.dataset.view);
      });
    });

    document.getElementById('toggle-sound')?.addEventListener('click', () => {
      const on = window.AgentBox.Store.toggleSound();
      refreshHud();
      toast('Audio FX', on ? 'Tactical sound effects enabled.' : 'Tactical sound effects muted.');
    });

    if (window.AgentBox.Tier2Bundle && window.AgentBox.Tier2Bundle.loadBlindGradeStatus) {
      window.AgentBox.REFERENCE_TIER2_STATUS = await window.AgentBox.Tier2Bundle.loadBlindGradeStatus();
    }

    document.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-copy-cosign]');
      if (!btn) return;
      const wrap = btn.closest('.cosign-command-wrap');
      const pre = wrap ? wrap.querySelector('pre') : null;
      const text = pre ? pre.innerText : '';
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      btn.textContent = 'Copied';
      window.setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
    });

    const localStateBtn = document.getElementById('local-state-btn');
    const localStateModal = document.getElementById('local-state-modal');
    const closeLocalState = () => { if (localStateModal) localStateModal.hidden = true; };
    localStateBtn?.addEventListener('click', () => { if (localStateModal) localStateModal.hidden = false; });
    document.getElementById('local-state-close')?.addEventListener('click', closeLocalState);
    localStateModal?.addEventListener('click', (event) => { if (event.target === localStateModal) closeLocalState(); });
    document.getElementById('export-save-btn')?.addEventListener('click', () => {
      const blob = new Blob([Store.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'space-eggz-save.json';
      a.click();
      URL.revokeObjectURL(url);
      toast('Save Exported', 'Downloaded space-eggz-save.json');
    });
    document.getElementById('import-save-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Store.importJson(String(reader.result));
          hydrateLocalReceipts(true);
          toast('Save Imported', 'Operator progress restored successfully.');
          render();
        } catch (_) {
          toast('Import Failed', 'Invalid JSON save file.', 'err');
        }
      };
      reader.readAsText(file);
    });
    document.getElementById('reset-save-btn')?.addEventListener('click', () => {
      if (confirm('Reset local checkpoints and tracker logs?')) {
        Store.resetAll();
        toast('Progress Reset', 'Returned to Observer baseline.', 'warn');
        render();
      }
    });

    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('click', onDocumentClick);
    window.AgentBox.AttackBox.init();

    hydrateLocalReceipts();
    if (window.AgentBox.GradeClient && typeof window.AgentBox.GradeClient.loadVerifiedSolves === 'function') {
      try {
        const verified = await window.AgentBox.GradeClient.loadVerifiedSolves();
        window.AgentBox.Store.applyVerifiedSolves(verified);
      } catch (_) {
        window.AgentBox.Store.applyVerifiedSolves({});
      }
    } else {
      window.AgentBox.Store.applyVerifiedSolves({});
    }
    redirectLegacyHash();
    applyRoute();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { init, navigate, navigateTo, openRoom, openPow, openOperator, refreshHud, toast, render, getStudyContext, parseHash, hashForState, pathForState, formatDueTag, hydrateLocalReceipts, getViewMode: (hash) => (window.AgentBox.getViewMode ? window.AgentBox.getViewMode(hash) : currentViewMode()), currentViewMode };
})();

