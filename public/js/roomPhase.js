/* ==========================================================================
   AGENTBOX // Room phase framing (Pre-Flight Design Review vs Engineering Crucible)
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  const POW_ANCHOR_ID = 'phase-2-crucible';

  function normalizeRoomId(roomId) {
    return String(roomId || '').trim().toUpperCase().replace(/^ROOM-/, '');
  }

  function getRoomPhaseConfig(roomId, tier) {
    const normalizedTier = String(tier || '').toUpperCase();
    if (normalizeRoomId(roomId) === '00' || normalizedTier === 'ORIENTATION') {
      return {
        browserPhaseLabel: 'Phase 1 · Forensic Trace Audit & Local Crucible (Browser + Local Python)',
        browserDisclaimer:
          'Tasks 1 and 2 record local pacing checkpoints in this browser only. Real Proof of Work requires shipping the hardened verifier, pytest suite, threat model, and SHA-pinned CI gate in Task 3.',
        engineeringPhaseLabel: 'Phase 2 · Task 3 CI Attestation & Threat Model (GitHub Repo)',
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
      engineeringPhaseLabel: 'Phase 2 · Engineering Crucible (GitHub Repo · CI attestation)',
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
    if (room && (String(room.id || '').startsWith('beginner-') || String(room.id || '').startsWith('builder-'))) {
      const builderCi = room.id === 'builder-03';
      return {
        browserPhaseLabel: builderCi ? 'Builder practice · Server-graded lab plus verified CI run' : 'Practice · Server-graded concept check (Unattested)',
        browserDisclaimer: builderCi
          ? 'The verified GitHub Actions run of your copy of the lesson template is the only completion step. Concept checks and the browser lab are optional practice. This is not Cosign-attested hiring evidence, and ROOM-00 stays reachable without it.'
          : 'These checks are graded on the server. This room has no Cosign signature and no hiring evidence.',
        engineeringPhaseLabel: builderCi ? 'Verified practice CI gate' : 'No CI attestation for this practice room',
        requiredGate: null,
        beginner: true
      };
    }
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
          ${config.beginner ? '' : `<button type="button" class="phase-jump-link" data-phase-jump="${escapeHtml(anchor)}">Skip to Phase 2: Engineering Crucible &rarr;</button>`}
        </div>
        <p class="room-phase-disclaimer">${escapeHtml(config.browserDisclaimer)}</p>
      </section>
    `;
  }

  /** Heading for the in-room Phase 2 (off-platform PoW) section. */
  function engineeringSectionHeading(room, config) {
    if (room && room.id === 'room-08') return 'Phase 2 · Engineering Crucible (GitHub Repo · CI attestation)';
    return config.engineeringPhaseLabel;
  }

  function roomNumber(roomId) {
    return String(roomId || '').replace('room-', '');
  }

  function renderEngineeringPhaseSection(room) {
    const config = phaseConfigForRoom(room);
    if (config.beginner) {
      return `
      <section class="panel room-phase-pow" data-room-phase-pow="${escapeHtml(room.id)}" data-beginner-no-ci="true">
        <div class="panel-header">
          <div>
            <div class="eyebrow">${String(room.id || '').startsWith('builder-') ? 'BUILDER' : 'BEGINNER'} // ${escapeHtml(room.code)}</div>
            <h2 data-engineering-phase-heading>${room.id === 'builder-03' ? 'Verified practice CI gate' : 'No CI attestation for this room'}</h2>
          </div>
          <span class="tag tag-muted">UNATTESTED</span>
        </div>
        <p class="muted">${escapeHtml(room.disclaimer || 'This lesson is graded on the server.')} ${room.id === 'builder-03' ? 'Verify a passing run of your template. This is not Cosign-attested hiring evidence.' : 'It has no Cosign signature and it does not count toward CI-Verified Rooms.'}</p>
      </section>
    `;
    }
    const heading = engineeringSectionHeading(room, config);
    const num = roomNumber(room.id);
    return `
      <section class="panel room-phase-pow" id="${POW_ANCHOR_ID}" data-room-phase-pow="${escapeHtml(room.id)}" tabindex="-1">
        <div class="panel-header">
          <div>
            <div class="eyebrow">OFF-PLATFORM // ${escapeHtml(room.code)}</div>
            <h2 data-engineering-phase-heading>${escapeHtml(heading)}</h2>
          </div>
          <span class="tag tag-cyan">CI ATTESTATION</span>
        </div>
        <p class="muted">Implement the ${escapeHtml(room.code)} controls in your own GitHub repository and pass the CI eval gate (<code>${escapeHtml(config.requiredGate)}</code>) in GitHub Actions. This repository work is the Proof of Work a reviewer can open; browser checks above do not substitute for it.</p>
        <a class="btn btn-sm btn-cyan" data-view-pow="${escapeHtml(room.id)}" href="/room/${escapeHtml(num)}/pow">Open the ${escapeHtml(room.code)} PoW blueprint</a>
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
