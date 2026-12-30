/* ==========================================================================
   AGENTBOX // Learner-facing room identity from ROOM_REGISTRY
   Surfaces must call project(roomId, surface). This helper never invents titles.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  function registry() {
    return window.AgentBox.ROOM_REGISTRY || null;
  }

  function roomIdFromAny(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const lower = raw.toLowerCase();
    if (/^beginner-0[1-9]$/.test(lower)) return lower;
    if (/^builder-0[1-9]$/.test(lower)) return lower;
    const builderCode = raw.toUpperCase().match(/^BUILDER-0([1-9])$/);
    if (builderCode) return 'builder-0' + builderCode[1];
    const builderRoute = lower.match(/^\/?builder\/0([1-9])$/);
    if (builderRoute) return 'builder-0' + builderRoute[1];
    const beginnerCode = raw.toUpperCase().match(/^BEGINNER-0([1-9])$/);
    if (beginnerCode) return 'beginner-0' + beginnerCode[1];
    const beginnerRoute = lower.match(/^\/?beginner\/0([1-9])$/);
    if (beginnerRoute) return 'beginner-0' + beginnerRoute[1];
    if (/^room-0[0-9]$/.test(lower)) return lower;
    const code = raw.toUpperCase().match(/^ROOM-0([0-9])$/);
    if (code) return 'room-0' + code[1];
    const compact = lower.match(/^room0([0-9])$/);
    if (compact) return 'room-0' + compact[1];
    const reg = registry();
    if (reg && typeof reg.roomByRoute === 'function') {
      const byRoute = reg.roomByRoute(lower.startsWith('/') ? lower : '/' + lower);
      if (byRoute) return byRoute.id;
    }
    return '';
  }

  function project(roomOrId, surface) {
    const reg = registry();
    if (!reg || typeof reg.project !== 'function') return null;
    const roomId = typeof roomOrId === 'string' ? roomIdFromAny(roomOrId) || roomOrId : (roomOrId && roomOrId.id);
    if (!roomId) return null;
    try {
      return reg.project(roomId, surface);
    } catch (_) {
      return null;
    }
  }

  function title(roomOrId, surface) {
    const row = project(roomOrId, surface || 'learning-path');
    return row && row.title ? row.title : '';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hydratePlaybook() {
    const reg = registry();
    const data = window.AgentBox.DATA;
    if (!reg || !data) return;
    (data.rooms || []).forEach((room) => {
      let identity;
      try {
        identity = reg.roomById(room.id);
      } catch (_) {
        return;
      }
      const path = reg.project(room.id, 'learning-path');
      room.title = path.title;
      room.pillar = path.pillar;
      room.icon = path.icon;
      room.code = identity.code;
      room.codename = identity.codename;
      room.track = identity.track;
      room.slug = identity.slug;
      room.labId = identity.labId;
      room.labTitle = identity.labTitle;
    });
    (data.milestones || []).forEach((milestone) => {
      if (!milestone || !milestone.roomId) return;
      let room;
      try {
        room = reg.roomById(milestone.roomId);
      } catch (_) {
        return;
      }
      const projected = reg.project(milestone.roomId, 'milestone');
      milestone.title = room.track === 'beginner'
        ? room.code + ': ' + room.title
        : 'Room ' + String(room.order).padStart(2, '0') + ': ' + room.title;
      milestone.registryTitle = projected.title;
    });
    (data.badges || []).forEach((badge) => {
      const room = (reg.rooms || []).find((item) => item.badgeId === badge.id);
      if (!room) return;
      badge.desc = 'Completed ' + room.code + ': ' + room.title + '.';
    });
  }

  window.AgentBox.roomIdFromAny = roomIdFromAny;
  window.AgentBox.roomProject = project;
  window.AgentBox.roomTitle = title;
  window.AgentBox.escapeRoomHtml = escapeHtml;
  window.AgentBox.hydratePlaybookFromRegistry = hydratePlaybook;
})();
