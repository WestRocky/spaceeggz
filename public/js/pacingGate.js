/* SpaceEggz // Task 3 is a status display. Unlock requires verified grades or a CI attestation. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.PacingGate = (function () {
  function questionIds(room) {
    const registry = window.AgentBox && window.AgentBox.ROOM_REGISTRY;
    if (registry && typeof registry.gradedQuestionIdsFor === 'function' && room) {
      const ids = registry.gradedQuestionIdsFor(room.id);
      if (ids.length) return ids;
    }
    const ids = [];
    (room && room.tasks ? room.tasks : []).forEach((task) => {
      (task.questions || []).forEach((question) => {
        if (question && question.id && question.type !== 'pow') ids.push(question.id);
      });
    });
    return ids;
  }

  function missingIds(room, state) {
    const verified = (state && state.verifiedSolves) || {};
    return questionIds(room).filter((id) => !verified[id]);
  }

  function hasAttestation(room, state) {
    const saved = state && state.verifiedArtifacts && room ? state.verifiedArtifacts[room.id] : null;
    return Boolean(saved && saved.receipt && saved.receipt.signature && saved.receiptVerified === true);
  }

  function roomReady(room, state) {
    if (!room) return false;
    if (hasAttestation(room, state)) return true;
    const ids = questionIds(room);
    if (!ids.length) return false;
    const verified = (state && state.verifiedSolves) || {};
    return ids.every((id) => verified[id] === true);
  }

  function nextCodeFor(room) {
    if (!room) return 'the next room';
    if (room.id === 'room-09') return 'CAPSTONE';
    const match = String(room.id || '').match(/^room-0([0-9])$/);
    if (!match) return 'the next room';
    return `ROOM-0${Number(match[1]) + 1}`;
  }

  function renderStatus(room, state, nextCode) {
    const missing = missingIds(room, state);
    const attested = hasAttestation(room, state);
    const ready = roomReady(room, state);
    const next = nextCode ? String(nextCode) : nextCodeFor(room);
    if (ready) {
      return `<div class="r00-local-pacing-box" data-task3-status="ready"><p class="muted"><strong>Verified unlock status:</strong> ${attested ? 'A verified CI attestation is recorded.' : 'Every graded task has a server-verified correct grade.'} ${next} can unlock in this browser. Local Task 3 clicks do not unlock rooms.</p></div>`;
    }
    const labels = missing.length ? missing.map((id) => `<code>${id}</code>`).join(', ') : 'graded tasks';
    return `<div class="r00-local-pacing-box" data-task3-status="missing"><p class="muted"><strong>Verified unlock status:</strong> ${next} stays locked until every graded task has a server-verified correct grade, or this room has a verified CI attestation. Still missing: ${labels}.</p></div>`;
  }

  return { questionIds, missingIds, hasAttestation, roomReady, nextCodeFor, renderStatus };
})();
