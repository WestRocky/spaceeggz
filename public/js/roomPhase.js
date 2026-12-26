/* ==========================================================================
   AGENTBOX // Room phase framing (Pre-Flight Design Review vs Engineering Crucible)
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  const POW_ANCHOR_ID = 'phase-2-engineering-crucible';

  function normalizeRoomId(roomId) {
    return String(roomId || '').trim().toUpperCase().replace(/^ROOM-/, '');
  }

  function getRoomPhaseConfig(roomId, tier) {
    const normalizedTier = String(tier || '').toUpperCase();
    if (normalizeRoomId(roomId) === '00' || normalizedTier === 'ORIENTATION') {
      return {
        browserPhaseLabel: 'Orientation Check (Browser · Local)',
        browserDisclaimer:
          'This warm-up verifies foundational vocabulary and threat-model framing before you enter the engineering labs.',
        engineeringPhaseLabel: 'Lab Setup & First Blueprint (GitHub Repo)',
        requiredGate: 'scripts/enforce_eval_gate.py',
      };
    }

    return {
      browserPhaseLabel: 'Phase 1 · Pre-Flight Design Review (Browser · Unattested)',
      browserDisclaimer:
        'Passing these sanity checks does NOT validate ' +
        normalizedTier.charAt(0) +
        normalizedTier.slice(1).toLowerCase() +
        '-level mastery. Real Proof of Work requires implementing the controls in your repository and passing the CI eval gate below.',
      engineeringPhaseLabel: 'Phase 2 · Engineering Crucible (GitHub Repo · CI-Gated)',
      requiredGate: 'scripts/enforce_eval_gate.py',
    };
  }

  /** Maps a room record to the RoomTier union: ORIENTATION | CORE | SENIOR | PRINCIPAL. */
  function roomTier(room) {
    if (!room) return 'CORE';
    if (room.id === 'room-00' || /^orientation/i.test(String(room.subtitle || ''))) return 'ORIENTATION';
    const difficulty = String(room.difficulty || '');
    if (difficulty === 'Principal') return 'PRINCIPAL';
    if (difficulty === 'Hard') return 'SENIOR';
    return 'CORE';
  }

  function phaseConfigForRoom(room) {
    return getRoomPhaseConfig(room && room.id, roomTier(room));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderRoomPhaseBanner(config, powAnchorId) {
    const anchor = powAnchorId || POW_ANCHOR_ID;
    const orientation = config.browserPhaseLabel.indexOf('Orientation') === 0;
    return `
      <section class="room-phase-banner${orientation ? ' room-phase-banner--orientation' : ''}" aria-label="${orientation ? 'Orientation check notice' : 'Pre-flight design review notice'}" data-room-phase-banner>
        <div class="room-phase-header">
          <span class="phase-pill phase-pill--preflight">${escapeHtml(config.browserPhaseLabel)}</span>
          <a href="#${escapeHtml(anchor)}" class="phase-jump-link" data-phase-jump="${escapeHtml(anchor)}">Skip to Phase 2: Engineering Crucible &rarr;</a>
        </div>
        <p class="room-phase-disclaimer">${escapeHtml(config.browserDisclaimer)}</p>
      </section>
    `;
  }

  /** Heading for the in-room Phase 2 (off-platform PoW) section. */
  function engineeringSectionHeading(room, config) {
    if (room && room.id === 'room-08') return 'Phase 2 · Engineering Crucible (CI-Gated Proof of Work)';
    return config.engineeringPhaseLabel;
  }

  function roomNumber(roomId) {
    return String(roomId || '').replace('room-', '');
  }

  function renderEngineeringPhaseSection(room) {
    const config = phaseConfigForRoom(room);
    const heading = engineeringSectionHeading(room, config);
    const num = roomNumber(room.id);
    return `
      <section class="panel room-phase-pow" id="${POW_ANCHOR_ID}" data-room-phase-pow="${escapeHtml(room.id)}" tabindex="-1">
        <div class="panel-header">
          <div>
            <div class="eyebrow">OFF-PLATFORM // ${escapeHtml(room.code)}</div>
            <h2 data-engineering-phase-heading>${escapeHtml(heading)}</h2>
          </div>
          <span class="tag tag-cyan">CI-GATED</span>
        </div>
        <p class="muted">Implement the ${escapeHtml(room.code)} controls in your own GitHub repository and pass the CI eval gate (<code>${escapeHtml(config.requiredGate)}</code>) in GitHub Actions. This repository work is the Proof of Work a reviewer can open; browser checks above do not substitute for it.</p>
        <a class="btn btn-sm btn-cyan" data-view-pow="${escapeHtml(room.id)}" href="#/room/${escapeHtml(num)}/pow">Open the ${escapeHtml(room.code)} PoW blueprint</a>
      </section>
    `;
  }

  window.AgentBox.RoomPhase = {
    POW_ANCHOR_ID,
    getRoomPhaseConfig,
    roomTier,
    phaseConfigForRoom,
    renderRoomPhaseBanner,
    renderEngineeringPhaseSection,
    engineeringSectionHeading,
  };
  window.AgentBox.getRoomPhaseConfig = getRoomPhaseConfig;
})();
