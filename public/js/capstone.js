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
          <div class="eyebrow">PERSONAL CAPSTONE // HIRE-WORTHY PORTFOLIO</div>
          <h2>Turn finished rooms into your own project</h2>
          <p class="muted">The Capstone turns the labs you complete into a unique, recruiter-ready project. Start with a real everyday problem, then design, test, and publish it beside your Proof of Work rooms.</p>
        </div>
        <button type="button" class="btn btn-cyan" data-nav="capstone">Open Capstone Track</button>
      </section>
    `;
  }

  function render() {
    const roomsDone = completedRooms();
    const doneFlags = milestoneProgress();
    const doneCount = doneFlags.filter(Boolean).length;
    const guest = !signedIn();

    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">PERSONAL CAPSTONE PROJECT TRACK // DAY 1 TO DEMO</div>
          <h1>Build a hire-worthy project as you learn</h1>
          <p class="muted capstone-intro">${escapeHtml(DATA().intro)}</p>
          <div class="engineering-prereqs" data-engineering-prereqs style="margin-top:12px;">
            <div class="eyebrow">ENGINEERING PREREQUISITES</div>
            <p class="prereq-inline" data-prereq-inline>
              <span>Python 3.12+</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>Git &amp; GitHub Actions</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>JSON Schema / Pydantic</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>CLI debugging</span><span class="prereq-sep" aria-hidden="true">&nbsp;•&nbsp;</span><span>basic REST/LLM API error handling</span>
            </p>
          </div>
        </div>
        <div class="capstone-header-actions">
          <button type="button" class="btn btn-primary" id="capstone-review-btn">Senior Engineer Review</button>
          <button type="button" class="btn btn-cyan" id="copy-senior-review-btn">Copy Senior Review Prompt</button>
          <button type="button" class="btn" id="export-brief-btn">Export Engineering Brief (.md)</button>
          <button type="button" class="btn" id="preview-operator-btn">Preview Public Profile</button>
          <button type="button" class="btn" data-open-pow>Sync Proof of Work</button>
        </div>
      </section>

      <section class="panel capstone-save-banner">
        <div>
          <strong>${guest ? 'Guest draft' : 'Cloud Capstone'}</strong>
          <p id="capstone-save-hint" class="muted"></p>
        </div>
        ${guest ? '<button type="button" class="btn btn-primary btn-sm" data-open-signin>Sign in to cloud-save &amp; sync</button>' : `<span class="tag tag-cyan">${doneCount}/5 MILESTONES</span>`}
      </section>

      <section class="panel capstone-callout capstone-template-callout">
        <div>
          <div class="eyebrow">OFFICIAL CAPSTONE TEMPLATE // GITHUB</div>
          <h2>Start from a hiring-manager-ready repo</h2>
          <p class="muted">Click <strong>Use this template</strong> on GitHub to spin up your own hiring-manager-ready repo (with architecture, threat model, eval scorecard, postmortem, and resume-entry templates), then connect that repo in <strong>GitHub Proof of Work</strong>. CI must run <code>scripts/enforce_eval_gate.py</code> with ≥ 25 tests, ≥ 95% pass rate, zero skips, and <code>test_schema</code> / <code>test_injection</code> / <code>test_fail_closed</code> groups. Stub <code>assert True</code> suites cannot earn a receipt. A passing run on your repository is <strong>Tier 1 — CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested</strong>. <strong>Tier 2 — Externally Attested Certification</strong> needs a platform-owned OIDC/Cosign runner and is not live.</p>
        </div>
        <a class="btn btn-primary" href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">Open Capstone Template on GitHub</a>
      </section>

      <section class="panel" id="capstone-dossier">
        <div class="panel-header">
          <div>
            <div class="eyebrow">PUBLIC OPERATOR DOSSIER</div>
            <h2>Engineering brief inputs</h2>
          </div>
          <span class="tag tag-cyan">EXPORT READY</span>
        </div>
        <p class="muted">These fields feed the Senior Review Prompt, the Markdown engineering brief, and your public operator profile.</p>
        <form id="capstone-profile-form" class="capstone-form">
          <label>Operator Name
            <input class="text-input" data-capstone-profile="operatorName" maxlength="80" placeholder="e.g., Lab Operator" value="${escapeHtml(state.profile.operatorName)}" />
          </label>
          <label>Live Demo URL
            <input class="text-input" data-capstone-profile="liveDemoUrl" maxlength="300" placeholder="https://spaceeggz.com/#/capstone" value="${escapeHtml(state.profile.liveDemoUrl)}" />
          </label>
          <label>Repo URL
            <input class="text-input" data-capstone-profile="repoUrl" maxlength="300" placeholder="https://github.com/you/agentbox-labs" value="${escapeHtml(state.profile.repoUrl)}" />
          </label>
          <label>GitHub Handle
            <input class="text-input" data-capstone-profile="githubHandle" maxlength="39" placeholder="octocat" value="${escapeHtml(state.profile.githubHandle)}" />
          </label>
          <label>LinkedIn URL
            <input class="text-input" data-capstone-profile="linkedinUrl" maxlength="300" placeholder="https://www.linkedin.com/in/you" value="${escapeHtml(state.profile.linkedinUrl)}" />
          </label>
          <label>Contact Email
            <input class="text-input" data-capstone-profile="contactEmail" maxlength="254" placeholder="operator@spaceeggz.com" value="${escapeHtml(state.profile.contactEmail)}" />
          </label>
        </form>
        <p class="muted">Baseline vs. Hardened numbers stay <strong>SELF-REPORTED</strong> until you pair them with a passing GitHub Actions run URL and commit SHA. Even then the run is <strong>Tier 1 Self-Verified / Unattested</strong> unless a live Tier 2 OIDC/Cosign runner attests it. Link the JSON and JUnit XML artifacts from that workflow.</p>
        <label class="capstone-form" style="display:block;margin-bottom:12px;">GitHub Actions run URL
          <input class="text-input" data-capstone-evidence maxlength="300" placeholder="https://github.com/&lt;user&gt;/&lt;repo&gt;/actions/runs/..." value="${escapeHtml(state.evals.evidenceUrl || '')}" />
        </label>
        <button type="button" class="btn btn-cyan btn-sm" id="verify-capstone-artifact-btn">Verify Capstone CI Artifact</button>
        <p id="capstone-artifact-status" class="poW-gate-status" aria-live="polite">${escapeHtml(evidenceStatus())}</p>
        <label class="capstone-form" style="display:block;margin-bottom:12px;">Eval JSON artifact URL
          <input class="text-input" data-capstone-eval-json maxlength="300" placeholder="https://github.com/&lt;user&gt;/&lt;repo&gt;/actions/runs/.../artifacts/..." value="${escapeHtml(state.evals.evalJsonUrl || '')}" />
        </label>
        <label class="capstone-form" style="display:block;margin-bottom:12px;">JUnit XML artifact URL
          <input class="text-input" data-capstone-junit-xml maxlength="300" placeholder="https://github.com/&lt;user&gt;/&lt;repo&gt;/.../eval-results.xml" value="${escapeHtml(state.evals.junitXmlUrl || '')}" />
        </label>
        <div class="capstone-dossier-grid" style="margin-top:16px;">
          ${['baseline', 'hardened'].map((group) => `
            <div class="panel" style="margin:0;">
              <div class="panel-header">
                <h3>${group === 'baseline' ? 'Self-Reported baseline eval metrics' : 'Self-Reported hardened eval metrics'}</h3>
                <span class="tag ${evidenceStatus() === 'Verified' ? 'tag-green' : 'tag-amber'}">${evidenceStatus()}</span>
              </div>
              <div class="capstone-form">
                <label>Self-Reported Schema Pass Rate
                  <input class="text-input" data-capstone-eval-group="${group}" data-capstone-eval="schemaPassRate" placeholder="Self-Reported, e.g., 62%" value="${escapeHtml(state.evals[group].schemaPassRate)}" />
                </label>
                <label>Self-Reported Prompt Injection Resistance
                  <input class="text-input" data-capstone-eval-group="${group}" data-capstone-eval="injectionResistance" placeholder="Self-Reported, e.g., 40%" value="${escapeHtml(state.evals[group].injectionResistance)}" />
                </label>
                <label>Self-Reported Cost/Task USD
                  <input class="text-input" data-capstone-eval-group="${group}" data-capstone-eval="costPerTask" placeholder="Self-Reported, e.g., 0.084" value="${escapeHtml(state.evals[group].costPerTask)}" />
                </label>
                <label>Self-Reported P50 Latency ms
                  <input class="text-input" data-capstone-eval-group="${group}" data-capstone-eval="p50Latency" placeholder="Self-Reported, e.g., 1800" value="${escapeHtml(state.evals[group].p50Latency || '')}" />
                </label>
                <label>Self-Reported P95 Latency ms
                  <input class="text-input" data-capstone-eval-group="${group}" data-capstone-eval="p95Latency" placeholder="Self-Reported, e.g., 3200" value="${escapeHtml(state.evals[group].p95Latency)}" />
                </label>
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="panel">
        <div class="panel-header">
          <div>
            <div class="eyebrow">ZERO BLANK PAGE</div>
            <h2>Beginner starter examples</h2>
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

      <section class="panel" id="capstone-charter">
        <div class="panel-header">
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
            <input class="text-input" name="domain" maxlength="80" placeholder="e.g., Everyday Ops, Beginner Security, Personal Finance" value="${escapeHtml(state.charter.domain)}" />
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
          <label>Hard Safety Rule
            <textarea class="textarea-input" name="safetyRule" maxlength="300" rows="2" placeholder="One thing your agent must NEVER do without human approval. e.g., Never send a customer email on its own.">${escapeHtml(state.charter.safetyRule)}</textarea>
          </label>
        </form>
      </section>

      <section class="capstone-milestones">
        ${DATA().milestones.map((milestone, idx) => {
          const recommended = roomsDone < milestone.recommendedRooms;
          const complete = doneFlags[idx];
          return `
            <article class="panel capstone-milestone" id="capstone-milestone-${milestone.number}">
              <div class="panel-header">
                <div>
                  <div class="eyebrow">MILESTONE ${milestone.number} // ${escapeHtml(milestone.phase)}</div>
                  <h2>${escapeHtml(milestone.title)}</h2>
                </div>
                <div class="capstone-badge-row">
                  <span class="tag tag-amber">Recommended after ${escapeHtml(milestone.recommendedAfter)}</span>
                  ${recommended ? '<span class="tag tag-muted">SOFT GUIDE · NOT LOCKED</span>' : '<span class="tag tag-green">READY TO DRAFT</span>'}
                  <span class="tag ${complete ? 'tag-green' : 'tag-muted'}">${complete ? 'COMPLETE' : 'IN PROGRESS'}</span>
                </div>
              </div>
              <p class="muted">${escapeHtml(milestone.summary)}</p>
              <ul class="start-plain-list">
                ${milestone.prompts.map((prompt) => `<li>${escapeHtml(prompt)}</li>`).join('')}
              </ul>
              <div class="capstone-example"><strong>Example snippet:</strong> ${escapeHtml(milestone.example)}</div>
              ${milestone.fields ? `
                <div class="capstone-form">
                  ${milestone.fields.map((field) => `
                    <label>${escapeHtml(field.label)}
                      ${field.key === 'architecture' || field.key === 'lessons' || field.key === 'testCases' || field.key === 'edgeCases' || field.key === 'inputs' || field.key === 'tools' || field.key === 'approval' || field.key === 'whatBroke' || field.key === 'howFixed' || field.key === 'measurement'
                        ? `<textarea class="textarea-input" data-capstone-group="${milestone.id}" data-capstone-field="${field.key}" rows="3" placeholder="${escapeHtml(field.placeholder)}">${escapeHtml(state.milestones[milestone.id][field.key])}</textarea>`
                        : `<input class="text-input" data-capstone-group="${milestone.id}" data-capstone-field="${field.key}" placeholder="${escapeHtml(field.placeholder)}" value="${escapeHtml(state.milestones[milestone.id][field.key])}" />`}
                    </label>
                  `).join('')}
                </div>
              ` : '<p class="muted">Fill the charter fields above. They are Milestone 1.</p>'}
            </article>
          `;
        }).join('')}
      </section>
    `;
  }

  function bind(root) {
    updateSaveHint();

    root.querySelectorAll('[data-capstone-starter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.AgentBox.Sound.play('click');
        applyStarter(btn.dataset.capstoneStarter);
        window.AgentBox.App.render();
        window.AgentBox.App.toast('Starter loaded', 'The charter is prefilled. Tweak any field so the project becomes yours.');
        document.getElementById('capstone-charter')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

    root.querySelectorAll('[data-capstone-eval]').forEach((el) => {
      el.addEventListener('input', () => setEvalField(el.dataset.capstoneEvalGroup, el.dataset.capstoneEval, el.value));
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
            claimed_github_username: state.profile.githubHandle || ''
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data && data.error) || 'Verification failed.');
        state.evals.receipt = data.receipt;
        state.evals.receiptVerified = true;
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
    root.querySelector('[data-capstone-eval-json]')?.addEventListener('input', (event) => {
      state.evals.evalJsonUrl = event.target.value;
      scheduleSave();
    });
    root.querySelector('[data-capstone-junit-xml]')?.addEventListener('input', (event) => {
      state.evals.junitXmlUrl = event.target.value;
      scheduleSave();
    });

    root.querySelector('#capstone-review-btn')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      const prompt = reviewPrompt();
      if (window.AgentBox.StudyBot && window.AgentBox.StudyBot.openWithPrompt) {
        window.AgentBox.StudyBot.openWithPrompt(prompt, 'Capstone Senior Engineer Review');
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
    pullAndMerge,
    onAuthChanged,
    getState,
    reviewPrompt,
    briefDossier,
    hasContent
  };
})();
