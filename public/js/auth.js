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

  function cloudSync() {
    return window.AgentBox && window.AgentBox.CloudSync ? window.AgentBox.CloudSync : null;
  }

  async function waitForCloudSync() {
    for (let i = 0; i < 40; i += 1) {
      const sync = cloudSync();
      if (sync) return sync;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return cloudSync();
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

  function setRecoveryOpen(open) {
    const panel = $('auth-recovery-panel');
    const btn = $('auth-forgot-btn');
    if (panel) panel.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function openModal(nextMode = 'login') {
    mode = nextMode;
    const modal = $('auth-modal');
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add('open');
    setModalError('');
    setRecoveryOpen(false);
    syncModeUi();
    const focusId = mode === 'register' ? 'auth-display-name' : 'auth-email';
    setTimeout(() => { if (!modal.hidden && $(focusId)) $(focusId).focus(); }, 20);
  }

  function closeModal() {
    const modal = $('auth-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.hidden = true;
    setModalError('');
    setRecoveryOpen(false);
  }

  function syncModeUi() {
    const title = $('auth-modal-title');
    const submit = $('auth-submit');
    const nameRow = $('auth-name-row');
    const switchBtn = $('auth-switch-mode');
    const forgotBtn = $('auth-forgot-btn');
    if (title) title.textContent = mode === 'register' ? 'Create Operator Account' : 'Sign In to SpaceEggz';
    if (submit) submit.textContent = mode === 'register' ? 'Create Account' : 'Sign In';
    if (nameRow) nameRow.hidden = mode !== 'register';
    if (forgotBtn) forgotBtn.hidden = mode === 'register';
    const signupNote = $('auth-signup-reset-note');
    if (signupNote) signupNote.hidden = mode !== 'register';
    if (mode === 'register') setRecoveryOpen(false);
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
    const githubBtn = $('github-pow-btn');
    const syncInfo = cloudSync() ? cloudSync().getStatus() : { status: 'guest' };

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
    const deleteSection = $('account-delete-section');
    if (deleteSection) deleteSection.hidden = !user;
    if (githubBtn) githubBtn.hidden = !user;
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
    const sync = await waitForCloudSync();
    if (sync) sync.setUser(user);
    renderChrome();
    closeModal();
    if (sync) await sync.pullAndMerge();
    if (window.AgentBox.Capstone) await window.AgentBox.Capstone.onAuthChanged();
    window.AgentBox.App && window.AgentBox.App.render && window.AgentBox.App.render();
    window.AgentBox.App && window.AgentBox.App.toast(
      'Signed In',
      `Welcome, ${user.displayName}. Progress will sync to your account.`
    );
    window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.refresh && window.AgentBox.GitHubPow.refresh();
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
    if (cloudSync()) cloudSync().setUser(null);
    renderChrome();
    window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.refresh && window.AgentBox.GitHubPow.refresh();
    if (window.AgentBox.Capstone) await window.AgentBox.Capstone.onAuthChanged();
    window.AgentBox.App && window.AgentBox.App.render && window.AgentBox.App.render();
    window.AgentBox.App && window.AgentBox.App.toast('Signed Out', 'You are browsing as a guest. Local progress is still saved.');
  }

  let deletingAccount = false;

  function setDeleteStatus(message, isError = false) {
    const el = $('account-delete-status');
    if (!el) return;
    el.textContent = message || '';
    el.hidden = !message;
    el.classList.toggle('is-error', isError);
  }

  async function deleteAccount() {
    if (!user || deletingAccount) return;
    const confirmed = window.confirm(
      'Delete your SpaceEggz account and all cloud data? This permanently deletes your account, sessions, synced progress, GitHub connection, capstone data, and attestations. This cannot be undone.'
    );
    if (!confirmed) return;

    deletingAccount = true;
    const btn = $('account-delete-btn');
    if (btn) btn.disabled = true;
    setDeleteStatus('Deleting your account and cloud data…');
    try {
      const { res, data } = await api('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok || !data || data.deleted !== true) {
        setDeleteStatus((data && data.error) || 'Unable to delete account. Please try again.', true);
        return;
      }
      user = null;
      if (cloudSync()) cloudSync().setUser(null);
      if ($('auth-email')) $('auth-email').value = '';
      if ($('auth-password')) $('auth-password').value = '';
      if ($('auth-display-name')) $('auth-display-name').value = '';
      renderChrome();
      setDeleteStatus('Your account and cloud data have been deleted. You are now signed out.');
      const localDialog = $('local-state-modal');
      if (localDialog && !localDialog.hidden) $('local-state-close')?.focus();
      try {
        if (window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.refresh) await window.AgentBox.GitHubPow.refresh();
        if (window.AgentBox.Capstone) await window.AgentBox.Capstone.onAuthChanged();
      } catch (_) {
        // The server has already deleted the account; keep the signed-out UI.
      }
      window.AgentBox.App && window.AgentBox.App.render && window.AgentBox.App.render();
      window.AgentBox.App && window.AgentBox.App.toast('Account Deleted', 'Your account and cloud data have been deleted.');
    } catch (_) {
      setDeleteStatus('Network error. Unable to confirm account deletion. Please try again.', true);
    } finally {
      deletingAccount = false;
      if (btn) btn.disabled = false;
    }
  }

  async function bootstrap() {
    renderChrome();
    try {
      const { res, data } = await api('/api/auth/me');
      if (res.ok && data.user) {
        user = data.user;
        const sync = await waitForCloudSync();
        if (sync) sync.setUser(user);
        renderChrome();
        if (sync) await sync.pullAndMerge();
        if (window.AgentBox.Capstone) await window.AgentBox.Capstone.onAuthChanged();
        window.AgentBox.App && window.AgentBox.App.render && window.AgentBox.App.render();
      } else if (window.AgentBox.Capstone) {
        await window.AgentBox.Capstone.pullAndMerge();
      }
    } catch (_) {
      if (cloudSync()) cloudSync().setUser(null);
      renderChrome();
    }
    window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.refresh && window.AgentBox.GitHubPow.refresh();
    handleGithubReturn();
  }

  function handleGithubReturn() {
    const params = new URLSearchParams(window.location.search);
    const github = params.get('github');
    if (!github) return;
    const messages = {
      'signed-in': ['Signed in with GitHub', 'Your SpaceEggz session is ready.'],
      linked: ['GitHub linked', 'You can now install the SpaceEggz GitHub App and sync proof of work.'],
      installed: ['GitHub App installed', 'Select a repository if needed, then sync proof of work.'],
      unconfigured: ['GitHub not configured', 'This deployment is missing GitHub App secrets. Email sign-in still works.'],
      signin: ['Sign in required', 'Sign in before linking GitHub or installing the app.'],
      link: ['Link GitHub first', 'Connect your GitHub account before installing the app.'],
      denied: ['GitHub sign-in cancelled', 'No changes were made to your account.'],
      state: ['GitHub sign-in expired', 'Start Sign in with GitHub again.'],
      conflict: ['GitHub account conflict', 'That GitHub account is already linked to another operator.'],
      'install-mismatch': ['Installation mismatch', 'Install the SpaceEggz GitHub App on your own GitHub account.'],
      'install-requested': ['Installation requested', 'Approve the GitHub App installation, then return here.'],
      error: ['GitHub error', 'Unable to complete the GitHub request. Try again.']
    };
    const pair = messages[github] || ['GitHub', 'Returned from GitHub.'];
    window.AgentBox.App && window.AgentBox.App.toast(pair[0], pair[1]);
    params.delete('github');
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', next);
    if (github === 'linked' || github === 'installed' || github === 'signed-in') {
      window.AgentBox.GitHubPow && window.AgentBox.GitHubPow.open && window.AgentBox.GitHubPow.open();
    }
  }

  function setResetStatus(id, message) {
    const el = $(id);
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  async function submitResetRequest(event) {
    event.preventDefault();
    const email = $('auth-reset-email')?.value || $('auth-email')?.value || '';
    const { res, data } = await api('/api/auth/password-reset/request', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
    if (res.status === 503) {
      setResetStatus('auth-reset-status', (data && data.error) || 'Password-reset email is not configured on this deployment. Email security@spaceeggz.com from the registered address.');
      return;
    }
    if (!res.ok) {
      setResetStatus('auth-reset-status', (data && data.error) || 'Unable to start password reset.');
      return;
    }
    setResetStatus('auth-reset-status', (data && data.message) || 'If an account exists for that email, a reset link was sent.');
  }

  async function submitResetConfirm(event) {
    event.preventDefault();
    const token = $('auth-reset-token')?.value || '';
    const password = $('auth-reset-password')?.value || '';
    const { res, data } = await api('/api/auth/password-reset/confirm', {
      method: 'POST',
      body: JSON.stringify({ token, password })
    });
    if (!res.ok) {
      setResetStatus('auth-reset-confirm-status', (data && data.error) || 'Unable to reset password.');
      return;
    }
    setResetStatus('auth-reset-confirm-status', 'Password updated. Sign in with the new password.');
    const confirmForm = $('auth-reset-confirm-form');
    if (confirmForm) confirmForm.hidden = true;
    setRecoveryOpen(false);
  }

  function maybeOpenResetFromQuery() {
    const params = new URLSearchParams(window.location.search || '');
    const token = params.get('reset');
    if (!token) return;
    openModal('login');
    setRecoveryOpen(true);
    const confirmForm = $('auth-reset-confirm-form');
    if (confirmForm) confirmForm.hidden = false;
    if ($('auth-reset-token')) $('auth-reset-token').value = token;
  }

  function openAccountPanel() {
    const modal = $('local-state-modal');
    const overlay = $('local-state-overlay');
    if (modal) modal.hidden = false;
    if (overlay) overlay.hidden = false;
  }

  async function maybeOpenAuthFromQuery() {
    const params = new URLSearchParams(window.location.search || '');
    const auth = String(params.get('auth') || '').toLowerCase();
    if (!auth) return;
    params.delete('auth');
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', next);
    if (auth === 'signup' || auth === 'register') {
      openModal('register');
      return;
    }
    if (auth === 'account') {
      if (!user) {
        try {
          const { res, data } = await api('/api/auth/me');
          if (res.ok && data && data.user) {
            user = data.user;
            renderChrome();
          }
        } catch (_) {}
      }
      if (user) openAccountPanel();
      else openModal('login');
      return;
    }
    if (auth === 'login' || auth === 'signin' || auth === 'sign-in') {
      openModal('login');
    }
  }

  function init() {
    $('account-signin-btn')?.addEventListener('click', () => openModal('login'));
    $('account-signout-btn')?.addEventListener('click', () => signOut());
    $('account-delete-btn')?.addEventListener('click', () => deleteAccount());
    $('auth-close-btn')?.addEventListener('click', closeModal);
    $('auth-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'auth-modal') closeModal();
    });
    $('auth-forgot-btn')?.addEventListener('click', () => {
      const panel = $('auth-recovery-panel');
      setRecoveryOpen(panel ? panel.hidden : true);
    });
    $('auth-recovery-close')?.addEventListener('click', () => {
      setRecoveryOpen(false);
      $('auth-email')?.focus();
    });
    $('auth-switch-mode')?.addEventListener('click', () => {
      mode = mode === 'register' ? 'login' : 'register';
      setModalError('');
      syncModeUi();
    });
    $('auth-form')?.addEventListener('submit', submitAuth);
    $('auth-reset-request-form')?.addEventListener('submit', submitResetRequest);
    $('auth-reset-confirm-form')?.addEventListener('submit', submitResetConfirm);
    maybeOpenResetFromQuery();
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
    const authParam = String(new URLSearchParams(window.location.search || '').get('auth') || '').toLowerCase();
    if (authParam && authParam !== 'account') {
      maybeOpenAuthFromQuery();
      bootstrap();
    } else {
      bootstrap().then(() => {
        maybeOpenAuthFromQuery();
      }).catch(() => {
        maybeOpenAuthFromQuery();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { getUser, renderChrome, openModal, closeModal, signOut, deleteAccount, bootstrap, openAccountPanel };
})();
