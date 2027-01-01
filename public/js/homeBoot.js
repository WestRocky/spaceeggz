/* SpaceEggz // Lean boot for Home and other lean routes. Practice labs still load on demand. */
(function () {
  const HOME_SCRIPTS = [
    { src: '/js/roomIdentity.js' },
    { src: '/js/state/store.js' },
    { src: '/js/state/cloudSync.js' },
    { src: '/js/data/badges.js' },
    { src: '/js/data/provenanceManifest.js' },
    { src: '/js/data/referenceTelemetry.js' },
    { src: '/js/sitePages.js' },
    { src: '/js/components/attackBox.js' },
    { src: '/js/utils/viewMode.js' },
    { src: '/js/gradeClient.js' },
    { src: '/js/app.js' }
  ];
  const loaded = {};

  function loadScript(item) {
    if (loaded[item.src]) return loaded[item.src];
    loaded[item.src] = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${item.src}"]`);
      if (existing) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = item.src;
      if (item.module) script.type = 'module';
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${item.src}`));
      document.head.appendChild(script);
    });
    return loaded[item.src];
  }

  async function ensureStudyBot() {
    await loadScript({ src: '/js/studyBot.js' });
  }

  async function ensureGithubPow() {
    await loadScript({ src: '/js/githubPow.js' });
  }

  async function ensurePlaybook() {
    await loadScript({ src: '/js/data/playbookData.js' });
  }

  function bindDeferredChrome() {
    document.addEventListener('click', (event) => {
      const study = event.target.closest('[data-study-bot-open], #study-bot-toggle, #study-bot-header-btn');
      if (study && !(window.AgentBox && window.AgentBox.StudyBot)) {
        event.preventDefault();
        ensureStudyBot().then(() => {
          if (window.AgentBox.StudyBot && typeof window.AgentBox.StudyBot.open === 'function') {
            window.AgentBox.StudyBot.open();
          }
        }).catch(() => {});
        return;
      }
      const pow = event.target.closest('#github-pow-btn, [data-open-pow]');
      if (pow && !(window.AgentBox && window.AgentBox.GitHubPow)) {
        event.preventDefault();
        ensureGithubPow().then(() => {
          if (window.AgentBox.GitHubPow && typeof window.AgentBox.GitHubPow.open === 'function') {
            window.AgentBox.GitHubPow.open();
          }
        }).catch(() => {});
      }
    }, true);
  }

  async function boot() {
    bindDeferredChrome();
    for (const item of HOME_SCRIPTS) {
      await loadScript(item);
    }
    if (window.AgentBox && window.AgentBox.App && typeof window.AgentBox.App.init === 'function') {
      await window.AgentBox.App.init();
    }
  }

  window.AgentBox = window.AgentBox || {};
  window.AgentBox.HomeBoot = { ensureStudyBot, ensureGithubPow, ensurePlaybook, loadScript };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      boot().catch(() => {});
    });
  } else {
    boot().catch(() => {});
  }
})();
