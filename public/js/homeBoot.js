/* SpaceEggz // Homepage boot. Loads Command HQ after first paint. Practice labs stay off /. */
(function () {
  const HOME_SCRIPTS = [
    { src: '/js/roomIdentity.js' },
    { src: '/js/data/playbookData.js' },
    { src: '/js/state/store.js' },
    { src: '/js/data/badges.js' },
    { src: '/js/data/provenanceManifest.js' },
    { src: '/js/data/referenceTelemetry.js' },
    { src: '/js/sitePages.js' },
    { src: '/js/components/attackBox.js' },
    { src: '/js/utils/viewMode.js' },
    { src: '/js/gradeClient.js' },
    { src: '/js/app.js' },
    { src: '/js/githubPow.js' },
    { src: '/js/studyBot.js' }
  ];

  function loadScript(item) {
    return new Promise((resolve, reject) => {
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
  }

  async function boot() {
    for (const item of HOME_SCRIPTS) {
      await loadScript(item);
    }
    if (window.AgentBox && window.AgentBox.App && typeof window.AgentBox.App.init === 'function') {
      await window.AgentBox.App.init();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      boot().catch(() => {});
    });
  } else {
    boot().catch(() => {});
  }
})();
