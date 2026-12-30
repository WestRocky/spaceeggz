/* SpaceEggz // Builder hands-on labs with a labeled deterministic mock model. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.BuilderHandsOn = (function () {
  const STARTERS = {
    'builder-state-loop': `function runAgentLoop(goal, mockModel, tools, options) {
  // mockModel is a deterministic mock, not a live paid model.
  // Keep state, honor options.maxSteps, catch tool errors, then stop.
  return { reply: "", stopped: false, steps: [] };
}
`,
    'builder-citations': `function answerWithCitations(query, chunks) {
  // Retrieve matching chunks, answer from their text, and cite only retrieved ids.
  return { answer: "", citations: [], retrievedIds: [] };
}
`,
    'builder-evals': `function buildEval(agent) {
  // Return { ok: true } only when the agent uses tool results
  // and cites only chunks it retrieved.
  return { ok: false, failures: ["not implemented"] };
}
`
  };

  const EXPORTS = {
    'builder-state-loop': 'bld01-lab',
    'builder-citations': 'bld02-lab',
    'builder-evals': 'bld03-lab'
  };

  const state = {
    'builder-state-loop': { code: STARTERS['builder-state-loop'], result: '' },
    'builder-citations': { code: STARTERS['builder-citations'], result: '' },
    'builder-evals': { code: STARTERS['builder-evals'], result: '' }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render(labId) {
    const st = state[labId];
    if (!st) return '';
    const titles = {
      'builder-state-loop': 'Hands-on: write runAgentLoop',
      'builder-citations': 'Hands-on: write answerWithCitations',
      'builder-evals': 'Hands-on: write buildEval'
    };
    return `
      <div class="lab-copy beginner-lab" data-builder-hands-on="${escapeHtml(labId)}">
        <p><strong>${escapeHtml(titles[labId])}</strong></p>
        <p class="muted" data-mock-model-label>This lab uses a deterministic mock model. It is not a live model, it needs no paid API key, and it is not hiring evidence.</p>
        <label class="beginner-code-label" for="builder-code-${escapeHtml(labId)}">Starter (edit, then submit for server grading)</label>
        <textarea id="builder-code-${escapeHtml(labId)}" class="text-input beginner-code" data-builder-code="${escapeHtml(labId)}" rows="12" spellcheck="false">${escapeHtml(st.code)}</textarea>
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-primary btn-sm" data-builder-run="${escapeHtml(labId)}">Submit for grading</button>
          <button type="button" class="btn btn-sm" data-builder-copy="${escapeHtml(labId)}">Copy starter</button>
        </div>
        ${st.result ? `<p class="beginner-lab-feedback ${st.ok ? 'is-pass' : 'is-fail'}" data-builder-self-check role="status">${escapeHtml(st.result)}</p>` : ''}
      </div>
    `;
  }

  function bind(root, labId, rerender) {
    if (!root || !state[labId]) return;
    const area = root.querySelector(`[data-builder-code="${labId}"]`);
    if (area) {
      area.addEventListener('input', () => {
        state[labId].code = area.value;
      });
    }
    root.querySelector(`[data-builder-copy="${labId}"]`)?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(state[labId].code); } catch (_) {}
    });
    root.querySelector(`[data-builder-run="${labId}"]`)?.addEventListener('click', async () => {
      const code = (area && area.value) || state[labId].code;
      state[labId].code = code;
      const grader = window.AgentBox.GradeClient;
      if (!grader || typeof grader.gradeLab !== 'function') {
        state[labId].ok = false;
        state[labId].result = 'Grading is unavailable. The submission was not accepted.';
      } else {
        const graded = await grader.gradeLab(EXPORTS[labId], code);
        state[labId].ok = graded.ok && graded.correct === true;
        state[labId].result = graded.ok ? graded.explanation : (graded.error || 'Grading is unavailable. The submission was not accepted.');
        if (state[labId].ok && window.AgentBox.Store && window.AgentBox.DATA && typeof grader.acceptVerifiedSolve === 'function') {
          const accepted = await grader.acceptVerifiedSolve(EXPORTS[labId]);
          const room = (window.AgentBox.DATA.rooms || []).find((item) => item.labId === labId);
          const question = room && room.tasks.flatMap((task) => task.questions).find((item) => item.id === EXPORTS[labId]);
          if (accepted && room && question) window.AgentBox.Store.markQuestionSolved(question, room, { verified: true });
          if (!accepted) {
            state[labId].ok = false;
            state[labId].result = 'The grade was correct, but unlock stays closed until a signed receipt or signed-in account verifies it.';
          }
        }
      }
      if (typeof rerender === 'function') rerender();
    });
  }

  return { render, bind, STARTERS };
})();
