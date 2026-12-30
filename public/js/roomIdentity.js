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
    if (/^room-0[0-9]$/.test(lower)) return lower;
    const code = raw.toUpperCase().match(/^ROOM-0([0-9])$/);
    if (code) return 'room-0' + code[1];
    const compact = lower.match(/^room0([0-9])$/);
    if (compact) return 'room-0' + compact[1];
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
      const identity = reg.roomById(room.id);
      const path = reg.project(room.id, 'learning-path');
      room.title = path.title;
      room.pillar = path.pillar;
      room.icon = path.icon;
      room.code = identity.code;
      room.codename = identity.codename;
    });
    (data.milestones || []).forEach((milestone) => {
      if (!milestone || !milestone.roomId) return;
      const room = reg.roomById(milestone.roomId);
      const projected = reg.project(milestone.roomId, 'milestone');
      milestone.title = 'Room ' + String(room.order).padStart(2, '0') + ': ' + room.title;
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
