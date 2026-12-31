/* SpaceEggz // Beginner hands-on builds with a labeled deterministic mock model. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.BeginnerHandsOn = (function () {
  const HARNESS_GLOSS = "The harness is your code: it checks the model's proposed call, runs the tool, and returns the result. The model never runs the tool itself.";

  const STARTERS = {
    'beginner-agent-loop': `function classifyTrace(trace) {
  // Return "chat" if the system answers once and waits.
  // Return "agent" if it acts, observes a result, and decides again.
  return "chat";
}
`,
    'beginner-tool-call': `function runToolCall(proposal, tools) {
  // proposal is { name, arguments }.
  // Reject unknown tools and bad arguments.
  // Otherwise run tools[proposal.name](proposal.arguments) and return the result.
  return { ok: false, error: "not implemented" };
}
`,
    'beginner-step-loop': `function runAgentLoop(goal, mockModel, tools) {
  // mockModel is a deterministic mock, not a live paid model.
  // Call one tool, read one observation, then stop.
  return { reply: "", stopped: false, observation: null };
}
`
  };

  const state = {
    'beginner-agent-loop': { code: STARTERS['beginner-agent-loop'], result: '' },
    'beginner-tool-call': { code: STARTERS['beginner-tool-call'], result: '' },
    'beginner-step-loop': { code: STARTERS['beginner-step-loop'], result: '' }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function mockModel(goal, observation) {
    if (!observation) {
      return { type: 'tool', name: 'lookup_order', arguments: { order_id: 'A19' } };
    }
    if (observation.status === 'delivered_40_days_ago') {
      return { type: 'stop', reply: 'Refund refused: the 30-day window has passed.' };
    }
    return { type: 'stop', reply: 'Refund allowed.' };
  }

  function tools() {
    return {
      lookup_order({ order_id }) {
        if (order_id !== 'A19') return { error: 'unknown order' };
        return { order_id: 'A19', status: 'delivered_40_days_ago' };
      },
      get_weather({ city }) {
        return { city, forecast: 'rain' };
      },
      refund_order({ order_id }) {
        return { order_id, refunded: true };
      }
    };
  }

  function render(labId) {
    const st = state[labId];
    if (!st) return '';
    const titles = {
      'beginner-agent-loop': 'Hands-on: write classifyTrace',
      'beginner-tool-call': 'Hands-on: write runToolCall',
      'beginner-step-loop': 'Hands-on: write runAgentLoop'
    };
    const help = {
      'beginner-agent-loop': 'Complete classifyTrace(trace). Hidden traces are graded on the server. Expected outputs stay hidden until you submit.',
      'beginner-tool-call': 'Complete runToolCall(proposal, tools). The model only proposes. Your harness validates the name and arguments, then runs the tool.',
      'beginner-step-loop': 'Complete runAgentLoop(goal, mockModel, tools). Use one tool, one observation, and one stop condition. The mock model is deterministic and labeled as a mock. No paid API key is required.'
    };
    return `
      <div class="lab-copy beginner-lab" data-beginner-hands-on="${escapeHtml(labId)}">
        <p><strong>${escapeHtml(titles[labId])}</strong></p>
        <p>${escapeHtml(help[labId])}</p>
        <p class="muted" data-mock-model-label>The checker uses a deterministic mock model and local tool stubs. This is not a live model and it is not hiring evidence.</p>
        <label class="beginner-code-label" for="beginner-code-${escapeHtml(labId)}">Starter (edit, then submit for server grading)</label>
        <textarea id="beginner-code-${escapeHtml(labId)}" class="text-input beginner-code" data-beginner-code="${escapeHtml(labId)}" rows="12" spellcheck="false">${escapeHtml(st.code)}</textarea>
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-primary btn-sm" data-beginner-run="${escapeHtml(labId)}">Submit for grading</button>
          <button type="button" class="btn btn-sm" data-beginner-copy="${escapeHtml(labId)}">Copy starter</button>
        </div>
        ${st.result ? `<p class="beginner-lab-feedback ${st.ok ? 'is-pass' : 'is-fail'}" data-beginner-self-check role="status" aria-live="polite">${escapeHtml(st.result)}</p>` : ''}
      </div>
    `;
  }

  function bind(root, labId, rerender) {
    if (!root || !state[labId]) return;
    const area = root.querySelector(`[data-beginner-code="${labId}"]`);
    if (area) {
      area.addEventListener('input', () => {
        state[labId].code = area.value;
      });
    }
    root.querySelector(`[data-beginner-copy="${labId}"]`)?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state[labId].code);
      } catch (_) {}
    });
    root.querySelector(`[data-beginner-run="${labId}"]`)?.addEventListener('click', async () => {
      const code = (area && area.value) || state[labId].code;
      state[labId].code = code;
      const questionId = labId === 'beginner-agent-loop' ? 'b01-lab' : labId === 'beginner-tool-call' ? 'b02-lab' : 'b03-lab';
      const grader = window.AgentBox.GradeClient;
      if (!grader || typeof grader.gradeLab !== 'function') {
        state[labId].ok = false;
        state[labId].result = 'Grading is unavailable. The submission was not accepted.';
      } else {
        const graded = await grader.gradeLab(questionId, code);
        state[labId].ok = graded.ok && graded.correct === true;
        state[labId].result = graded.ok
          ? graded.explanation
          : (graded.error || 'Grading is unavailable. The submission was not accepted.');
        if (state[labId].ok && typeof grader.acceptVerifiedSolve === 'function') {
          const accepted = await grader.acceptVerifiedSolve(questionId);
          if (accepted && window.AgentBox.Store && window.AgentBox.DATA) {
            const room = (window.AgentBox.DATA.rooms || []).find((item) => item.labId === labId);
            const question = room && room.tasks.flatMap((task) => task.questions).find((item) => item.id === questionId);
            if (room && question) window.AgentBox.Store.markQuestionSolved(question, room, { verified: true });
          } else if (!accepted) {
            state[labId].ok = false;
            state[labId].result = 'The grade was correct, but unlock stays closed until a signed receipt or signed-in account verifies it.';
          }
        }
      }
      if (typeof rerender === 'function') rerender();
    });
  }

  return { render, bind, STARTERS, mockModel, tools, harnessGloss: HARNESS_GLOSS };
})();
