/* SpaceEggz // Lightweight renderer for policy, glossary, placement, and practice lessons. */
(function () {
  const path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function registry() {
    return window.AgentBox && window.AgentBox.ROOM_REGISTRY;
  }

  function builderDoneLine(roomId) {
    if (roomId === 'builder-02') return BUILDER02_DONE_LINE;
    if (roomId === 'builder-08') return BUILDER08_DONE_LINE;
    if (/^builder-0[3-7]$/.test(String(roomId || ''))) return BUILDER_CI_DONE_LINE;
    return '';
  }

  function lessonDisclaimer(room) {
    const text = (room && room.disclaimer) || '';
    if (!room || !/^builder-0[3-8]$/.test(String(room.id || ''))) return text;
    return text
      .replace(
        ' The only completion step is a verified GitHub Actions run of your own passing implementation of templates/builder-03-evals with at least 21 cases, including a baseline regression check.',
        ' A passing implementation of templates/builder-03-evals needs at least 21 cases, including a baseline regression check.'
      )
      .replace(
        / The only completion step is a verified GitHub Actions run of your own passing implementation of templates\/builder-0[4-8]-[a-z0-9-]+\./,
        ''
      )
      .replace(' Concept checks and the browser lab are optional practice.', '');
  }

  function builderFolder(roomId) {
    return {
      'builder-03': 'templates/builder-03-evals/',
      'builder-04': 'templates/builder-04-memory/',
      'builder-05': 'templates/builder-05-mcp-server/',
      'builder-06': 'templates/builder-06-orchestration/',
      'builder-07': 'templates/builder-07-tracing/',
      'builder-08': 'templates/builder-08-deploy/'
    }[roomId] || '';
  }

  const BUILDER02_DONE_LINE = 'This lesson is done when the server accepts your three concept checks and your browser lab. There is no GitHub step.';
  const BUILDER_CI_DONE_LINE = 'Done means a verified GitHub Actions run. Concept checks and the browser lab are optional practice and do not complete this lesson.';
  const BUILDER08_DONE_LINE = 'Done means the container passes the tests in a verified CI run. It is not a service deployed for real users. Concept checks and the browser lab are optional practice and do not complete this lesson.';
  const BUILDER_CI_PLAN_REMAINDER = 'This is not Cosign-attested hiring evidence, and ROOM-00 stays reachable without it.';
  const BUILDER_SETUP_ALLOWLIST = 'You may keep <code>README.md</code>, and you may add <code>LICENSE</code>, <code>.gitignore</code>, <code>.gitattributes</code>, and notes under <code>docs/</code> whose names end in <code>.md</code>, <code>.png</code>, <code>.jpg</code>, <code>.svg</code>, or <code>.txt</code>. Other extra files fail verification with a 422.';
  const BUILDER_SETUP_VERIFY_NOTE = 'Verification uses the same practice CI checks as the other Builder lessons: a public repository, a matching pinned workflow hash, the <code>eval-results</code> JUnit artifact, the exact required test IDs, and zero skips and failures. It does not check SLSA provenance or a Cosign signature.';
  const BUILDER_SETUP_LABS = {
    'builder-03': {
      code: 'BUILDER-03',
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
      code: 'BUILDER-04',
      attr: 'data-builder-04-setup',
      folder: 'templates/builder-04-memory',
      workflow: '.github/workflows/builder-04-memory.yml',
      workflowFile: 'builder-04-memory.yml',
      impl: 'memory.py',
      unchanged: 'Leave <code>tests/test_memory.py</code>, <code>required_tests.json</code>, <code>scripts/check_required_tests.py</code>, and <code>package.json</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4, runs the tamper check, and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_memory.py',
      extra: BUILDER_SETUP_VERIFY_NOTE
    },
    'builder-05': {
      code: 'BUILDER-05',
      attr: 'data-builder-05-setup',
      folder: 'templates/builder-05-mcp-server',
      workflow: '.github/workflows/builder-05-mcp.yml',
      workflowFile: 'builder-05-mcp.yml',
      impl: 'server.mjs',
      unchanged: 'Leave <code>tests/server.test.mjs</code>, <code>required_tests.json</code>, <code>scripts/check_required_tests.mjs</code>, and <code>package.json</code> unchanged.',
      localLead: 'The template workflow uses Node 22, runs the tamper check, and then runs the required test file. The workflow does not run npm install:',
      commands: 'node scripts/check_required_tests.mjs\nnode --test tests/server.test.mjs',
      extra: BUILDER_SETUP_VERIFY_NOTE
    },
    'builder-06': {
      code: 'BUILDER-06',
      attr: 'data-builder-06-setup',
      folder: 'templates/builder-06-orchestration',
      workflow: '.github/workflows/builder-06-orchestration.yml',
      workflowFile: 'builder-06-orchestration.yml',
      impl: 'triad.py',
      unchanged: 'Leave <code>tests/test_orchestration.py</code>, <code>required_tests.json</code>, and <code>scripts/check_required_tests.py</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4, runs the tamper check, and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_orchestration.py',
      extra: BUILDER_SETUP_VERIFY_NOTE
    },
    'builder-07': {
      code: 'BUILDER-07',
      attr: 'data-builder-07-setup',
      folder: 'templates/builder-07-tracing',
      workflow: '.github/workflows/builder-07-tracing.yml',
      workflowFile: 'builder-07-tracing.yml',
      impl: 'tracing.py',
      unchanged: 'Leave <code>tests/test_tracing.py</code>, <code>required_tests.json</code>, and <code>scripts/check_required_tests.py</code> unchanged.',
      localLead: 'The template workflow installs pytest 8.3.4, runs the tamper check, and then runs the required test file:',
      commands: 'python -m pip install pytest==8.3.4\npython scripts/check_required_tests.py\npython -m pytest -v tests/test_tracing.py',
      extra: BUILDER_SETUP_VERIFY_NOTE
    },
    'builder-08': {
      code: 'BUILDER-08',
      attr: 'data-builder-08-setup',
      folder: 'templates/builder-08-deploy',
      workflow: '.github/workflows/builder-08-deploy.yml',
      workflowFile: 'builder-08-deploy.yml',
      impl: 'server.mjs',
      unchanged: 'Leave <code>tests/server.test.mjs</code>, <code>required_tests.json</code>, <code>scripts/check_required_tests.mjs</code>, <code>Dockerfile</code>, and <code>package.json</code> unchanged.',
      localLead: 'The template workflow uses Node 22, runs the tamper check, builds the digest-pinned container, starts that container, checks <code>/health</code> and <code>/v1/run</code>, and then runs the required test file. The workflow does not run npm install. Docker is required for the GitHub Actions job:',
      commands: 'node scripts/check_required_tests.mjs\ndocker build -t spaceeggz-builder-08 .\nnode --test tests/server.test.mjs',
      extra: 'Locally, <code>node --test tests/server.test.mjs</code> uses Docker when <code>docker --version</code> succeeds. If Docker is not installed, the container health test starts a local Node server instead. A GitHub Actions run of this workflow still needs Docker, because the workflow always builds and runs the container. ' + BUILDER_SETUP_VERIFY_NOTE
    }
  };

  function builderSetupHtml(roomId) {
    if (window.AgentBox.BuilderHandsOn && typeof window.AgentBox.BuilderHandsOn.setupHtml === 'function') {
      return window.AgentBox.BuilderHandsOn.setupHtml(roomId);
    }
    const spec = BUILDER_SETUP_LABS[roomId];
    if (!spec) return '';
    const href = `https://github.com/WestRocky/spaceeggz/tree/main/${spec.folder}`;
    const extra = spec.extra ? `\n        <p>${spec.extra}</p>` : '';
    return `
      <section class="panel" data-builder-setup ${spec.attr}>
        <h2>Set up your repo</h2>
        <p>The ${spec.code} starter is the folder <code>${spec.folder}</code> inside <a href="${href}" target="_blank" rel="noopener noreferrer">WestRocky/spaceeggz on GitHub</a>.</p>
        <ol class="start-plain-list">
          <li>Copy every file from that folder, including <code>${spec.workflow}</code>.</li>
          <li>Create a new public GitHub repository. Put the copied files at the root of that repository, so <code>${spec.impl}</code> and <code>${spec.workflow}</code> are at the top level.</li>
          <li>Leave <code>${spec.workflow}</code> unchanged. Verification hashes that workflow at the run head commit and requires the hash to match the lesson template.</li>
          <li>Implement <code>${spec.impl}</code>. ${spec.unchanged} ${BUILDER_SETUP_ALLOWLIST}</li>
          <li>From the repository root, run the tests locally. ${spec.localLead}
            <pre class="prerender-starter"><code>${spec.commands}</code></pre>
            A fresh copy fails these tests until you implement <code>${spec.impl}</code>. A passing local run is practice. The lesson completes only after a verified GitHub Actions run.</li>
          <li>Commit and push to <code>main</code>. Open the successful Actions run for <code>${spec.workflowFile}</code>.</li>
          <li>Submit that run URL on this lesson in the form <code>https://github.com/&lt;owner&gt;/&lt;repo&gt;/actions/runs/&lt;run_id&gt;</code>. The repository must be public.</li>
        </ol>${extra}
      </section>`;
  }

  function builderChecklist(roomId) {
    const folder = builderFolder(roomId);
    if (!folder) return '';
    const n = roomId.slice(-2);
    const solved = (((window.AgentBox.Store && window.AgentBox.Store.getState()) || {}).solvedQuestions) || {};
    const questionsDone = [`bld${n}-q1`, `bld${n}-q2`, `bld${n}-q3`].every((id) => solved[id]);
    const labDone = !!solved[`bld${n}-lab`];
    const ciDone = !!solved[`bld${n}-ci`];
    const href = `https://github.com/WestRocky/spaceeggz/tree/main/${folder.replace(/\/$/, '')}`;
    return `
      <section class="panel" data-builder-completion-checklist="${escapeHtml(roomId)}">
        <div class="eyebrow">HOW TO COMPLETE THIS LESSON</div>
        <ol class="start-plain-list">
          <li data-check-step="ci">Verify a GitHub Actions run of your copy of the lesson template. Status: ${ciDone ? 'complete' : 'not complete'}.</li>
        </ol>
        <p class="muted" data-optional-practice>Optional practice. Doesn't complete this lesson. Concept checks: ${questionsDone ? 'recorded' : 'not recorded'}. Browser lab: ${labDone ? 'recorded' : 'not recorded'}.</p>
        <p><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Open ${escapeHtml(folder)} on GitHub</a></p>
      </section>
      ${roomId === 'builder-03' ? '<p data-builder-03-foundations-p5>If you are new to git push or GitHub Actions, follow the <a href="/foundations#p5">Foundations Git and Actions steps (P5)</a>.</p>' : ''}
      ${builderSetupHtml(roomId)}
    `;
  }

  function renderPractice(roomId) {
    const room = registry() && registry().roomById(roomId);
    const content = ((window.AgentBox.DATA && window.AgentBox.DATA.rooms) || []).find((item) => item.id === roomId) || {};
    if (!room) return '<section class="panel"><h1>Page not found</h1></section>';
    const lab = String(room.labId || '').startsWith('builder-')
      ? (window.AgentBox.BuilderHandsOn ? window.AgentBox.BuilderHandsOn.render(room.labId) : '')
      : (window.AgentBox.BeginnerHandsOn ? window.AgentBox.BeginnerHandsOn.render(room.labId) : '');
    const plan = registry() && typeof registry().gradingPlanFor === 'function' ? registry().gradingPlanFor(roomId) : null;
    const tasks = (content.tasks || []).map((task, idx) => `
      <section class="panel">
        <h2>${escapeHtml(task.title)}</h2>
        ${plan ? `<p class="muted" data-task-grade-kind="${plan.ciLabel === 'CI attestation gate' && idx === content.tasks.length - 1 ? 'ci' : 'server'}">${escapeHtml(plan.ciLabel === 'CI attestation gate' && idx === content.tasks.length - 1 ? plan.ciLabel : plan.practiceLabel)}</p>` : ''}
        <div>${task.intel || ''}</div>
        ${(task.questions || []).filter((q) => q.type === 'mcq').map((q) => `
          <article class="panel">
            <p id="prompt-${escapeHtml(q.id)}">${escapeHtml(q.prompt)}</p>
            <div class="mcq-options" role="group" aria-labelledby="prompt-${escapeHtml(q.id)}">
            ${(q.options || []).map((opt, idx) => `<button type="button" class="btn btn-sm" data-mcq-qid="${escapeHtml(q.id)}" data-mcq-idx="${idx}">${escapeHtml(opt)}</button>`).join('')}
            </div>
            <p class="mcq-grade-status" data-mcq-result="${escapeHtml(q.id)}" role="status" aria-live="polite"></p>
          </article>
        `).join('')}
      </section>
    `).join('');
    return `
      <section class="page-header">
        <div>
          <div class="eyebrow">${escapeHtml(room.code)}</div>
          <h1>${escapeHtml(room.code)}: ${escapeHtml(room.title)}</h1>
          <p class="muted">${escapeHtml(room.summary)}</p>
          ${builderDoneLine(roomId) ? `<p data-builder-done="${escapeHtml(roomId)}">${escapeHtml(builderDoneLine(roomId))}</p>` : ''}
          ${roomId === 'beginner-02' && window.AgentBox.BeginnerHandsOn && window.AgentBox.BeginnerHandsOn.harnessGloss ? `<p data-beginner02-harness-gloss>${escapeHtml(window.AgentBox.BeginnerHandsOn.harnessGloss)}</p>` : ''}
          ${room.disclaimer ? `<p>${escapeHtml(lessonDisclaimer(room))}</p>` : ''}
          ${builderFolder(roomId) ? `<p data-repo-allowlist>${escapeHtml((registry() && ((registry().repoAllowlistSentenceFor && registry().repoAllowlistSentenceFor(roomId)) || registry().repoAllowlistSentence)) || '')}</p>` : ''}
          ${plan ? `<p class="muted" data-grading-plan="${escapeHtml(room.id)}">${escapeHtml(/^builder-0[3-8]$/.test(roomId) ? BUILDER_CI_PLAN_REMAINDER : plan.summary)}</p>` : ''}
          ${roomId === 'builder-01' ? '<p data-builder01-grading-scope>Grading uses a deterministic practice model. Except the optional BUILDER-LIVE lab, nothing graded on SpaceEggz calls OpenAI, Anthropic, or any other live model. Optional local Ollama practice is unverified and is not graded.</p>' : ''}
        </div>
      </section>
      ${roomId === 'builder-01' ? '<section class="panel" data-foundations-skip-note><p>This BUILDER-01 lab runs in the browser. It needs only the Beginner loop from BEGINNER-01 through BEGINNER-03. Python, pytest, Pydantic, HTTP, Git, and CI are not required for BUILDER-01 or BUILDER-02. <a href="/foundations">Open the Foundations walkthrough</a>.</p><p>Python, pytest, Pydantic, HTTP, Git, and CI are needed from BUILDER-03, the first Builder lab that uses a local Python repository and a GitHub Actions workflow. Complete the Foundations walkthrough before BUILDER-03. Foundations is ungraded. If you skip it and the first local pytest run in BUILDER-03 fails, the Foundations walkthrough is the place to go back to. <a href="/foundations">Open the Foundations walkthrough</a>.</p></section>' : ''}
      ${roomId === 'builder-01' ? `<section class="panel" data-builder01-tool-arg-safety><p>${escapeHtml((registry() && registry().builder01ToolArgSafetyNote) || '')}</p><p data-builder01-schema-guidance>${escapeHtml((registry() && registry().builder01SchemaGuidanceSentence) || '')}</p><p class="muted" data-builder01-optional-tool-arg-walkthrough>${escapeHtml((registry() && registry().builder01OptionalToolArgWalkthrough) || '')}</p></section>` : ''}
      ${window.AgentBox && typeof window.AgentBox.renderLessonWalkthroughHtml === 'function' ? window.AgentBox.renderLessonWalkthroughHtml(roomId) : ''}
      ${builderChecklist(roomId)}
      ${builderFolder(roomId) ? `<section class="panel" data-verified-run-looks-like="${escapeHtml(roomId)}"><h2>What a verified run looks like</h2><p>No public example run is published yet. The verifier checks that the repository is public, the pinned workflow hash at the run <code>head_sha</code> matches the template, the <code>eval-results</code> JUnit artifact is present, the exact required test IDs are present, skips and failures are zero, and the run is a recent successful run. After success, the lesson is marked complete from that verified CI run. That completion is not a certification. Control Mapping Targets only — not a certification.</p><p data-changed-files-record>${escapeHtml((registry() && registry().changedFilesRecordSentence) || '')}</p></section>` : ''}
      ${tasks}
      <section class="panel">${lab}</section>
      ${roomId === 'builder-02' ? '<section class="panel" data-builder-02-next><p><strong>Next: BUILDER-03.</strong> BUILDER-03 is the first lab that needs a public GitHub repo and a GitHub Actions run. If you have not done the Git and Actions steps, open the <a href="/foundations#p5">Foundations walkthrough</a>.</p></section>' : ''}
      <p><a class="btn btn-primary" href="/learning-path">Open the learning path →</a></p>
      ${registry() && typeof registry().trackNextFooterHtml === 'function' ? registry().trackNextFooterHtml(path) : ''}
    `;
  }

  function syncNavActive() {
    const registryApi = registry();
    const view = registryApi && typeof registryApi.navViewForPath === 'function'
      ? registryApi.navViewForPath(path)
      : null;
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      const on = !!view && btn.dataset.view === view;
      btn.classList.toggle('active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function bindMobileNav() {
    const toggle = document.getElementById('nav-toggle');
    const nav = document.getElementById('primary-nav');
    if (!toggle || !nav || toggle.dataset.bound === '1') return;
    toggle.dataset.bound = '1';
    toggle.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function render() {
    const main = document.getElementById('main-content');
    if (!main) return;
    syncNavActive();
    bindMobileNav();
    // Production room pages keep the prerendered brief. This lite renderer
    // does not rewrite /room/00 through /room/09, so scope, Builds on, and
    // jargon lines stay as the static HTML already published them.
    if (/^\/room\/0[0-9]$/.test(path)) return;
    const pages = window.AgentBox.SitePages;
    if (path === '/privacy' || path === '/terms' || path === '/contact') {
      const fallback = document.querySelector('[data-route-fallback]');
      if (fallback) return;
    }
    if (path === '/faq' && pages) main.innerHTML = pages.renderFaq();
    else if (path === '/about' && pages) main.innerHTML = pages.renderAbout();
    else if (path === '/glossary' && pages) main.innerHTML = pages.renderGlossary();
    else if (path === '/placement' && pages) {
      main.innerHTML = pages.renderPlacement();
      pages.bind(main);
    } else if (path === '/portfolio' && pages) {
      main.innerHTML = pages.renderPortfolioSettings();
      pages.bindPortfolio(main);
    } else if (/^\/u\/[A-Za-z0-9._-]+$/.test(path) && pages) {
      const handle = path.slice(3);
      main.innerHTML = '<section class="panel"><p class="muted">Loading public profile…</p></section>';
      const setRobots = (noindex) => {
        let robots = document.querySelector('meta[name="robots"]');
        if (noindex) {
          if (!robots) {
            robots = document.createElement('meta');
            robots.name = 'robots';
            document.head.appendChild(robots);
          }
          robots.content = 'noindex,nofollow';
          return;
        }
        if (robots) robots.remove();
      };
      setRobots(true);
      fetch(`/api/u/${encodeURIComponent(handle)}`).then((res) => res.json()).then((data) => {
        const profile = data && data.profile;
        main.innerHTML = pages.renderPublicProfile(profile);
        setRobots(!(profile && profile.allowIndex === true));
      }).catch(() => {
        main.innerHTML = pages.renderPublicProfile(null);
        setRobots(true);
      });
    } else if (path === '/beginner' || path === '/builder') {
      const track = path.slice(1);
      const rooms = registry() ? registry().roomsForTrack(track) : [];
      main.innerHTML = `<section class="panel"><h1>${escapeHtml(track === 'builder' ? 'Builder Track' : 'Beginner Track')}</h1>${track === 'builder' ? '<p data-builder-finish-rule>BUILDER-01 and 02 finish in the browser. BUILDER-03 through 08 finish only after a verified GitHub Actions run.</p>' : ''}<ol>${rooms.map((room) => `<li><a href="${escapeHtml(room.routes.room)}">${escapeHtml(room.code)}: ${escapeHtml(room.title)}</a></li>`).join('')}</ol>${track === 'builder' ? '<p data-builder-live-optional><a href="/builder/live">BUILDER-LIVE: Call a Pinned Open Model in CI</a> — Optional extra. Your agent calls a pinned small open model in your own GitHub Actions run. This extra is not required to finish Builder.</p>' : ''}${track === 'builder' ? `<p data-builder-attack-map>${escapeHtml((registry() && registry().builderIndexAttackMap) || '')}</p>` : ''}</section>` + (track === 'builder' ? '<section class="panel" data-completion-records><p class="muted">Loading completion records…</p></section>' : '');
      if (track === 'builder') {
        fetch('/api/completion-records', { credentials: 'same-origin' }).then((res) => res.json()).then((data) => {
          const box = main.querySelector('[data-completion-records]');
          if (!box) return;
          const records = (data && data.records) || [];
          if (!records.length) {
            box.innerHTML = '<p>No completion record is issued yet. A record appears only after every required lesson is server-verified. A completion record is not a certification. Control Mapping Targets only — not a certification.</p>';
            return;
          }
          box.innerHTML = records.map((record) => `<article class="panel"><h2>${escapeHtml(record.title)}</h2><p>${escapeHtml(record.standing)}</p><p>${escapeHtml(record.disclaimer)}</p>${record.prerequisiteNote ? `<p>${escapeHtml(record.prerequisiteNote)}</p>` : ''}${record.changedFilesNote ? `<p>${escapeHtml(record.changedFilesNote)}</p>` : ''}</article>`).join('');
        }).catch(() => {
          const box = main.querySelector('[data-completion-records]');
          if (box) box.innerHTML = '<p>Completion records are unavailable. Nothing was issued.</p>';
        });
      }
    } else if (/^\/beginner\/0[1-3]$/.test(path)) {
      renderPractice(`beginner-0${path.slice(-1)}`);
      main.innerHTML = renderPractice(`beginner-0${path.slice(-1)}`);
    } else if (/^\/builder\/0[1-8]$/.test(path)) {
      main.innerHTML = renderPractice(`builder-0${path.slice(-1)}`);
    } else if (path === '/builder/live') {
      const fallback = document.querySelector('[data-route-fallback="/builder/live"]');
      if (!fallback) {
        main.innerHTML = '<section class="panel"><h1>BUILDER-LIVE: Call a Pinned Open Model in CI</h1><p>Optional Builder extra. Open this page from the Builder index.</p></section>';
      }
      const solved = (((window.AgentBox.Store && window.AgentBox.Store.getState()) || {}).solvedQuestions) || {};
      const item = main.querySelector('[data-check-step="ci"]');
      if (item) item.textContent = `Verify a GitHub Actions run of your copy of the lesson template. Status: ${solved['bldlive-ci'] ? 'complete' : 'not complete'}.`;
    }
    const beginnerLab = main.querySelector('[data-beginner-hands-on]');
    if (beginnerLab && window.AgentBox.BeginnerHandsOn) {
      window.AgentBox.BeginnerHandsOn.bind(main, beginnerLab.dataset.beginnerHandsOn, render);
    }
    const builderLab = main.querySelector('[data-builder-hands-on]');
    if (builderLab && window.AgentBox.BuilderHandsOn) {
      window.AgentBox.BuilderHandsOn.bind(main, builderLab.dataset.builderHandsOn, render);
    }
    main.querySelector('[data-builder-live-ci-verify]')?.addEventListener('click', async () => {
      const input = main.querySelector('[data-builder-live-ci-url]');
      const note = main.querySelector('[data-builder-live-ci-note]');
      const value = String((input && input.value) || '').trim();
      try {
        const res = await fetch('/api/builder-ci/verify', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId: 'builder-live', runUrl: value })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data || data.ok !== true || data.verified !== true) {
          if (note) note.textContent = (data && data.error) || 'CI verification failed closed. BUILDER-LIVE is not complete.';
        } else {
          const changed = data.changedFilesNote ? ' ' + String(data.changedFilesNote) : ' Changed files not recorded';
          if (note) note.textContent = 'Verified practice CI run. This optional extra is not Cosign-attested hiring evidence.' + changed;
          const grader = window.AgentBox.GradeClient;
          if (grader && typeof grader.acceptVerifiedSolve === 'function') {
            await grader.acceptVerifiedSolve('bldlive-ci');
          }
        }
      } catch (_) {
        if (note) note.textContent = 'CI verification is unavailable. BUILDER-LIVE is not complete.';
      }
    });
    main.querySelectorAll('[data-mcq-qid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const grader = window.AgentBox.GradeClient;
        if (!grader) return;
        const result = await grader.grade({
          questionId: btn.dataset.mcqQid,
          kind: 'mcq',
          selectedIndex: Number(btn.dataset.mcqIdx)
        });
        if (result.ok && result.correct && typeof grader.acceptVerifiedSolve === 'function') {
          await grader.acceptVerifiedSolve(btn.dataset.mcqQid);
        }
        const status = main.querySelector(`[data-mcq-result="${btn.dataset.mcqQid}"]`);
        const message = result.explanation || result.error || '';
        if (status) status.textContent = message;
        else btn.insertAdjacentHTML('afterend', `<p role="status" aria-live="polite">${escapeHtml(message)}</p>`);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const grader = window.AgentBox.GradeClient;
    const store = window.AgentBox.Store;
    if (grader && typeof grader.loadVerifiedSolves === 'function' && store && typeof store.applyVerifiedSolves === 'function') {
      try {
        store.applyVerifiedSolves(await grader.loadVerifiedSolves());
      } catch (_) {
        store.applyVerifiedSolves({});
      }
    }
    render();
  });
})();
