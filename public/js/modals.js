/* SpaceEggz dialog focus management */
(function () {
  const dialogs = [
    { root: 'auth-modal', close: 'auth-close-btn' },
    { root: 'github-pow-modal', close: 'github-pow-close-btn' },
    { root: 'local-state-modal', close: 'local-state-close' }
  ];

  let syncModals = null;

  function closeAll() {
    const AB = window.AgentBox || {};
    const auth = document.getElementById('auth-modal');
    const github = document.getElementById('github-pow-modal');
    const local = document.getElementById('local-state-modal');
    const overlay = document.getElementById('local-state-overlay');
    if (auth && (!auth.hidden || auth.classList.contains('open'))) {
      if (AB.Auth && typeof AB.Auth.closeModal === 'function') AB.Auth.closeModal();
      auth.hidden = true;
      auth.classList.remove('open');
    }
    if (github && (!github.hidden || github.classList.contains('open'))) {
      if (AB.GitHubPow && typeof AB.GitHubPow.close === 'function') AB.GitHubPow.close();
      github.hidden = true;
      github.classList.remove('open');
    }
    if (local && !local.hidden) local.hidden = true;
    if (overlay && !overlay.hidden) overlay.hidden = true;
    if (syncModals) syncModals();
  }

  window.AgentBox = window.AgentBox || {};
  window.AgentBox.Modals = { closeAll };

  function init() {
    const previous = new Map();
    const stack = [];

    function isOpen(id) {
      const el = document.getElementById(id);
      return !!el && !el.hidden;
    }

    function focusable(el) {
      return Array.from(el.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((node) => !node.hidden && node.getClientRects().length > 0);
    }

    function sync() {
      dialogs.forEach((d) => {
        const el = document.getElementById(d.root);
        if (!el) return;
        const open = !el.hidden;
        const index = stack.indexOf(d.root);
        if (open && index === -1) {
          previous.set(d.root, document.activeElement);
          stack.push(d.root);
          const overlay = d.root === 'local-state-modal' ? document.getElementById('local-state-overlay') : el;
          if (overlay && (overlay.parentElement !== document.body || document.body.lastElementChild !== overlay)) {
            document.body.appendChild(overlay);
          }
          if (d.root === 'local-state-modal' && overlay) overlay.hidden = false;
          setTimeout(() => {
            if (!el.hidden && !el.contains(document.activeElement)) {
              const first = focusable(el)[0];
              if (first) first.focus();
            }
          }, 0);
        } else if (!open && index !== -1) {
          stack.splice(index, 1);
          if (d.root === 'local-state-modal') {
            const wrapper = document.getElementById('local-state-overlay');
            if (wrapper) wrapper.hidden = true;
          }
          const restore = previous.get(d.root);
          previous.delete(d.root);
          if (restore && restore.isConnected && typeof restore.focus === 'function' && restore.getClientRects().length > 0) {
            restore.focus();
          }
        }
      });
      document.body.classList.toggle('modal-open', stack.length > 0);
    }

    syncModals = sync;

    dialogs.forEach((d) => {
      const el = document.getElementById(d.root);
      const overlay = d.root === 'local-state-modal' ? document.getElementById('local-state-overlay') : el;
      const backdrop = overlay && overlay.querySelector('.auth-modal-backdrop');
      backdrop?.addEventListener('click', () => document.getElementById(d.close)?.click());
    });

    const overlay = document.getElementById('local-state-overlay');
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay) document.getElementById('local-state-close')?.click();
    });

    dialogs.forEach((d) => {
      const el = document.getElementById(d.root);
      if (!el) return;
      new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['hidden'] });
    });

    document.addEventListener('keydown', (e) => {
      while (stack.length && !isOpen(stack[stack.length - 1])) stack.pop();
      if (!stack.length) return;
      const id = stack[stack.length - 1];
      const d = dialogs.find((item) => item.root === id);
      const el = document.getElementById(id);
      if (e.key === 'Escape') {
        document.getElementById(d.close)?.click();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusable(el);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!el.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    sync();
  }


  function initFooter() {
    const footer = document.querySelector('.site-footer-meta');
    if (!footer) return;
    const items = Array.from(footer.querySelectorAll('.site-footer-meta-item'));
    const dots = Array.from(footer.querySelectorAll('.site-footer-meta-dot'));
    function layout() {
      dots.forEach((dot) => dot.classList.remove('is-wrapped'));
      const total = items.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0) +
        dots.reduce((sum, dot) => {
          const cs = getComputedStyle(dot);
          return sum + dot.getBoundingClientRect().width + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
        }, 0);
      const wrapped = total > footer.clientWidth + 0.5;
      dots.forEach((dot) => dot.classList.toggle('is-wrapped', wrapped));
      footer.style.columnGap = wrapped ? '12px' : '0';
    }
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(footer);
    else window.addEventListener('resize', layout);
  }
  document.addEventListener('DOMContentLoaded', initFooter);

  function markScrollPres() {
    document.querySelectorAll('pre').forEach((pre) => {
      if (!pre.getAttribute || (pre.scrollWidth <= pre.clientWidth + 1 && pre.scrollHeight <= pre.clientHeight + 1)) return;
      if (!pre.hasAttribute('tabindex')) pre.tabIndex = 0;
      if (!pre.getAttribute('aria-label') && !pre.getAttribute('aria-labelledby')) pre.setAttribute('aria-label', 'Scrollable code sample');
    });
  }
  function initA11yHelpers() {
    markScrollPres();
    const main = document.getElementById('main-content');
    if (main && window.MutationObserver) new MutationObserver(markScrollPres).observe(main, { childList: true, subtree: true });
    window.addEventListener('resize', markScrollPres);
  }
  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('DOMContentLoaded', initA11yHelpers);
})();
