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
        target: { schemaPassRate: '95%', injectionResistance: '100%', costPerTask: '0.05', p50Latency: '1200', p95Latency: '5000' }
      },
      updatedAt: null
    };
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
      evals: state.evals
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

  function milestoneArticle(milestone, idx, roomsDone, doneFlags, fieldsHtml) {
    const recommended = roomsDone < milestone.recommendedRooms;
    const complete = doneFlags[idx];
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
      '            <span class="tag ' + (complete ? 'tag-green' : 'tag-muted') + '">' + (complete ? 'COMPLETE' : 'IN PROGRESS') + '</span>',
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
    const doneCount = doneFlags.filter(Boolean).length;
    const guest = !signedIn();
    activeTab = readSavedTab();
    const ms = DATA().milestones;
    const byId = (id) => ms.find((m) => m.id === id);
    const idxOf = (id) => ms.findIndex((m) => m.id === id);
    const guide = (id) => milestoneArticle(byId(id), idxOf(id), roomsDone, doneFlags, milestoneFields(byId(id)));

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
          <div class="eyebrow">STAGE 1 // BRIEF &amp; STARTERS</div>
          <h2>Read the brief, then pick a starter</h2>
          <p class="muted">Review the overview and prerequisites above, open the official template, then choose one of the five starter examples. A starter prefills the 17-field Project Charter and takes you to <strong>2. Project Charter (17)</strong>. Your entries stay saved as you move between stages.</p>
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
          <p class="muted">Click <strong>Use this template</strong> on GitHub to spin up your own hiring-manager-ready repo (with architecture, threat model, eval scorecard, postmortem, and resume-entry templates), then connect that repo in <strong>GitHub Proof of Work</strong>. CI must run <code>scripts/enforce_eval_gate.py</code> with ≥ 25 tests, ≥ 95% pass rate, zero skips, and <code>test_schema</code> / <code>test_injection</code> / <code>test_fail_closed</code> groups. Stub <code>assert True</code> suites cannot earn a receipt. A passing run on your repository is <strong>Tier 1 — CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested</strong>. <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo (<code>WestRocky/agentbox-capstone-template</code>). <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>).</p>
        </div>
        <a class="btn btn-primary" href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">Open Capstone Template on GitHub</a>
      </section>
      <section class="panel">
        <div class="panel-header">
          <div>
            <div class="eyebrow">ZERO BLANK PAGE</div>
            <h2>Reference Architecture Tracks</h2>
          </div>
          <span class="tag tag-amber">CLICK TO PREFILL</span>
        </div>
        <p class="muted" style="margin-top:0;">Use one as inspiration, then tweak the charter so the project is yours.</p>
        <div class="capstone-starters">
          ${DATA().starters.map((starter) => `
            <article class="capstone-starter-card ${state.starterId === starter.id ? 'active' : ''}">
              <div class="tag tag-cyan">${escapeHtml(starter.domain)}</div>
              <h3>${escapeHtml(starter.title)}</h3>
              <p>${escapeHtml(starter.blurb)}</p>
              <button type="button" class="btn btn-sm btn-primary" data-capstone-starter="${starter.id}">Use as Inspiration / Prefill Example</button>
            </article>
          `).join('')}
        </div>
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
          <p class="muted">Your repository CI must run <code>scripts/enforce_eval_gate.py</code> with ≥ 25 tests, ≥ 95% pass rate, zero skips, and <code>test_schema</code> / <code>test_injection</code> / <code>test_fail_closed</code> groups. Paste the GitHub Actions run URL below to verify the uploaded CI artifact. Telemetry parity metrics are read only from that immutable eval JSON artifact.</p>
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
      <section class="panel" id="capstone-tier2-workflow" data-tier2-submission-flow>
        <div class="panel-header">
          <div>
            <div class="eyebrow">TIER 2 // BLIND-GRADER WORKFLOW</div>
            <h3>How to Trigger Tier 2 Blind Grading</h3>
          </div>
          <span class="tag tag-green">PINNED ORACLE</span>
        </div>
        <ol class="muted" style="margin:8px 0 0;padding-left:20px;line-height:1.6;">
          <li><strong>Public repository prerequisites:</strong> Publish your fork/clone of <code>WestRocky/agentbox-capstone-template</code> with a green deterministic <code>pytest</code> suite (<code>scripts/enforce_eval_gate.py</code>) and a passing Tier 1B keyless GitHub OIDC + Sigstore Cosign attestation bundle.</li>
          <li><strong>Pin an immutable commit SHA or release tag:</strong> Record the exact 40-character commit SHA (or immutable release tag) to be graded. Mutable branch refs are rejected fail-closed.</li>
          <li><strong>Dispatch <code>WestRocky/spaceeggz-grader</code>:</strong> Sign in with your linked GitHub account and submit a Tier 2 dispatch request via <code>POST /api/attestation/external</code> (<code>action: "dispatch"</code>, <code>room_id</code>, <code>candidate_repo</code>, <code>candidate_commit_sha</code>), which triggers <code>WestRocky/spaceeggz-grader/.github/workflows/blind-grade.yml@refs/heads/main</code> against the private pinned oracle digest (<code>@sha256:bbbd77db…</code>, <code>v1.0.0</code>).</li>
          <li><strong>Verify signed verdict artifacts offline:</strong> The workflow emits <code>blind_grade_verdict.json</code> and <code>blind_grade_verdict.sigstore.json</code>. Any external reviewer can verify the verdict offline with <code>cosign verify-blob</code> pinned to <code>--certificate-identity https://github.com/WestRocky/spaceeggz-grader/.github/workflows/blind-grade.yml@refs/heads/main</code> and <code>--certificate-oidc-issuer https://token.actions.githubusercontent.com</code>.</li>
        </ol>
      </section>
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
          <span class="tag tag-cyan">EXPORT READY</span>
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
    `;
  }


  function bind(root) {
    updateSaveHint();
    setActiveTab(activeTab, root);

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
