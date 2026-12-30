/* ==========================================================================
   AGENTBOX // GitHub sign-in affordances and proof-of-work portfolio panel
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.GitHubPow = (function () {
  let status = {
    configured: false,
    signedIn: false,
    linked: false,
    repos: []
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

  function applyAuthChrome() {
    const block = $('auth-github-block');
    const note = $('auth-github-unconfigured');
    const available = status.configured === true;
    if (block) block.hidden = !available;
    if (note) {
      note.hidden = available;
      if (!available) {
        note.textContent = 'GitHub sign-in is unavailable on this deployment. Email and password still work.';
      }
    }
    if (typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('[data-github-oauth]').forEach((el) => { el.hidden = !available; });
    }
  }

  function repoCreateUrl() {
    return 'https://github.com/new?name=spaceeggz-agentbox-portfolio';
  }

  function renderPanel() {
    const body = $('github-pow-body');
    if (!body) return;

    if (!status.configured) {
      body.innerHTML = `
        <p class="github-pow-note">GitHub proof of work is unavailable on this deployment. Email sign-in still works. Hiring evidence still comes from a candidate-owned GitHub Actions run.</p>
      `;
      return;
    }

    if (!status.signedIn) {
      body.innerHTML = `
        <p class="github-pow-note">Sign in to link GitHub and publish proof of work.</p>
        <button type="button" class="btn btn-primary" id="github-pow-signin">Sign In</button>
      `;
      $('github-pow-signin')?.addEventListener('click', () => {
        close();
        window.AgentBox.Auth && window.AgentBox.Auth.openModal('login');
      });
      return;
    }

    const login = status.github_login ? `@${escapeHtml(status.github_login)}` : 'not linked';
    const repo = status.repo_full_name
      ? `<a href="https://github.com/${escapeHtml(status.repo_full_name)}" target="_blank" rel="noopener noreferrer">${escapeHtml(status.repo_full_name)}</a>`
      : 'none selected';
    const commit = status.last_commit_url
      ? `<a href="${escapeHtml(status.last_commit_url)}" target="_blank" rel="noopener noreferrer">latest proof-of-work commit</a>`
      : 'no sync yet';
    const repoOptions = (status.repos || []).map((item) => {
      const selected = item.full_name === status.repo_full_name ? ' selected' : '';
      return `<option value="${escapeHtml(item.full_name)}"${selected}>${escapeHtml(item.full_name)}</option>`;
    }).join('');

    body.innerHTML = `
      <div class="github-pow-steps">
        <section class="github-pow-step">
          <strong>Step 1 — Link GitHub</strong>
          <p>${status.linked ? `Linked as ${login}.` : 'Connect the GitHub account that will own your portfolio repo.'}</p>
          ${status.linked
            ? '<button type="button" class="btn btn-sm" id="github-pow-disconnect">Disconnect GitHub</button>'
            : '<a class="btn btn-github" href="/api/auth/github/start?intent=link">Link GitHub</a>'}
        </section>
        <section class="github-pow-step">
          <strong>Step 2 — Create a public repo and install the app</strong>
          <p>Create <code>spaceeggz-agentbox-portfolio</code>, then install the SpaceEggz GitHub App on just that repository.</p>
          <div class="github-pow-actions">
            <a class="btn btn-sm" href="${repoCreateUrl()}" target="_blank" rel="noopener noreferrer">Create portfolio repo</a>
            ${status.linked && status.install_url
              ? `<a class="btn btn-sm btn-cyan" href="${escapeHtml(status.install_url)}" target="_blank" rel="noopener noreferrer">Install GitHub App</a>`
              : ''}
          </div>
          ${status.installation_id ? `<p class="github-pow-meta">Installation ${escapeHtml(status.installation_id)} · repo ${repo}</p>` : ''}
          ${repoOptions ? `
            <label class="github-pow-label" for="github-pow-repo">Authorized repository</label>
            <select id="github-pow-repo" class="text-input">${repoOptions}</select>
            <button type="button" class="btn btn-sm" id="github-pow-select-repo">Use selected repo</button>
          ` : ''}
        </section>
        <section class="github-pow-step">
          <strong>Step 3 — Sync proof of work</strong>
          <p>Writes README, completed room files, and progress.json to the selected repo. Lab checkpoint answers stay off GitHub.</p>
          <div class="github-pow-actions">
            <button type="button" class="btn btn-primary github-pow-sync" id="github-pow-sync" ${status.linked && status.repo_full_name ? '' : 'disabled'}>Sync Proof of Work Now</button>
          </div>
          <label class="github-pow-toggle">
            <input type="checkbox" id="github-pow-autosync" ${status.auto_sync ? 'checked' : ''} ${status.linked ? '' : 'disabled'} />
            Auto-sync on room completion
          </label>
          <p class="github-pow-meta">Portfolio: ${repo}<br/>Latest commit: ${commit}${status.last_synced_at ? `<br/>Last synced: ${escapeHtml(status.last_synced_at)}` : ''}</p>
          <div id="github-pow-error" class="auth-error" hidden></div>
        </section>
      </div>
    `;

    $('github-pow-disconnect')?.addEventListener('click', disconnect);
    $('github-pow-select-repo')?.addEventListener('click', selectRepo);
    $('github-pow-sync')?.addEventListener('click', syncNow);
    $('github-pow-autosync')?.addEventListener('change', toggleAutoSync);
  }

  function setError(message) {
    const el = $('github-pow-error');
    if (!el) return;
    el.textContent = message || '';
    el.hidden = !message;
  }

  async function refresh() {
    try {
      const { res, data } = await api('/api/github/status');
      if (res.ok && data) status = { repos: [], ...data };
    } catch (_) {
      status = { configured: false, signedIn: false, linked: false, repos: [] };
    }
    applyAuthChrome();
    renderPanel();
    return status;
  }

  function open() {
    const modal = $('github-pow-modal');
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add('open');
    refresh();
  }

  function close() {
    const modal = $('github-pow-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.hidden = true;
  }

  async function disconnect() {
    const { res, data } = await api('/api/github/disconnect', { method: 'POST', body: '{}' });
    if (!res.ok) {
      window.AgentBox.App && window.AgentBox.App.toast('GitHub', (data && data.error) || 'Unable to disconnect.');
      return;
    }
    await refresh();
  }

  async function selectRepo() {
    const select = $('github-pow-repo');
    if (!select) return;
    const { res, data } = await api('/api/github/select-repo', {
      method: 'POST',
      body: JSON.stringify({ repo_full_name: select.value })
    });
    if (!res.ok) {
      setError((data && data.error) || 'Unable to select repository.');
      return;
    }
    await refresh();
  }

  async function syncNow() {
    setError('');
    const btn = $('github-pow-sync');
    if (btn) btn.disabled = true;
    const { res, data } = await api('/api/github/sync', { method: 'POST', body: '{}' });
    if (btn) btn.disabled = !(status.linked && status.repo_full_name);
    if (!res.ok) {
      setError((data && data.error) || 'Sync failed.');
      return;
    }
    window.AgentBox.App && window.AgentBox.App.toast('Proof of work synced', data.last_commit_url || data.repo_full_name || 'GitHub updated');
    await refresh();
  }

  async function toggleAutoSync(event) {
    const { res, data } = await api('/api/github/settings', {
      method: 'POST',
      body: JSON.stringify({ auto_sync: !!event.target.checked })
    });
    if (!res.ok) {
      event.target.checked = !event.target.checked;
      setError((data && data.error) || 'Unable to update auto-sync.');
      return;
    }
    status.auto_sync = !!event.target.checked;
  }

  function init() {
    $('github-pow-btn')?.addEventListener('click', open);
    $('github-pow-close-btn')?.addEventListener('click', close);
    $('github-pow-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'github-pow-modal') close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
    refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return { refresh, open, close, getStatus: () => status };
})();
