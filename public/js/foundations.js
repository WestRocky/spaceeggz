/* Engineering Foundations Primer — local pre-flight track, isolated from Store/Dossier. */
(function (globalScope) {
  const STORAGE_KEY = 'spaceeggz_foundations_v1';
  const CHECKS = ['p1', 'p2', 'p3', 'p4', 'p5', 'gate'];

  const MODULES = [
    {
      id: 'p1',
      code: 'P1',
      title: 'Python 3.12+ & pytest Discipline',
      objective: 'Get fluent with a typed Python 3.12+ project and a pytest suite before ROOM-00.',
      deliverable: 'Initialize a project with uv, write typed functions, and build a 10-test pytest suite using pytest.raises and fixtures.',
      drill: 'Deliberately trigger TypeError, ImportError, and assertion mismatches; read multi-frame stack traces bottom-up without an AI shortcut.',
      command: 'uv run pytest -q'
    },
    {
      id: 'p2',
      code: 'P2',
      title: 'Strict Data Contracts (JSON Schema & Pydantic v2)',
      objective: 'Treat JSON payloads as contracts that reject malformed input instead of coercing it.',
      deliverable: 'Define strict Pydantic v2 models (extra="forbid") to parse nested JSON payloads and reject malformed types.',
      drill: 'Feed truncated JSON, wrong primitive types, and unexpected extra keys to dissect ValidationError output and fail closed.',
      command: 'uv run python -c "from pydantic import BaseModel, ConfigDict, ValidationError"'
    },
    {
      id: 'p3',
      code: 'P3',
      title: 'Resilient HTTP & LLM APIs',
      objective: 'Call an HTTP or LLM endpoint with explicit timeouts and bounded retries, and stop when the call cannot succeed.',
      deliverable: 'Write a raw httpx client targeting /v1/chat/completions (or a zero-cost local Python mock server—no paid API key or GPU required) with explicit timeouts and bounded retries.',
      drill: 'Inject 401 Unauthorized, 429 Too Many Requests, 503 Service Unavailable, and socket timeouts; verify the client fails closed without hanging or infinite-looping.',
      command: 'uv run python -c "import httpx; print(httpx.Timeout(5.0))"'
    },
    {
      id: 'p4',
      code: 'P4',
      title: 'CLI Debugging & Forensics',
      objective: 'Debug a command-line tool from its streams, exit code, and debugger rather than from a guess.',
      deliverable: 'Build a minimal CLI script that reads stdin/flags, emits structured JSON logs to stderr, and returns semantic exit codes (0, 1, 2).',
      drill: 'Pipe output through jq, inspect raw headers with curl -v, and step through a broken state transition using python -m pdb.',
      command: 'python -m pdb -c continue validator.py; echo exit:$?'
    },
    {
      id: 'p5',
      code: 'P5',
      title: 'Git & CI Forensics',
      objective: 'Use a branch, a pull request, and a GitHub Actions log to prove a test failure and its fix.',
      deliverable: 'Create a feature branch, open a PR, and wire .github/workflows/ci.yml to run pytest on every push.',
      drill: 'Push a deliberately failing test, diagnose it solely from the raw GitHub Actions log, fix it in a second commit, and verify the check turns green.',
      command: 'git switch -c foundations-ci && git status --short && git log -1 --oneline'
    }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readState() {
    try {
      const raw = globalScope.localStorage && globalScope.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const state = {};
      CHECKS.forEach((id) => { state[id] = !!(parsed && parsed[id]); });
      return state;
    } catch (_) {
      const state = {};
      CHECKS.forEach((id) => { state[id] = false; });
      return state;
    }
  }

  function writeState(state) {
    const clean = {};
    CHECKS.forEach((id) => { clean[id] = !!state[id]; });
    globalScope.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function checkedCount(state) {
    return CHECKS.filter((id) => state[id]).length;
  }

  function checkbox(id, label, state) {
    return '<label class="foundations-check"><input type="checkbox" data-foundations-check="' + id + '"' + (state[id] ? ' checked' : '') + '> ' + escapeHtml(label) + '</label>';
  }

  function moduleCard(mod, state) {
    return [
      '<details class="panel foundations-module" data-foundations-module="' + mod.id + '"' + (mod.id === 'p1' ? ' open' : '') + '>',
      '<summary><span class="mono">' + mod.code + ' // ' + escapeHtml(mod.title) + '</span></summary>',
      '<div class="foundations-module-body">',
      '<h3>Objective</h3><p>' + escapeHtml(mod.objective) + '</p>',
      '<h3>Hands-On Deliverable</h3><p>' + escapeHtml(mod.deliverable) + '</p>',
      '<h3>Deliberate Fault-Injection Drill</h3><p>' + escapeHtml(mod.drill) + '</p>',
      '<h3>Self-Check Command</h3><pre class="foundations-command"><code>' + escapeHtml(mod.command) + '</code></pre>',
      checkbox(mod.id, 'Mark ' + mod.code + ' complete locally', state),
      '</div></details>'
    ].join('');
  }

  function render() {
    const state = readState();
    const count = checkedCount(state);
    return [
      '<article class="foundations-primer" data-foundations-primer>',
      '<div class="page-header"><div>',
      '<div class="eyebrow">ENGINEERING FOUNDATIONS PRIMER</div>',
      '<h1>Engineering Foundations Primer</h1>',
      '</div><p class="mono foundations-counter" data-foundations-counter>' + count + ' / 6 local checks</p></div>',
      '<section class="panel foundations-boundary" data-foundations-boundary>',
      '<div class="eyebrow">PRE-FLIGHT PREP · NOT HIRING EVIDENCE</div>',
      '<p>This track builds the mechanical fluency required to survive ROOM-00 through ROOM-09. It awards no XP, no badges, and no Public Dossier or Tier 1/Tier 2 attestation.</p>',
      '</section>',
      MODULES.map((mod) => moduleCard(mod, state)).join(''),
      '<section class="panel foundations-gate" data-foundations-gate>',
      '<div class="panel-header"><div><div class="eyebrow">BEFORE ROOM-00</div><h2>Graduation Gate: Pre-Flight Check</h2></div></div>',
      '<ol class="foundations-gate-list">',
      '<li>Build a 60-line CLI validator against a local mock HTTP endpoint (randomly returning valid JSON, malformed JSON, or 429).</li>',
      '<li>Enforce a strict Pydantic schema so malformed payloads log cleanly and exit with code 1.</li>',
      '<li>Implement bounded retry logic (max 2 retries with backoff) for 429 responses.</li>',
      '<li>Write 5 pytest unit tests (happy path, schema rejection, 429 exhaustion) and produce a green GitHub Actions run.</li>',
      '</ol>',
      '<p><a class="btn btn-cyan" href="https://github.com/WestRocky/spaceeggz-preflight-gate" target="_blank" rel="noopener noreferrer" data-foundations-preflight>Open Pre-Flight Starter Template on GitHub ↗</a></p>',
      checkbox('gate', 'Mark the Graduation Gate complete locally', state),
      '</section>',
      '<p class="foundations-cta"><a class="btn btn-primary" href="#/room/00" data-foundations-room00>Ready for the Harness? Enter ROOM-00 →</a></p>',
      '</article>'
    ].join('');
  }

  function bind(root) {
    if (!root) return;
    const counter = root.querySelector('[data-foundations-counter]');
    root.querySelectorAll('[data-foundations-check]').forEach((input) => {
      input.addEventListener('change', () => {
        const state = readState();
        state[input.getAttribute('data-foundations-check')] = !!input.checked;
        const saved = writeState(state);
        if (counter) counter.textContent = checkedCount(saved) + ' / 6 local checks';
      });
    });
  }

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.Foundations = { STORAGE_KEY, render, bind, readState };
})(window);
