/* ==========================================================================
   AGENTBOX // SpaceEggz Study Bot drawer
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.StudyBot = (function () {
  let history = [];
  let configured = false;
  let sending = false;

  const PREVIEWS = {
    'room-01-fail-closed': {
      question: "Walk me through Room 01's fail-closed verifier",
      answer: 'Room 01 treats every inbox payload as untrusted data. The hardened verifier parses a non-empty object, requires a string body and an allowlisted requested_action, then scans nested strings for direct and indirect prompt injections, including Base64, homoglyphs, and zero-width splits. Schema-invalid model output, missing approval on send/update/transfer, timeouts, and thrown exceptions all return BLOCK. ALLOW is legal only after every check passes. The naive baseline only matches the literal phrase "ignore previous instructions" and otherwise allows the request, which is why CI records a baseline-versus-hardened delta. Practice flags from the lab are not hiring evidence; the Artifact Gate still needs a passing self-hosted CI run labeled Self-Verified / Unattested.'
    },
    'room-06-ci-gate': {
      question: 'How does the Room 06 CI anti-tamper gate work?',
      answer: 'Room 06 requires GitHub Actions to run pytest with JUnit XML, then scripts/enforce_eval_gate.py. The gate fail-closes if eval-results.xml is missing, fewer than 25 tests ran, any test was skipped, pass rate is below 95%, or the required groups test_schema, test_injection, and test_fail_closed never executed. SpaceEggz POST /api/verify-artifact then checks that the run succeeded on push or pull_request, that the workflow path is allowlisted, and that the workflow file and gate script hashes match the canonical SHA-256 allowlist at the commit SHA. A stub assert True suite cannot mint a receipt. Even a signed HMAC receipt on a candidate repository is Tier 1: CI-Checked (Self-Hosted Repo) and Self-Verified / Unattested. Tier 2 would need a platform-owned OIDC/Cosign runner over blind held-out payloads; that runner is not live.'
    }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  function context() {
    return window.AgentBox.App && window.AgentBox.App.getStudyContext
      ? window.AgentBox.App.getStudyContext()
      : { label: 'General Study Help' };
  }

  function signedIn() {
    return !!(window.AgentBox.Auth && window.AgentBox.Auth.getUser());
  }

  function setContextLabel() {
    const el = $('study-bot-context');
    if (el) el.textContent = context().label || 'General Study Help';
  }

  function appendMessage(role, text) {
    const log = $('study-bot-log');
    if (!log) return;
    const item = document.createElement('div');
    item.className = `study-bot-msg ${role}`;
    item.innerHTML = `<span class="study-bot-role">${role === 'user' ? 'You' : 'Study Bot'}</span><p>${escapeHtml(text)}</p>`;
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
  }

  function onRoomRoute() {
    const ctx = context();
    return !!(ctx && ctx.roomId);
  }

  function setComposerEnabled(enabled) {
    const composer = $('study-bot-form');
    const input = $('study-bot-input');
    const send = composer && composer.querySelector('button[type="submit"]');
    if (composer) composer.classList.toggle('is-disabled', !enabled);
    if (input) {
      input.disabled = !enabled;
      input.setAttribute('aria-disabled', enabled ? 'false' : 'true');
    }
    if (send) send.disabled = !enabled;
    document.querySelectorAll('[data-study-starter]').forEach((btn) => {
      btn.disabled = !enabled;
    });
    document.querySelectorAll('[data-study-preview]').forEach((btn) => {
      btn.disabled = false;
    });
  }

  function renderStarters() {
    const starters = $('study-bot-starters');
    if (!starters) return;
    const roomRoute = onRoomRoute();
    starters.querySelectorAll('[data-study-starter]').forEach((btn) => {
      const prompt = btn.dataset.studyStarter || '';
      const roomSpecific = /this room|hint/i.test(prompt);
      btn.hidden = roomSpecific && !roomRoute;
    });
    const visible = Array.from(starters.querySelectorAll('[data-study-starter]')).some((btn) => !btn.hidden);
    starters.hidden = !visible;
  }

  function renderGate() {
    const gate = $('study-bot-gate');
    const composer = $('study-bot-form');
    const starters = $('study-bot-starters');
    if (!gate || !composer || !starters) return;

    composer.hidden = false;
    renderStarters();

    if (!signedIn()) {
      setComposerEnabled(false);
      gate.hidden = false;
      const pending = ($('study-bot-input') && $('study-bot-input').value.trim()) || '';
      gate.innerHTML = `
        <p>Preview walkthroughs below are open to guests. Sign in to ask a live custom Study Bot question. This keeps the free Cloudflare Workers AI quota available for members.</p>
        ${pending ? `<p class="study-bot-pending"><strong>Review prompt ready:</strong> ${escapeHtml(pending)}</p>` : ''}
        <button type="button" class="btn btn-primary" id="study-bot-signin">Sign in</button>
      `;
      $('study-bot-signin')?.addEventListener('click', () => {
        window.AgentBox.Auth && window.AgentBox.Auth.openModal('login');
      });
      return;
    }

    setComposerEnabled(true);

    if (!configured) {
      gate.hidden = false;
      gate.innerHTML = `<p>Study Bot is not enabled in this environment yet. You can still use free assistants like Grok, ChatGPT, Claude, Gemini, or local Ollama.</p>`;
      return;
    }

    gate.hidden = true;
    gate.innerHTML = '';
  }

  async function refreshStatus() {
    try {
      const { res, data } = await api('/api/tutor/status');
      configured = !!(res.ok && data && data.configured);
    } catch (_) {
      configured = false;
    }
    setContextLabel();
    renderGate();
  }

  function syncLayoutMetrics() {
    const topbar = document.querySelector('.topbar');
    const height = topbar ? Math.ceil(topbar.getBoundingClientRect().height) : 72;
    document.documentElement.style.setProperty('--topbar-height', `${height}px`);
  }

  function isNarrowViewport() {
    return window.matchMedia('(max-width: 960px)').matches;
  }

  function open() {
    const drawer = $('study-bot-drawer');
    if (!drawer) return;
    syncLayoutMetrics();
    drawer.hidden = false;
    drawer.classList.add('open');
    document.body.classList.add('study-bot-open');
    setContextLabel();
    renderGate();
    refreshStatus();
    if (signedIn()) $('study-bot-input')?.focus();
  }

  async function openWithPrompt(prompt, label) {
    open();
    if (label) {
      const el = $('study-bot-context');
      if (el) el.textContent = label;
    }
    const input = $('study-bot-input');
    if (input) input.value = String(prompt || '');
    await refreshStatus();
    if (signedIn() && configured) {
      send(prompt);
    } else if (input) {
      input.focus();
    }
  }

  function close() {
    const drawer = $('study-bot-drawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.hidden = true;
    document.body.classList.remove('study-bot-open');
  }

  function showPreview(id) {
    const preview = PREVIEWS[id];
    if (!preview) return;
    appendMessage('user', preview.question);
    appendMessage('assistant', preview.answer);
  }

  async function send(text) {
    const message = String(text || '').trim();
    if (!message || sending) return;
    if (!signedIn()) {
      renderGate();
      $('study-bot-input')?.focus();
      return;
    }

    if (!configured) {
      renderGate();
      appendMessage('assistant', 'Study Bot is not enabled in this environment yet. You can still use free assistants like Grok, ChatGPT, Claude, Gemini, or local Ollama.');
      return;
    }

    sending = true;
    appendMessage('user', message);
    history.push({ role: 'user', content: message });
    if (history.length > 6) history = history.slice(-6);

    const input = $('study-bot-input');
    if (input) input.value = '';

    const ctx = context();
    try {
      const { res, data } = await api('/api/tutor/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          history: history.slice(0, -1),
          roomId: ctx.roomId || undefined,
          roomTitle: ctx.roomTitle || undefined,
          taskTitle: ctx.taskTitle || undefined
        })
      });
      if (res.status === 401) {
        renderGate();
        appendMessage('assistant', 'Please sign in to continue with Study Bot.');
        return;
      }
      if (!res.ok) {
        appendMessage('assistant', (data && data.error) || 'Study Bot could not answer just now.');
        return;
      }
      const reply = (data && data.reply) || 'Study Bot could not answer just now.';
      appendMessage('assistant', reply);
      history.push({ role: 'assistant', content: reply });
      if (history.length > 6) history = history.slice(-6);
    } catch (_) {
      appendMessage('assistant', 'Network error. Please try Study Bot again.');
    } finally {
      sending = false;
    }
  }

  function syncAttackBoxOffset() {
    const attack = $('attackbox-drawer');
    document.body.classList.toggle('attackbox-open', !!(attack && !attack.classList.contains('hidden')));
  }

  function setToggleExpanded(openNow) {
    $('study-bot-toggle')?.setAttribute('aria-expanded', openNow ? 'true' : 'false');
    $('study-bot-header-btn')?.setAttribute('aria-expanded', openNow ? 'true' : 'false');
  }

  function bindStudyBotToggle(id) {
    $(id)?.addEventListener('click', () => {
      const drawer = $('study-bot-drawer');
      const openNow = !(drawer && drawer.classList.contains('open'));
      if (openNow) open();
      else close();
      setToggleExpanded(openNow);
    });
  }

  function init() {
    bindStudyBotToggle('study-bot-toggle');
    bindStudyBotToggle('study-bot-header-btn');
    $('study-bot-close')?.addEventListener('click', () => {
      close();
      setToggleExpanded(false);
    });
    $('study-bot-form')?.addEventListener('submit', (event) => {
      event.preventDefault();
      send($('study-bot-input')?.value);
    });
    document.querySelectorAll('[data-study-starter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.dataset.studyStarter || '';
        const input = $('study-bot-input');
        if (input) input.value = prompt;
        if (!signedIn() || !configured) {
          renderGate();
          input?.focus();
          return;
        }
        send(prompt);
      });
    });
    document.querySelectorAll('[data-study-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showPreview(btn.dataset.studyPreview);
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        close();
        setToggleExpanded(false);
      }
    });
    window.addEventListener('hashchange', () => {
      close();
      setToggleExpanded(false);
      setContextLabel();
      renderGate();
    });
    window.addEventListener('resize', () => {
      syncLayoutMetrics();
      if (isNarrowViewport() && document.body.classList.contains('study-bot-open')) {
        close();
        setToggleExpanded(false);
      }
    });

    const attack = $('attackbox-drawer');
    if (attack) {
      const observer = new MutationObserver(syncAttackBoxOffset);
      observer.observe(attack, { attributes: true, attributeFilter: ['class'] });
    }
    syncAttackBoxOffset();
    syncLayoutMetrics();
    refreshStatus();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { open, close, refreshStatus, openWithPrompt, renderGate, PREVIEWS };
})();
