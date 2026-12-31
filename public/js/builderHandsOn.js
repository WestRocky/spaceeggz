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
  // Chunk size 160, overlap 40. BM25 k1=1.2, b=0.75, topK=2.
  // Embedding: 32-d hashed bag-of-words (FNV-1a) + cosine.
  // Hybrid score = 0.5 * minmax(BM25) + 0.5 * minmax(cosine).
  // Return answer, citations, retrievedIds, bm25Ids, and embedIds.
  return { answer: "", citations: [], retrievedIds: [], bm25Ids: [], embedIds: [] };
}
`,
    'builder-evals': `function buildEval(agent) {
  // Return { ok: true } only when the agent uses tool results
  // and cites only chunks it retrieved.
  return { ok: false, failures: ["not implemented"] };
}
`,
    'builder-memory': `function runMemoryAgent(conversation, options) {
  // Keep a short-term buffer, compact under options.tokenBudget,
  // store long-term facts, retrieve required keys, and forget stale ones.
  return { shortTerm: [], summary: "", memory: {}, retrieved: [], forgotten: [], tokens: 0 };
}
`,
    'builder-mcp': `function handleMcp(request, catalog) {
  // JSON-RPC 2.0. Support tools/list and tools/call.
  // Validate inputSchema. Return JSON-RPC errors for bad requests.
  return { jsonrpc: "2.0", id: request && request.id, error: { code: -32601, message: "not implemented" } };
}
`,
    'builder-orchestration': `function runOrchestration(graph) {
  // Planner assigns tasks, workers write the scratchpad, reviewer approves or rejects,
  // and the run terminates on complete, reject, cycle, or maxHops.
  return { status: "halted", hops: 0, scratchpad: {}, messages: [], terminated: true, reason: "not implemented" };
}
`,
    'builder-tracing': `function scoreTraces(payload) {
  // Build a span tree, count tokens, price model spans, and flag over-budget runs.
  return [];
}
`,
    'builder-deploy': `function handleRequest(request, state) {
  // Health, auth, validation, timeout, retry, idempotency keys, and structured logs.
  return { status: 501, body: { error: "not implemented" }, logs: [] };
}
`
  };

  const EXPORTS = {
    'builder-state-loop': 'bld01-lab',
    'builder-citations': 'bld02-lab',
    'builder-evals': 'bld03-lab',
    'builder-memory': 'bld04-lab',
    'builder-mcp': 'bld05-lab',
    'builder-orchestration': 'bld06-lab',
    'builder-tracing': 'bld07-lab',
    'builder-deploy': 'bld08-lab'
  };

  const OLLAMA_LABS = {
    'builder-state-loop': true,
    'builder-memory': true,
    'builder-orchestration': true
  };

  const state = {};
  for (const labId of Object.keys(STARTERS)) {
    state[labId] = { code: STARTERS[labId], result: '', realLog: '', realMode: false, ciUrl: '', ciNote: '', transcript: null, transcriptNote: '' };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ollamaInstructions() {
    return `
        <p><strong>Optional practice: run against a real model</strong></p>
        <p class="muted">Unverified practice. This mode is practice only. Grading stays on the deterministic mock path, checked on the server. A local model run is not hiring evidence and does not unlock the next lesson.</p>
        <p>Your browser calls a model on your own machine. SpaceEggz never proxies API keys, and no paid API key is required.</p>
        <ol class="start-plain-list" data-ollama-instructions>
          <li>Install Ollama from <a href="https://ollama.com" target="_blank" rel="noopener noreferrer">ollama.com</a>.</li>
          <li>Pull a small tool-capable model: <code>ollama pull llama3.2</code></li>
          <li>Allow this site to call your local server. Set <code>OLLAMA_ORIGINS</code> to this page's origin, for example <code>OLLAMA_ORIGINS=https://spaceeggz.com,http://localhost:8788</code>, then restart Ollama.</li>
          <li>Leave Ollama listening on <code>http://localhost:11434</code>. The practice loop posts to the OpenAI-compatible <code>/v1/chat/completions</code> endpoint with a tool schema.</li>
        </ol>
    `;
  }

  function realModelPanel(st) {
    return `
      <section class="panel" data-real-model-panel>
        ${ollamaInstructions()}
        <label class="beginner-choice"><input type="checkbox" data-real-model-toggle ${st.realMode ? 'checked' : ''} /> Run against a real model</label>
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-sm" data-real-model-run ${st.realMode ? '' : 'disabled'}>Run local practice loop</button>
        </div>
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-sm" data-transcript-export ${st.transcript ? '' : 'disabled'}>Export transcript</button>
          <button type="button" class="btn btn-sm" data-transcript-check ${st.transcript ? '' : 'disabled'}>Self-check transcript</button>
        </div>
        ${st.realLog ? `<pre class="prerender-starter" data-real-model-log>${escapeHtml(st.realLog)}</pre>` : ''}
        ${st.transcriptNote ? `<p class="muted" data-transcript-note>${escapeHtml(st.transcriptNote)}</p>` : ''}
      </section>
    `;
  }

  function validateTranscript(transcript) {
    if (!transcript || typeof transcript !== 'object' || !Array.isArray(transcript.messages)) {
      return 'Transcript is missing a messages array.';
    }
    for (const message of transcript.messages) {
      if (!message || typeof message !== 'object') return 'A transcript message is malformed.';
      if (message.role === 'assistant' && Array.isArray(message.tool_calls)) {
        for (const call of message.tool_calls) {
          const name = call && call.function && call.function.name;
          const raw = call && call.function ? call.function.arguments : '';
          if (!name) return 'A tool call is missing a name.';
          try {
            const args = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw;
            if (!args || typeof args !== 'object' || Array.isArray(args)) return 'A tool call has invalid arguments.';
          } catch (_) {
            return 'A tool call has invalid arguments.';
          }
        }
      }
    }
    return '';
  }

  const CI_LESSONS = {
    'builder-evals': { lessonId: 'builder-03', code: 'BUILDER-03', questionId: 'bld03-ci', folder: 'templates/builder-03-evals/', workflow: '.github/workflows/builder-03-evals.yml' },
    'builder-memory': { lessonId: 'builder-04', code: 'BUILDER-04', questionId: 'bld04-ci', folder: 'templates/builder-04-memory/', workflow: '.github/workflows/builder-04-memory.yml' },
    'builder-mcp': { lessonId: 'builder-05', code: 'BUILDER-05', questionId: 'bld05-ci', folder: 'templates/builder-05-mcp-server/', workflow: '.github/workflows/builder-05-mcp.yml' },
    'builder-orchestration': { lessonId: 'builder-06', code: 'BUILDER-06', questionId: 'bld06-ci', folder: 'templates/builder-06-orchestration/', workflow: '.github/workflows/builder-06-orchestration.yml' },
    'builder-tracing': { lessonId: 'builder-07', code: 'BUILDER-07', questionId: 'bld07-ci', folder: 'templates/builder-07-tracing/', workflow: '.github/workflows/builder-07-tracing.yml' },
    'builder-deploy': { lessonId: 'builder-08', code: 'BUILDER-08', questionId: 'bld08-ci', folder: 'templates/builder-08-deploy/', workflow: '.github/workflows/builder-08-deploy.yml' }
  };

  const SETUP_ALLOWLIST = 'You may keep <code>README.md</code>, and you may add <code>LICENSE</code>, <code>.gitignore</code>, <code>.gitattributes</code>, and notes under <code>docs/</code> whose names end in <code>.md</code>, <code>.png</code>, <code>.jpg</code>, <code>.svg</code>, or <code>.txt</code>. Other extra files fail verification with a 422.';
  const SETUP_VERIFY_NOTE = 'Verification uses the same practice CI checks as the other Builder lessons: a public repository, a matching pinned workflow hash, the <code>eval-results</code> JUnit artifact, the exact required test IDs, and zero skips and failures. It does not check SLSA provenance or a Cosign signature.';
  const SETUP_LABS = {
    'builder-03': {
      attr: 'data-builder-03-setup',
      folder: 'templates/builder-03-evals',
      workflow: '.github/workflows/builder-03-evals.yml',
      workflowFile: 'builder-03-evals.yml',
      impl: 'agent.py',
      unchanged: 'Leave <code>baseline_results.json</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4 and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_agent_evals.py',
      extra: ''
    },
    'builder-04': {
      attr: 'data-builder-04-setup',
      folder: 'templates/builder-04-memory',
      workflow: '.github/workflows/builder-04-memory.yml',
      workflowFile: 'builder-04-memory.yml',
      impl: 'memory.py',
      unchanged: 'Leave <code>tests/test_memory.py</code>, <code>required_tests.json</code>, <code>scripts/check_required_tests.py</code>, and <code>package.json</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4, runs the tamper check, and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_memory.py',
      extra: SETUP_VERIFY_NOTE
    },
    'builder-05': {
      attr: 'data-builder-05-setup',
      folder: 'templates/builder-05-mcp-server',
      workflow: '.github/workflows/builder-05-mcp.yml',
      workflowFile: 'builder-05-mcp.yml',
      impl: 'server.mjs',
      unchanged: 'Leave <code>tests/server.test.mjs</code>, <code>required_tests.json</code>, <code>scripts/check_required_tests.mjs</code>, and <code>package.json</code> unchanged.',
      localLead: 'The template workflow uses Node 22, runs the tamper check, and then runs the required test file. The workflow does not run npm install:',
      commands: 'node scripts/check_required_tests.mjs\nnode --test tests/server.test.mjs',
      extra: SETUP_VERIFY_NOTE
    },
    'builder-06': {
      attr: 'data-builder-06-setup',
      folder: 'templates/builder-06-orchestration',
      workflow: '.github/workflows/builder-06-orchestration.yml',
      workflowFile: 'builder-06-orchestration.yml',
      impl: 'triad.py',
      unchanged: 'Leave <code>tests/test_orchestration.py</code>, <code>required_tests.json</code>, and <code>scripts/check_required_tests.py</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4, runs the tamper check, and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_orchestration.py',
      extra: SETUP_VERIFY_NOTE
    },
    'builder-07': {
      attr: 'data-builder-07-setup',
      folder: 'templates/builder-07-tracing',
      workflow: '.github/workflows/builder-07-tracing.yml',
      workflowFile: 'builder-07-tracing.yml',
      impl: 'tracing.py',
      unchanged: 'Leave <code>tests/test_tracing.py</code>, <code>required_tests.json</code>, and <code>scripts/check_required_tests.py</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4, runs the tamper check, and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_tracing.py',
      extra: SETUP_VERIFY_NOTE
    },
    'builder-08': {
      attr: 'data-builder-08-setup',
      folder: 'templates/builder-08-deploy',
      workflow: '.github/workflows/builder-08-deploy.yml',
      workflowFile: 'builder-08-deploy.yml',
      impl: 'server.mjs',
      unchanged: 'Leave <code>tests/server.test.mjs</code>, <code>required_tests.json</code>, <code>scripts/check_required_tests.mjs</code>, <code>Dockerfile</code>, and <code>package.json</code> unchanged.',
      localLead: 'The template workflow uses Node 22, runs the tamper check, builds the digest-pinned container, starts that container, checks <code>/health</code> and <code>/v1/run</code>, and then runs the required test file. The workflow does not run npm install. Docker is required for the GitHub Actions job:',
      commands: 'node scripts/check_required_tests.mjs\ndocker build -t spaceeggz-builder-08 .\nnode --test tests/server.test.mjs',
      extra: 'Locally, <code>node --test tests/server.test.mjs</code> uses Docker when <code>docker --version</code> succeeds. If Docker is not installed, the container health test starts a local Node server instead. A GitHub Actions run of this workflow still needs Docker, because the workflow always builds and runs the container. ' + SETUP_VERIFY_NOTE
    }
  };

  function setupHtml(roomId) {
    const spec = SETUP_LABS[roomId];
    if (!spec) return '';
    const n = String(roomId).slice(-2);
    const extra = spec.extra ? `<p>${spec.extra}</p>` : '';
    return `<section class="panel" data-builder-setup ${spec.attr}><h2>Set up your repo</h2><p>The BUILDER-${n} starter is the folder <code>${spec.folder}</code> inside <a href="https://github.com/WestRocky/spaceeggz/tree/main/${spec.folder}" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz on GitHub</a>.</p><ol class="start-plain-list"><li>Copy every file from that folder, including <code>${spec.workflow}</code>.</li><li>Create a new public GitHub repository. Put the copied files at the root of that repository, so <code>${spec.impl}</code> and <code>${spec.workflow}</code> are at the top level.</li><li>Leave <code>${spec.workflow}</code> unchanged. Verification hashes that workflow at the run head commit and requires the hash to match the lesson template.</li><li>Implement <code>${spec.impl}</code>. ${spec.unchanged} ${SETUP_ALLOWLIST}</li><li>From the repository root, run the tests locally. ${spec.localLead}<pre class="prerender-starter"><code>${spec.commands}</code></pre>A fresh copy fails these tests until you implement <code>${spec.impl}</code>. A passing local run is practice. The lesson completes only after a verified GitHub Actions run.</li><li>Commit and push to <code>main</code>. Open the successful Actions run for <code>${spec.workflowFile}</code>.</li><li>Submit that run URL on this lesson in the form <code>https://github.com/&lt;owner&gt;/&lt;repo&gt;/actions/runs/&lt;run_id&gt;</code>. The repository must be public.</li></ol>${extra}</section>`;
  }

  function evalTemplatePanel(st, labId) {
    const gate = CI_LESSONS[labId];
    if (!gate) return '';
    return `
      <section class="panel" data-builder-eval-template>
        <p><strong>Verified CI run required to complete ${escapeHtml(gate.code)}</strong></p>
        <p><span class="tag tag-cyan" data-task-grade-kind="ci">Verified practice CI run</span> The only completion step is a verified GitHub Actions run of your public copy of <a href="https://github.com/WestRocky/spaceeggz/tree/main/${escapeHtml(gate.folder.replace(/\/$/, ''))}">${escapeHtml(gate.folder)}</a>. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation. The in-browser lab is optional practice and does not complete this lesson. The workflow pins every Action to a 40-character commit SHA and uses least-privilege <code>contents: read</code> permissions.</p>
        <p>The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.</p>
        <p data-repo-allowlist>${escapeHtml((window.AgentBox.ROOM_REGISTRY && ((window.AgentBox.ROOM_REGISTRY.repoAllowlistSentenceFor && window.AgentBox.ROOM_REGISTRY.repoAllowlistSentenceFor(gate.lessonId)) || window.AgentBox.ROOM_REGISTRY.repoAllowlistSentence)) || "Verification allows the starter files, plus README.md, LICENSE, .gitignore, .gitattributes, and notes under docs/ whose names end in .md, .png, .jpg, .svg, or .txt. Extra files fail verification with a 422, including conftest.py, pytest.ini, pyproject.toml, setup.cfg, tox.ini, sitecustomize.py, usercustomize.py, .npmrc, files ending in .pth, helper modules, extra package.json files, node_modules, .pytest_cache, symlinks, and submodules. Put all implementation in the starter's existing implementation file(s).")}</p>
        <p>Paste the passing run URL and verify it. SpaceEggz uses the read-only <code>GITHUB_TOKEN</code> path. If that token is missing or invalid, verification fails closed. ROOM-00 stays reachable without this gate. SpaceEggz does not invent a run for you.</p>
        <div data-verified-run-looks-like="${escapeHtml(gate.lessonId)}">
          <p><strong>What a verified run looks like</strong></p>
          <p class="muted">The verifier checks that the repository is public, the pinned workflow hash at the run <code>head_sha</code> matches the template, the <code>eval-results</code> JUnit artifact is present, the exact required test IDs are present, skips and failures are zero, and the run is a recent successful run. After success, the lesson is marked complete from that verified CI run. That completion is not a certification.</p>
        </div>
        <ol class="start-plain-list">
          <li>Copy <code>${escapeHtml(gate.folder)}</code> into a new public repository.</li>
          <li>Push to <code>main</code> and wait for <code>${escapeHtml(gate.workflow)}</code> to finish.</li>
          <li>Paste the passing GitHub Actions run URL and verify it. The GitHub run URL in this CI panel is the only completion control.</li>
        </ol>
        <label class="beginner-code-label" for="builder-ci-url">Passing CI run URL</label>
        <input id="builder-ci-url" class="text-input" data-builder-ci-url type="url" placeholder="https://github.com/you/repo/actions/runs/..." value="${escapeHtml(st.ciUrl)}" />
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-primary btn-sm" data-builder-ci-verify>Verify CI run</button>
        </div>
        ${st.ciNote ? `<p class="muted" data-builder-ci-note>${escapeHtml(st.ciNote)}</p>` : ''}
      </section>
    `;
  }

  function downloadPanel(labId) {
    if (labId === 'builder-mcp') {
      return `<section class="panel" data-builder-download><p>Download the free MCP template from <code>templates/builder-05-mcp-server/</code>. It is a Node stdio server with tests and a pinned least-privilege workflow. No paid key is required.</p></section>`;
    }
    if (labId === 'builder-deploy') {
      return `<section class="panel" data-builder-download><p>Download the free deploy template from <code>templates/builder-08-deploy/</code>. The Dockerfile pins the base image by <code>@sha256:</code>, and the workflow pins every Action.</p></section>`;
    }
    return '';
  }

  function render(labId) {
    const st = state[labId];
    if (!st) return '';
    const titles = {
      'builder-state-loop': 'Hands-on: write runAgentLoop',
      'builder-citations': 'Hands-on: write answerWithCitations',
      'builder-evals': 'Hands-on: write buildEval',
      'builder-memory': 'Hands-on: write runMemoryAgent',
      'builder-mcp': 'Hands-on: write handleMcp',
      'builder-orchestration': 'Hands-on: write runOrchestration',
      'builder-tracing': 'Hands-on: write scoreTraces',
      'builder-deploy': 'Hands-on: write handleRequest'
    };
    const optionalPractice = Boolean(CI_LESSONS[labId]);
    return `
      <div class="lab-copy beginner-lab" data-builder-hands-on="${escapeHtml(labId)}">
        <p><strong>${escapeHtml(titles[labId])}</strong></p>
        <p class="muted" data-mock-model-label>This lab uses a deterministic mock model. It is not a live model, it needs no paid API key, and it is not hiring evidence.</p>
        ${optionalPractice ? '<p class="muted" data-optional-practice>Optional practice. This check does not complete this lesson. The only completion control is the GitHub run URL in the CI panel.</p>' : ''}
        <label class="beginner-code-label" for="builder-code-${escapeHtml(labId)}">${optionalPractice ? 'Starter (edit, then check the practice answer)' : 'Starter (edit, then submit for server grading)'}</label>
        <textarea id="builder-code-${escapeHtml(labId)}" class="text-input beginner-code" data-builder-code="${escapeHtml(labId)}" rows="12" spellcheck="false">${escapeHtml(st.code)}</textarea>
        <div class="beginner-lab-actions">
          <button type="button" class="btn ${optionalPractice ? 'btn-sm' : 'btn-primary btn-sm'}" data-builder-run="${escapeHtml(labId)}">${optionalPractice ? 'Check practice answer' : 'Submit for grading'}</button>
          <button type="button" class="btn btn-sm" data-builder-copy="${escapeHtml(labId)}">Copy starter</button>
        </div>
        ${st.result ? `<p class="beginner-lab-feedback ${st.ok ? 'is-pass' : 'is-fail'}" data-builder-self-check role="status" aria-live="polite">${escapeHtml(st.result)}</p>` : ''}
        ${CI_LESSONS[labId] ? evalTemplatePanel(st, labId) : ''}
        ${OLLAMA_LABS[labId] ? realModelPanel(st) : ''}
        ${downloadPanel(labId)}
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
        return { log: 'Could not reach the local Ollama server at http://localhost:11434. Start Ollama, pull llama3.2, and set OLLAMA_ORIGINS. This practice run was not graded.', transcript: null };
      }
      if (!response.ok) {
        return { log: `The local model endpoint returned HTTP ${response.status}. Check that llama3.2 is pulled and OLLAMA_ORIGINS includes this origin. This practice run was not graded.`, transcript: null };
      }
      let payload;
      try {
        payload = await response.json();
      } catch (_) {
        return { log: 'The local model returned a response that was not JSON. This practice run was not graded.', transcript: null };
      }
      const message = payload && payload.choices && payload.choices[0] && payload.choices[0].message;
      const parsed = parseToolCalls(message);
      if (!parsed.ok) return { log: `${parsed.error} This practice run was not graded.`, transcript: { messages } };
      if (parsed.stop) {
        log.push(`stop: ${parsed.reply}`);
        return { log: `Unverified practice, not graded.\n${log.join('\n')}`, transcript: { messages } };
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
          return { log: `Unverified practice, not graded.\n${log.join('\n')}`, transcript: { messages } };
        }
      }
    }
    log.push('Stopped at maxSteps.');
    return { log: `Unverified practice, not graded.\n${log.join('\n')}`, transcript: { messages } };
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
      const ran = await runRealModelLoop();
      state[labId].realLog = ran.log;
      state[labId].transcript = ran.transcript;
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector('[data-transcript-export]')?.addEventListener('click', () => {
      if (!state[labId].transcript) return;
      const blob = new Blob([JSON.stringify(state[labId].transcript, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'spaceeggz-ollama-transcript.json';
      a.click();
      URL.revokeObjectURL(url);
    });
    root.querySelector('[data-transcript-check]')?.addEventListener('click', () => {
      const problem = validateTranscript(state[labId].transcript);
      state[labId].transcriptNote = problem
        ? `${problem} This self-check is unverified practice.`
        : 'Transcript tool-call structure looks well formed. This self-check is unverified practice.';
      if (typeof rerender === 'function') rerender();
    });
    const ciInput = root.querySelector('[data-builder-ci-url]');
    if (ciInput) {
      ciInput.addEventListener('change', () => {
        state[labId].ciUrl = String(ciInput.value || '').trim();
      });
    }
    root.querySelector('[data-builder-ci-verify]')?.addEventListener('click', async () => {
      const value = String((ciInput && ciInput.value) || state[labId].ciUrl || '').trim();
      state[labId].ciUrl = value;
      try {
        const gate = CI_LESSONS[labId];
        const res = await fetch('/api/builder-ci/verify', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId: gate.lessonId, runUrl: value })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data || data.ok !== true || data.verified !== true) {
          state[labId].ciNote = (data && data.error) || `CI verification failed closed. ${gate.code} is not complete.`;
        } else {
          const changed = data.changedFilesNote ? ' ' + String(data.changedFilesNote) : ' Changed files not recorded';
          state[labId].ciNote = 'Verified practice CI run. This is not Cosign-attested hiring evidence.' + changed;
          const grader = window.AgentBox.GradeClient;
          if (grader && typeof grader.acceptVerifiedSolve === 'function') {
            await grader.acceptVerifiedSolve(gate.questionId);
          }
        }
      } catch (_) {
        state[labId].ciNote = 'CI verification is unavailable. BUILDER-03 is not complete.';
      }
      if (typeof rerender === 'function') rerender();
    });
    root.querySelector(`[data-builder-run="${labId}"]`)?.addEventListener('click', async () => {
      const code = (area && area.value) || state[labId].code;
      state[labId].code = code;
      const grader = window.AgentBox.GradeClient;
      const optionalPractice = Boolean(CI_LESSONS[labId]);
      const unavailable = optionalPractice
        ? 'The practice check is unavailable. Nothing was recorded as lesson completion.'
        : 'Grading is unavailable. The submission was not accepted.';
      if (!grader || typeof grader.gradeLab !== 'function') {
        state[labId].ok = false;
        state[labId].result = unavailable;
      } else {
        const graded = await grader.gradeLab(EXPORTS[labId], code);
        state[labId].ok = graded.ok && graded.correct === true;
        state[labId].result = graded.ok ? graded.explanation : (graded.error || unavailable);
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

  return { render, bind, STARTERS, ollamaInstructions, setupHtml };
})();
