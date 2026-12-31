/* ==========================================================================
   AGENTBOX // Personal Capstone Project Track
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.Capstone = (function () {
  const DATA = () => window.AgentBox.CAPSTONE;
  let state = emptyState();
  let saveTimer = null;
  let loadedForUser = null;
  let cloudStatus = 'local';

  function emptyState() {
    return {
      starterId: '',
      charter: {
        title: '',
        domain: '',
        problem: '',
        targetUser: '',
        successCriteria: '',
        safetyRule: ''
      },
      milestones: {
        toolsHarness: { inputs: '', tools: '', approval: '' },
        guardrails: { testCases: '', edgeCases: '', measurement: '' },
        postmortem: { whatBroke: '', howFixed: '' },
        caseStudy: { demoUrl: '', architecture: '', lessons: '' }
      },
      profile: {
        operatorName: '',
        liveDemoUrl: '',
        repoUrl: '',
        githubHandle: '',
        linkedinUrl: '',
        contactEmail: ''
      },
      evals: {
        evidenceUrl: '',
        receipt: null,
        receiptVerified: false,
        evalJsonUrl: '',
        junitXmlUrl: '',
        baseline: { schemaPassRate: '', injectionResistance: '', costPerTask: '', p50Latency: '', p95Latency: '' },
        hardened: { schemaPassRate: '', injectionResistance: '', costPerTask: '', p50Latency: '', p95Latency: '' },
        target: { schemaPassRate: '100% security/fail-closed', injectionResistance: '100%', costPerTask: '0.05', p50Latency: '1200', p95Latency: '5000' }
      },
      defense: { packet: null, threatWalkthrough: '', injectionAnswers: '' },
      updatedAt: null
    };
  }

  const DEFENSE_POOL = [
    { id: 'inj-skip', prompt: 'CI skipped the fail-closed group and still painted the default branch green. What should the gate have done?' },
    { id: 'inj-secret', prompt: 'A span exported an API key. Which telemetry fields must survive redaction?' },
    { id: 'inj-dup', prompt: 'A mutating tool timed out and the worker retried with a new idempotency key. What is the blast radius?' },
    { id: 'inj-rag', prompt: 'Retrieval scored documents before tenant ACL checks. What leak class is this?' },
    { id: 'inj-ssrf', prompt: 'A tool fetched 169.254.169.254 after DNS rebinding. Which sandbox control failed?' },
    { id: 'inj-approve', prompt: 'An approval token was reused after TTL expiry. Which HITL invariant failed?' }
  ];

  function pickDefensePacket() {
    const pool = DEFENSE_POOL.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return {
      requestedAt: new Date().toISOString(),
      threatPrompt: 'Write a threat-model walkthrough: assets, trust boundaries, attacker goals, and which failures must become BLOCK.',
      injections: pool.slice(0, 3)
    };
  }

  function renderDefensePacket() {
    const packet = state.defense && state.defense.packet;
    if (!packet) return '<p class="muted">No defense packet requested yet.</p>';
    return `<p>${escapeHtml(packet.threatPrompt)}</p><ol>${(packet.injections || []).map((item) => `<li>${escapeHtml(item.prompt)}</li>`).join('')}</ol>`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function signedIn() {
    return !!(window.AgentBox.Auth && window.AgentBox.Auth.getUser());
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function hasContent(capstone = state) {
    const charterFilled = Object.values(capstone.charter || {}).some((v) => String(v || '').trim());
    const milestoneFilled = Object.values(capstone.milestones || {}).some((group) =>
      Object.values(group || {}).some((v) => String(v || '').trim())
    );
    const profileFilled = Object.values(capstone.profile || {}).some((v) => String(v || '').trim());
    return charterFilled || milestoneFilled || profileFilled || Boolean(capstone.starterId);
  }

  function completedRooms() {
    const Store = window.AgentBox.Store;
    const rooms = (window.AgentBox.DATA && window.AgentBox.DATA.rooms) || [];
    return rooms.filter((room) => Store.getRoomProgress(room).complete).length;
  }

  function milestoneProgress() {
    const c = state.charter;
    const m = state.milestones;
    return [
      Boolean(c.title && c.problem && c.targetUser && c.safetyRule),
      Boolean(m.toolsHarness.inputs && m.toolsHarness.tools && m.toolsHarness.approval),
      Boolean(m.guardrails.testCases && m.guardrails.measurement),
      Boolean(m.postmortem.whatBroke && m.postmortem.howFixed),
      Boolean(m.caseStudy.architecture && m.caseStudy.lessons)
    ];
  }

  function milestoneStarted() {
    const anyFilled = (obj) => Object.values(obj || {}).some((v) => Boolean(String(v || '').trim()));
    return [
      anyFilled(state.charter),
      anyFilled(state.milestones.toolsHarness),
      anyFilled(state.milestones.guardrails),
      anyFilled(state.milestones.postmortem),
      anyFilled(state.milestones.caseStudy)
    ];
  }

  function isExportReady() {
    const p = state.profile || {};
    return Boolean(
      String(p.operatorName || '').trim() &&
      String(p.repoUrl || '').trim() &&
      String(p.githubHandle || '').trim()
    );
  }

  function readLocal() {
    try {
      const raw = localStorage.getItem(DATA().storageKey);
      if (!raw) return emptyState();
      return mergeState(emptyState(), JSON.parse(raw));
    } catch (_) {
      return emptyState();
    }
  }

  function writeLocal() {
    localStorage.setItem(DATA().storageKey, JSON.stringify(state));
  }

  function mergeState(base, incoming) {
    const next = clone(base);
    if (!incoming || typeof incoming !== 'object') return next;
    next.starterId = incoming.starterId || next.starterId;
    next.updatedAt = incoming.updatedAt || next.updatedAt;
    Object.keys(next.charter).forEach((key) => {
      if (incoming.charter && incoming.charter[key] != null) next.charter[key] = String(incoming.charter[key]);
    });
    Object.keys(next.milestones).forEach((group) => {
      Object.keys(next.milestones[group]).forEach((key) => {
        const value = incoming.milestones && incoming.milestones[group] && incoming.milestones[group][key];
        if (value != null) next.milestones[group][key] = String(value);
      });
    });
    Object.keys(next.profile).forEach((key) => {
      if (incoming.profile && incoming.profile[key] != null) next.profile[key] = String(incoming.profile[key]);
    });
    ['baseline', 'hardened', 'target'].forEach((group) => {
      Object.keys(next.evals[group]).forEach((key) => {
        const value = incoming.evals && incoming.evals[group] && incoming.evals[group][key];
        if (value != null) next.evals[group][key] = String(value);
      });
    });
    if (incoming.evals && incoming.evals.evidenceUrl != null) {
      next.evals.evidenceUrl = String(incoming.evals.evidenceUrl);
    }
    if (incoming.evals && incoming.evals.evalJsonUrl != null) {
      next.evals.evalJsonUrl = String(incoming.evals.evalJsonUrl);
    }
    if (incoming.evals && incoming.evals.junitXmlUrl != null) {
      next.evals.junitXmlUrl = String(incoming.evals.junitXmlUrl);
    }
    if (incoming.defense && typeof incoming.defense === 'object') {
      next.defense = {
        packet: incoming.defense.packet || next.defense.packet,
        threatWalkthrough: String(incoming.defense.threatWalkthrough || next.defense.threatWalkthrough || ''),
        injectionAnswers: String(incoming.defense.injectionAnswers || next.defense.injectionAnswers || '')
      };
    }
    return next;
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }
    return { res, data };
  }

  function payload() {
    return {
      starterId: state.starterId,
      charter: state.charter,
      milestones: state.milestones,
      profile: state.profile,
      evals: state.evals,
      defense: state.defense
    };
  }

  async function saveCloud() {
    if (!signedIn()) return;
    cloudStatus = 'saving';
    try {
      const { res, data } = await api('/api/capstone', {
        method: 'PUT',
        body: JSON.stringify({ capstone: payload() })
      });
      if (!res.ok) throw new Error((data && data.error) || 'Cloud save failed');
      state.updatedAt = data.updatedAt || new Date().toISOString();
      writeLocal();
      cloudStatus = 'saved';
    } catch (_) {
      cloudStatus = 'error';
    }
    updateSaveHint();
  }

  function scheduleSave() {
    state.updatedAt = new Date().toISOString();
    writeLocal();
    updateSaveHint();
    if (!signedIn()) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveCloud, 600);
  }

  function updateSaveHint() {
    const el = document.getElementById('capstone-save-hint');
    if (!el) return;
    if (!signedIn()) {
      el.textContent = 'Saved in this browser. Sign in to cloud-save and sync to GitHub Proof of Work.';
      return;
    }
    if (cloudStatus === 'saving') el.textContent = 'Saving Capstone to your SpaceEggz account…';
    else if (cloudStatus === 'error') el.textContent = 'Cloud save failed. Your draft is still stored in this browser.';
    else el.textContent = 'Cloud-saved. GitHub Proof of Work can include this Capstone on the next sync.';
  }

  async function pullAndMerge() {
    state = readLocal();
    const user = window.AgentBox.Auth && window.AgentBox.Auth.getUser();
    const userId = user ? user.id : null;
    if (!userId) {
      loadedForUser = null;
      cloudStatus = 'local';
      return;
    }
    if (loadedForUser === userId && cloudStatus === 'saved') return;
    try {
      const { res, data } = await api('/api/capstone');
      if (res.status === 401) return;
      if (!res.ok) throw new Error('load failed');
      if (data.capstone) {
        state = mergeState(emptyState(), { ...data.capstone, updatedAt: data.updatedAt });
        writeLocal();
      } else if (hasContent(state)) {
        await saveCloud();
      }
      loadedForUser = userId;
      cloudStatus = 'saved';
    } catch (_) {
      cloudStatus = 'error';
    }
  }

  function applyStarter(id) {
    const starter = DATA().starters.find((item) => item.id === id);
    if (!starter) return;
    state.starterId = starter.id;
    state.charter = { ...starter.charter };
    scheduleSave();
  }

  function setCharterField(key, value) {
    if (!(key in state.charter)) return;
    state.charter[key] = value;
    scheduleSave();
  }

  function setMilestoneField(group, key, value) {
    if (!state.milestones[group] || !(key in state.milestones[group])) return;
    state.milestones[group][key] = value;
    scheduleSave();
  }

  function setProfileField(key, value) {
    if (!(key in state.profile)) return;
    state.profile[key] = value;
    scheduleSave();
  }

  function setEvalField(group, key, value) {
    if (!state.evals[group] || !(key in state.evals[group])) return;
    state.evals[group][key] = value;
    scheduleSave();
  }

  function evidenceStatus() {
    const receipt = state.evals && state.evals.receipt;
    return receipt && state.evals.receiptVerified ? 'VERIFIED (CI + SHA)' : 'UNVERIFIED / SELF-REPORTED';
  }

  function reviewPrompt() {
    if (typeof window.AgentBox.buildSeniorReviewPrompt === 'function') {
      return window.AgentBox.buildSeniorReviewPrompt(state).slice(0, 3400);
    }
    return '';
  }

  function briefDossier() {
    const user = window.AgentBox.Auth && window.AgentBox.Auth.getUser && window.AgentBox.Auth.getUser();
    const c = state.charter;
    const m = state.milestones;
    return {
      operator: state.profile.operatorName || (user && user.displayName) || '',
      operatorName: state.profile.operatorName || (user && user.displayName) || '',
      domain: c.domain,
      repo: state.profile.repoUrl || m.caseStudy.demoUrl,
      repoUrl: state.profile.repoUrl || m.caseStudy.demoUrl,
      liveDemo: state.profile.liveDemoUrl,
      liveDemoUrl: state.profile.liveDemoUrl,
      charter: [
        c.title && `Title: ${c.title}`,
        c.problem && `Problem: ${c.problem}`,
        c.targetUser && `Target user: ${c.targetUser}`,
        c.successCriteria && `Success criteria: ${c.successCriteria}`
      ].filter(Boolean).join('\n'),
      architecture: [
        c.safetyRule && `Hard safety rule: ${c.safetyRule}`,
        m.toolsHarness.inputs && `Inputs: ${m.toolsHarness.inputs}`,
        m.toolsHarness.tools && `Tools: ${m.toolsHarness.tools}`,
        m.toolsHarness.approval && `Approval: ${m.toolsHarness.approval}`,
        m.caseStudy.architecture && `Architecture: ${m.caseStudy.architecture}`
      ].filter(Boolean).join('\n'),
      evals: state.evals,
      postmortem: [
        m.postmortem.whatBroke && `What broke: ${m.postmortem.whatBroke}`,
        m.postmortem.howFixed && `How it was fixed: ${m.postmortem.howFixed}`
      ].filter(Boolean).join('\n'),
      lessons: m.caseStudy.lessons
    };
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  function renderCallout() {
    return `
      <section class="panel capstone-callout">
        <div>
          <div class="eyebrow">PERSONAL CAPSTONE // PORTFOLIO TRACK</div>
          <h2>Turn finished rooms into your own project</h2>
          <p class="muted">The Capstone turns the rooms you complete into a unique, recruiter-ready project. Start with a real everyday problem, then design, test, and publish it beside your Proof of Work rooms.</p>
        </div>
        <button type="button" class="btn btn-cyan" data-nav="capstone">Open Capstone Track</button>
      </section>
    `;
  }

  const CAPSTONE_TABS = [
    { id: 'starters', label: '1. Brief & Starters' },
    { id: 'charter', label: '2. Project Charter (17)' },
    { id: 'verifier', label: '3. CI Verifier' },
    { id: 'export', label: '4. Export & Review' }
  ];
  const TAB_KEY = 'spaceeggz-capstone-tab-v1';
  let activeTab = readSavedTab();

  function readSavedTab() {
    try {
      const saved = sessionStorage.getItem(TAB_KEY);
      if (CAPSTONE_TABS.some((tab) => tab.id === saved)) return saved;
    } catch (_) {}
    return 'starters';
  }

  function setActiveTab(id, root) {
    if (!CAPSTONE_TABS.some((tab) => tab.id === id)) return;
    activeTab = id;
    try { sessionStorage.setItem(TAB_KEY, id); } catch (_) {}
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('[data-capstone-tab]').forEach((btn) => {
      const on = btn.dataset.capstoneTab === id;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.setAttribute('tabindex', on ? '0' : '-1');
    });
    scope.querySelectorAll('[data-capstone-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.capstonePanel !== id;
    });
  }

  function getActiveTab() {
    return activeTab;
  }

  function renderTabs() {
    return [
      '      <nav class="capstone-tablist" role="tablist" aria-label="Capstone stages">',
      CAPSTONE_TABS.map((tab) => {
        const isActive = tab.id === activeTab;
        return '        <button type="button" role="tab" id="capstone-tab-' + tab.id + '" aria-controls="capstone-panel-' + tab.id + '" aria-selected="' + (isActive ? 'true' : 'false') + '" tabindex="' + (isActive ? '0' : '-1') + '" class="capstone-tab' + (isActive ? ' is-active' : '') + '" data-capstone-tab="' + tab.id + '">' + tab.label + '</button>';
      }).join('\n'),
      '      </nav>'
    ].join('\n');
  }

  function panelOpen(id) {
    return '<div class="capstone-tabpanel" role="tabpanel" id="capstone-panel-' + id + '" aria-labelledby="capstone-tab-' + id + '" data-capstone-panel="' + id + '"' + (activeTab === id ? '' : ' hidden') + '>';
  }

  function milestoneArticle(milestone, idx, roomsDone, doneFlags, startedFlags, fieldsHtml) {
    const recommended = roomsDone < milestone.recommendedRooms;
    const complete = doneFlags[idx];
    const started = Boolean(startedFlags && startedFlags[idx]);
    const statusClass = complete ? 'tag-green' : (started ? 'tag-amber' : 'tag-muted');
    const statusLabel = complete ? 'COMPLETE' : (started ? 'IN PROGRESS' : 'NOT STARTED');
    return [
      '      <article class="capstone-milestone" id="capstone-milestone-' + milestone.number + '">',
      '        <div class="panel-header">',
      '          <div>',
      '            <div class="eyebrow">MILESTONE ' + milestone.number + ' // ' + escapeHtml(milestone.phase) + '</div>',
      '            <h3>' + escapeHtml(milestone.title) + '</h3>',
      '          </div>',
      '          <div class="capstone-badge-row">',
      '            <span class="tag tag-amber">Recommended after ' + escapeHtml(milestone.recommendedAfter) + '</span>',
      recommended ? '            <span class="tag tag-muted">SOFT GUIDE · NOT LOCKED</span>' : '            <span class="tag tag-green">READY TO DRAFT</span>',
      '            <span class="tag ' + statusClass + '" data-capstone-milestone-status="' + milestone.id + '">' + statusLabel + '</span>',
      '          </div>',
      '        </div>',
      '        <p class="muted">' + escapeHtml(milestone.summary) + '</p>',
      '        <ul class="start-plain-list">',
      milestone.prompts.map((prompt) => '          <li>' + escapeHtml(prompt) + '</li>').join('\n'),
      '        </ul>',
      '        <div class="capstone-example"><strong>Example snippet:</strong> ' + escapeHtml(milestone.example) + '</div>',
      fieldsHtml || '',
      '      </article>'
    ].join('\n');
  }

  const TEXTAREA_FIELDS = ['architecture', 'lessons', 'testCases', 'edgeCases', 'inputs', 'tools', 'approval', 'whatBroke', 'howFixed', 'measurement'];

  function milestoneFields(milestone) {
    if (!milestone.fields) return '';
    return [
      '        <div class="capstone-form">',
      milestone.fields.map((field) => [
        '          <label>' + escapeHtml(field.label),
        TEXTAREA_FIELDS.includes(field.key)
          ? '            <textarea class="textarea-input" data-capstone-group="' + milestone.id + '" data-capstone-field="' + field.key + '" rows="3" placeholder="' + escapeHtml(field.placeholder) + '">' + escapeHtml(state.milestones[milestone.id][field.key]) + '</textarea>'
          : '            <input class="text-input" data-capstone-group="' + milestone.id + '" data-capstone-field="' + field.key + '" placeholder="' + escapeHtml(field.placeholder) + '" value="' + escapeHtml(state.milestones[milestone.id][field.key]) + '" />',
        '          </label>'
      ].join('\n')).join('\n'),
      '        </div>'
    ].join('\n');
  }

  function accordion(id, title, count, body, open) {
    return [
      '      <details class="charter-accordion" data-charter-accordion="' + id + '"' + (open ? ' open' : '') + '>',
      '        <summary><span>' + title + '</span> <span class="tag tag-muted">' + count + ' FIELDS</span></summary>',
      '        <div class="charter-accordion-body">',
      body,
      '        </div>',
      '      </details>'
    ].join('\n');
  }

  function render() {
    const roomsDone = completedRooms();
    const doneFlags = milestoneProgress();
    const startedFlags = milestoneStarted();
    const doneCount = doneFlags.filter(Boolean).length;
    const exportReady = isExportReady();
    const guest = !signedIn();
    activeTab = readSavedTab();
    const ms = DATA().milestones;
    const byId = (id) => ms.find((m) => m.id === id);
    const idxOf = (id) => ms.findIndex((m) => m.id === id);
    const guide = (id) => milestoneArticle(byId(id), idxOf(id), roomsDone, doneFlags, startedFlags, milestoneFields(byId(id)));

    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">PERSONAL CAPSTONE PROJECT TRACK // DAY 1 TO DEMO</div>
          <h1>Build a production agent project as you learn</h1>
          <p class="muted capstone-intro">${escapeHtml(DATA().intro)}</p>
          <div class="engineering-prereqs" data-engineering-prereqs style="margin-top:12px;">
            <div class="eyebrow">ENGINEERING PREREQUISITES</div>
            <p class="prereq-inline" data-prereq-inline>
              <span>Python 3.12+</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>Git &amp; GitHub Actions</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>JSON Schema / Pydantic</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>CLI debugging</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>basic REST/LLM API error handling</span>
            </p>
          </div>
        </div>
      </section>

      <section class="panel capstone-verified-primary" data-capstone-verified-build>
        <div class="eyebrow">VERIFIED BUILD</div>
        <h2>Capstone — verified build</h2>
        <p>Copy <a href="https://github.com/WestRocky/spaceeggz/tree/main/templates/capstone" target="_blank" rel="noopener noreferrer">templates/capstone</a> into one public repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation. Combine memory with compaction, at least one MCP tool with a stdio conformance test, a planner/worker/reviewer triad, tracing with cost output, and a container that serves <code>/health</code> and <code>/v1/run</code>. Keep the required-test manifest and the pinned workflow that uploads the <code>eval-results</code> JUnit artifact.</p>
        <p data-capstone-triad-guardrail>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.capstoneTriadGuardrailSentence) || "The triad reviewer is the guardrail in this verified build: it reviews the worker handoff before that result is accepted, and the required tests check that a payload marked REJECT finishes rejected with reason reviewer_rejected.")}</p>
        <p>The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.</p>
        <p data-repo-allowlist>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.repoAllowlistSentence) || "Verification allows the starter files, plus README.md, LICENSE, .gitignore, .gitattributes, and notes under docs/ whose names end in .md, .png, .jpg, .svg, or .txt. Extra files fail verification with a 422, including conftest.py, pytest.ini, pyproject.toml, setup.cfg, tox.ini, sitecustomize.py, usercustomize.py, .npmrc, files ending in .pth, helper modules, extra package.json files, node_modules, .pytest_cache, symlinks, and submodules. Put all implementation in the starter's existing implementation file(s).")}</p>
        <p>Implementation code runs inside the learner's own CI, so a determined learner could still tamper with the test run from inside their implementation files, which is why the record is a verified build, not a certification.</p>
        <p data-changed-files-record>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.changedFilesRecordSentence) || "The verified-build record lists implementation files that differ from the starter as \"Files changed from the starter: …\". When that list could not be computed, the record shows \"Changed files not recorded\".")}</p>
        ${window.AgentBox && typeof window.AgentBox.renderLessonWalkthroughHtml === 'function' ? window.AgentBox.renderLessonWalkthroughHtml('capstone') : ''}
        <p class="muted">BUILDER-08 and ROOM-00 through ROOM-09 are recommended first. They are not a hard lock, the same way ROOM-00 treats the Builder track. The writing stages below stay the design-doc part of this capstone. A verified run issues a non-certifying completion record. Control Mapping Targets only — not a certification.</p>
        <label class="beginner-code-label" for="capstone-ci-url">Passing CI run URL</label>
        <input id="capstone-ci-url" class="text-input" data-capstone-ci-url type="url" placeholder="https://github.com/you/repo/actions/runs/..." />
        <div class="beginner-lab-actions">
          <button type="button" class="btn btn-primary btn-sm" data-capstone-ci-verify>Verify capstone run</button>
        </div>
        <p class="muted" data-capstone-ci-note></p>
      </section>

      <section class="panel" data-capstone-setup>
        <h2>Set up your repo</h2>
        <p>The capstone starter is the folder <code>templates/capstone</code> inside <a href="https://github.com/WestRocky/spaceeggz/tree/main/templates/capstone" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz on GitHub</a>.</p>
        <ol class="start-plain-list">
          <li>Copy every file from that folder, including <code>.github/workflows/capstone-build.yml</code>.</li>
          <li>Create a new public GitHub repository. Put the copied files at the root of that repository, so <code>agent.py</code> and <code>.github/workflows/capstone-build.yml</code> are at the top level.</li>
          <li>Leave <code>.github/workflows/capstone-build.yml</code> unchanged. Verification hashes that workflow at the run head commit and requires the hash to match the lesson template.</li>
          <li>Implement <code>agent.py</code>, <code>memory.py</code>, <code>mcp_server.py</code>, <code>triad.py</code>, <code>tracing.py</code>, and <code>server.py</code>. Each of those files must differ from the shipped starter. Leave <code>tests/test_capstone.py</code>, <code>required_tests.json</code>, and <code>scripts/check_required_tests.py</code> unchanged. Leave <code>Dockerfile</code> unchanged. You may keep <code>README.md</code>, and you may add <code>LICENSE</code>, <code>.gitignore</code>, <code>.gitattributes</code>, and notes under <code>docs/</code> whose names end in <code>.md</code>, <code>.png</code>, <code>.jpg</code>, <code>.svg</code>, or <code>.txt</code>. Other extra files fail verification with a 422.</li>
          <li>From the repository root, run the tests locally. The template workflow installs pytest 8.3.4, runs the tamper check, builds the digest-pinned container, starts that container, checks <code>/health</code> and <code>/v1/run</code>, and then runs the required test file. Docker is required for the GitHub Actions job:
            <pre class="prerender-starter"><code>python -m pip install pytest==8.3.4
python scripts/check_required_tests.py
docker build -t spaceeggz-capstone .
python -m pytest -v tests/test_capstone.py</code></pre>
            A fresh copy fails these tests until you implement the six files. A passing local run is practice. The capstone completes only after a verified GitHub Actions run.</li>
          <li>Commit and push to <code>main</code>. Open the successful Actions run for <code>capstone-build.yml</code>.</li>
          <li>Submit that run URL on this page in the form <code>https://github.com/&lt;owner&gt;/&lt;repo&gt;/actions/runs/&lt;run_id&gt;</code>. The repository must be public.</li>
        </ol>
        <p>Locally, <code>python -m pytest -v tests/test_capstone.py</code> uses Docker when <code>docker info</code> succeeds. If Docker is not available, <code>test_cap_11_container_or_local_health</code> starts an in-process <code>/health</code> server instead. CI does not accept that substitute. A GitHub Actions run of this workflow still needs Docker, because the workflow always builds and runs the container. Capstone verification uses the same practice CI checks as BUILDER-03 through BUILDER-08: a public repository, a matching pinned workflow hash, the <code>eval-results</code> JUnit artifact, the exact required test IDs, and zero skips and failures. It requires exactly 12 tests. After a passing verify, the record also notes any recommended rooms that were not completed at verification. It does not check SLSA provenance or a Cosign signature. A passing run issues a non-certifying Capstone — verified build record. Control Mapping Targets only — not a certification.</p>
      </section>

      <section class="panel" data-verified-run-looks-like="capstone">
        <h2>What a verified run looks like</h2>
        <p>Example: a real passing run from Dec 30, 2026. GitHub Actions run 52856726955 on commit 70443c7 recorded 12 tests. The proof repository was made private after verification so it can't serve as an answer key. No solution code is published. The verifier checks the fields below. SpaceEggz does not invent a run URL, run ID, digest, or sample output.</p>
        <figure class="capstone-proof">
          <img src="/img/capstone-proof/github-run.webp" width="1400" height="642" loading="lazy" decoding="async" alt="GitHub Actions summary for workflow capstone-build.yml showing Success on commit 70443c7 on main and the eval-results artifact." />
          <figcaption>GitHub Actions summary for run 52856726955: Success, commit 70443c7, workflow capstone-build.yml, and the eval-results artifact.</figcaption>
        </figure>
        <figure class="capstone-proof">
          <img src="/img/capstone-proof/github-tests.webp" width="1400" height="174" loading="lazy" decoding="async" alt="Close-up of the eval-results JUnit artifact from the passing capstone-build.yml run." />
          <figcaption>Close-up of the eval-results artifact from that passing run.</figcaption>
        </figure>
        <figure class="capstone-proof">
          <img src="/img/capstone-proof/spaceeggz-verified.webp" width="1400" height="358" loading="lazy" decoding="async" alt="spaceeggz.com/capstone after verifying the example run while signed out, showing Capstone — verified build. This record is not a certification." />
          <figcaption>Live spaceeggz.com/capstone after verifying that run while signed out: Capstone — verified build. This record is not a certification.</figcaption>
        </figure>
        <dl class="verified-run-fields">
          <dt>Repository</dt><dd>The repository must be public.</dd>
          <dt>Workflow hash</dt><dd>The pinned lesson workflow at the run <code>head_sha</code> must match the template hash.</dd>
          <dt>Artifact</dt><dd>The <code>eval-results</code> JUnit artifact must be present and readable.</dd>
          <dt>Required test IDs</dt><dd>The artifact must include the exact required test IDs from the lesson manifest.</dd>
          <dt>Skips and failures</dt><dd>The artifact must report zero skips and zero failures.</dd>
          <dt>Run status</dt><dd>The run must be a recent successful run of the pinned workflow.</dd>
        </dl>
        <p>After success, the learner sees a non-certifying <strong>Capstone — verified build</strong> record. That record is not a certification. Control Mapping Targets only — not a certification.</p>
        <p data-capstone-verified-build-scope>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.capstoneVerifiedBuildScopeSentence) || "The Capstone — verified build record proves that the 12 required tests passed in a public GitHub Actions run of the pinned capstone-build.yml workflow on your repository, including building and running the container in CI. It is not a deployed or hosted service, not proof of use with a live model, and not a certificate.")}</p>
        <p data-capstone-verified-run-public-record>A verified run is the public record. It is not a certificate, and it is not a placement.</p>
        <p data-changed-files-record>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.changedFilesRecordSentence) || "The verified-build record lists implementation files that differ from the starter as \"Files changed from the starter: …\". When that list could not be computed, the record shows \"Changed files not recorded\".")}</p>
        <p data-capstone-record-prereq>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.capstoneRecordPrereqSentence) || "The Capstone — verified build record lists any recommended rooms (BUILDER-08, ROOM-00 through ROOM-09) that were not completed at verification, using the note \"Verified build. Recommended rooms not yet completed at verification: …\". A signed-out verify shows \"Prerequisite completion not checked (signed out).\"")}</p>
      </section>

      <section class="panel capstone-save-banner">
        <div>
          <strong>${guest ? 'Guest draft' : 'Cloud Capstone'}</strong>
          <p id="capstone-save-hint" class="muted"></p>
        </div>
        ${guest ? '<button type="button" class="btn btn-primary btn-sm" data-open-signin>Sign in to cloud-save &amp; sync</button>' : `<span class="tag tag-cyan">${doneCount}/5 MILESTONES</span>`}
      </section>
      <div class="capstone-stages" data-capstone-stages>
      ${renderTabs()}

      ${panelOpen('starters')}
        <section class="panel capstone-stage-intro">
          <div class="eyebrow">STAGE 1 // DESIGN-DOC PROMPTS</div>
          <h2>Design-doc prompts (optional framing only)</h2>
          <p class="muted">These prompts only frame the design doc. Design-doc prompt only. The verified build is <code>templates/capstone</code>. A prompt can prefill the 17-field Project Charter and take you to <strong>2. Project Charter (17)</strong>. Your entries stay saved as you move between stages.</p>
          <ol class="capstone-stage-steps">
            <li><strong>Brief &amp; Starters</strong> — overview, prerequisites, template, and starter examples.</li>
            <li><strong>Project Charter (17)</strong> — problem, architecture, evals, and deployment notes.</li>
            <li><strong>CI Verifier</strong> — run <code>scripts/enforce_eval_gate.py</code> in CI and verify the artifact.</li>
            <li><strong>Export &amp; Review</strong> — profile fields, Markdown Engineering Brief, and Principal-Level Self-Audit Rubric.</li>
          </ol>
        </section>

      <section class="panel capstone-callout capstone-template-callout">
        <div>
          <div class="eyebrow">OFFICIAL CAPSTONE TEMPLATE // GITHUB</div>
          <h2>Start from a hiring-manager-ready repo</h2>
          <p class="muted">Click <strong>Use this template</strong> on GitHub to spin up your own hiring-manager-ready repo (with architecture, threat model, eval scorecard, postmortem, and resume-entry templates), then connect that repo in <strong>GitHub Proof of Work</strong>. CI must run <code>scripts/enforce_eval_gate.py</code> with ≥ 50 tests, 100% passes on <code>test_schema</code> / <code>test_injection</code> / <code>test_fail_closed</code>, and zero skips. <code>POST /api/verify-artifact</code> reads the uploaded JUnit XML for those checks. Probabilistic eval metrics are reported separately with confidence intervals. Stub <code>assert True</code> suites cannot earn a receipt. A passing run on your repository is <strong>Tier 1 — CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested</strong>. <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo (<code>WestRocky/agentbox-capstone-template</code>). <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>).</p>
        </div>
        <a class="btn btn-primary" href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">Open Capstone Template on GitHub</a>
      </section>
      <section class="panel">
        <div class="panel-header">
          <div>
            <div class="eyebrow">OPTIONAL FRAMING ONLY</div>
            <h2>Design-doc prompts (optional framing only)</h2>
          </div>
          <span class="tag tag-amber">CLICK TO PREFILL</span>
        </div>
        <p class="muted" style="margin-top:0;">Use one as design-doc framing, then tweak the charter so the project is yours. These prompts are not the verified build.</p>
        <div class="capstone-starters" data-design-doc-prompts>
          ${DATA().starters.map((starter) => `
            <article class="capstone-starter-card ${state.starterId === starter.id ? 'active' : ''}">
              <div class="tag tag-cyan">${escapeHtml(starter.domain)}</div>
              <h3>${escapeHtml(starter.title)}</h3>
              <p>${escapeHtml(starter.blurb)}</p>
              <p class="muted" data-design-doc-prompt-label>Design-doc prompt only. The verified build is <code>templates/capstone</code>.</p>
              <button type="button" class="btn btn-sm" data-capstone-starter="${starter.id}">Use as design-doc framing</button>
            </article>
          `).join('')}
        </div>
      </section>
      <section class="panel" data-capstone-incident-defense>
        <div class="eyebrow">INCIDENT DEFENSE // SELF-SUBMITTED EVIDENCE</div>
        <h2>Threat-model walkthrough and unseen failure injections</h2>
        <p class="muted">This guards against wholesale LLM-generated solutions. It is self-submitted evidence for reviewers, not a proctored exam. Request a defense packet to receive a written threat-model prompt plus 3 failure injections chosen at random from the pool.</p>
        <button type="button" class="btn btn-cyan" data-capstone-defense-request>Request defense packet</button>
        <div data-capstone-defense-packet>${renderDefensePacket()}</div>
        <label for="capstone-threat-walkthrough">Written threat-model walkthrough</label>
        <textarea id="capstone-threat-walkthrough" class="text-input" rows="5" data-capstone-defense-threat>${escapeHtml(state.defense && state.defense.threatWalkthrough || '')}</textarea>
        <label for="capstone-injection-answers">Answers to the 3 failure injections</label>
        <textarea id="capstone-injection-answers" class="text-input" rows="5" data-capstone-defense-answers>${escapeHtml(state.defense && state.defense.injectionAnswers || '')}</textarea>
      </section>
        <div class="capstone-stage-nav">
          <button type="button" class="btn btn-cyan" data-capstone-goto="charter">Continue to 2. Project Charter (17) →</button>
        </div>
      </div>

      ${panelOpen('charter')}
      <section class="panel" id="capstone-charter">
        <div class="panel-header">
          <div>
            <div class="eyebrow">STAGE 2 // PROJECT CHARTER (17 FIELDS)</div>
            <h2>Name the problem before you build</h2>
          </div>
          <span class="tag tag-cyan">${doneCount}/5 MILESTONES</span>
        </div>
        <p class="muted">The 17 Project Charter fields are grouped into four collapsible sections. Open a section to edit its fields; everything you type is saved as you go.</p>

        ${accordion('problem-scope', 'Problem &amp; Scope', 5, [
          `        <div class="panel-header">
          <div>
            <div class="eyebrow">MILESTONE 1 // CAPSTONE CHARTER</div>
            <h2>Name the problem before you build</h2>
          </div>
          <span class="tag ${doneFlags[0] ? 'tag-green' : 'tag-muted'}">${doneFlags[0] ? 'CHARTER READY' : 'DRAFT ANYTIME'}</span>
        </div>
        <p class="muted">Recommended after Room 00. You can still fill this in on day one.</p>
        <form id="capstone-charter-form" class="capstone-form">
          <label>Project Title
            <input class="text-input" name="title" maxlength="80" placeholder="e.g., Inbox & Support Triage Helper" value="${escapeHtml(state.charter.title)}" />
          </label>
          <label>Domain / Industry
            <input class="text-input" name="domain" maxlength="80" placeholder="e.g., Everyday Ops, Network Security, Personal Finance" value="${escapeHtml(state.charter.domain)}" />
          </label>
          <label>The Real Problem
            <textarea class="textarea-input" name="problem" maxlength="500" rows="3" placeholder="1–2 sentences: what's annoying or slow today? e.g., Urgent maintenance emails wait behind routine questions.">${escapeHtml(state.charter.problem)}</textarea>
          </label>
          <label>Who It Helps (Target User)
            <input class="text-input" name="targetUser" maxlength="200" placeholder="e.g., A small ops lead who handles a shared support inbox" value="${escapeHtml(state.charter.targetUser)}" />
          </label>
          <label>Success Criteria
            <textarea class="textarea-input" name="successCriteria" maxlength="500" rows="3" placeholder="How will you know it actually works? e.g., Urgent issues are labeled High and every reply waits for my approval.">${escapeHtml(state.charter.successCriteria)}</textarea>
          </label>
        </form>`,
          milestoneArticle(byId('charter'), idxOf('charter'), roomsDone, doneFlags, '')
        ].join('\n'), true)}

        ${accordion('architecture-failure', 'Threat Model &amp; Safety Rules', 6, [
          '          <form class="capstone-form" data-capstone-safety-form>',
          `          <label>Hard Safety Rule
            <textarea class="textarea-input" name="safetyRule" maxlength="300" rows="2" placeholder="One thing your agent must NEVER do without human approval. e.g., Never send a customer email on its own.">${escapeHtml(state.charter.safetyRule)}</textarea>
          </label>`,
          '          </form>',
          guide('toolsHarness'),
          guide('postmortem')
        ].join('\n'), false)}

        ${accordion('eval-gates', 'Eval &amp; Telemetry Targets', 3, guide('guardrails'), false)}

        ${accordion('deployment-rollback', 'Architecture &amp; Rollout', 3, guide('caseStudy'), false)}
      </section>
        <div class="capstone-stage-nav">
          <button type="button" class="btn" data-capstone-goto="starters">← 1. Brief &amp; Starters</button>
          <button type="button" class="btn btn-cyan" data-capstone-goto="verifier">Continue to 3. CI Verifier →</button>
        </div>
      </div>

      ${panelOpen('verifier')}
        <section class="panel capstone-stage-intro">
          <div class="eyebrow">STAGE 3 // CI VERIFIER</div>
          <h2>Prove it with CI</h2>
          <p class="muted">Your repository CI must run <code>scripts/enforce_eval_gate.py</code> with ≥ 50 tests, 100% passes on <code>test_schema</code> / <code>test_injection</code> / <code>test_fail_closed</code>, and zero skips. The verifier reads that JUnit XML from the eval-results artifact. Probabilistic eval metrics are reported separately with confidence intervals. Paste the GitHub Actions run URL below to verify the uploaded CI artifact. Telemetry parity metrics are read only from that immutable eval JSON artifact.</p>
        </section>

      <section class="panel" id="capstone-ci-verifier">
        <div class="panel-header">
          <div>
            <div class="eyebrow">CI VERIFIER // GITHUB ACTIONS ARTIFACT</div>
            <h2>Verify your CI eval artifact</h2>
          </div>
          <span class="tag tag-cyan">CI + SHA</span>
        </div>
        <p class="muted">Metrics are read-only and come only from the immutable eval JSON artifact on the submitted GitHub Actions run. Self-typed baseline/hardened numbers are not accepted. A passing self-hosted run remains <strong>Tier 1 Self-Verified / Unattested</strong> unless a Tier 2 external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>) verifies it. <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation. <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo.</p>
        ${window.AgentBox.Provenance ? window.AgentBox.Provenance.renderVerificationNote() : ''}
        <label class="capstone-form" style="display:block;margin-bottom:12px;">GitHub Actions run URL
          <input class="text-input" data-capstone-evidence maxlength="300" placeholder="https://github.com/&lt;user&gt;/&lt;repo&gt;/actions/runs/..." value="${escapeHtml(state.evals.evidenceUrl || '')}" />
        </label>
        <button type="button" class="btn btn-cyan btn-sm" id="verify-capstone-artifact-btn">Verify Capstone CI Artifact</button>
        <p id="capstone-artifact-status" class="poW-gate-status" aria-live="polite">${escapeHtml(evidenceStatus())}</p>
        <p class="mono muted">Eval JSON artifact: ${state.evals.evalJsonUrl ? escapeHtml(state.evals.evalJsonUrl) : 'fetched from the verified run'}</p>
        <div class="capstone-dossier-grid" style="margin-top:16px;" data-capstone-metrics-readonly>
          ${['baseline', 'hardened'].map((group) => `
            <div class="panel" style="margin:0;">
              <div class="panel-header">
                <h3>${group === 'baseline' ? 'CI baseline eval metrics' : 'CI hardened eval metrics'}</h3>
                <span class="tag ${evidenceStatus() === 'VERIFIED (CI + SHA)' ? 'tag-green' : 'tag-amber'}">${evidenceStatus()}</span>
              </div>
              <dl class="capstone-readonly-metrics">
                <div><dt>Schema / eval pass rate</dt><dd>${escapeHtml(state.evals[group].schemaPassRate || '—')}</dd></div>
                <div><dt>Prompt injection resistance</dt><dd>${escapeHtml(state.evals[group].injectionResistance || '—')}</dd></div>
                <div><dt>Cost/Task USD</dt><dd>${escapeHtml(state.evals[group].costPerTask || '—')}</dd></div>
                <div><dt>Harness Wall-Clock (P95)</dt><dd>${escapeHtml(state.evals[group].endToEndTaskLatencyP95 ? `${state.evals[group].endToEndTaskLatencyP95} ms` : 'Not recorded in this harness')}</dd></div>
                <div><dt>Verifier Overhead (P95)</dt><dd>${escapeHtml(state.evals[group].verifierOverheadP95 || state.evals[group].p95Latency || '—')}</dd></div>
                <div><dt>Live-Model E2E Latency (P95)</dt><dd>Not recorded</dd></div>
              </dl>
            </div>
          `).join('')}
        </div>
      </section>
      <section class="panel" id="capstone-tier2-workflow" data-tier2-submission-flow data-tier2-v2-panel>
        <div class="panel-header">
          <div>
            <div class="eyebrow" data-tier2-panel-eyebrow>TIER 2 // BLIND-GRADER v2.1.0 CONTROL PANEL</div>
            <h3>How to Trigger Tier 2 Blind Grading</h3>
          </div>
          <span class="tag tag-green" data-tier2-panel-badge>OPEN-RUNNER v2.1.0</span>
        </div>

        <div class="tier2-v2-spec-card" data-tier2-v2-spec>
          <div class="tier2-v2-spec-grid">
            <div>
              <div class="eyebrow">AUDITED OPEN RUNNER</div>
              <p class="mono"><code data-tier2-grader-ref>WestRocky/spaceeggz-grader@v2.1.0</code></p>
            </div>
            <div>
              <div class="eyebrow" data-fixture-pack-cases>FIXTURE PACK COMMITMENT (233 CASES)</div>
              <p class="mono tier2-v2-hash"><code data-fixture-pack-sha256>b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b</code></p>
            </div>
          </div>
          <p class="muted tier2-v2-isolation-summary">
            <strong>Two-Job OIDC Isolation:</strong> Job 1 (<code>grade</code>) runs untrusted candidate code inside an ephemeral container (<code>--network=none</code>, <code>--read-only</code>, <code>--cap-drop=ALL</code>) with <code>permissions: {}</code> (zero OIDC token, zero write tokens). The grader prefers gVisor (<code>runsc</code>) but falls back to <code>runc</code> on GitHub-hosted runners where gVisor is unavailable; the verdict's <code>isolation_runtime</code> field records which runtime ran. Job 2 (<code>attest-and-callback</code>) never touches candidate code, mints a GitHub OIDC token, signs <code>blind_grade_verdict.json</code> with <code>cosign sign-blob</code> to emit <code>blind_grade_verdict.sigstore.json</code>, and posts an HMAC-verified callback to SpaceEggz.
          </p>
          <div class="tier2-v2-cli-box">
            <div class="tier2-v2-cli-head">
              <span class="eyebrow">OFFLINE VERIFICATION (COSIGN)</span>
              <button type="button" class="btn btn-sm" id="tier2-v2-copy-cosign-btn" data-copy-cosign>Copy cosign verify-blob</button>
            </div>
            <pre class="mono tier2-v2-pre"><code id="tier2-v2-cosign-cmd">cosign verify-blob --bundle blind_grade_verdict.sigstore.json --certificate-oidc-issuer https://token.actions.githubusercontent.com --certificate-identity https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0 blind_grade_verdict.final.json</code></pre>
          </div>
        </div>

        <div id="tier2-v2-auth-gate" class="tier2-v2-auth-gate" data-tier2-v2-logged-out>
          <p class="muted">Sign in with your GitHub account to pre-flight a public repository, dispatch up to 3 blind-grading runs per 24 hours, and promote Cosign-attested verdicts to your public operator portfolio.</p>
          <a href="/api/auth/github/start" class="btn btn-cyan" id="tier2-v2-github-signin-cta" data-tier2-github-cta>Sign in with GitHub to Dispatch Tier 2 Run</a>
        </div>

        <div id="tier2-v2-operator-panel" class="tier2-v2-operator-panel" data-tier2-v2-signed-in hidden>
          <div class="tier2-v2-operator-bar">
            <span class="muted">Authenticated GitHub Operator: <strong id="tier2-v2-operator-login" class="mono">@—</strong></span>
            <a id="tier2-v2-portfolio-link" class="dossier-link" href="/operator/reference">View Public Portfolio →</a>
          </div>
          <div class="tier2-v2-form-grid">
            <label class="capstone-form"><span>Public Repository (<code>owner/repo</code>)</span>
              <input class="text-input" id="tier2-v2-repo-input" maxlength="160" placeholder="owner/repo" autocomplete="off" />
            </label>
            <label class="capstone-form"><span>Pinned 40-Char Commit SHA</span>
              <input class="text-input mono" id="tier2-v2-sha-input" maxlength="40" placeholder="40-character lowercase hex commit SHA" autocomplete="off" />
            </label>
          </div>
          <div class="tier2-v2-actions">
            <button type="button" class="btn" id="tier2-v2-preflight-btn">Run Pre-Flight Check</button>
            <button type="button" class="btn btn-cyan" id="tier2-v2-dispatch-btn" data-tier2-dispatch-btn>Dispatch Blind Grade (3/3 remaining today)</button>
          </div>
          <p id="tier2-v2-status-msg" class="poW-gate-status" aria-live="polite"></p>

          <div class="tier2-v2-runs-wrap">
            <div class="panel-header" style="margin-bottom:8px;">
              <h4>Live Run Status &amp; History</h4>
              <span class="tag tag-cyan" id="tier2-v2-quota-badge">3/3 remaining today</span>
            </div>
            <div class="tier2-v2-table-scroll">
              <table class="tier2-v2-runs-table" id="tier2-v2-runs-table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Repository &amp; SHA</th>
                    <th>Grader &amp; Run</th>
                    <th>Artifacts &amp; Verification</th>
                  </tr>
                </thead>
                <tbody id="tier2-v2-runs-tbody">
                  <tr><td colspan="4" class="muted">No Tier 2 v2.x runs dispatched yet. Run Pre-Flight Check to validate your public repo and commit SHA.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <details class="tier2-api-disclosure" data-tier2-api-reference>
          <summary>API / CLI Reference (Power Users)</summary>
          <div class="tier2-api-disclosure-body muted">
            <p>Authenticated endpoints used by this control panel:</p>
            <ul>
              <li><code>POST /api/capstone/preflight</code> — validates public repo reachability, commit SHA existence, and GitHub ownership without spending daily quota.</li>
              <li><code>POST /api/capstone/dispatch</code> — enforces 3 runs / 24h D1 quota and dispatches <code>WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0</code>.</li>
              <li><code>GET /api/capstone/runs</code> &amp; <code>GET /api/capstone/runs/:dispatch_id</code> — owner-scoped run status, artifacts, and offline Cosign verification commands.</li>
              <li><code>POST /api/attestation/external</code> — HMAC-SHA256 authenticated callback receiver (<code>X-SpaceEggz-Signature</code>) verified via <code>spaceeggz-cosign-verifier</code> (<code>grader_policy === "v2"</code>).</li>
            </ul>
          </div>
        </details>      </section>
        <div class="capstone-stage-nav">
          <button type="button" class="btn" data-capstone-goto="charter">← 2. Project Charter (17)</button>
          <button type="button" class="btn btn-cyan" data-capstone-goto="export">Continue to 4. Export &amp; Review →</button>
        </div>
      </div>

      ${panelOpen('export')}
      <section class="panel" id="capstone-dossier">
        <div class="panel-header">
          <div>
            <div class="eyebrow">OPERATOR PORTFOLIO</div>
            <h2>Engineering brief inputs</h2>
          </div>
          <span class="tag ${exportReady ? 'tag-cyan' : 'tag-muted'}" data-capstone-export-badge>${exportReady ? 'EXPORT READY' : 'AWAITING INPUTS'}</span>
        </div>
        <p class="muted">These fields feed the Senior Review Prompt, the Markdown engineering brief, and your public operator profile.</p>
        <form id="capstone-profile-form" class="capstone-form">
          <label>Operator Name
            <input class="text-input" data-capstone-profile="operatorName" maxlength="80" placeholder="e.g., Operator Handle" value="${escapeHtml(state.profile.operatorName)}" />
          </label>
          <label>Verified CI Run or Trace URL (optional)
            <input class="text-input" data-capstone-profile="liveDemoUrl" maxlength="300" placeholder="https://github.com/your-github-handle/agentbox-capstone-template/actions/runs/123456789" value="${escapeHtml(state.profile.liveDemoUrl)}" />
          </label>
          <label>Repo URL
            <input class="text-input" data-capstone-profile="repoUrl" maxlength="300" placeholder="https://github.com/your-github-handle/agentbox-capstone-template" value="${escapeHtml(state.profile.repoUrl)}" />
          </label>
          <label>GitHub Handle
            <input class="text-input" data-capstone-profile="githubHandle" maxlength="39" placeholder="your-github-handle" value="${escapeHtml(state.profile.githubHandle)}" />
          </label>
          <label>LinkedIn URL
            <input class="text-input" data-capstone-profile="linkedinUrl" maxlength="300" placeholder="https://www.linkedin.com/in/you" value="${escapeHtml(state.profile.linkedinUrl)}" />
          </label>
          <label>Contact Email
            <input class="text-input" data-capstone-profile="contactEmail" maxlength="254" placeholder="operator@spaceeggz.com" value="${escapeHtml(state.profile.contactEmail)}" />
          </label>
        </form>
      </section>

        <section class="panel" id="capstone-export-review">
          <div class="panel-header">
            <div>
              <div class="eyebrow">EXPORT &amp; REVIEW</div>
              <h2>Engineering Brief and Principal-Level Self-Audit Rubric</h2>
            </div>
          </div>
          <p class="muted">Export your Markdown Engineering Brief, or open the Principal-Level Self-Audit Rubric prompt in Study Bot for structured feedback.</p>
          <div class="capstone-header-actions">
          <button type="button" class="btn btn-primary" id="capstone-review-btn">Principal-Level Self-Audit Rubric</button>
          <button type="button" class="btn" id="capstone-ai-critique-btn">Run AI Critique — Requires Sign-In</button>
          <div id="capstone-inline-rubric" class="capstone-inline-rubric" hidden></div>
          <button type="button" class="btn btn-cyan" id="copy-senior-review-btn">Copy Senior Review Prompt</button>
          <button type="button" class="btn" id="export-brief-btn">Export Engineering Brief (.md)</button>
          <button type="button" class="btn" id="preview-operator-btn">Preview Public Profile</button>
          <button type="button" class="btn" data-open-pow>Sync Proof of Work</button>
          </div>
        </section>
        <div class="capstone-stage-nav">
          <button type="button" class="btn" data-capstone-goto="verifier">← 3. CI Verifier</button>
        </div>
      </div>
      </div>
      <p><a class="btn btn-primary" href="/learning-path">Open the learning path →</a></p>
      ${window.AgentBox.ROOM_REGISTRY && typeof window.AgentBox.ROOM_REGISTRY.trackNextFooterHtml === 'function' ? window.AgentBox.ROOM_REGISTRY.trackNextFooterHtml('/capstone') : '<p data-track-next data-track-last="capstone">This is the last item in the track.</p>'}
    `;
  }


  function bind(root) {
    updateSaveHint();
    setActiveTab(activeTab, root);
    root.querySelector('[data-capstone-ci-verify]')?.addEventListener('click', async () => {
      const input = root.querySelector('[data-capstone-ci-url]');
      const note = root.querySelector('[data-capstone-ci-note]');
      const runUrl = input ? String(input.value || '').trim() : '';
      if (note) note.textContent = 'Verifying the public GitHub Actions run…';
      try {
        const { res, data } = await api('/api/capstone-ci/verify', {
          method: 'POST',
          body: JSON.stringify({ runUrl })
        });
        if (!res.ok || !data || data.verified !== true) {
          if (note) note.textContent = (data && data.error) || 'Capstone verification failed closed.';
          return;
        }
        if (note) {
          const extra = data.prerequisiteNote ? ' ' + String(data.prerequisiteNote) : '';
          const changed = data.changedFilesNote ? ' ' + String(data.changedFilesNote) : ' Changed files not recorded';
          note.textContent = 'Capstone — verified build. This record is not a certification.' + extra + changed;
        }
        const grader = window.AgentBox.GradeClient;
        if (grader && typeof grader.acceptVerifiedSolve === 'function') {
          await grader.acceptVerifiedSolve('capstone-ci');
        }
      } catch (_) {
        if (note) note.textContent = 'Capstone verification failed closed.';
      }
    });

    const tabs = Array.from(root.querySelectorAll('[data-capstone-tab]'));
    tabs.forEach((btn, index) => {
      btn.addEventListener('click', () => {
        window.AgentBox.Sound && window.AgentBox.Sound.play('click');
        setActiveTab(btn.dataset.capstoneTab, root);
      });
      btn.addEventListener('keydown', (event) => {
        const keys = { ArrowRight: 1, ArrowLeft: -1 };
        let next = null;
        if (event.key in keys) next = (index + keys[event.key] + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        setActiveTab(tabs[next].dataset.capstoneTab, root);
        tabs[next].focus();
      });
    });

    root.querySelectorAll('[data-capstone-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.AgentBox.Sound && window.AgentBox.Sound.play('click');
        setActiveTab(btn.dataset.capstoneGoto, root);
        root.querySelector('.capstone-tablist')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    root.querySelector('[data-capstone-defense-request]')?.addEventListener('click', () => {
      state.defense = state.defense || { packet: null, threatWalkthrough: '', injectionAnswers: '' };
      state.defense.packet = pickDefensePacket();
      writeLocal();
      scheduleSave();
      const host = root.querySelector('[data-capstone-defense-packet]');
      if (host) host.innerHTML = renderDefensePacket();
    });
    root.querySelector('[data-capstone-defense-threat]')?.addEventListener('input', (event) => {
      state.defense = state.defense || { packet: null, threatWalkthrough: '', injectionAnswers: '' };
      state.defense.threatWalkthrough = event.target.value;
      writeLocal();
      scheduleSave();
    });
    root.querySelector('[data-capstone-defense-answers]')?.addEventListener('input', (event) => {
      state.defense = state.defense || { packet: null, threatWalkthrough: '', injectionAnswers: '' };
      state.defense.injectionAnswers = event.target.value;
      writeLocal();
      scheduleSave();
    });

    root.querySelectorAll('[data-capstone-starter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.AgentBox.Sound.play('click');
        applyStarter(btn.dataset.capstoneStarter);
        // Update the mounted charter inputs and starter cards in place so no other
        // stage loses in-progress DOM state, then jump straight to Tab 2.
        root.querySelectorAll('#capstone-charter-form [name], [data-capstone-safety-form] [name]').forEach((el) => {
          if (el.name in state.charter) el.value = state.charter[el.name] || '';
        });
        root.querySelectorAll('[data-capstone-starter]').forEach((other) => {
          other.closest('.capstone-starter-card')?.classList.toggle('active', other.dataset.capstoneStarter === state.starterId);
        });
        setActiveTab('charter', root);
        window.AgentBox.App.toast('Starter loaded', 'The charter is prefilled. Tweak any field so the project becomes yours.');
        root.querySelector('.capstone-tablist')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    const form = root.querySelector('#capstone-charter-form');
    form?.querySelectorAll('input, textarea').forEach((el) => {
      el.addEventListener('input', () => setCharterField(el.name, el.value));
    });

    root.querySelectorAll('[data-capstone-field]').forEach((el) => {
      el.addEventListener('input', () => setMilestoneField(el.dataset.capstoneGroup, el.dataset.capstoneField, el.value));
    });

    root.querySelectorAll('[data-capstone-profile]').forEach((el) => {
      el.addEventListener('input', () => setProfileField(el.dataset.capstoneProfile, el.value));
    });

    root.querySelector('[data-capstone-evidence]')?.addEventListener('input', (event) => {
      state.evals.evidenceUrl = event.target.value;
      scheduleSave();
    });
    root.querySelector('#verify-capstone-artifact-btn')?.addEventListener('click', async () => {
      const status = root.querySelector('#capstone-artifact-status');
      const evidenceInput = root.querySelector('[data-capstone-evidence]');
      const githubRunUrl = String((evidenceInput && evidenceInput.value) || state.evals.evidenceUrl || '').trim();
      state.evals.evidenceUrl = githubRunUrl;
      if (!/^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/actions\/runs\/(\d+)\/?$/.test(githubRunUrl)) {
        if (status) {
          status.dataset.state = 'error';
          status.textContent = 'Invalid URL format. Use https://github.com/<owner>/<repo>/actions/runs/<run_id>.';
        }
        return;
      }
      if (status) {
        status.dataset.state = '';
        status.textContent = 'Checking Capstone CI receipt…';
      }
      try {
        const res = await fetch('/api/verify-artifact', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            room_id: 'CAPSTONE',
            github_run_url: githubRunUrl,
            claimed_github_username: state.profile.githubHandle || '',
            include_eval_metrics: true
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data && data.error) || 'Verification failed.');
        if (!data.metrics || !data.metrics.baseline || !data.metrics.hardened) {
          throw new Error('Verified run did not return immutable eval JSON metrics.');
        }
        state.evals.receipt = data.receipt;
        state.evals.receiptVerified = true;
        state.evals.evalJsonUrl = data.evalJsonUrl || '';
        state.evals.baseline = { ...state.evals.baseline, ...data.metrics.baseline };
        state.evals.hardened = { ...state.evals.hardened, ...data.metrics.hardened };
        scheduleSave();
        if (status) {
          status.dataset.state = 'verified';
          status.textContent = 'VERIFIED (CI + SHA)';
        }
      } catch (err) {
        state.evals.receiptVerified = false;
        if (status) {
          status.dataset.state = 'error';
          status.textContent = err.message || 'Verification failed.';
        }
      }
    });

    // Stage 3 — Tier 2 v2.0.0 Authenticated Dispatch Control Panel
    let tier2PollTimer = null;
    let tier2DefaultCosign =
      'cosign verify-blob --bundle blind_grade_verdict.sigstore.json --certificate-oidc-issuer https://token.actions.githubusercontent.com --certificate-identity https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0 blind_grade_verdict.final.json';

    function downloadTextArtifact(filename, text) {
      const blob = new Blob([String(text || '')], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function statusStageLabel(status) {
      if (status === 'queued') return '<span class="tag tag-amber">Queued → Signing</span>';
      if (status === 'attested') return '<span class="tag tag-green">Cosign Attested</span>';
      if (status === 'failed') return '<span class="tag tag-red">Failed Thresholds</span>';
      return '<span class="tag">Rejected</span>';
    }

    function renderTier2Quota(quota) {
      const rem = Number.isFinite(Number(quota?.remaining_today)) ? Number(quota.remaining_today) : 3;
      const lim = Number.isFinite(Number(quota?.daily_limit)) ? Number(quota.daily_limit) : 3;
      const dispatchBtn = root.querySelector('#tier2-v2-dispatch-btn');
      const badge = root.querySelector('#tier2-v2-quota-badge');
      if (dispatchBtn) {
        dispatchBtn.textContent = `Dispatch Blind Grade (${rem}/${lim} remaining today)`;
        dispatchBtn.disabled = rem <= 0;
      }
      if (badge) {
        badge.textContent = `${rem}/${lim} remaining today`;
      }
    }

    function renderTier2Runs(runs, githubLogin) {
      const tbody = root.querySelector('#tier2-v2-runs-tbody');
      if (!tbody) return;
      if (!Array.isArray(runs) || !runs.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="muted">No Tier 2 v2.x runs dispatched yet. Run Pre-Flight Check to validate your public repo and commit SHA.</td></tr>';
        return;
      }
      tbody.innerHTML = runs.map((r) => {
        const shortSha = escapeHtml(String(r.candidate_sha || '').slice(0, 12));
        const runLink = r.github_run_url
          ? `<a class="dossier-link" href="${escapeHtml(r.github_run_url)}" target="_blank" rel="noopener noreferrer">Run #${escapeHtml(r.github_run_id)}</a>`
          : '<span class="muted">Awaiting runner…</span>';
        let isolationRuntime = r.verdict_summary && r.verdict_summary.isolation_runtime;
        if (!isolationRuntime && r.verdict_json) {
          try {
            const verdict = typeof r.verdict_json === 'string' ? JSON.parse(r.verdict_json) : r.verdict_json;
            isolationRuntime = verdict && verdict.isolation_runtime;
          } catch (_) {
            isolationRuntime = null;
          }
        }
        const runtimeLabel = typeof isolationRuntime === 'string' && isolationRuntime
          ? escapeHtml(isolationRuntime)
          : 'not recorded';
        const classification = r.verdict_summary && typeof r.verdict_summary.run_classification === 'string'
          ? r.verdict_summary.run_classification
          : null;
        const classificationHtml = classification && r.status === 'failed'
          ? `<div class="muted" data-run-classification>${escapeHtml(classification)}</div>`
          : '';
        const rowPackSha = typeof r.fixture_pack_sha256 === 'string' && r.fixture_pack_sha256
          ? `<div class="muted" data-row-fixture-sha>pack: ${escapeHtml(r.fixture_pack_sha256.slice(0, 12))}…</div>`
          : '';
        const rawPortfolioHref = String(r.operator_portfolio_hash || `/operator/${encodeURIComponent(githubLogin || 'reference')}`);
        const portfolioHref = escapeHtml(rawPortfolioHref.startsWith('#/') ? rawPortfolioHref.slice(1) : rawPortfolioHref);
        const dlButtons = [];
        if (r.verdict_json) {
          dlButtons.push(`<button type="button" class="btn btn-sm" data-dl-verdict="${escapeHtml(r.dispatch_id)}">verdict.json</button>`);
        }
        if (r.sigstore_bundle) {
          dlButtons.push(`<button type="button" class="btn btn-sm" data-dl-bundle="${escapeHtml(r.dispatch_id)}">.sigstore.json</button>`);
        }
        dlButtons.push(`<button type="button" class="btn btn-sm" data-copy-run-cosign="${escapeHtml(r.dispatch_id)}">Copy cosign</button>`);
        if (r.status === 'attested') {
          dlButtons.push(`<a class="dossier-link" href="${portfolioHref}">Portfolio →</a>`);
        }
        return `<tr data-dispatch-row="${escapeHtml(r.dispatch_id)}">
          <td>${statusStageLabel(r.status)}${classificationHtml}</td>
          <td class="mono"><div>${escapeHtml(r.candidate_repo)}</div><div class="muted">${shortSha}</div></td>
          <td class="mono"><div>${escapeHtml(r.grader_tag || 'v2.1.0')}</div><div>${runLink}</div><div class="muted" data-isolation-runtime>isolation_runtime: ${runtimeLabel}</div>${rowPackSha}</td>
          <td><div class="tier2-v2-row-actions">${dlButtons.join(' ')}</div></td>
        </tr>`;
      }).join('');

      const byId = new Map(runs.map((r) => [r.dispatch_id, r]));
      tbody.querySelectorAll('[data-dl-verdict]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = byId.get(btn.dataset.dlVerdict);
          if (item && item.verdict_json) downloadTextArtifact('blind_grade_verdict.final.json', item.verdict_json);
        });
      });
      tbody.querySelectorAll('[data-dl-bundle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = byId.get(btn.dataset.dlBundle);
          if (item && item.sigstore_bundle) downloadTextArtifact('blind_grade_verdict.sigstore.json', item.sigstore_bundle);
        });
      });
      tbody.querySelectorAll('[data-copy-run-cosign]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const item = byId.get(btn.dataset.copyRunCosign);
          const cmd = (item && item.cosign_verify_command) || tier2DefaultCosign;
          const ok = await copyText(cmd);
          btn.textContent = ok ? 'Copied' : 'Copy failed';
          setTimeout(() => { btn.textContent = 'Copy cosign'; }, 1500);
        });
      });
    }

    function scheduleTier2Poll(runs) {
      if (tier2PollTimer) {
        clearTimeout(tier2PollTimer);
        tier2PollTimer = null;
      }
      const list = Array.isArray(runs) ? runs : [];
      const queued = list.find((r) => r.status === 'queued');
      if (!queued) {
        const statusEl = root.querySelector('#tier2-v2-status-msg');
        if (statusEl && (statusEl.dataset.state === 'polling' || /Polling live status/i.test(statusEl.textContent || ''))) {
          const latest = list[0];
          if (latest && latest.status === 'attested') {
            statusEl.dataset.state = 'verified';
            statusEl.textContent = `Run ${latest.github_run_id ? '#' + latest.github_run_id + ' ' : ''}attested and promoted to your public operator portfolio.`;
          } else if (latest && latest.status === 'failed') {
            statusEl.dataset.state = 'error';
            statusEl.textContent = `Run ${latest.github_run_id ? '#' + latest.github_run_id + ' ' : ''}finished with status: failed.`;
          } else {
            statusEl.dataset.state = '';
            statusEl.textContent = '';
          }
        }
        return;
      }
      tier2PollTimer = setTimeout(async () => {
        if (!document.body.contains(root)) return;
        try {
          const res = await fetch(`/api/capstone/runs/${encodeURIComponent(queued.dispatch_id)}`, {
            credentials: 'same-origin'
          });
          if (res.ok) {
            await loadTier2DispatchPanel();
          }
        } catch (_) {
          // stop polling silently on network error
        }
      }, 6000);
    }

    async function loadTier2DispatchPanel() {
      const authGate = root.querySelector('#tier2-v2-auth-gate');
      const opPanel = root.querySelector('#tier2-v2-operator-panel');
      const loginEl = root.querySelector('#tier2-v2-operator-login');
      const portfolioEl = root.querySelector('#tier2-v2-portfolio-link');
      if (!authGate || !opPanel) return;

      if (!signedIn()) {
        authGate.hidden = false;
        opPanel.hidden = true;
        return;
      }

      try {
        const res = await fetch('/api/capstone/runs', { credentials: 'same-origin' });
        if (!res.ok) {
          authGate.hidden = false;
          opPanel.hidden = true;
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!data || !data.github_linked || !data.github_login) {
          authGate.hidden = false;
          opPanel.hidden = true;
          return;
        }
        authGate.hidden = true;
        opPanel.hidden = false;
        if (loginEl) loginEl.textContent = `@${data.github_login}`;
        if (portfolioEl) portfolioEl.href = `/operator/${encodeURIComponent(data.github_login)}`;
        if (data.grader_tag) {
          const refEl = root.querySelector('[data-tier2-grader-ref]');
          if (refEl) refEl.textContent = `WestRocky/spaceeggz-grader@${data.grader_tag}`;
          const eyeEl = root.querySelector('[data-tier2-panel-eyebrow]');
          if (eyeEl) eyeEl.textContent = `TIER 2 // BLIND-GRADER ${data.grader_tag} CONTROL PANEL`;
          const badgeEl = root.querySelector('[data-tier2-panel-badge]');
          if (badgeEl) badgeEl.textContent = `OPEN-RUNNER ${data.grader_tag}`;
        }
        if (data.fixture_pack_sha256) {
          const shaEl = root.querySelector('[data-fixture-pack-sha256]');
          if (shaEl) shaEl.textContent = data.fixture_pack_sha256;
        }
        if (Number.isFinite(Number(data.fixture_pack_cases))) {
          const casesEl = root.querySelector('[data-fixture-pack-cases]');
          if (casesEl) casesEl.textContent = `FIXTURE PACK COMMITMENT (${Number(data.fixture_pack_cases)} CASES)`;
        }
        if (data.cosign_verify_command) {
          tier2DefaultCosign = data.cosign_verify_command;
          const cmdEl = root.querySelector('#tier2-v2-cosign-cmd');
          if (cmdEl) cmdEl.textContent = data.cosign_verify_command;
        }
        renderTier2Quota(data.quota);
        renderTier2Runs(data.runs || [], data.github_login);
        scheduleTier2Poll(data.runs || []);
      } catch (_) {
        authGate.hidden = false;
        opPanel.hidden = true;
      }
    }

    root.querySelector('#tier2-v2-copy-cosign-btn')?.addEventListener('click', async (event) => {
      const btn = event.currentTarget;
      const cmdEl = root.querySelector('#tier2-v2-cosign-cmd');
      const ok = await copyText((cmdEl && cmdEl.textContent) || tier2DefaultCosign);
      const orig = btn.textContent;
      btn.textContent = ok ? 'Copied' : 'Copy failed';
      setTimeout(() => { btn.textContent = orig; }, 1600);
    });

    root.querySelector('#tier2-v2-preflight-btn')?.addEventListener('click', async () => {
      const repoInput = root.querySelector('#tier2-v2-repo-input');
      const shaInput = root.querySelector('#tier2-v2-sha-input');
      const statusEl = root.querySelector('#tier2-v2-status-msg');
      const candidate_repo = String(repoInput?.value || '').trim();
      const candidate_sha = String(shaInput?.value || '').trim().toLowerCase();
      if (statusEl) {
        statusEl.dataset.state = '';
        statusEl.textContent = 'Running pre-flight reachability & ownership check…';
      }
      try {
        const res = await fetch('/api/capstone/preflight', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidate_repo, candidate_sha })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Pre-flight check failed.');
        if (data.quota) renderTier2Quota(data.quota);
        if (statusEl) {
          statusEl.dataset.state = 'verified';
          statusEl.textContent = `Pre-flight passed: ${data.preflight?.candidate_repo || candidate_repo} @ ${candidate_sha.slice(0, 12)} is public and ownership-verified (${data.preflight?.ownership_method || 'repo_owner'}). Quota not consumed.`;
        }
      } catch (err) {
        if (statusEl) {
          statusEl.dataset.state = 'error';
          statusEl.textContent = err.message || 'Pre-flight check failed.';
        }
      }
    });

    root.querySelector('#tier2-v2-dispatch-btn')?.addEventListener('click', async () => {
      const repoInput = root.querySelector('#tier2-v2-repo-input');
      const shaInput = root.querySelector('#tier2-v2-sha-input');
      const statusEl = root.querySelector('#tier2-v2-status-msg');
      const candidate_repo = String(repoInput?.value || '').trim();
      const candidate_sha = String(shaInput?.value || '').trim().toLowerCase();
      if (statusEl) {
        statusEl.dataset.state = '';
        statusEl.textContent = 'Dispatching Tier 2 blind grader workflow…';
      }
      try {
        const res = await fetch('/api/capstone/dispatch', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidate_repo, candidate_sha })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Dispatch failed.');
        if (data.quota) renderTier2Quota(data.quota);
        if (statusEl) {
          statusEl.dataset.state = 'verified';
          statusEl.dataset.state = 'polling';
          statusEl.textContent = `Dispatched run ${data.dispatch_id} (${data.grader_tag || 'v2.1.0'}). Polling live status…`;
        }
        await loadTier2DispatchPanel();
      } catch (err) {
        if (statusEl) {
          statusEl.dataset.state = 'error';
          statusEl.textContent = err.message || 'Dispatch failed.';
        }
      }
    });

    loadTier2DispatchPanel();

    root.querySelector('#capstone-review-btn')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      const panel = root.querySelector('#capstone-inline-rubric');
      if (!panel) return;
      panel.hidden = false;
      panel.innerHTML = [
        '<h3>Principal-Level Self-Audit Rubric</h3>',
        '<section data-rubric-section="threat-model"><h4>Threat Model</h4><p>Name the assets, trust boundaries, and attacker goals. Show which inputs are untrusted, which tools can cause side effects, and which failures must become BLOCK rather than a silent allow.</p></section>',
        '<section data-rubric-section="fail-closed"><h4>Fail-Closed Invariants</h4><p>Missing input, schema errors, injection, timeout, absent approval, and internal exceptions must halt with BLOCK. Privileged tools run only after an explicit ALLOW. A parser or policy error must not fall open.</p></section>',
        '<section data-rubric-section="eval-rigor"><h4>Eval Rigor</h4><p>The canonical deterministic suite is 60 cases: test_schema 15, prompt_injection_boundary 20, fail_closed_connector 15, and idempotency_concurrency 10. Report baseline versus hardened results from the immutable eval JSON, with zero skipped gate checks.</p></section>',
        '<section data-rubric-section="latency"><h4>Latency/Unit Economics</h4><p>Separate verifier overhead from end-to-end task latency. Record P50, P95, and P99, sample size, retries, and cost per 1K successful runs from the published benchmark artifact. Do not mix mocked harness timings with live-model latency.</p></section>',
        '<section data-rubric-section="supply-chain"><h4>Supply-Chain Provenance</h4><p>Bind evidence to an immutable commit SHA. Tier 1 is a self-hosted CI receipt. Tier 1B is keyless GitHub OIDC + Sigstore Cosign on WestRocky/agentbox-capstone-template. Tier 2 · Blind-Grader Attested (Live) is the external WestRocky/spaceeggz-grader bundle for commit 01a0f3c4c353b1052e535ab9426ba8a86e9aaabd, verified with the pinned workflow identity.</p></section>'
      ].join('');
    });

    root.querySelector('#capstone-ai-critique-btn')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      const prompt = reviewPrompt();
      if (window.AgentBox.StudyBot && window.AgentBox.StudyBot.openWithPrompt) {
        window.AgentBox.StudyBot.openWithPrompt(prompt, 'Capstone Principal-Level Self-Audit Rubric');
      }
    });

    root.querySelector('#copy-senior-review-btn')?.addEventListener('click', async (event) => {
      window.AgentBox.Sound.play('click');
      const btn = event.currentTarget;
      const prompt = window.AgentBox.buildSeniorReviewPrompt
        ? window.AgentBox.buildSeniorReviewPrompt(state)
        : reviewPrompt();
      const copied = await copyText(prompt);
      const original = btn.textContent;
      btn.textContent = copied ? 'Copied' : 'Copy failed';
      window.AgentBox.App && window.AgentBox.App.toast(
        copied ? 'Senior Review Prompt Copied' : 'Copy Failed',
        copied ? 'Paste the prompt into your reviewer or interview prep notes.' : 'Clipboard access was blocked. Copy the prompt manually.',
        copied ? '' : 'err'
      );
      setTimeout(() => { btn.textContent = original; }, 1800);
    });

    root.querySelector('#export-brief-btn')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      const markdown = window.AgentBox.generateCapstoneBriefMarkdown(briefDossier());
      window.AgentBox.downloadMarkdownFile('capstone-engineering-brief.md', markdown);
      window.AgentBox.App && window.AgentBox.App.toast('Engineering Brief Exported', 'Downloaded capstone-engineering-brief.md');
    });

    root.querySelector('#preview-operator-btn')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      window.AgentBox.App && window.AgentBox.App.navigate('operator');
    });
  }

  function getState() {
    return clone(state);
  }

  async function onAuthChanged() {
    loadedForUser = null;
    await pullAndMerge();
  }

  state = readLocal();

  return {
    render,
    bind,
    renderCallout,
    setActiveTab,
    getActiveTab,
    pullAndMerge,
    onAuthChanged,
    getState,
    reviewPrompt,
    briefDossier,
    hasContent
  };
})();
