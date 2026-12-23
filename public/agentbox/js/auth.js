/* ==========================================================================
   AGENTBOX // Account UI, session bootstrap, and cloud progress wiring
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.Auth = (function () {
  let user = null;
  let mode = 'login';

  function $(id) {
    return document.getElementById(id);
  }

  function getUser() {
    return user;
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

  function setModalError(message) {
    const el = $('auth-error');
    if (!el) return;
    el.textContent = message || '';
    el.hidden = !message;
  }

  function openModal(nextMode = 'login') {
    mode = nextMode;
    const modal = $('auth-modal');
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add('open');
    setModalError('');
    syncModeUi();
    const focusId = mode === 'register' ? 'auth-display-name' : 'auth-email';
    setTimeout(() => $(focusId) && $(focusId).focus(), 20);
  }

  function closeModal() {
    const modal = $('auth-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.hidden = true;
    setModalError('');
  }

  function syncModeUi() {
    const title = $('auth-modal-title');
    const submit = $('auth-submit');
    const nameRow = $('auth-name-row');
    const switchBtn = $('auth-switch-mode');
    if (title) title.textContent = mode === 'register' ? 'Create Operator Account' : 'Sign In to AgentBox';
    if (submit) submit.textContent = mode === 'register' ? 'Create Account' : 'Sign In';
    if (nameRow) nameRow.hidden = mode !== 'register';
    if (switchBtn) {
      switchBtn.textContent = mode === 'register'
        ? 'Already have an account? Sign in'
        : 'Need an account? Create one';
    }
  }

  function renderChrome() {
    const badge = $('account-badge');
    const sync = $('sync-indicator');
    const signInBtn = $('account-signin-btn');
    const signOutBtn = $('account-signout-btn');
    const syncInfo = window.AgentBox.CloudSync ? window.AgentBox.CloudSync.getStatus() : { status: 'guest' };

    if (badge) {
      if (user) {
        badge.hidden = false;
        badge.innerHTML = `<span class="account-dot"></span><span class="account-name">${escapeHtml(user.displayName)}</span>`;
      } else {
        badge.hidden = true;
        badge.innerHTML = '';
      }
    }

    if (sync) {
      const labels = {
        guest: 'LOCAL',
        syncing: 'SYNCING',
        synced: 'CLOUD',
        error: 'SYNC ERR',
        offline: 'OFFLINE'
      };
      sync.textContent = labels[syncInfo.status] || 'LOCAL';
      sync.dataset.status = syncInfo.status;
      sync.title = syncInfo.lastError || (user ? 'Cloud progress sync' : 'Progress saved in this browser');
    }

    if (signInBtn) signInBtn.hidden = !!user;
    if (signOutBtn) signOutBtn.hidden = !user;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function afterAuth(nextUser) {
    user = nextUser;
    window.AgentBox.CloudSync.setUser(user);
    renderChrome();
    closeModal();
    await window.AgentBox.CloudSync.pullAndMerge();
    window.AgentBox.App && window.AgentBox.App.toast(
      'Signed In',
      `Welcome, ${user.displayName}. Progress will sync to your account.`
    );
  }

  async function submitAuth(event) {
    event.preventDefault();
    setModalError('');
    const email = $('auth-email').value;
    const password = $('auth-password').value;
    const displayName = $('auth-display-name') ? $('auth-display-name').value : '';
    const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const body = mode === 'register' ? { email, password, displayName } : { email, password };

    try {
      const { res, data } = await api(path, { method: 'POST', body: JSON.stringify(body) });
      if (!res.ok) {
        setModalError((data && data.error) || 'Unable to continue.');
        return;
      }
      await afterAuth(data.user);
    } catch (_) {
      setModalError('Network error. Progress remains saved locally.');
    }
  }

  async function signOut() {
    try {
      await api('/api/auth/logout', { method: 'POST', body: '{}' });
    } catch (_) {}
    user = null;
    window.AgentBox.CloudSync.setUser(null);
    renderChrome();
    window.AgentBox.App && window.AgentBox.App.toast('Signed Out', 'You are browsing as a guest. Local progress is still saved.');
  }

  async function bootstrap() {
    renderChrome();
    try {
      const { res, data } = await api('/api/auth/me');
      if (res.ok && data.user) {
        user = data.user;
        window.AgentBox.CloudSync.setUser(user);
        renderChrome();
        await window.AgentBox.CloudSync.pullAndMerge();
      }
    } catch (_) {
      window.AgentBox.CloudSync.setUser(null);
      renderChrome();
    }
  }

  function init() {
    $('account-signin-btn')?.addEventListener('click', () => openModal('login'));
    $('account-signout-btn')?.addEventListener('click', () => signOut());
    $('auth-close-btn')?.addEventListener('click', closeModal);
    $('auth-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'auth-modal') closeModal();
    });
    $('auth-switch-mode')?.addEventListener('click', () => {
      mode = mode === 'register' ? 'login' : 'register';
      setModalError('');
      syncModeUi();
    });
    $('auth-form')?.addEventListener('submit', submitAuth);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
    bootstrap();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { getUser, renderChrome, openModal, closeModal, signOut };
})();
