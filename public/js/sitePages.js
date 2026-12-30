/* SpaceEggz // About, FAQ, Glossary, and placement diagnostic views */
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
    { q: 'What is Proof of Work?', a: 'Proof of Work is a public GitHub Actions run, commit SHA, and inspectable artifacts. Local browser checkpoints are pacing tools, not hiring evidence.' },
    { q: 'Are beginner rooms CI-attested?', a: 'No. BEGINNER-01 through BEGINNER-03 and BUILDER-01 through BUILDER-08 are server-graded practice with no Cosign signature. BUILDER-03 also requires a verified GitHub Actions run of the learner template with at least 20 eval cases. That practice gate is not hiring evidence, and ROOM-00 stays reachable without Builder completion.' },
    { q: 'Can I skip rooms?', a: 'Read-only previews stay available. Submission and attestation stay sequential. The placement diagnostic recommends a starting point and does not unlock rooms.' },
    { q: 'Where is my progress saved?', a: 'Guests keep progress in this browser. Signed-in progress also saves to the SpaceEggz cloud account.' },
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
          <p class="muted">Terms used across the beginner lessons, Builder lessons, Foundations Primer, and ROOM-00 through ROOM-09. Room titles come from the canonical registry.</p>
        </div>
      </section>
      <dl class="glossary-list" data-glossary>
        ${terms.map((item) => `
          <div class="panel glossary-item">
            <dt>${escapeHtml(item.term)}</dt>
            <dd>${escapeHtml(item.definition)}${(item.rooms || []).map((roomId) => {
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
        <p>SpaceEggz is a free, hands-on AI security-engineering curriculum. Space Eggz LLC (Colorado, USA) builds and operates spaceeggz.com. Public source lives in the repositories linked below. Contact: <a href="mailto:security@spaceeggz.com">security@spaceeggz.com</a> and <a href="mailto:privacy@spaceeggz.com">privacy@spaceeggz.com</a>.</p>
        <ul>
          <li><a href="https://github.com/WestRocky/spaceeggz" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz</a> — platform UI and Pages Functions</li>
          <li><a href="https://github.com/WestRocky/agentbox-capstone-template" target="_blank" rel="noopener noreferrer">WestRocky/agentbox-capstone-template</a> — capstone template</li>
          <li><a href="https://github.com/WestRocky/spaceeggz-grader" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz-grader</a> — public blind-grader workflows</li>
          <li><a href="https://github.com/WestRocky/spaceeggz-preflight-gate" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz-preflight-gate</a> — Foundations preflight gate</li>
        </ul>
        <p>Social handles already published on this site: <a href="https://github.com/WestRocky" target="_blank" rel="noopener noreferrer">GitHub</a>, <a href="https://x.com/west7lol" target="_blank" rel="noopener noreferrer">X.com</a>, and <a href="https://www.youtube.com/@SpaceEggz-west7lol" target="_blank" rel="noopener noreferrer">YouTube</a>.</p>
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
    }
  ];

  function recommend(results) {
    if (!results['place-beginner']) return { id: 'beginner', href: '/beginner', label: 'Beginner' };
    if (!results['place-foundations']) return { id: 'foundations', href: '/foundations', label: 'Foundations' };
    if (!results['place-room00']) return { id: 'builder', href: '/builder', label: 'Builder' };
    return { id: 'room-00', href: '/room/00', label: 'ROOM-00' };
  }

  function renderPlacement() {
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">PLACEMENT // UNTIMED PRACTICAL TASKS</div>
          <h1>Placement diagnostic</h1>
          <p class="muted">Complete three short tasks. Each task is graded on the server. This diagnostic recommends Beginner, Foundations, Builder, or ROOM-00. It does not unlock rooms or skip sequential submission locks.</p>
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

  return { renderFaq, renderGlossary, renderAbout, renderPlacement, bind, FAQS, recommend, TASKS };
})();
