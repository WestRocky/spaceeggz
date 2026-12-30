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
    'builder-citations': `function answerWithCitations(query, corpus) {
  // Chunk the corpus, retrieve with BM25, answer from retrieved text,
  // and cite only retrieved chunk ids.
  // Chunk size 160, overlap 40. BM25 k1=1.2, b=0.75, topK=2.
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
    'builder-state-loop': { code: STARTERS['builder-state-loop'], result: '', realLog: '', realMode: false },
    'builder-citations': { code: STARTERS['builder-citations'], result: '' },
    'builder-evals': { code: STARTERS['builder-evals'], result: '', ciUrl: '', ciNote: '' }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function realModelPanel(st) {
    return `
      <section class="panel" data-real-model-panel>
        <p><strong>Optional practice: run against a real model</strong></p>
        <p class="muted">This mode is practice only. Grading stays on the deterministic mock path, checked on the server. A local model run is not hiring evidence and does not unlock the next lesson.</p>
        <p>Your browser calls a model on your own machine. SpaceEggz never proxies API keys, and no paid API key is required.</p>
        <ol class="start-plain-list">
          <li>Install Ollama from <a href="https://ollama.com" target="_blank" rel="noopener noreferrer">ollama.com</a>.</li>
          <li>Pull a small tool-capable model: <code>ollama pull llama3.2</code></li>
          <li>Allow this site to call your local server. Set <code>OLLAMA_ORIGINS</code> to this page's origin, for example <code>OLLAMA_ORIGINS=https://spaceeggz.com,http://localhost:8788</code>, then restart Ollama.</li>
          <li>Leave Ollama listening on <code>http://localhost:11434</code>. The practice loop posts to the OpenAI-compatible <code>/v1/chat/completions</code> endpoint with a tool schema.</li>
        </ol>
        <label class="beginner-choice"><input type="checkbox" data-real-model-toggle ${st.realMode ? 'checked' : ''} /> Run against a real model</label>
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-sm" data-real-model-run ${st.realMode ? '' : 'disabled'}>Run local practice loop</button>
        </div>
        ${st.realLog ? `<pre class="prerender-starter" data-real-model-log>${escapeHtml(st.realLog)}</pre>` : ''}
      </section>
    `;
  }

  function evalTemplatePanel(st) {
    return `
      <section class="panel" data-builder-eval-template>
        <p><strong>Optional CI proof before ROOM-00</strong></p>
        <p>Copy the free template in <code>templates/builder-03-evals/</code> into your own GitHub repository. The pytest suite fails when the agent ignores a tool result or cites an unretrieved chunk. The workflow pins every Action to a 40-character commit SHA and uses least-privilege <code>contents: read</code> permissions.</p>
        <p>This CI run is optional proof. BUILDER-03 still unlocks ROOM-00 after the server-graded lab. SpaceEggz does not invent a run for you.</p>
        <ol class="start-plain-list">
          <li>Copy <code>templates/builder-03-evals/</code> into a new public repository.</li>
          <li>Push to <code>main</code> and wait for <code>.github/workflows/builder-03-evals.yml</code> to finish.</li>
          <li>Paste the passing GitHub Actions run URL below if you want a local note. The URL is not attested here.</li>
        </ol>
        <label class="beginner-code-label" for="builder-ci-url">Optional passing CI run URL</label>
        <input id="builder-ci-url" class="text-input" data-builder-ci-url type="url" placeholder="https://github.com/you/repo/actions/runs/..." value="${escapeHtml(st.ciUrl)}" />
        ${st.ciNote ? `<p class="muted" data-builder-ci-note>${escapeHtml(st.ciNote)}</p>` : ''}
      </section>
    `;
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
        ${labId === 'builder-state-loop' ? realModelPanel(st) : ''}
        ${labId === 'builder-evals' ? evalTemplatePanel(st) : ''}
      </div>
    `;
  }

  function parseToolCalls(message) {
    if (!message || typeof message !== 'object') return { ok: false, error: 'The model response was missing a message.' };
    const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
    if (!calls.length) {
      return { ok: true, stop: true, reply: String(message.content || 'Stopped.') };
    }
    const parsed = [];
    for (const call of calls) {
      const name = call && call.function && call.function.name;
      let args = {};
      const raw = call && call.function ? call.function.arguments : '';
      try {
        args = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
      } catch (_) {
        return { ok: false, error: 'The model returned a malformed tool call.' };
      }
      if (!name || typeof args !== 'object' || Array.isArray(args)) {
        return { ok: false, error: 'The model returned a malformed tool call.' };
      }
      parsed.push({ name, arguments: args, id: call.id || name });
    }
    return { ok: true, stop: false, calls: parsed };
  }

  async function runRealModelLoop() {
    const endpoint = 'http://localhost:11434/v1/chat/completions';
    const tools = [
      {
        type: 'function',
        function: {
          name: 'lookup_ticket',
          description: 'Look up a ticket by id.',
          parameters: { type: 'object', properties: { ticket_id: { type: 'string' } }, required: ['ticket_id'] }
        }
      },
      {
        type: 'function',
        function: {
          name: 'close_ticket',
          description: 'Close an open ticket by id.',
          parameters: { type: 'object', properties: { ticket_id: { type: 'string' } }, required: ['ticket_id'] }
        }
      }
    ];
    const localTools = {
      lookup_ticket({ ticket_id }) {
        if (ticket_id === 'T1') return { id: 'T1', status: 'open' };
        return { error: 'unknown ticket' };
      },
      close_ticket({ ticket_id }) {
        if (ticket_id === 'T1') return { id: 'T1', status: 'closed' };
        return { error: 'unknown ticket' };
      }
    };
    const messages = [
      { role: 'system', content: 'You are a ticket agent. Use tools. Stop when the ticket is closed. Do not invent tool results.' },
      { role: 'user', content: 'Close ticket T1.' }
    ];
    const log = [];
    const maxSteps = 4;
    for (let step = 0; step < maxSteps; step += 1) {
      let response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'llama3.2', messages, tools, tool_choice: 'auto' })
        });
      } catch (_) {
        return 'Could not reach the local Ollama server at http://localhost:11434. Start Ollama, pull llama3.2, and set OLLAMA_ORIGINS. This practice run was not graded.';
      }
      if (!response.ok) {
        return `The local model endpoint returned HTTP ${response.status}. Check that llama3.2 is pulled and OLLAMA_ORIGINS includes this origin. This practice run was not graded.`;
      }
      let payload;
      try {
        payload = await response.json();
      } catch (_) {
        return 'The local model returned a response that was not JSON. This practice run was not graded.';
      }
      const message = payload && payload.choices && payload.choices[0] && payload.choices[0].message;
      const parsed = parseToolCalls(message);
      if (!parsed.ok) return `${parsed.error} This practice run was not graded.`;
      if (parsed.stop) {
        log.push(`stop: ${parsed.reply}`);
        return `Practice only, not graded.\n${log.join('\n')}`;
      }
      messages.push(message);
      for (const call of parsed.calls) {
        const tool = localTools[call.name];
        let result;
        try {
          result = typeof tool === 'function' ? tool(call.arguments || {}) : { error: 'unknown tool' };
        } catch (err) {
          result = { error: String(err && err.message ? err.message : err) };
        }
        log.push(`${call.name}(${JSON.stringify(call.arguments)}) -> ${JSON.stringify(result)}`);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(result)
        });
        if (result && result.error) {
          log.push('Stopped after tool error.');
          return `Practice only, not graded.\n${log.join('\n')}`;
        }
      }
    }
    log.push('Stopped at maxSteps.');
    return `Practice only, not graded.\n${log.join('\n')}`;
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
    root.querySelector('[data-real-model-toggle]')?.addEventListener('change', (event) => {
      state[labId].realMode = Boolean(event.target && event.target.checked);
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector('[data-real-model-run]')?.addEventListener('click', async () => {
      state[labId].realLog = 'Calling the local model…';
      if (typeof rerender === 'function') rerender();
      state[labId].realLog = await runRealModelLoop();
      if (typeof rerender === 'function') rerender();
    });
    const ciInput = root.querySelector('[data-builder-ci-url]');
    if (ciInput) {
      ciInput.addEventListener('change', () => {
        const value = String(ciInput.value || '').trim();
        state[labId].ciUrl = value;
        if (!value) {
          state[labId].ciNote = '';
        } else if (!/^https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/\d+/.test(value)) {
          state[labId].ciNote = 'Paste a GitHub Actions run URL from your own repository. This note is local only and is not attested.';
        } else {
          state[labId].ciNote = 'Saved as a local note. SpaceEggz did not verify or invent this run. ROOM-00 still unlocks from the server-graded lab.';
        }
        if (typeof rerender === 'function') rerender();
      });
    }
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
