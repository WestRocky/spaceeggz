[... earlier output omitted: 1333 lines, 71985 characters dropped from the start ...]
        q: 'What is the Capstone project?',
        a: 'The Capstone is your own portfolio project. You pick one everyday problem, then design, test, and write it up as you finish rooms. When you sync GitHub Proof of Work, the Capstone appears at the top of your portfolio repo.'
      }
    ];

    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">OPERATOR ORIENTATION // ENGINEERING PREREQUISITES REQUIRED</div>
          <h1>Start Here</h1>
          <p class="muted" style="margin:8px 0 0;max-width:720px;">
            Follow these four steps to get oriented. Study Bot is optional help, not a substitute for the engineering prerequisites listed below.
          </p>
          ${renderEngineeringPrereqs()}
        </div>
        <button type="button" class="btn btn-cyan" data-nav="faq">Jump to FAQ</button>
      </section>

      <ol class="start-steps">
        <li class="panel start-step">
          <div class="start-step-num">1</div>
          <div>
            <h2>Sign in</h2>
            <p>Create a free account so your progress can follow you. <strong>Sign in with GitHub</strong> is the easiest path if you want a public Proof of Work portfolio. Email and password also work if you only want to save progress in the cloud.</p>
            <p class="muted">Guests can still try the labs. Guest progress stays in this browser until you sign in.</p>
            <div class="hero-actions">
              ${(() => {
                const user = window.AgentBox.Auth && window.AgentBox.Auth.getUser && window.AgentBox.Auth.getUser();
                if (user) {
                  return `<p class="start-signed-in">Signed in as ${escapeHtml(user.displayName)} ✓</p>`;
                }
                return `<button type="button" class="btn btn-primary" data-open-signin>Sign in</button>`;
              })()}
            </div>
          </div>
        </li>

        <li class="panel start-step">
          <div class="start-step-num">2</div>
          <div>
            <h2>Open your first room</h2>
            <p>Rooms are structured engineering crucibles (3–10h per room). Open <strong>Room 00</strong> first. Inside a room you will see:</p>
            <ul class="start-plain-list">
              <li><strong>Tasks</strong> explain the idea, then ask a multiple-choice question.</li>
              <li><strong>Hints</strong> are optional. Use one if you are stuck. Hints are optional study aids.</li>
              <li><strong>The lab workspace</strong> is a safe practice pane. Change the controls, run the check, and read the result.</li>
              <li><strong>Local verifier checks</strong> confirm your work offline. Run the room's local verifier and submit its deterministic digest, <code>ROOMXX-VERIFIED:&lt;12-hex&gt;</code>. A correct check marks the task complete locally.</li>
            </ul>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary" data-open-room="room-00">Open Room 00</button>
              <button type="button" class="btn" data-nav="rooms">Browse all rooms</button>
            </div>
          </div>
        </li>

        <li class="panel start-step">
          <div class="start-step-num">3</div>
          <div>
            <h2>Save Proof of Work to GitHub</h2>
            <p>When you want a public record of finished rooms:</p>
            <ol class="start-plain-list">
              <li>Sign in with GitHub.</li>
              <li>Create one SpaceEggz portfolio repository on GitHub, for example <code>agentbox-labs</code>.</li>
              <li>Install the SpaceEggz GitHub App on <strong>only that single repo</strong>.</li>
              <li>Open GitHub PoW and click Sync.</li>
            </ol>
            <p>We never touch your other repositories, and we never publish secret checkpoint answers. Synced files mark tasks as verified without leaking the deterministic local verifier digests (<code>ROOMXX-VERIFIED:&lt;12-hex&gt;</code>).</p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary" data-open-pow>Open GitHub Proof of Work</button>
            </div>
          </div>
        </li>

        <li class="panel start-step">
          <div class="start-step-num">4</div>
          <div>
            <h2>Don't have your own AI bot?</h2>
            <p>You do not need one. Signed-in members can use the built-in <strong>Study Bot</strong> button in the corner. You can also use any free browser assistant next to the labs:</p>
            <ul class="start-plain-list">
              <li><a href="https://grok.com" target="_blank" rel="noopener noreferrer">Grok</a> at grok.com</li>
              <li>ChatGPT, Claude, or Gemini in the browser</li>
              <li><a href="https://ollama.com" target="_blank" rel="noopener noreferrer">Ollama</a> if you want a private local setup</li>
            </ul>
            <p class="muted">The labs themselves run in SpaceEggz. An assistant is optional help, not a requirement.</p>
          </div>
        </li>
      </ol>

      <section id="faq" class="faq-section">
        <div class="page-header">
          <div>
            <div class="eyebrow">FAQ // QUICK ANSWERS</div>
            <h2>Frequently asked questions</h2>
          </div>
        </div>
        <div class="faq-list">
          ${faqs.map((item, idx) => `
            <article class="faq-item">
              <button type="button" class="faq-toggle" data-faq-toggle aria-expanded="false" aria-controls="faq-panel-${idx}" id="faq-btn-${idx}">
                <span>${item.q}</span>
                <span class="faq-icon" aria-hidden="true">+</span>
              </button>
              <div class="faq-panel" id="faq-panel-${idx}" role="region" aria-labelledby="faq-btn-${idx}" hidden>
                <p>${item.a}</p>
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `;
  }

  function renderGovernancePage(kind) {
    if (kind === 'privacy') {
      const privateContactLine = PRIVACY_CONTACT_EMAIL
        ? `<li><strong>Private Privacy Requests:</strong> Email <a class="dossier-link" href="mailto:${escapeHtml(PRIVACY_CONTACT_EMAIL)}">${escapeHtml(PRIVACY_CONTACT_EMAIL)}</a> from the address associated with your account to request account or D1 record deletion.</li>`
        : '';
      return `
        <section class="panel governance-page" data-governance-page="privacy">
          <div class="panel-header">
            <div>
              <div class="eyebrow">GOVERNANCE // DATA HANDLING</div>
              <h1>Privacy Policy</h1>
            </div>
            <span class="tag tag-cyan">SPACEEGGZ v1.0.0</span>
          </div>
          <p class="mono muted"><strong>Effective Date:</strong> December 27, 2026 · <strong>Operator / Data Controller:</strong> Space Eggz LLC (a Colorado limited liability company), operating SpaceEggz.</p>
          <p>SpaceEggz loads no third-party advertising trackers or behavioral analytics scripts. Below is a complete accounting of the data handled by the site:</p>
          <ul class="start-plain-list">
            <li><strong>Account &amp; Authentication Data:</strong> If you register with email and password, your email address and password hash are stored in Cloudflare D1. If you sign in with GitHub, your GitHub username and OAuth profile metadata (plus session records and Study Bot rate-limit counters) are stored in Cloudflare D1 solely to operate your account.</li>
            <li><strong>Local Browser State:</strong> Room drill progress, Foundations checks, milestone toggles, and weekly reviews are stored locally in your browser via <code>localStorage</code> and are not transmitted unless you sign in or export them.</li>
            <li><strong>Study Bot Queries:</strong> Custom Study Bot prompts are sent to Cloudflare Workers AI (<code>@cf/meta/llama-3.1-8b-instruct-fast</code>) to generate replies. <strong>Do not paste secrets, API keys, credentials, or sensitive personal data into Study Bot.</strong></li>
            <li><strong>Public Proof of Work (PoW) Artifacts:</strong> Public GitHub repository URLs, commit SHAs, and GitHub Actions workflow run links that you voluntarily submit for verification are stored and displayed as part of your operator portfolio.</li>
          </ul>
          <h2>Data Deletion &amp; Privacy Requests</h2>
          <p>You can manage or remove your data as follows:</p>
          <ul class="start-plain-list">
            <li><strong>Delete Account &amp; Cloud Data:</strong> Sign in, open <strong>Local state</strong> in the footer, and select <strong>Delete Account &amp; Cloud Data</strong>. After you confirm, SpaceEggz permanently deletes your account from Cloudflare D1, including your sessions, synced progress, GitHub connection, Study Bot usage records, capstone data, and attestations, and signs you out. This action cannot be undone. Data already saved in your browser or on GitHub is separate and can be removed as described below.</li>
            <li><strong>Delete Local Browser State Immediately:</strong> Open <strong>Local state</strong> in the footer and select <strong>Reset Progress</strong> to erase all local browser storage on this device.</li>
            <li><strong>Revoke GitHub Access:</strong> Revoke SpaceEggz OAuth access at any time in <a class="dossier-link" href="https://github.com/settings/applications" target="_blank" rel="noopener noreferrer">GitHub Settings → Applications</a>.</li>
            ${privateContactLine}
          </ul>
          <div class="hero-actions">
            <a class="btn btn-sm btn-cyan" href="#/command-hq">← Back to Command HQ</a>
            <a class="btn btn-sm" href="#/terms">Terms of Service</a>
            <a class="btn btn-sm" href="#/contact">Contact &amp; Support</a>
          </div>
        </section>
      `;
    }
    if (kind === 'terms') {
      return `
        <section class="panel governance-page" data-governance-page="terms">
          <div class="panel-header">
            <div>
              <div class="eyebrow">GOVERNANCE // USAGE TERMS</div>
              <h1>Terms of Service</h1>
            </div>
            <span class="tag tag-cyan">MIT LICENSE</span>
          </div>
          <p class="mono muted"><strong>Effective Date:</strong> December 27, 2026 · <strong>Operator:</strong> Space Eggz LLC (Colorado, USA) · <strong>Open-Source License:</strong> MIT License (for repository code).</p>
          <h2>Open-Source License &amp; Scope</h2>
          <p>SpaceEggz labs, reference harnesses, and public documentation are open-source under the MIT License for educational and engineering evaluation purposes.</p>
          <h2>Acceptable Use</h2>
          <ul class="start-plain-list">
            <li>Do not abuse, bypass, or flood Cloudflare Workers AI / Study Bot rate limits or authentication endpoints.</li>
            <li>Do not falsify, forge, or misrepresent Proof of Work receipts, commit SHAs, or external attestations.</li>
            <li>Do not run security or adversarial testing techniques from these labs against systems you do not own or lack explicit written authorization to test.</li>
          </ul>
          <h2>Accounts &amp; Termination</h2>
          <p>Accounts are optional and may be suspended or terminated if used to abuse platform rate limits, submit forged attestations, or violate these terms. You may stop using the service and revoke GitHub OAuth access at any time.</p>
          <h2>Attestation &amp; Control-Mapping Disclaimers</h2>
          <p>Self-hosted GitHub Actions receipts remain <strong>Tier 1 · Self-Verified / Unattested</strong> unless a Tier 2 external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>) verifies them. <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo. <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation. Regulatory tables (including NIST AI RMF, OWASP LLM Top 10, FedRAMP, and CMMC mappings) are <strong>Control Mapping &amp; Architectural Alignment Targets only — not a certification</strong> or formal audit opinion.</p>
          <h2>Disclaimer of Warranties</h2>
          <p>SpaceEggz is provided <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong>, without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, or non-infringement.</p>
          <h2>Limitation of Liability</h2>
          <p>To the maximum extent permitted by law, Space Eggz LLC, its maintainers, and contributors are not liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of data, profits, or revenue arising from your use of the site or labs.</p>
          <h2>Governing Law</h2>
          <p>These terms are governed by the laws of the <strong>${escapeHtml(TERMS_GOVERNING_LAW)}</strong>, without regard to conflict-of-law principles.</p>
          <div class="hero-actions">
            <a class="btn btn-sm btn-cyan" href="#/command-hq">← Back to Command HQ</a>
            <a class="btn btn-sm" href="#/privacy">Privacy Policy</a>
            <a class="btn btn-sm" href="#/contact">Contact &amp; Support</a>
          </div>
        </section>
      `;
    }
    return `
      <section class="panel governance-page" data-governance-page="contact">
        <div class="panel-header">
          <div>
            <div class="eyebrow">GOVERNANCE // SUPPORT &amp; SECURITY</div>
            <h1>Contact &amp; Support</h1>
          </div>
          <span class="tag tag-cyan">OPEN SOURCE</span>
        </div>
        <p class="mono muted"><strong>Platform Operator:</strong> Space Eggz LLC, operating SpaceEggz. The source repositories are hosted under the <code>WestRocky</code> GitHub namespace.</p>
        <h2>Private Security Disclosures</h2>
        <p><strong>Do not report security vulnerabilities in public GitHub Issues.</strong> Report suspected vulnerabilities privately through GitHub Private Vulnerability Reporting (Security Advisories):</p>
        <ul class="start-plain-list">
          <li><strong>Private Security Advisory:</strong> <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz/security/advisories/new" target="_blank" rel="noopener noreferrer">github.com/WestRocky/spaceeggz/security/advisories/new</a></li>
          <li><strong>Security Policy &amp; Scope:</strong> <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a></li>
        </ul>
        <h2>Public Bug Reports &amp; Engineering Questions</h2>
        <p>For non-sensitive bug reports and engineering questions about SpaceEggz and the <code>agentbox-capstone-template</code> eval harness:</p>
        <ul class="start-plain-list">
          <li><strong>Public Issue Tracker (non-sensitive bugs &amp; questions only):</strong> <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz/issues" target="_blank" rel="noopener noreferrer">github.com/WestRocky/spaceeggz/issues</a></li>
          <li><strong>Reference Capstone Template:</strong> <a class="dossier-link" href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">github.com/WestRocky/agentbox-capstone-template</a></li>
          <li><strong>Maintainer Profile:</strong> <a class="dossier-link" href="https://github.com/WestRocky" target="_blank" rel="noopener noreferrer">github.com/WestRocky</a> · <a class="dossier-link" href="https://x.com/west7lol" target="_blank" rel="noopener noreferrer">@west7lol</a></li>
        </ul>
        <div class="hero-actions">
          <a class="btn btn-sm btn-cyan" href="#/command-hq">← Back to Command HQ</a>
          <a class="btn btn-sm" href="#/privacy">Privacy Policy</a>
          <a class="btn btn-sm" href="#/terms">Terms of Service</a>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     RENDER DISPATCH & EVENT BINDING
     ======================================================================== */
  function render() {
    const main = document.getElementById('main-content');
    if (!main) return;
    if (currentView === 'codex') document.title = 'Field Manual — SpaceEggz';
    else if (currentView === 'privacy') document.title = 'Privacy Policy — SpaceEggz';
    else if (currentView === 'terms') document.title = 'Terms of Service — SpaceEggz';
    else if (currentView === 'contact') document.title = 'Contact & Support — SpaceEggz';
    else document.title = 'SpaceEggz';

    if (currentView === 'dashboard') main.innerHTML = renderDashboard();
    else if (currentView === 'start' || currentView === 'faq') main.innerHTML = renderStartHere();
    else if (currentView === 'rooms') main.innerHTML = renderRoomsCatalog();
    else if (currentView === 'room') main.innerHTML = renderRoomWorkspace();
    else if (currentView === 'tracker') main.innerHTML = renderOpsTracker();
    else if (currentView === 'codex') {
      try {
        main.innerHTML = renderCodex();
      } catch (_) {
        main.innerHTML = renderCodexFallback();
      }
    }
    else if (currentView === 'foundations') main.innerHTML = window.AgentBox.Foundations
      ? window.AgentBox.Foundations.render()
      : '<section class="panel"><p>Engineering Foundations Primer is unavailable.</p></section>';
    else if (currentView === 'capstone') main.innerHTML = window.AgentBox.Capstone.render();
    else if (currentView === 'operator') main.innerHTML = renderOperatorView();
    else if (currentView === 'pow') main.innerHTML = window.AgentBox.PowBlueprint
      ? window.AgentBox.PowBlueprint.render(powRoomId)
      : '<section class="panel"><p>Proof of Work blueprint renderer is unavailable.</p></section>';
    else if (currentView === 'privacy' || currentView === 'terms' || currentView === 'contact') {
      main.innerHTML = renderGovernancePage(currentView);
    }

    refreshHud();
    bindViewEvents(main);
    if (currentView === 'foundations' && window.AgentBox.Foundations) window.AgentBox.Foundations.bind(main);
  }

  function bindViewEvents(root) {
    const Store = window.AgentBox.Store;

    // Phase jump links scroll in place; never let href="#anchor" overwrite the SPA hash route.
    root.querySelectorAll('[data-phase-jump]').forEach(link => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const target = document.getElementById(link.dataset.phaseJump);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    const DATA = window.AgentBox.DATA;
    const Sound = window.AgentBox.Sound;

    root.querySelector('[data-dismiss-gate-banner]')?.addEventListener('click', (event) => {
      event.stopPropagation();
      gateLockBanner = null;
      const banner = root.querySelector('[data-gate-lock-banner]');
      if (banner) banner.remove();
    });

    // Navigation & open room buttons
    root.querySelectorAll('[data-open-room]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        Sound.play('click');
        openRoom(el.dataset.openRoom);
      });
    });

    root.querySelectorAll('[data-view-pow]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        event.preventDefault();
        Sound.play('click');
        openPow(el.dataset.viewPow);
      });
    });

    root.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        Sound.play('click');
        navigate(el.dataset.nav);
      });
    });

    root.querySelectorAll('[data-open-dossier]').forEach(el => {
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        Sound.play('click');
        openOperator(el.dataset.openDossier || publicDossierHandle());
      });
    });

    root.querySelector('#dash-open-attackbox')?.addEventListener('click', () => {
      window.AgentBox.AttackBox.toggle(true);
    });

    root.querySelector('[data-open-signin]')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      window.AgentBox.Auth && window.AgentBox.Auth.openModal('login');
    });

    root.querySelector('[data-open-pow]')?.addEventListener('click', () => {
      window.AgentBox.Sound.play('click');
      const user = window.AgentBox.Auth && window.AgentBox.Auth.getUser();
      if (!user) {
        window.AgentBox.Auth && window.AgentBox.Auth.openModal('login');
        return;
      }
      window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.open();
    });

    root.querySelectorAll('[data-faq-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const panel = item && item.querySelector('.faq-panel');
        const icon = btn.querySelector('.faq-icon');
        const open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (item) item.classList.toggle('open', !open);
        if (panel) panel.hidden = open;
        if (icon) icon.textContent = open ? '+' : '–';
        window.AgentBox.Sound.play('click');
      });
    });

    if (currentView === 'faq') {
      document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (currentView === 'capstone' && window.AgentBox.Capstone) {
      window.AgentBox.Capstone.bind(root);
    }

    if (currentView === 'operator' && window.AgentBox.OperatorProfile && window.AgentBox.OperatorProfile.bind) {
      window.AgentBox.OperatorProfile.bind(root);
    }

    // Dashboard 1% target checkboxes
    root.querySelectorAll('[data-target-check]').forEach(el => {
      el.addEventListener('change', e => {
        Store.setTargetCheck(e.target.dataset.targetCheck, e.target.checked);
        Sound.play('click');
        render();
      });
    });

    // Rooms difficulty filter
    root.querySelectorAll('[data-filter-diff]').forEach(el => {
      el.addEventListener('click', () => {
        difficultyFilter = el.dataset.filterDiff;
        Sound.play('click');
        render();
      });
    });

    // Room Workspace Events
    if (currentView === 'room') {
      const room = DATA.rooms.find(r => r.id === activeRoomId) || DATA.rooms[0];

      // Task accordions
      root.querySelectorAll('[data-toggle-task]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tid = btn.dataset.toggleTask;
          collapsedTasks[tid] = !collapsedTasks[tid];
          Sound.play('click');
          render();
        });
      });

      // MCQ submissions
      root.querySelectorAll('[data-mcq-qid]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qid = btn.dataset.mcqQid;
          const idx = parseInt(btn.dataset.mcqIdx, 10);
          const q = findQuestion(room, qid);
          if (!q) return;
          if (idx === q.answerIndex) {
            Store.markQuestionSolved(q, room);
            render();
          } else {
            btn.classList.add('selected-wrong');
            Sound.play('error');
            toast('Incorrect Answer', 'Check the task intel or reveal a hint and try again.', 'err');
          }
        });
      });

      // Flag submissions
      root.querySelectorAll('[data-flag-qid]').forEach(form => {
        form.addEventListener('submit', e => {
          e.preventDefault();
          const qid = form.dataset.flagQid;
          const q = findQuestion(room, qid);
          const inp = form.querySelector('input');
          if (!q || !inp) return;
          const val = inp.value.trim();
          const checkpoint = window.AgentBox.DrillCheckpoint;
          const matched = checkpoint && typeof checkpoint.matches === 'function'
            ? checkpoint.matches(val, q.answer)
            : val.toUpperCase() === q.answer.toUpperCase();
          if (matched) {
            Store.markQuestionSolved(q, room);
            render();
          } else {
            Sound.play('error');
            toast('Invalid Drill Checkpoint', 'That local checkpoint does not match. Complete the Interactive Sandbox / Pre-Flight Drill to mint it.', 'err');
          }
        });
      });

      // Hints
      root.querySelectorAll('[data-hint-qid]').forEach(btn => {
        btn.addEventListener('click', () => {
          Store.revealHint(btn.dataset.hintQid);
          Sound.play('click');
          render();
        });
      });

      // Bind Interactive Lab pane
      const labBody = root.querySelector('#active-lab-body');
      if (labBody) {
        const rerenderLab = () => {
          labBody.innerHTML = window.AgentBox.Labs.render(room.labId);
          window.AgentBox.Labs.bindEvents(labBody, room.id, rerenderLab);
        };
        window.AgentBox.Labs.bindEvents(labBody, room.id, rerenderLab);
      }

      const yamlText = () => (DATA.agentEvalsYml || root.querySelector('#agent-evals-yml')?.textContent || '');
      const artifactById = (id) => (window.AgentBox.LAB_ARTIFACTS && window.AgentBox.LAB_ARTIFACTS[id]) || null;

      root.querySelectorAll('[data-copy-artifact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const artifact = artifactById(btn.dataset.copyArtifact);
          if (!artifact) return;
          navigator.clipboard && navigator.clipboard.writeText(artifact.content).catch(() => {});
          Sound.play('click');
          toast('Artifact Copied', `${artifact.filename} copied to clipboard.`);
        });
      });

      root.querySelectorAll('[data-download-artifact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const artifact = artifactById(btn.dataset.downloadArtifact);
          if (!artifact) return;
          const blob = new Blob([artifact.content], { type: artifact.mime || 'text/plain;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = artifact.filename;
          a.click();
          URL.revokeObjectURL(url);
          Sound.play('click');
          toast('Artifact Downloaded', `Saved ${artifact.filename} for your Proof of Work repo.`);
        });
      });

      root.querySelectorAll('[data-copy-yaml]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const text = yamlText();
          navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {});
          Sound.play('click');
          toast('Workflow Copied', '.github/workflows/agent-evals.yml copied to clipboard.');
        });
      });

      root.querySelectorAll('[data-download-yaml]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const blob = new Blob([yamlText()], { type: 'text/yaml;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'agent-evals.yml';
          a.click();
          URL.revokeObjectURL(url);
          Sound.play('click');
          toast('Workflow Downloaded', 'Saved agent-evals.yml for your Proof of Work repo.');
        });
      });

      root.querySelector('[data-copy-career-bullet]')?.addEventListener('click', () => {
        const bullet = room.careerCard && room.careerCard.resumeBullet;
        if (!bullet) return;
        navigator.clipboard && navigator.clipboard.writeText(bullet).catch(() => {});
        Sound.play('click');
        toast('Resume Bullet Copied', 'Career translation bullet copied to clipboard.');
      });

      if (room.id === 'room-00' && window.AgentBox.Room00Lab && typeof window.AgentBox.Room00Lab.bindWorkspace === 'function') {
        window.AgentBox.Room00Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-03' && window.AgentBox.Room03Lab && typeof window.AgentBox.Room03Lab.bindWorkspace === 'function') {
        window.AgentBox.Room03Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-05' && window.AgentBox.Room05Lab && typeof window.AgentBox.Room05Lab.bindWorkspace === 'function') {
        window.AgentBox.Room05Lab.bindWorkspace(root, { Store, Sound, room, render });
      }

      if (room.id === 'room-02' && window.AgentBox.Room02Lab && typeof window.AgentBox.Room02Lab.bindWorkspace === 'function') {
        window.AgentBox.Room02Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-07' && window.AgentBox.Room07Lab && typeof window.AgentBox.Room07Lab.bindWorkspace === 'function') {
        window.AgentBox.Room07Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-08' && window.AgentBox.Room08Lab && typeof window.AgentBox.Room08Lab.bindWorkspace === 'function') {
        window.AgentBox.Room08Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-01' && window.AgentBox.Room01Lab && typeof window.AgentBox.Room01Lab.bindWorkspace === 'function') {
        window.AgentBox.Room01Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      if (room.id === 'room-04' && window.AgentBox.Room04Lab && typeof window.AgentBox.Room04Lab.bindWorkspace === 'function') {
        window.AgentBox.Room04Lab.bindWorkspace(root, { Store, Sound, room, render });
      }
      root.querySelector('#verify-artifact-btn')?.addEventListener('click', async () => {
        const runInput = root.querySelector('#artifact-run-url');
        const userInput = root.querySelector('#artifact-github-username');
        const status = root.querySelector('#artifact-status');
        const githubRunUrl = runInput ? runInput.value.trim() : '';
        const claimedUsername = userInput ? userInput.value.trim() : '';
        if (!/^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/actions\/runs\/(\d+)\/?$/.test(githubRunUrl)) {
          if (status) {
            status.dataset.state = 'error';
            status.textContent = 'Invalid URL format. Use https://github.com/<owner>/<repo>/actions/runs/<run_id>.';
          }
          Sound.play('error');
          return;
        }
        if (!claimedUsername) {
          if (status) {
            status.dataset.state = 'error';
            status.textContent = 'claimed_github_username is required unless a GitHub OAuth session provides the username.';
          }
          Sound.play('error');
          return;
        }
        if (status) {
          status.dataset.state = '';
          status.textContent = 'Checking ownership, workflow integrity, and canonical file hashes…';
        }
        try {
          const res = await fetch('/api/verify-artifact', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              room_id: room.code,
              github_run_url: githubRunUrl,
              claimed_github_username: claimedUsername
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error((data && data.error) || 'Verification failed.');
          const payload = data.receipt && data.receipt.payload;
          if (!payload) throw new Error('Verification receipt missing.');
          Store.setVerifiedArtifact(room.id, {
            url: `https://github.com/${payload.owner}/${payload.repo}/actions/runs/${payload.run_id}`,
            repoUrl: `https://github.com/${payload.owner}/${payload.repo}`,
            workflowRunUrl: `https://github.com/${payload.owner}/${payload.repo}/actions/runs/${payload.run_id}`,
            commitSha: payload.head_sha,
            owner: payload.owner,
            type: 'workflow',
            verifiedAt: payload.verified_at,
            receipt: data.receipt,
            receiptVerified: true,
            status: 'verified'
          });
          if (room.id === 'room-00') {
            const powQ = findQuestion(room, 'r00-t3-pow');
            if (powQ) Store.markQuestionSolved(powQ, room);
          }
          Sound.play('success');
          toast('Artifact Verified', `${room.code} now has a signed CI receipt.`);
          render();
        } catch (err) {
          if (status) {
            status.dataset.state = 'error';
            status.textContent = err.message || 'Verification failed.';
          }
          Sound.play('error');
        }
      });
    }

    // Ops Tracker Events
    if (currentView === 'tracker') {
      root.querySelectorAll('[data-milestone-id]').forEach(sel => {
        sel.addEventListener('change', e => {
          Store.setMilestoneStatus(e.target.dataset.milestoneId, e.target.value);
          Sound.play('click');
          toast('Milestone Updated', `Status saved as "${e.target.value}".`);
        });
      });

      root.querySelector('#add-exp-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const inp = root.querySelector('#new-exp-input');
        if (inp && inp.value.trim()) {
          Store.addExperiment(inp.value);
          Sound.play('click');
          render();
        }
      });

      root.querySelectorAll('[data-exp-touch]').forEach(btn => {
        btn.addEventListener('click', () => {
          Store.touchExperiment(btn.dataset.expTouch, btn.dataset.expStatus);
          Sound.play('click');
          render();
        });
      });

      root.querySelectorAll('[data-exp-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          Store.deleteExperiment(btn.dataset.expDel);
          render();
        });
      });

      root.querySelector('#sunday-review-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        Store.addWeeklyReview({
          built: fd.get('built'),
          broke: fd.get('broke'),
          costRetries: fd.get('costRetries'),
          nextTarget: fd.get('nextTarget')
        });
        render();
      });

      root.querySelector('#copy-cos-btn')?.addEventListener('click', () => {
        const md = Store.generateChiefOfStaffMarkdown();
        navigator.clipboard && navigator.clipboard.writeText(md).catch(() => {});
        toast('Weekly Status Report Copied', 'Markdown progress report copied to clipboard (also available via `export-cos` in QuickNav).');
      });
    }

    // Codex Save / Import / Reset Events (also bound on the local practice dossier #/operator/me)
    if (currentView === 'codex' || (currentView === 'operator' && operatorHandle === 'me')) {
      root.querySelector('#preview-operator-btn')?.addEventListener('click', () => {
        Sound.play('click');
        openOperator(publicDossierHandle());
      });

      root.querySelector('[data-local-practice-gamification]')?.addEventListener('toggle', (event) => {
        practiceGamificationOpen = !!event.currentTarget.open;
      });

      root.querySelectorAll('[data-codex-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          codexFilter = btn.dataset.codexFilter;
          Sound.play('click');
          render();
        });
      });

      root.querySelector('#export-save-btn')?.addEventListener('click', () => {
        const blob = new Blob([Store.exportJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'space-eggz-save.json';
        a.click();
        URL.revokeObjectURL(url);
        toast('Save Exported', 'Downloaded space-eggz-save.json');
      });

      root.querySelector('#import-save-input')?.addEventListener('change', e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            Store.importJson(String(reader.result));
            hydrateLocalReceipts(true);
            toast('Save Imported', 'Operator progress restored successfully.');
            render();
          } catch (_) {
            toast('Import Failed', 'Invalid JSON save file.', 'err');
          }
        };
        reader.readAsText(file);
      });

      root.querySelector('#reset-save-btn')?.addEventListener('click', () => {
        if (confirm('Reset local checkpoints and tracker logs?')) {
          Store.resetAll();
          toast('Progress Reset', 'Returned to Observer baseline.', 'warn');
          render();
        }
      });
    }
  }

  function findQuestion(room, qid) {
    for (const t of room.tasks) {
      for (const q of t.questions) {
        if (q.id === qid) return q;
      }
    }
    return null;
  }

  function checkRoomGate(roomId) {
    const Store = window.AgentBox.Store;
    if (Store && typeof Store.reloadFromStorage === 'function') {
      Store.reloadFromStorage();
    }
    if (Store && typeof Store.getRoomGateState === 'function') {
      return Store.getRoomGateState(roomId);
    }
    return { status: 'UNLOCKED', blockedByRoomId: null, completed: 0, total: 3, remaining: 3 };
  }

  function navigate(view) {
    if (view !== 'rooms') gateLockBanner = null;
    currentView = view;
    if (view === 'operator') operatorHandle = publicDossierHandle();
    closeMobileNav();
    writeHash();
    render();
    if (view !== 'faq') scrollViewToTop();
  }

  function openOperator(handle) {
    gateLockBanner = null;
    operatorHandle = handle || 'me';
    currentView = 'operator';
    closeMobileNav();
    writeHash();
    render();
    scrollViewToTop();
    if (operatorHandle && operatorHandle !== 'me' && operatorHandle !== 'reference') {
      loadRemoteOperator(operatorHandle);
    }
  }

  function openRoom(roomId) {
    const gate = checkRoomGate(roomId);
    if (gate.status === 'LOCKED') {
      gateLockBanner = buildGateLockMessage(roomId, gate);
      currentView = 'rooms';
      closeMobileNav();
      if (window.location.hash !== '#/learning-path') {
        history.replaceState(null, '', '#/learning-path');
      }
      render();
      scrollViewToTop();
      return;
    }
    gateLockBanner = null;
    activeRoomId = roomId;
    currentView = 'room';
    closeMobileNav();
    writeHash();
    render();
    scrollViewToTop();
  }

  function openPow(roomId) {
    const target = roomId || 'room-00';
    const gate = checkRoomGate(target);
    if (gate.status === 'LOCKED') {
      gateLockBanner = buildGateLockMessage(target, gate);
      currentView = 'rooms';
      closeMobileNav();
      if (window.location.hash !== '#/learning-path') {
        history.replaceState(null, '', '#/learning-path');
      }
      render();
      scrollViewToTop();
      return;
    }
    gateLockBanner = null;
    powRoomId = target;
    activeRoomId = powRoomId;
    currentView = 'pow';
    closeMobileNav();
    writeHash();
    render();
    scrollViewToTop();
  }

  function applyHash() {
    const parsed = parseHash(window.location.hash);
    applyingHash = true;
    let redirectedLocked = false;
    if (parsed.view === 'room-invalid') {
      gateLockBanner = 'Unknown room route. Choose an unlocked room on the Learning Path to continue sequentially.';
      currentView = 'rooms';
      redirectedLocked = true;
    } else if ((parsed.view === 'pow' || parsed.view === 'room') && parsed.roomId) {
      const gate = checkRoomGate(parsed.roomId);
      if (gate.status === 'LOCKED') {
        gateLockBanner = buildGateLockMessage(parsed.roomId, gate);
        currentView = 'rooms';
        redirectedLocked = true;
      } else {
        gateLockBanner = null;
        if (parsed.view === 'pow') {
          powRoomId = parsed.roomId;
          activeRoomId = parsed.roomId;
          currentView = 'pow';
        } else {
          activeRoomId = parsed.roomId;
          currentView = 'room';
        }
      }
    } else if (parsed.view === 'operator') {
      gateLockBanner = null;
      operatorHandle = parsed.handle || 'me';
      currentView = 'operator';
    } else {
      if (parsed.view !== 'rooms') gateLockBanner = null;
      currentView = parsed.view;
    }
    closeMobileNav();
    window.AgentBox.AttackBox && window.AgentBox.AttackBox.close && window.AgentBox.AttackBox.close();
    const canonical = hashForState();
    if (redirectedLocked || window.location.hash !== canonical) {
      history.replaceState(null, '', canonical);
    }
    render();
    applyingHash = false;
    if (parsed.view === 'operator' && operatorHandle && operatorHandle !== 'me' && operatorHandle !== 'reference') {
      loadRemoteOperator(operatorHandle);
    }
    if (parsed.view !== 'faq') scrollViewToTop();
  }

  function getStudyContext() {
    if (currentView === 'capstone') {
      return { label: 'Capstone Project Review' };
    }
    if (currentView === 'start' || currentView === 'faq') {
      return { label: 'Start Here Orientation' };
    }
    if (currentView === 'operator') {
      return { label: 'Public Operator Profile' };
    }
    if (currentView === 'pow') {
      return { label: `PoW Blueprint ${String(powRoomId || '').toUpperCase()}`, roomId: powRoomId };
    }
    if (currentView !== 'room') {
      return { label: 'General Study Help' };
    }
    const DATA = window.AgentBox.DATA;
    const Store = window.AgentBox.Store;
    const room = DATA.rooms.find((item) => item.id === activeRoomId) || DATA.rooms[0];
    const state = Store.getState();
    const openTask = room.tasks.find((task) => task.questions.some((q) => !state.solvedQuestions[q.id])) || room.tasks[0];
    const rubric = room.careerCard && Array.isArray(room.careerCard.interviewTalkingPoints)
      ? room.careerCard.interviewTalkingPoints
      : [];
    return {
      label: `${room.code}: ${room.title}`,
      roomId: room.id,
      roomTitle: room.title,
      taskTitle: openTask ? openTask.title : '',
      rubric,
      ...(['room-01', 'room-02', 'room-04', 'room-07', 'room-08'].includes(room.id) ? {
        category: room.pillar,
        coreConcept: room.subtitle,
        labFocus: room.labTitle,
        durationLabel: room.durationLabel,
        deliverables: room.tasks.map((task) => task.title)
      } : {})
    };
  }

  async function init() {
    document.getElementById('brand-home')?.addEventListener('click', () => navigate('dashboard'));
    document.getElementById('nav-toggle')?.addEventListener('click', () => {
      const nav = document.getElementById('primary-nav');
      const toggle = document.getElementById('nav-toggle');
      const open = !(nav && nav.classList.contains('is-open'));
      nav?.classList.toggle('is-open', open);
      toggle?.setAttribute('aria-expanded', open ? 'true' : 'false');
      window.AgentBox.Sound.play('click');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.AgentBox.Sound.play('click');
        navigate(btn.dataset.view);
      });
    });

    document.getElementById('toggle-sound')?.addEventListener('click', () => {
      const on = window.AgentBox.Store.toggleSound();
      refreshHud();
      toast('Audio FX', on ? 'Tactical sound effects enabled.' : 'Tactical sound effects muted.');
    });

    if (window.AgentBox.Tier2Bundle && window.AgentBox.Tier2Bundle.loadBlindGradeStatus) {
      window.AgentBox.REFERENCE_TIER2_STATUS = await window.AgentBox.Tier2Bundle.loadBlindGradeStatus();
    }

    document.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-copy-cosign]');
      if (!btn) return;
      const wrap = btn.closest('.cosign-command-wrap');
      const pre = wrap ? wrap.querySelector('pre') : null;
      const text = pre ? pre.innerText : '';
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      btn.textContent = 'Copied';
      window.setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
    });

    const localStateBtn = document.getElementById('local-state-btn');
    const localStateModal = document.getElementById('local-state-modal');
    const closeLocalState = () => { if (localStateModal) localStateModal.hidden = true; };
    localStateBtn?.addEventListener('click', () => { if (localStateModal) localStateModal.hidden = false; });
    document.getElementById('local-state-close')?.addEventListener('click', closeLocalState);
    localStateModal?.addEventListener('click', (event) => { if (event.target === localStateModal) closeLocalState(); });
    document.getElementById('export-save-btn')?.addEventListener('click', () => {
      const blob = new Blob([Store.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'space-eggz-save.json';
      a.click();
      URL.revokeObjectURL(url);
      toast('Save Exported', 'Downloaded space-eggz-save.json');
    });
    document.getElementById('import-save-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Store.importJson(String(reader.result));
          hydrateLocalReceipts(true);
          toast('Save Imported', 'Operator progress restored successfully.');
          render();
        } catch (_) {
          toast('Import Failed', 'Invalid JSON save file.', 'err');
        }
      };
      reader.readAsText(file);
    });
    document.getElementById('reset-save-btn')?.addEventListener('click', () => {
      if (confirm('Reset local checkpoints and tracker logs?')) {
        Store.resetAll();
        toast('Progress Reset', 'Returned to Observer baseline.', 'warn');
        render();
      }
    });

    window.addEventListener('hashchange', applyHash);
    window.AgentBox.AttackBox.init();

    hydrateLocalReceipts();

    if (!window.location.hash) {
      history.replaceState(null, '', '#/command-hq');
      render();
    } else {
      applyHash();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { navigate, openRoom, openPow, openOperator, refreshHud, toast, render, getStudyContext, parseHash, hashForState, formatDueTag, hydrateLocalReceipts, getViewMode: (hash) => (window.AgentBox.getViewMode ? window.AgentBox.getViewMode(hash) : currentViewMode()), currentViewMode };
})();

