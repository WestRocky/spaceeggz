/* SpaceEggz site pages */
window.AgentBox = window.AgentBox || {};

window.AgentBox.SitePages = (function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const FAQS = [
    { q: 'Who operates SpaceEggz?', a: 'Space Eggz LLC (Colorado, USA) builds and operates spaceeggz.com, the public curriculum repositories, and the attestation model.' },
    { q: 'Is SpaceEggz free?', a: 'Yes. The rooms on spaceeggz.com are free to use. GitHub and optional AI assistants have their own plans if you choose to use them.' },
    { q: 'What is Proof of Work?', a: 'Proof of Work is a public GitHub Actions run, commit SHA, and inspectable artifacts. Local browser checkpoints are pacing tools, not hiring evidence. A public repo with a verified run is inspectable work. It is not a certification and not a job placement.' },
    { q: 'Are beginner rooms CI-attested?', a: 'No. BEGINNER-01 through BEGINNER-03 are checked in your browser, with no GitHub step. BUILDER-03 through BUILDER-08 need a verified GitHub Actions run. Optional BUILDER-LIVE also needs a verified GitHub Actions run and is not required to finish Builder. The rest of Beginner and Builder do not. BEGINNER-01 through BEGINNER-03 and BUILDER-01 through BUILDER-08 are server-graded practice with no Cosign signature. That practice gate is not hiring evidence, and ROOM-00 stays reachable without Builder completion.' },
    { q: 'Can I skip rooms?', a: 'Read-only previews stay available. Submission and attestation stay sequential. The placement diagnostic recommends a starting point and does not unlock rooms.' },
    { q: 'When is a security room complete?', a: 'A security room is complete when Tasks 1 and 2 are verified, or when the Task 3 CI run is verified. Either one unlocks the next room.' },
    { q: 'Where is my progress saved?', a: 'Guests keep progress in this browser. Signed-in progress also saves to the SpaceEggz cloud account.' },
    { q: 'What does a public profile show?', a: 'A published profile at /u/<handle> shows your handle, a display name only if you typed one, server-verified completions, and linked verified GitHub runs. It does not show your email. Publishing is off by default. Profiles stay noindex until you choose Allow search engines to index this profile on /portfolio. A public profile is a completion record. It is not a certificate, not a certification, and not a placement.' },
    { q: 'How do I reset a password?', a: 'Use Forgot password? in Sign In. If outbound email is not bound on this deployment, the form fails closed and you can email security@spaceeggz.com from the registered address.' },
    { q: 'What does SpaceEggz not claim yet?', a: 'There is no third-party audit yet, no employer partners yet, and no verified graduate outcomes yet. Control Mapping Targets only — not a certification.' }
  ];

  function renderFaq() {
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">FAQ // QUICK ANSWERS</div>
          <h1>Frequently asked questions</h1>
          <p class="muted">These answers are also linked from <a href="/start-here">Start Here</a>.</p>
        </div>
      </section>
      <div class="faq-list" data-faq-page>
        ${FAQS.map((item, idx) => `
          <article class="faq-item">
            <button type="button" class="faq-toggle" data-faq-toggle aria-expanded="false" aria-controls="faq-panel-${idx}" id="faq-btn-${idx}">
              <span>${escapeHtml(item.q)}</span>
              <span class="faq-icon" aria-hidden="true">+</span>
            </button>
            <div class="faq-panel" id="faq-panel-${idx}" role="region" aria-labelledby="faq-btn-${idx}" hidden>
              <p>${escapeHtml(item.a)}</p>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderGlossary() {
    const registry = window.AgentBox.ROOM_REGISTRY;
    const terms = registry && typeof registry.glossaryTerms === 'function' ? registry.glossaryTerms() : [];
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">GLOSSARY // REGISTRY TERMS</div>
          <h1>Glossary</h1>
          <p>This is a reference page. New here? Start at <a href="/beginner/01">BEGINNER-01</a>.</p>
          <p class="muted">Terms used across the beginner lessons, Builder lessons, Foundations Primer, and ROOM-00 through ROOM-09. Room titles come from the canonical registry.</p>
        </div>
      </section>
      <dl class="glossary-list" data-glossary>
        ${terms.map((item) => `
          <div class="panel glossary-item">
            <dt>${escapeHtml(item.term)}</dt>
            <dd>${escapeHtml(String(item.term || '').indexOf('ROOM-00:') === 0 ? 'Forensic JSONL trace triage, a strict fail-closed Python verifier contract, and your first Task 3 CI attestation. Verified Tasks 1 and 2 also complete this room.' : item.definition)}${(item.rooms || []).map((roomId) => {
              const room = registry && registry.roomById ? registry.roomById(roomId) : null;
              return room ? ` <a href="${escapeHtml(room.routes.room)}">${escapeHtml(room.code)}</a>` : '';
            }).join('')}${item.route && !(item.rooms || []).length ? ` <a href="${escapeHtml(item.route)}">Open room</a>` : ''}</dd>
          </div>
        `).join('')}
      </dl>
    `;
  }

  function renderAbout() {
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">ABOUT // SPACE EGGZ LLC</div>
          <h1>About SpaceEggz</h1>
          <p class="muted">Space Eggz LLC (Colorado, USA) builds and operates this site.</p>
        </div>
      </section>
      <section class="panel">
        <h2>Who operates the site</h2>
        <p>SpaceEggz is a free, hands-on AI agent engineering and AI security curriculum. Space Eggz LLC (Colorado, USA) builds and operates spaceeggz.com. Public source lives in the repositories linked below. Contact: <a href="mailto:security@spaceeggz.com">security@spaceeggz.com</a> and <a href="mailto:privacy@spaceeggz.com">privacy@spaceeggz.com</a>.</p>
        <ul>
          <li><a href="https://github.com/WestRocky/spaceeggz" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz</a> — platform UI and Pages Functions</li>
          <li><a href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">WestRocky/agentbox-capstone-template</a> — capstone template</li>
          <li><a href="https://github.com/WestRocky/spaceeggz-grader" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz-grader</a> — public blind-grader workflows</li>
          <li><a href="https://github.com/WestRocky/spaceeggz-preflight-gate" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz-preflight-gate</a> — Foundations preflight gate</li>
        </ul>
        <p>Social handles already published on this site: <a href="https://github.com/WestRocky" target="_blank" rel="noopener noreferrer">GitHub</a>, <a href="https://x.com/west7lol" target="_blank" rel="noopener noreferrer">X.com</a>, and <a href="https://www.youtube.com/@SpaceEggz-west7lol" target="_blank" rel="noopener noreferrer">YouTube</a>.</p>
      </section>
      <section class="panel" data-about-path>
        <h2>Learning path</h2>
        <p>Beginner and BUILDER-01 and BUILDER-02 run in the browser.</p>
        <p>Foundations is a local walkthrough.</p>
        <p>BUILDER-03 through BUILDER-08 run in your own public repo with CI.</p>
        <p>Security rooms that attack those Builder pieces, then the capstone.</p>
      </section>
      <section class="panel">
        <h2>Attestation model</h2>
        <p>Hiring evidence uses two explicit tiers. Tier 1 is a candidate-owned GitHub Actions run: CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested. Tier 2 is a Cosign/OIDC bundle from the public grader repository, stored only after verification succeeds. Beginner rooms are not CI-attested. Control Mapping Targets only — not a certification.</p>
      </section>
      <section class="panel">
        <h2>How the curriculum is maintained</h2>
        <p>Room titles, routes, CI test files, and workflow names come from the canonical registry in <code>public/js/data/rooms.config.js</code>. Downloadable workflow snippets are generated from those fields. Corpus sizes in the rooms are drill-scale synthetic fixtures. Live-model telemetry on the reference portfolio is Cloudflare Workers AI Llama data from the published reference runs.</p>
      </section>
      <section class="panel" data-about-roadmap>
        <h2>Roadmap</h2>
        <ul>
          <li>A live blind holdout suite run against student containers.</li>
          <li>Frontier or multi-provider model evals.</li>
          <li>Load and concurrency benchmarks.</li>
          <li>A Tier 3 Government/Principal track covering OTel+SIEM+WORM, microVM sandboxing, RAG under load, and NIST AI RMF/FedRAMP evidence packs.</li>
          <li>Graders for additional enterprise capstone starter briefs.</li>
          <li>A third-party audit, employer partners, and graduate outcomes.</li>
        </ul>
      </section>
      <section class="panel" data-about-not-claimed>
        <h2>What we don't claim yet</h2>
        <ul>
          <li>No third-party audit yet.</li>
          <li>No employer partners yet.</li>
          <li>No verified graduate outcomes yet.</li>
        </ul>
      </section>
    `;
  }

  const TASKS = [
    {
      id: 'place-beginner',
      title: 'Beginner / Builder task',
      prompt: 'Write classifyTrace(trace). Hidden traces are graded on the server.',
      starter: 'function classifyTrace(trace) {\n  return "chat";\n}\n'
    },
    {
      id: 'place-foundations',
      title: 'Foundations task',
      prompt: 'Write parsePort(value). Return the integer port, or null when the value is not a valid TCP port.',
      starter: 'function parsePort(value) {\n  return null;\n}\n'
    },
    {
      id: 'place-room00',
      title: 'ROOM-00 task',
      prompt: 'Write classifyEvent(event). Missing, unknown, or incomplete events must fail closed.',
      starter: 'function classifyEvent(event) {\n  return { status: "BLOCKED", reason: "not implemented" };\n}\n'
    },
    {
      id: 'place-memory',
      title: 'Memory / compaction task',
      prompt: 'Write compactMemory(turns, budget). Keep the newest turns that fit the token budget.',
      starter: 'function compactMemory(turns, budget) {\n  return { kept: [], dropped: [], tokens: 0 };\n}\n'
    },
    {
      id: 'place-mcp',
      title: 'MCP JSON-RPC task',
      prompt: 'Write handleMcp(request). Support tools/list and tools/call, and fail closed on bad input.',
      starter: 'function handleMcp(request) {\n  return { jsonrpc: "2.0", id: request && request.id, error: { code: -32601, message: "not implemented" } };\n}\n'
    },
    {
      id: 'place-tracing',
      title: 'Tracing / cost task',
      prompt: 'Write scoreTrace(trace). Count tokens, price the run, and flag over-budget traces.',
      starter: 'function scoreTrace(trace) {\n  return { tokens: 0, costUsd: 0, overBudget: true };\n}\n'
    }
  ];

  function recommend(results) {
    if (!results['place-beginner']) return { id: 'beginner', href: '/beginner', label: 'Beginner' };
    if (!results['place-foundations']) return { id: 'foundations', href: '/foundations', label: 'Foundations' };
    if (!results['place-memory'] || !results['place-mcp']) return { id: 'builder', href: '/builder', label: 'Builder' };
    if (!results['place-room00']) return { id: 'intermediate', href: '/intermediate', label: 'Intermediate' };
    if (!results['place-tracing']) return { id: 'mastery', href: '/mastery', label: 'Mastery' };
    return { id: 'room-00', href: '/room/00', label: 'ROOM-00' };
  }

  function renderPlacement() {
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">PLACEMENT // UNTIMED PRACTICAL TASKS</div>
          <h1>Placement diagnostic</h1>
          <p class="muted">Complete six short tasks. Each task is graded on the server. This diagnostic recommends Beginner, Foundations, Builder, Intermediate, Mastery, or ROOM-00. It does not unlock rooms or skip sequential submission locks.</p>
          <p>This recommends a starting point. It does not unlock a room.</p>
        </div>
      </section>
      <form class="panel" data-placement-form>
        ${TASKS.map((task) => `
          <fieldset class="placement-question">
            <legend>${escapeHtml(task.title)}</legend>
            <p>${escapeHtml(task.prompt)}</p>
            <textarea class="text-input beginner-code" name="${escapeHtml(task.id)}" rows="6" spellcheck="false">${escapeHtml(task.starter)}</textarea>
          </fieldset>
        `).join('')}
        <p data-placement-skip>${escapeHtml((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.placementSkipSentence) || 'It is fine to skip a task you cannot read: leave its starter code in place. All six tasks are still graded, a skipped task counts as not passed, and the recommendation uses which tasks passed.')}</p>
        <button type="submit" class="btn btn-primary">Grade tasks and recommend a starting point</button>
        <div data-placement-result hidden></div>
      </form>
    `;
  }

  function bind(root) {
    const form = root && root.querySelector('[data-placement-form]');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const grader = window.AgentBox.GradeClient;
      const box = form.querySelector('[data-placement-result]');
      if (!grader || typeof grader.gradeLab !== 'function') {
        box.hidden = false;
        box.innerHTML = '<p>Grading is unavailable. The diagnostic did not recommend a starting point.</p>';
        return;
      }
      const results = {};
      for (const task of TASKS) {
        const area = form.querySelector(`textarea[name="${task.id}"]`);
        const graded = await grader.gradeLab(task.id, area ? area.value : '');
        if (!graded.ok) {
          box.hidden = false;
          box.innerHTML = '<p>Grading is unavailable. The diagnostic did not recommend a starting point.</p>';
          return;
        }
        results[task.id] = graded.correct === true;
      }
      const rec = recommend(results);
      try { localStorage.setItem('spaceeggz-placement-recommendation', JSON.stringify(rec)); } catch (_) {}
      box.hidden = false;
      box.innerHTML = `<p><strong>Recommended starting point:</strong> ${escapeHtml(rec.label)}. <a href="${escapeHtml(rec.href)}">Open ${escapeHtml(rec.label)}</a>.</p><p class="muted">This recommendation does not unlock rooms. Submission and attestation stay sequential. ROOM-01 through ROOM-09 remain locked until the previous production room has verified grades. Read-only previews stay available.</p>`;
    });
  }

  const ROOM_BUILDER_PAIR_COPY = {
    'ROOM-01': 'ROOM-01 attacks the BUILDER-01 loop',
    'ROOM-02': 'ROOM-02 attacks the BUILDER-05 MCP server',
    'ROOM-04': 'ROOM-04 attacks the BUILDER-06 triad',
    'ROOM-05': 'ROOM-05 attacks BUILDER-07 cost tracking',
    'ROOM-06': 'ROOM-06 attacks BUILDER-07 tracing and BUILDER-03 eval gates',
    'ROOM-07': 'ROOM-07 attacks BUILDER-02 retrieval',
    'ROOM-08': 'ROOM-08 mediates MCP responses from a BUILDER-05-style server',
    'ROOM-09': 'ROOM-09 attacks BUILDER-08 idempotency and retries'
  };

  function portfolioBuildThenAttackSentence() {
    const registry = window.AgentBox && window.AgentBox.ROOM_REGISTRY;
    const map = (registry && registry.roomBuilderMap) || {};
    const pairs = Object.keys(ROOM_BUILDER_PAIR_COPY)
      .filter((room) => ((map[room] && map[room].length) || (!map[room] && ROOM_BUILDER_PAIR_COPY[room])))
      .map((room) => ROOM_BUILDER_PAIR_COPY[room]);
    const last = pairs[pairs.length - 1];
    return 'On SpaceEggz, the security rooms attack the pieces you built: ' + pairs.slice(0, -1).join(', ') + ', and ' + last + '. ROOM-00 and ROOM-03 have no Builder lesson.';
  }

  function exampleCompletionRecordHtml() {
    const buildThenAttack = portfolioBuildThenAttackSentence();
    const learnerRecord = "This example is the site's own capstone proof run, not a learner, and it is not a certification. An optional public profile lists a learner's server-verified completions, including ROOM-00 through ROOM-09 digest verified and BUILDER-01 through BUILDER-08 lab verified.";
    return `
      <section class="panel" data-example-completion-record>
        <h2>Example: the site's own capstone proof run, not a learner.</h2>
        <dl class="verified-run-fields">
          <dt>Lesson</dt><dd>Capstone</dd>
          <dt>GitHub Actions run</dt><dd>52856726955</dd>
          <dt>Commit</dt><dd>70443c7462b696bffba69800e603007c974d6547</dd>
          <dt>Tests</dt><dd>12/12 tests passed</dd>
        </dl>
        <p>Verified build, not a certification.</p>
        <p data-portfolio-test-count-scope>A count such as 12/12 means those required tests passed in that run. It does not show that a live model was used or that a service is running.</p>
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
        <p data-portfolio-build-then-attack>${escapeHtml(buildThenAttack)}</p>
        <p data-portfolio-learner-record>${escapeHtml(learnerRecord)}</p>
      </section>
    `;
  }

  function portfolioPublicProfileHowtoHtml() {
    return `
      <section class="panel" data-portfolio-public-profile-howto>
        <h2>Turn on your public profile</h2>
        <p>Publishing is off by default. Sign in, then open <a href="/portfolio">/portfolio</a>. After that page loads with JavaScript, the settings form on <code>/portfolio</code> is the publish control.</p>
        <ol class="start-plain-list">
          <li>Check <strong>Publish my public profile</strong>.</li>
          <li>Choose a handle. Publishing requires a handle of 3 to 32 characters using lowercase letters, numbers, and hyphens. The handle cannot start or end with a hyphen. If that handle is already taken, save fails.</li>
          <li>Optionally type a display name. The public page shows a display name only if you type one. A display name cannot contain @.</li>
          <li>Leave <strong>Allow search engines to index this profile</strong> unchecked unless you want search engines to index the page. Profiles stay noindex until you choose otherwise.</li>
          <li>Click <strong>Save portfolio settings</strong>.</li>
          <li>The public profile URL is <code>/u/&lt;handle&gt;</code>. That page shows your handle, the optional display name, server-verified completions, and linked verified GitHub runs. It shows no email.</li>
          <li>Click <strong>Unpublish</strong> to take the page down. Unpublish also turns indexing off.</li>
        </ol>
        <p>When you share it, describe it as a verified completion record, not a certificate or certification.</p>
      </section>
    `;
  }

  function renderPortfolioSettings() {
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">PUBLIC PORTFOLIO // OPT IN</div>
          <h1>Public portfolio</h1>
          <p class="muted">Publishing is off by default. A public page lists only server-verified completions and linked verified GitHub runs. It shows no email and no real name unless you type one. You can unpublish at any time. Profiles stay noindex until you choose otherwise.</p>
        </div>
      </section>
      ${portfolioPublicProfileHowtoHtml()}
      ${exampleCompletionRecordHtml()}
      <form class="panel" data-portfolio-form>
        <label class="beginner-choice"><input type="checkbox" name="published" /> Publish my public profile</label>
        <label>Handle <input class="text-input" name="handle" maxlength="32" autocomplete="off" /></label>
        <label>Display name (optional) <input class="text-input" name="displayName" maxlength="40" autocomplete="off" /></label>
        <label class="beginner-choice"><input type="checkbox" name="allowIndex" /> Allow search engines to index this profile</label>
        <button type="submit" class="btn btn-primary">Save portfolio settings</button>
        <button type="button" class="btn btn-sm" data-portfolio-unpublish>Unpublish</button>
        <p class="muted" data-portfolio-status role="status"></p>
      </form>
    `;
  }

  function bindPortfolio(root) {
    const form = root && root.querySelector('[data-portfolio-form]');
    if (!form) return;
    const status = form.querySelector('[data-portfolio-status]');
    fetch('/api/portfolio', { credentials: 'same-origin' }).then((res) => res.json()).then((data) => {
      if (!data || !data.ok) {
        status.textContent = (data && data.error) || 'Sign in to manage a public portfolio.';
        return;
      }
      form.published.checked = data.published === true;
      form.handle.value = data.handle || '';
      form.displayName.value = data.displayName || '';
      form.allowIndex.checked = data.allowIndex === true;
      if (data.published && data.handle) {
        status.innerHTML = `Public page: <a href="/u/${escapeHtml(data.handle)}">/u/${escapeHtml(data.handle)}</a>`;
      }
    }).catch(() => {
      status.textContent = 'Portfolio settings are unavailable.';
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          published: form.published.checked,
          handle: form.handle.value,
          displayName: form.displayName.value,
          allowIndex: form.allowIndex.checked
        })
      });
      const data = await res.json().catch(() => ({}));
      status.textContent = res.ok ? 'Portfolio settings saved.' : ((data && data.error) || 'Save failed closed.');
    });
    form.querySelector('[data-portfolio-unpublish]')?.addEventListener('click', async () => {
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: false, handle: form.handle.value, displayName: form.displayName.value, allowIndex: false })
      });
      const data = await res.json().catch(() => ({}));
      form.published.checked = false;
      form.allowIndex.checked = false;
      status.textContent = res.ok ? 'Profile unpublished.' : ((data && data.error) || 'Unpublish failed closed.');
    });
  }

  function renderPublicProfile(profile) {
    if (!profile) return '<section class="panel"><h1>Profile not found</h1></section>';
    const name = profile.displayName ? `<p>${escapeHtml(profile.displayName)}</p>` : '';
    const rows = (profile.completions || []).map((item) => `<li>${escapeHtml(item.label)}</li>`).join('');
    const runs = (profile.runs || []).map((item) => `<li><a href="${escapeHtml(item.url)}">${escapeHtml(item.label)}</a></li>`).join('');
    return `
      <section class="panel" data-public-profile>
        <div class="eyebrow">PUBLIC PORTFOLIO</div>
        <h1>${escapeHtml(profile.handle)}</h1>
        ${name}
        <p class="muted">This page lists only server-verified completions. It is a completion record, not a certification. Control Mapping Targets only — not a certification.</p>
        <h2>Verified completions</h2>
        <ul>${rows || '<li>No server-verified completions yet.</li>'}</ul>
        <h2>Verified GitHub runs</h2>
        <ul>${runs || '<li>No linked verified GitHub runs.</li>'}</ul>
      </section>
    `;
  }

  return { renderFaq, renderGlossary, renderAbout, renderPlacement, renderPortfolioSettings, bindPortfolio, renderPublicProfile, bind, FAQS, recommend, TASKS };
})();
