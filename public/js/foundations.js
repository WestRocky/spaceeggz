/* Engineering Foundations Primer — local pre-flight track, isolated from Store/Dossier. */
(function (globalScope) {
  const STORAGE_KEY = 'spaceeggz_foundations_v1';
  const CHECKS = ['p1', 'p2', 'p3', 'p4', 'p5', 'gate'];

  const DATA = globalScope.AgentBox && globalScope.AgentBox.FoundationsData
    ? globalScope.AgentBox.FoundationsData
    : {};
  const MODULES = DATA.MODULES || [];
  const SETUP = DATA.SETUP || [];
  const TROUBLESHOOTING = DATA.TROUBLESHOOTING || [];
  const WALKTHROUGH = DATA.WALKTHROUGH || {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function counterLabel(count) {
    return count + ' of ' + CHECKS.length + ' optional local checks. These don\'t grade you and don\'t unlock a room.';
  }

  function moduleOverview() {
    const items = MODULES.map((mod) => (
      '<a href="#' + escapeHtml(mod.id) + '">' + escapeHtml(mod.code + ' ' + mod.title) + '</a>'
    ));
    return '<p data-foundations-module-overview>' + MODULES.length + ' modules, in order: ' + items.join(', ') + '.</p>';
  }

  function checkbox(id, label, state) {
    return '<label class="foundations-check"><input type="checkbox" data-foundations-check="' + id + '"' + (state[id] ? ' checked' : '') + '> ' + escapeHtml(label) + '</label>';
  }

  function inlineText(str) {
    return String(str).split(/(`[^`]+`)/g).map((part) => {
      if (part.length > 1 && part.startsWith('`') && part.endsWith('`')) {
        return '<code>' + escapeHtml(part.slice(1, -1)) + '</code>';
      }
      return escapeHtml(part);
    }).join('');
  }

  function codeBlock(id, label, code, kind, file) {
    let header = '<span class="mono">' + escapeHtml(label) + '</span>';
    let attrs = '';
    if (kind) {
      const rest = label.startsWith(kind) ? label.slice(kind.length) : ' — ' + label;
      const slug = kind.toLowerCase().replace(/ /g, '-');
      header = '<span class="mono"><strong class="foundations-badge foundations-badge-' + escapeHtml(slug) + '">' + escapeHtml(kind) + '</strong>' + escapeHtml(rest) + '</span>';
      attrs = ' data-foundations-kind="' + escapeHtml(kind) + '"';
    }
    if (kind === 'FILE' && file) attrs += ' data-foundations-file="' + escapeHtml(file) + '"';
    let html = '<div class="foundations-code"' + attrs + '>' +
      '<div class="foundations-code-header">' + header +
      '<button type="button" class="btn btn-sm foundations-copy" data-foundations-copy="' + escapeHtml(id) + '" aria-label="' + escapeHtml('Copy ' + label) + '">Copy</button></div>' +
      '<pre class="foundations-command" id="' + escapeHtml(id) + '" tabindex="0"><code>' + escapeHtml(code) + '</code></pre>' +
      '<span class="foundations-copy-status" role="status" aria-live="polite"></span>' +
      '</div>';
    if (kind === 'FILE' && file) {
      const prefix = file.includes('/') ? 'mkdir -p ' + file.slice(0, file.lastIndexOf('/')) + ' && ' : '';
      const script = prefix + "cat << 'EOF' > " + file + '\n' + code.replace(/\n$/, '') + '\nEOF';
      html += '<details class="foundations-heredoc" data-foundations-heredoc="' + escapeHtml(file) + '">' +
        '<summary>SHELL (create via heredoc)</summary>' +
        '<p>' + inlineText('Optional alternative: paste this entire block into Bash or Zsh from the project root. It overwrites `' + file + '`.') + '</p>' +
        codeBlock(id + '-heredoc', 'SHELL (create via heredoc) — ' + file, script, 'SHELL') +
        '<p class="muted" data-foundations-windows-heredoc>On Windows, save the FILE block in an editor instead and do not paste this heredoc into PowerShell.</p>' +
        '</details>';
    }
    return html;
  }

  const SECTIONS = [
    ['mental', 'Mental Model'],
    ['commands', 'Exact Commands'],
    ['reference', 'Annotated Reference Code'],
    ['fault', 'Guided Fault-Injection']
  ];

  function lessonSection(mod, key, title) {
    const blocks = mod.lesson && mod.lesson[key] ? mod.lesson[key] : [];
    const body = blocks.map((block, index) => {
      if (typeof block.code === 'string') {
        return codeBlock('foundations-' + mod.id + '-' + key + '-' + index, block.label, block.code, block.kind, block.file);
      }
      if (block.ul || block.ol) {
        const tag = block.ol ? 'ol' : 'ul';
        return '<' + tag + '>' + (block.ol || block.ul).map((item) => '<li>' + inlineText(item) + '</li>').join('') + '</' + tag + '>';
      }
      return '<p' + (block.warning ? ' class="foundations-warning"' : '') + '>' + inlineText(block.p || '') + '</p>';
    }).join('');
    return '<section class="foundations-lesson" data-foundations-section="' + key + '"><h3>' + escapeHtml(title) + '</h3>' + body + '</section>';
  }

  function renderBlocks(blocks, prefix) {
    return (blocks || []).map((block, index) => {
      if (typeof block.code === 'string') {
        return codeBlock(prefix + '-' + index, block.label, block.code, block.kind, block.file);
      }
      if (block.ul || block.ol) {
        const tag = block.ol ? 'ol' : 'ul';
        return '<' + tag + '>' + (block.ol || block.ul).map((item) => '<li>' + inlineText(item) + '</li>').join('') + '</' + tag + '>';
      }
      return '<p' + (block.warning ? ' class="foundations-warning"' : '') + '>' + inlineText(block.p || '') + '</p>';
    }).join('');
  }

  function setupWalkthrough() {
    return [
      '<section class="panel" data-foundations-setup>',
      '<h2>Before P1: terminal, uv, Python 3.12, and Git</h2>',
      renderBlocks(SETUP, 'foundations-setup'),
      '</section>',
      '<section class="panel" data-foundations-troubleshooting>',
      '<h2>Troubleshooting</h2>',
      renderBlocks(TROUBLESHOOTING, 'foundations-troubleshooting'),
      '</section>'
    ].join('');
  }

  function moduleWalkthrough(mod) {
    const extra = WALKTHROUGH[mod.id];
    if (!extra) return '';
    return [
      '<section class="foundations-lesson" data-foundations-section="tree">',
      '<h3>File tree</h3>',
      codeBlock('foundations-' + mod.id + '-tree', 'OUTPUT — ' + mod.code + ' file tree — read only, do NOT paste into terminal', extra.tree, 'OUTPUT'),
      '</section>',
      '<section class="foundations-lesson" data-foundations-section="expected">',
      '<h3>Expected output</h3>',
      codeBlock('foundations-' + mod.id + '-expected', 'OUTPUT — ' + mod.code + ' sample output — read only, do NOT paste into terminal', extra.sampleOutput, 'OUTPUT'),
      '</section>'
    ].join('');
  }

  function moduleCard(mod, state) {
    return [
      '<details class="panel foundations-module" data-foundations-module="' + mod.id + '" id="' + mod.id + '"' + (mod.id === 'p1' ? ' open' : '') + '>',
      '<summary><span class="mono">' + mod.code + ' // ' + escapeHtml(mod.title) + '</span></summary>',
      '<div class="foundations-module-body">',
      '<h3>Objective</h3><p>' + escapeHtml(mod.objective) + '</p>',
      '<h3>Hands-On Deliverable</h3><p>' + escapeHtml(mod.deliverable) + '</p>',
      '<h3>Deliberate Fault-Injection Drill</h3><p>' + escapeHtml(mod.drill) + '</p>',
      moduleWalkthrough(mod),
      (mod.sectionOrder ? mod.sectionOrder.map((key) => SECTIONS.find((section) => section[0] === key)) : SECTIONS).map(([key, title]) => lessonSection(mod, key, title)).join(''),
      '<h3>Self-Check Command</h3>' + (mod.commandNote ? '<p>' + inlineText(mod.commandNote) + '</p>' : '') +
        codeBlock('foundations-' + mod.id + '-self-check', 'SHELL — ' + mod.code + ' self-check command', mod.command, 'SHELL'),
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
      moduleOverview(),
      '</div><p class="mono foundations-counter" data-foundations-counter>' + counterLabel(count) + '</p></div>',
      '<section class="panel foundations-boundary" data-foundations-boundary>',
      '<div class="eyebrow">PRE-FLIGHT PREP · NOT HIRING EVIDENCE</div>',
      '<p>This track builds the mechanical fluency used in Builder and in ROOM-00 through ROOM-09. Take it after Beginner and before Builder; it also prepares you for ROOM-00. This primer is recommended unless you already know the prerequisites. It is ungraded preparation: it does not unlock rooms, populate your operator portfolio, or issue Tier 1/Tier 2 attestation.</p>',
      '</section>',
      '<section class="panel" data-foundations-self-check>',
      '<h2>Optional self-check before Builder</h2>',
      '<p>This list is optional and ungraded. It does not unlock rooms.</p>',
      '<ul class="start-plain-list">',
      '<li>I can write typed Python 3.12+ functions and run a pytest suite.</li>',
      '<li>I can validate JSON payloads with Pydantic and reject malformed input.</li>',
      '<li>I can call an HTTP or LLM API with timeouts and bounded retries.</li>',
      '<li>I can debug a CLI from stdin, stderr, and the exit code.</li>',
      '<li>I can use a Git branch, a pull request, and a GitHub Actions log.</li>',
      '</ul>',
      '</section>',
      setupWalkthrough(),
      MODULES.map((mod) => moduleCard(mod, state)).join(''),
      '<section class="panel foundations-gate" data-foundations-gate>',
      '<div class="panel-header"><div><div class="eyebrow">BEFORE ROOM-00</div><h2>Graduation Gate: Build your first tool-calling agent</h2></div></div>',
      '<p>This milestone is the bridge from BEGINNER-03 to ROOM-00. Build a tiny tool-calling agent loop before the fail-closed security rooms.</p>',
      '<ol class="foundations-gate-list">',
      '<li>Write an LLM API loop (or a local mock <code>/v1/chat/completions</code> server) that keeps a goal, proposes a tool call, and stops on success or a step budget.</li>',
      '<li>Validate every tool proposal against a strict schema: allowed name, required argument types, and no extra keys. Reject unknown tools instead of guessing.</li>',
      '<li>Keep conversation state: append the tool result as the next observation before the following model turn.</li>',
      '<li>Add simple eval assertions: happy-path lookup, schema rejection, and a stop condition after the reply.</li>',
      '<li>Build a 60-line CLI validator against a local mock HTTP endpoint (randomly returning valid JSON, malformed JSON, or 429).</li>',
      '<li>Enforce a strict Pydantic schema so malformed payloads log cleanly and exit with code 1.</li>',
      '<li>Implement bounded retry logic (max 2 retries with backoff) for 429 responses.</li>',
      '<li>Write 5 pytest unit tests (happy path, schema rejection, 429 exhaustion) and produce a green GitHub Actions run.</li>',
      '</ol>',
      '<p><a class="btn btn-cyan" href="https://github.com/WestRocky/spaceeggz-preflight-gate" target="_blank" rel="noopener noreferrer" data-foundations-preflight>Open Pre-Flight Starter Template on GitHub ↗</a></p>',
      checkbox('gate', 'Mark the Graduation Gate complete locally', state),
      '</section>',
      '<details class="panel foundations-appendix" data-foundations-appendix>',
      '<summary><span class="mono">Optional Appendix: Local Dev &amp; Workstation Hygiene (Ungraded)</span></summary>',
      '<div class="foundations-module-body">',
      '<p class="muted">Practical workstation and self-hosted lab controls relocated from the core ROOM-05 cost-governance crucible. Ungraded and optional — does not affect your P1–P5 checks or room unlocks.</p>',
      '<h3>6 Local Dev &amp; Workstation Hygiene Controls</h3>',
      '<ol class="foundations-gate-list">',
      '<li><strong>Least privilege:</strong> Run local agents and tool runners under non-root accounts with scoped directory and API permissions.</li>',
      '<li><strong>Secrets in vault / env only:</strong> Store API keys and signing secrets in OS keychains, password managers, or git-ignored <code>.env</code> / <code>.dev.vars</code> files — never in chats, prompts, or shared folders.</li>',
      '<li><strong>Sandboxing &amp; OSINT node isolation:</strong> Strip automation runners, credentials, and private data before repurposing a local inference node as a scraping or OSINT sandbox.</li>',
      '<li><strong>Read before write:</strong> Inspect diffs, target paths, and dry-run plans before allowing any automated script or agent to mutate files or external systems.</li>',
      '<li><strong>Network isolation:</strong> Bind local services (Ollama, Open WebUI, workflow adapters, LangGraph dev servers) to <code>127.0.0.1</code> / <code>localhost</code> or a private mesh LAN — never expose <code>0.0.0.0</code> publicly.</li>',
      '<li><strong>Data is not commands:</strong> Treat retrieved web pages, tickets, and tool outputs as untrusted data; validate schemas and enforce allowlists outside the model.</li>',
      '</ol>',
      '</div></details>',
      '<p class="foundations-cta"><a class="btn btn-primary" href="/room/00" data-foundations-room00>Ready for the Harness? Enter ROOM-00 →</a></p>',
      '</article>',
      '<p><a class="btn btn-primary" href="/builder">Continue to Builder →</a></p>',
      (globalScope.AgentBox && globalScope.AgentBox.ROOM_REGISTRY && typeof globalScope.AgentBox.ROOM_REGISTRY.trackNextFooterHtml === 'function'
        ? globalScope.AgentBox.ROOM_REGISTRY.trackNextFooterHtml('/foundations')
        : '')
    ].join('');
  }

  async function copyText(text) {
    const nav = globalScope.navigator;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      try {
        await nav.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const doc = globalScope.document;
    if (!doc || !doc.body) return false;
    const area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    doc.body.appendChild(area);
    let ok = false;
    try {
      area.select();
      ok = doc.execCommand('copy');
    } catch (_) {
      ok = false;
    } finally {
      area.remove();
    }
    return ok;
  }

  const copyTimers = new WeakMap();

  function bind(root) {
    if (!root) return;
    const counter = root.querySelector('[data-foundations-counter]');
    root.querySelectorAll('[data-foundations-check]').forEach((input) => {
      input.addEventListener('change', () => {
        const state = readState();
        state[input.getAttribute('data-foundations-check')] = !!input.checked;
        const saved = writeState(state);
        if (counter) counter.textContent = counterLabel(checkedCount(saved));
      });
    });
    root.querySelectorAll('[data-foundations-copy]').forEach((btn) => {
      if (btn.getAttribute('data-foundations-copy-bound') === 'true') return;
      btn.setAttribute('data-foundations-copy-bound', 'true');
      btn.addEventListener('click', async () => {
        const wrapper = btn.closest('.foundations-code');
        const code = wrapper && wrapper.querySelector('pre code');
        if (!code) return;
        const copied = await copyText(code.textContent);
        const label = copied ? 'Copied' : 'Copy failed';
        btn.textContent = label;
        btn.setAttribute('aria-label', label);
        const status = wrapper.querySelector('.foundations-copy-status');
        if (status) status.textContent = copied ? 'Copied to clipboard.' : 'Copy failed. Select and copy the code manually.';
        if (copyTimers.has(btn)) globalScope.clearTimeout(copyTimers.get(btn));
        copyTimers.set(btn, globalScope.setTimeout(() => {
          btn.textContent = 'Copy';
          const header = wrapper.querySelector('.foundations-code-header span');
          btn.setAttribute('aria-label', 'Copy ' + (header ? header.textContent : 'code'));
          if (status) status.textContent = '';
          copyTimers.delete(btn);
        }, 1800));
        if (!copied && btn.focus) btn.focus();
      });
    });
  }

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.Foundations = { STORAGE_KEY, render, bind, readState };
})(window);
