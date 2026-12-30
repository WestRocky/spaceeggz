import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(p, 'utf8');
const visible = (html) => html
  .replace(/<span data-github-oauth hidden>[\s\S]*?<\/span>/g, '')
  .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function classes() {
  const set = new Set();
  return {
    add: (x) => set.add(x),
    remove: (x) => set.delete(x),
    contains: (x) => set.has(x),
    toggle(x, force) {
      const on = force === undefined ? !set.has(x) : !!force;
      if (on) set.add(x); else set.delete(x);
      return on;
    }
  };
}

function element(id = '') {
  const listeners = {};
  return {
    id, hidden: false, innerHTML: '', textContent: '', value: '', children: [],
    scrollTop: 0, scrollHeight: 0, className: '', classList: classes(), listeners,
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren(...nodes) { this.children = nodes; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    setAttribute() {},
    getClientRects() { return this.hidden ? [] : [{}]; },
    focus() {},
    contains() { return false; }
  };
}

function routePath(route) {
  const raw = String(route || '/');
  if (raw.startsWith('#/')) return raw.slice(1).split('?')[0] || '/';
  if (raw.startsWith('/')) return raw.split('?')[0] || '/';
  return '/';
}

async function load({ configured = false, hash = '#/command-hq' } = {}) {
  const storage = new Map();
  const elements = new Map();
  const get = (id) => {
    if (!elements.has(id)) elements.set(id, element(id));
    return elements.get(id);
  };
  for (const id of ['auth-modal', 'github-pow-modal', 'local-state-modal', 'local-state-overlay', 'auth-github-block']) get(id).hidden = true;
  const docListeners = {};
  const winListeners = {};
  const state = { configured };
  const oauthNodes = () => {
    const html = get('main-content').innerHTML;
    if (!get('main-content').oauth || get('main-content').oauthHtml !== html) {
      get('main-content').oauthHtml = html;
      get('main-content').oauth = [...html.matchAll(/<span data-github-oauth( hidden)?>/g)].map((m) => ({ hidden: !!m[1] }));
    }
    return get('main-content').oauth;
  };
  const document = {
    getElementById: (id) => {
      if (id === 'main-content' || id.startsWith('auth-') || id.startsWith('github-pow-') ||
          id.startsWith('local-state-') || id.startsWith('attackbox-')) return get(id);
      return null;
    },
    createElement: () => element(),
    addEventListener(type, fn) { (docListeners[type] ||= []).push(fn); },
    querySelector() { return null; },
    querySelectorAll(sel) { return sel === '[data-github-oauth]' ? oauthNodes() : []; },
    body: { dataset: {}, classList: classes(), appendChild() {}, lastElementChild: null },
    activeElement: null
  };
  const localStorage = {
    getItem: (k) => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
    clear: () => storage.clear(),
    keys: () => [...storage.keys()]
  };
  const c = {
    console, URL, URLSearchParams, Date, document, localStorage, sessionStorage: localStorage,
    setTimeout: () => 0, clearTimeout() {},
    location: { hash: '', pathname: routePath(hash), search: '' },
    history: {
      replaceState(_a, _b, url) {
        c.location.pathname = routePath(url);
        c.location.hash = '';
      },
      pushState(_a, _b, url) {
        c.location.pathname = routePath(url);
        c.location.hash = '';
      }
    },
    scrollTo() {},
    matchMedia: () => ({ matches: false }),
    addEventListener(type, fn) { (winListeners[type] ||= []).push(fn); },
    MutationObserver: class { observe() {} },
    fetch: async (url) => ({
      ok: true,
      json: async () => String(url).includes('/api/github/status')
        ? { configured: state.configured, signedIn: false, linked: false, repos: [] }
        : { user: null }
    })
  };
  c.window = c;
  c.AgentBox = {
    Labs: { render: () => '' },
    CloudSync: { getStatus: () => ({ status: 'guest' }), setUser() {}, async pullAndMerge() {} }
  };
  vm.createContext(c);
  for (const file of [
    'public/js/data/playbookData.js',
    'public/js/data/provenanceManifest.js',
    'public/js/data/referenceTelemetry.js',
    'public/js/data/powBlueprints.js',
    'public/js/data/roomVideos.js',
    'public/js/data/roomPrimers.js',
    'public/js/data/capstoneData.js',
    'public/js/data/complianceMappings.js',
    'public/js/data/tier2Bundle.js',
    'public/js/capstoneHelpers.js',
    'public/js/state/store.js',
    'public/js/roomPhase.js',
    'public/js/powBlueprint.js',
    'public/js/traceReplayViewer.js',
    'public/js/operatorProfile.js',
    'public/js/capstone.js',
    'public/js/components/attackBox.js',
    'public/js/app.js',
    'public/js/modals.js',
    'public/js/auth.js',
    'public/js/githubPow.js'
  ]) vm.runInContext(read(file), c, { filename: file });
  for (const fn of docListeners.DOMContentLoaded || []) await fn();
  await c.AgentBox.GitHubPow.refresh();
  const hashChange = (next) => {
    const old = c.location.pathname;
    if (next !== undefined) {
      c.location.pathname = routePath(next);
      c.location.hash = '';
    }
    for (const fn of winListeners.popstate || []) {
      fn({ oldURL: 'http://localhost' + old, newURL: 'http://localhost' + c.location.pathname });
    }
  };
  const output = () => get('attackbox-output').children.map((x) => x.textContent).join('\n');
  return { c, AB: c.AgentBox, get, state, hashChange, output, oauthNodes };
}

function cssRules(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map((m) => ({ selector: m[1].trim(), body: m[2] }));
}

test('all three modals use unfiltered backdrops below opaque dialogs', () => {
  const html = read('public/index.html');
  const css = read('public/styles/main.css');
  for (const id of ['auth-modal', 'github-pow-modal', 'local-state-overlay']) {
    const start = html.indexOf('id="' + id + '"');
    assert.ok(start >= 0, id);
    const following = html.slice(start);
    const backdrop = following.indexOf('class="auth-modal-backdrop"');
    const dialog = following.indexOf('class="auth-dialog');
    assert.ok(backdrop >= 0 && dialog > backdrop, id + ' has a backdrop before its dialog');
  }
  const rules = cssRules(css);
  const modalRules = rules.filter((r) => /auth-modal|auth-dialog|local-state|github-pow-dialog|auth-form|auth-email|auth-password|auth-submit/.test(r.selector));
  assert.ok(modalRules.length > 0);
  for (const r of modalRules) {
    assert.doesNotMatch(r.body, /(?:-webkit-)?backdrop-filter\s*:/, r.selector);
    assert.doesNotMatch(r.body, /isolation\s*:\s*isolate/, r.selector);
    assert.doesNotMatch(r.body, /mix-blend-mode\s*:\s*(?!normal)[a-z-]+/, r.selector);
  }
  const backdrop = rules.find((r) => r.selector === '.auth-modal > .auth-modal-backdrop').body;
  for (const re of [/position:\s*fixed/, /inset:\s*0/, /z-index:\s*1/, /pointer-events:\s*auto/, /background:\s*rgba\(5, 13, 16, 0\.84\)/]) {
    assert.match(backdrop, re);
  }
  const dialog = rules.filter((r) => r.selector === '.auth-modal > .auth-dialog').at(-1).body;
  assert.match(dialog, /position:\s*relative/);
  assert.match(dialog, /z-index:\s*2/);
  assert.match(dialog, /background:\s*#0d151b/);

  const input = rules.find((r) => r.selector.startsWith('.auth-modal #auth-form input,')).body;
  const submit = rules.find((r) => r.selector === '.auth-modal #auth-submit').body;
  for (const body of [input, submit]) {
    assert.match(body, /background-color:\s*#[0-9a-f]{6}/i);
    assert.match(body, /(?:^|[;\s])color:\s*#[0-9a-f]{6}/i);
    assert.match(body, /border:\s*1px solid/);
    assert.match(body, /opacity:\s*1/);
  }
  assert.match(css, /#auth-form input:-webkit-autofill[^{]*\{[^}]*box-shadow:[^;]*inset/);
  assert.match(css, /\.auth-modal \[hidden\]\s*\{\s*display:\s*none !important/);
});

test('Start Here and Field Manual describe email accounts and gate GitHub OAuth copy', async () => {
  const env = await load({ configured: false, hash: '#/start-here' });
  for (const route of ['#/start-here', '#/field-manual']) {
    env.hashChange(route);
    const html = env.get('main-content').innerHTML;
    const text = visible(html);
    assert.match(text, /email and password/i, route);
    assert.match(text, /Create Account/, route);
    assert.doesNotMatch(text, /Sign in with GitHub|GitHub sign-in/i, route);
    assert.ok(env.oauthNodes().length > 0, route);
    assert.ok(env.oauthNodes().every((n) => n.hidden), route);
    assert.equal(env.get('auth-github-block').hidden, true);
  }

  env.state.configured = true;
  await env.AB.GitHubPow.refresh();
  assert.equal(env.get('auth-github-block').hidden, false);
  assert.ok(env.oauthNodes().every((n) => !n.hidden), 'existing page updates when OAuth becomes available');
  for (const route of ['#/start-here', '#/field-manual']) {
    env.hashChange(route);
    assert.match(visible(env.get('main-content').innerHTML), /Sign in with GitHub/i, route);
  }

  env.state.configured = false;
  await env.AB.GitHubPow.refresh();
  assert.equal(env.get('auth-github-block').hidden, true);
  assert.ok(env.oauthNodes().every((n) => n.hidden));
});

test('Start Here Step 2 describes forensic audits, local digests, and CI verification', async () => {
  const env = await load({ hash: '#/start-here' });
  const html = env.get('main-content').innerHTML;
  const start = html.indexOf('<div class="start-step-num">2</div>');
  const end = html.indexOf('<div class="start-step-num">3</div>', start);
  const step = html.slice(start, end).replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  assert.ok(start >= 0 && end > start);
  assert.match(step, /forensic JSONL traces and code/);
  assert.ok(step.includes('ROOMXX-VERIFIED:<12-hex>'));
  assert.match(step, /GitHub Actions CI run/);
  assert.doesNotMatch(step, /multiple-choice question/);
});

test('reference Capstone Brief uses a 20 ms target and preserves measured latency', async () => {
  const { AB } = await load();
  assert.equal(AB.REFERENCE_TELEMETRY.verifierOverheadP95TargetMs, 20);
  const dossier = AB.OperatorProfile.referenceDossier();
  for (const content of [dossier.briefMarkdown, AB.OperatorProfile.render(dossier, 'reference')]) {
    const text = content.replace(/&lt;/g, '<');
    assert.match(text, /<= 20 ms/);
    assert.match(text, /~1% of 1236 ms live P95/);
    assert.match(text, /16\.961/);
    assert.doesNotMatch(text, /<= 15 ms/);
  }
});

test('Replay Viewer identifies the pinned commit as verified main', async () => {
  const { AB } = await load();
  const viewer = AB.TraceReplayViewer;
  const html = viewer.render(viewer.initialState());
  assert.match(html, /pinned to verified main commit 6df5a8032b35/);
  assert.doesNotMatch(html, /proposed replay-test revision/);
});

test('Capstone Stage 4 CI and repository placeholders use the same repository', async () => {
  const { AB } = await load();
  const html = AB.Capstone.render();
  const placeholder = (name) => {
    const input = html.match(new RegExp('<input[^>]*data-capstone-profile="' + name + '"[^>]*>'));
    assert.ok(input, name);
    return new URL(input[0].match(/placeholder="([^"]+)"/)[1]);
  };
  const ci = placeholder('liveDemoUrl');
  const repo = placeholder('repoUrl');
  assert.equal(ci.pathname.split('/')[1], repo.pathname.split('/')[1]);
  assert.equal(ci.pathname.split('/')[2], 'agentbox-capstone-template');
  assert.equal(repo.pathname.split('/')[2], 'agentbox-capstone-template');
});

test('route changes close every modal and clear transient QuickNav output', async () => {
  const env = await load();
  const { AB, get } = env;
  const openAll = () => {
    AB.Auth.openModal('login');
    AB.GitHubPow.open();
    get('local-state-modal').hidden = false;
    get('local-state-overlay').hidden = false;
    AB.AttackBox.runCommand('help');
    get('attackbox-input').value = 'unfinished';
    assert.match(env.output(), /Available commands/);
  };
  const assertClosed = () => {
    for (const id of ['auth-modal', 'github-pow-modal', 'local-state-modal', 'local-state-overlay']) {
      assert.equal(get(id).hidden, true, id);
    }
    assert.equal(get('auth-modal').classList.contains('open'), false);
    assert.equal(get('github-pow-modal').classList.contains('open'), false);
  };

  openAll();
  AB.App.render();
  assert.equal(get('auth-modal').hidden, false, 'same-route rerender keeps the dialog open');
  assert.match(env.output(), /Available commands/);

  env.hashChange('#/start-here');
  assertClosed();
  assert.equal(env.output(), '');
  assert.equal(get('attackbox-input').value, '');

  openAll();
  AB.App.navigate('codex');
  assertClosed();
  assert.equal(env.output(), '');
  env.hashChange();
  assertClosed();

  openAll();
  env.hashChange('#/learning-path');
  openAll();
  env.hashChange('#/room/03');
  assert.equal(env.c.location.pathname, '/learning-path');
  assertClosed();
  assert.equal(env.output(), '');

  AB.AttackBox.runCommand('help');
  AB.AttackBox.runCommand('open room-03');
  // Already on Learning Path: the lock message is still reported.
  assert.match(env.output(), /Locked: ROOM-03/);

  env.hashChange('#/command-hq');
  AB.AttackBox.runCommand('help');
  AB.AttackBox.runCommand('open room-03');
  assert.match(env.output(), /Locked: ROOM-03\. Requires ROOM-02/);
  assert.doesNotMatch(env.output(), /Available commands/);

  AB.AttackBox.runCommand('open room-00');
  env.hashChange();
  assert.equal(env.c.location.pathname, '/room/00');
  assert.match(env.output(), /Navigated to ROOM-00/);
  assert.doesNotMatch(env.output(), /Locked: ROOM-03/);

  AB.AttackBox.runCommand('field-manual');
  env.hashChange();
  assert.equal(env.c.location.pathname, '/field-manual');
  assert.match(env.output(), /Navigated to \/field-manual/);
  assert.doesNotMatch(env.output(), /Navigated to ROOM-00/);

  env.hashChange('#/capstone');
  assert.equal(env.output(), '');
});

test('ROOM-00 Pane B wraps code within the pane width', () => {
  const rules = cssRules(read('public/styles/main.css'));
  const rule = rules.find((r) => r.selector.includes('.r00-pane-code .r00-handler-code code'));
  assert.ok(rule);
  assert.match(rule.body, /white-space:\s*pre-wrap/);
  assert.match(rule.body, /overflow-wrap:\s*anywhere/);
  assert.match(rule.body, /min-width:\s*0/);
  assert.match(rule.body, /max-width:\s*100%/);
});
