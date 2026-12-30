/* SpaceEggz // Beginner hands-on builds with a labeled deterministic mock model. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.BeginnerHandsOn = (function () {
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

  function compile(code, exportName) {
    const fn = new Function(`${code}\nreturn typeof ${exportName} === "function" ? ${exportName} : null;`);
    const exported = fn();
    if (typeof exported !== 'function') {
      throw new Error(`${exportName} is not defined`);
    }
    return exported;
  }

  function checkBeginner01(code) {
    const classifyTrace = compile(code, 'classifyTrace');
    const chat = classifyTrace({
      user: 'What is an agent?',
      steps: [{ role: 'model', text: 'One paragraph.' }],
      waited: true
    });
    const agent = classifyTrace({
      user: 'Can I refund order A19?',
      steps: [
        { role: 'model', tool: 'lookup_order' },
        { role: 'tool', result: { status: 'shipped' } },
        { role: 'model', text: 'Decide from the lookup.' }
      ],
      waited: false
    });
    if (chat !== 'chat') return { ok: false, message: 'Trace A should classify as chat.' };
    if (agent !== 'agent') return { ok: false, message: 'Trace B should classify as agent.' };
    return { ok: true, message: 'Self-check passed. classifyTrace distinguished the chat turn from the agent loop.' };
  }

  function checkBeginner02(code) {
    const runToolCall = compile(code, 'runToolCall');
    const catalog = tools();
    const ok = runToolCall({ name: 'lookup_order', arguments: { order_id: 'A19' } }, catalog);
    const observation = ok && (ok.status ? ok : ok.result);
    if (!observation || observation.status !== 'delivered_40_days_ago') {
      return { ok: false, message: 'A valid lookup_order call should return the tool observation.' };
    }
    const unknown = runToolCall({ name: 'run_shell', arguments: { cmd: 'id' } }, catalog);
    if (!unknown || unknown.ok !== false) {
      return { ok: false, message: 'Unknown tools must be rejected.' };
    }
    const badArgs = runToolCall({ name: 'lookup_order', arguments: { city: 'Denver' } }, catalog);
    if (!badArgs || badArgs.ok !== false) {
      return { ok: false, message: 'Arguments that do not match the tool schema must be rejected.' };
    }
    return { ok: true, message: 'Self-check passed. The harness validated the call and returned the observation.' };
  }

  function checkBeginner03(code) {
    const runAgentLoop = compile(code, 'runAgentLoop');
    const result = runAgentLoop('Can I refund order A19?', mockModel, tools());
    if (!result || result.stopped !== true) {
      return { ok: false, message: 'The loop must stop after the decision.' };
    }
    if (!result.observation || result.observation.status !== 'delivered_40_days_ago') {
      return { ok: false, message: 'The loop must record the lookup observation.' };
    }
    if (!/refus/i.test(String(result.reply || ''))) {
      return { ok: false, message: 'The reply must use the observation and refuse the late refund.' };
    }
    return { ok: true, message: 'Self-check passed. The mock model called one tool, read one observation, and stopped.' };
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
      'beginner-agent-loop': 'Complete classifyTrace(trace). Trace A answers once and waits. Trace B calls a tool, reads the result, and decides again.',
      'beginner-tool-call': 'Complete runToolCall(proposal, tools). The model only proposes. Your harness validates the name and arguments, then runs the tool.',
      'beginner-step-loop': 'Complete runAgentLoop(goal, mockModel, tools). Use one tool, one observation, and one stop condition. The mock model is deterministic and labeled as a mock. No paid API key is required.'
    };
    return `
      <div class="lab-copy beginner-lab" data-beginner-hands-on="${escapeHtml(labId)}">
        <p><strong>${escapeHtml(titles[labId])}</strong></p>
        <p>${escapeHtml(help[labId])}</p>
        <p class="muted" data-mock-model-label>The checker uses a deterministic mock model and local tool stubs. This is not a live model and it is not hiring evidence.</p>
        <label class="beginner-code-label" for="beginner-code-${escapeHtml(labId)}">Starter (edit, then run the self-check)</label>
        <textarea id="beginner-code-${escapeHtml(labId)}" class="text-input beginner-code" data-beginner-code="${escapeHtml(labId)}" rows="12" spellcheck="false">${escapeHtml(st.code)}</textarea>
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-primary btn-sm" data-beginner-run="${escapeHtml(labId)}">Run self-check</button>
          <button type="button" class="btn btn-sm" data-beginner-copy="${escapeHtml(labId)}">Copy starter</button>
        </div>
        ${st.result ? `<p class="beginner-lab-feedback ${st.ok ? 'is-pass' : 'is-fail'}" data-beginner-self-check role="status">${escapeHtml(st.result)}</p>` : ''}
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
    root.querySelector(`[data-beginner-run="${labId}"]`)?.addEventListener('click', () => {
      const code = (area && area.value) || state[labId].code;
      state[labId].code = code;
      try {
        const result = labId === 'beginner-agent-loop'
          ? checkBeginner01(code)
          : labId === 'beginner-tool-call'
            ? checkBeginner02(code)
            : checkBeginner03(code);
        state[labId].ok = result.ok;
        state[labId].result = result.message;
      } catch (err) {
        state[labId].ok = false;
        state[labId].result = `Self-check failed: ${err.message || 'the starter did not run.'}`;
      }
      if (typeof rerender === 'function') rerender();
    });
  }

  return { render, bind, STARTERS, mockModel };
})();
