import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const FORBIDDEN = [/\bXP\b/, /\bCivilian\b/, /\bCadet\b/, /\bAstronaut\b/, /Payload Commander/, /Mission Commander/, /\b1d\b/, /QuickNav Operator/];

function visibleText(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&');
}

function assertNoGamification(html, label) {
  const text = visibleText(html);
  for (const re of FORBIDDEN) assert.doesNotMatch(text, re, `${label} leaked ${re}`);
}

function loadViewMode() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/utils/viewMode.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.getViewMode;
}

function loadBadges() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/badges.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function loadProfile({ localState } = {}) {
  const sandbox = {
    window: {
      AgentBox: {
        DATA: { rooms: [] },
        Store: {
          getState: () => localState || { xp: 320, streakDays: 4, verifiedArtifacts: {}, unlockedBadges: {} },
          getRankInfo: () => ({ current: { name: 'Cadet', badge: '' } })
        },
        Auth: { getUser: () => null }
      }
    }
  };
  vm.createContext(sandbox);
  for (const f of ['public/js/data/complianceMappings.js', 'public/js/capstoneHelpers.js', 'public/js/operatorProfile.js']) {
    vm.runInContext(readFileSync(f, 'utf8'), sandbox);
  }
  return sandbox.window.AgentBox.OperatorProfile;
}

function loadApp({ hash = '#/command-hq', signedIn = false, state } = {}) {
  const st = state || { xp: 320, streakDays: 4, unlockedBadges: { 'first-blood': 'x', 'terminal-hacker': 'y' }, verifiedArtifacts: {}, soundEnabled: true };
  const elements = {};
  const makeEl = (id) => (elements[id] ||= {
    id,
    textContent: '',
    innerHTML: '',
    hidden: false,
    innerHTML: '<span id="hud-streak">1d</span>',
    style: {},
    dataset: {},
    attrs: {},
    classList: { toggle() {}, add() {}, remove() {} },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    hasAttribute(k) { return k in this.attrs; },
    removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}
  });
  const pills = [makeEl('streak-pill'), makeEl('rank-pill')];
  const body = {
    dataset: {},
    classes: new Set(),
    classList: {
      toggle(name, on) { if (on) body.classes.add(name); else body.classes.delete(name); }
    }
  };
  const sandbox = {
    window: {
      AgentBox: {
        Store: {
          getState: () => st,
          getRankInfo: () => ({ current: { name: 'Cadet', badge: '🔧' }, next: null, pctToNext: 10 }),
          getOverallProgress: () => ({ pct: 0, solvedQ: 0, totalQ: 1, completedRooms: 0, totalRooms: 10 }),
          roomHasVerifiedReceipt: () => false
        },
        Sound: { play() {} },
        Auth: { getUser: () => (signedIn ? { displayName: 'West' } : null) },
        DATA: null,
        CODEX_ENTRIES: []
      },
      location: { hash },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {}
    },
    document: {
      body,
      addEventListener() {},
      getElementById: (id) => makeEl(id),
      querySelectorAll: (sel) => (sel.includes('streak-pill') ? pills : []),
      querySelector: () => null
    },
    history: { replaceState() {} }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);
  for (const f of ['public/js/data/playbookData.js', 'public/js/data/badges.js', 'public/js/data/codexEntries.js', 'public/js/utils/viewMode.js', 'public/js/app.js']) {
    vm.runInContext(readFileSync(f, 'utf8'), sandbox);
  }
  return { App: sandbox.window.AgentBox.App, elements, pills, body, AgentBox: sandbox.window.AgentBox };
}

test('Fix 1: getViewMode is the single source of truth for dossier vs practice', () => {
  const getViewMode = loadViewMode();
  assert.equal(getViewMode('#/operator/reference'), 'dossier');
  assert.equal(getViewMode('#/operator/WestRocky'), 'dossier');
  assert.equal(getViewMode('#/operator/some-handle'), 'dossier');
  assert.equal(getViewMode('#/OPERATOR/REFERENCE'), 'dossier');
  assert.equal(getViewMode('#/operator/me'), 'practice');
  assert.equal(getViewMode('#/command-hq'), 'practice');
  assert.equal(getViewMode('#/badges'), 'practice');
  assert.equal(getViewMode('#/capstone'), 'practice');
  assert.equal(getViewMode('#/room/01'), 'practice');
  assert.equal(getViewMode(''), 'practice');
  const html = readFileSync('public/index.html', 'utf8');
  assert.ok(html.indexOf('/js/utils/viewMode.js') < html.indexOf('/js/app.js'));
  assert.ok(html.indexOf('/js/data/badges.js') > html.indexOf('/js/data/playbookData.js'));
});

test('Fix 2: top-nav streak/rank/XP pills hide in dossier mode and stay in practice mode', () => {
  for (const hash of ['#/operator/reference', '#/operator/WestRocky']) {
    const { App, pills, body } = loadApp({ hash });
    App.refreshHud();
    assert.equal(body.dataset.viewMode, 'dossier', hash);
    assert.ok(body.classes.has('view-mode-dossier'), hash);
    for (const pill of pills) assert.equal(pill.hidden, true, `${hash} pill hidden`);
  }
  for (const hash of ['#/command-hq', '#/capstone']) {
    const authedRecruiter = loadApp({ hash, signedIn: true });
    authedRecruiter.App.refreshHud();
    for (const pill of authedRecruiter.pills) assert.equal(pill.hidden, true, `${hash} hides practice pill even when signed in`);
  }
  for (const hash of ['#/operator/me', '#/badges']) {
    const guest = loadApp({ hash, signedIn: false });
    guest.App.refreshHud();
    assert.equal(guest.body.dataset.viewMode, 'practice', hash);
    for (const pill of guest.pills) assert.equal(pill.hidden, true, `${hash} guest pill hidden`);

    const authed = loadApp({ hash, signedIn: true });
    authed.App.refreshHud();
    assert.equal(authed.body.dataset.viewMode, 'practice', hash);
    for (const pill of authed.pills) assert.equal(pill.hidden, false, `${hash} signed-in pill visible`);
  }
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /body\.view-mode-dossier \.topbar-right \.streak-pill/);
  assert.doesNotMatch(css, /body\.dossier-view \.streak-pill/);
});

test('Fix 2: public dossiers (#/operator/reference and #/operator/<handle>) contain zero gamification', () => {
  const profile = loadProfile();
  assertNoGamification(profile.render(profile.referenceDossier()), '#/operator/reference');
  const remote = {
    operatorName: 'West7LOL',
    githubHandle: 'WestRocky',
    rank: 'Unverified',
    practiceRank: 'Civilian',
    practiceXp: 150,
    verifiedRooms: 0,
    totalRooms: 10,
    artifacts: [],
    capstone: {},
    evals: {},
    tier2Attestations: [],
    contact: { github: 'https://github.com/WestRocky' }
  };
  const html = profile.render(remote);
  assert.match(html, /data-dossier-share="public"/);
  assert.doesNotMatch(html, /data-practice-standing/);
  assertNoGamification(html, '#/operator/WestRocky');
});

test('Fix 2/local: #/operator/me keeps local practice standing with XP and rank', () => {
  const profile = loadProfile();
  profile.__noop;
  const me = profile.render(profile.localDossier());
  assert.match(me, /data-dossier-share="local"/);
  assert.match(me, /data-practice-standing/);
  assert.match(me, /PRACTICE \/ LOCAL rank: Practice · 320 XP/);
  assert.match(me, /Practice XP, Sunday Reviews, and imported JSON/);
});

test('Fix 3: badge metadata and getPublicDossierBadges exclude practice and Easter-egg badges', async () => {
  const AgentBox = loadBadges();
  const badges = AgentBox.DATA.badges;
  for (const b of badges) {
    assert.ok(['engineering', 'practice', 'easter_egg'].includes(b.category), b.id);
    assert.equal(typeof b.requiresCiArtifact, 'boolean', b.id);
    assert.equal(typeof b.publicVisible, 'boolean', b.id);
  }
  const quicknav = badges.find((b) => b.id === 'terminal-hacker');
  const firstBlood = badges.find((b) => b.id === 'first-blood');
  assert.equal(quicknav.name, 'QuickNav Operator');
  assert.equal(quicknav.category, 'easter_egg');
  assert.equal(quicknav.publicVisible, false);
  assert.equal(quicknav.excludeFromPublicDossier, true);
  assert.equal(firstBlood.category, 'practice');
  assert.equal(firstBlood.publicVisible, false);
  assert.equal(firstBlood.excludeFromPublicDossier, true);

  const earned = badges.map((b) => b.id);
  const pub = AgentBox.getPublicDossierBadges(earned, badges);
  assert.ok(pub.length >= 10);
  assert.ok(pub.every((b) => b.category === 'engineering' && b.requiresCiArtifact && b.publicVisible));
  assert.ok(!pub.some((b) => b.id === 'terminal-hacker' || b.id === 'first-blood'));
  assert.equal(AgentBox.getPublicDossierBadges(['terminal-hacker', 'first-blood'], badges).length, 0);
  assert.equal(AgentBox.getPublicDossierBadges({ 'inbox-shield': 't' }, badges).map((b) => b.id).join(','), 'inbox-shield');

  const server = await import('../functions/_lib/playbookCatalog.js');
  const serverPub = server.getPublicDossierBadges(server.BADGES.map((b) => b.id));
  assert.ok(!serverPub.some((b) => b.id === 'terminal-hacker' || b.id === 'first-blood'));
  assert.equal(server.BADGES.find((b) => b.id === 'terminal-hacker').excludeFromPublicDossier, true);

  const pow = await import('../functions/_lib/proofOfWork.js');
  const summary = pow.summarizeProgress({
    xp: 900,
    solvedQuestions: {},
    unlockedBadges: { 'first-blood': 'a', 'terminal-hacker': 'b', 'inbox-shield': 'c' }
  });
  assert.equal(summary.badges.map((b) => b.id).join(','), 'inbox-shield');
  const { files } = pow.generateProofOfWorkFiles({
    xp: 900,
    solvedQuestions: {},
    unlockedBadges: { 'first-blood': 'a', 'terminal-hacker': 'b', 'inbox-shield': 'c' }
  });
  const exported = Object.values(files).join('\n');
  assert.doesNotMatch(exported, /QuickNav Operator/);
  assert.doesNotMatch(exported, /First Blood/);
  assert.match(exported, /Fail-Closed Zealot/);
});

test('Fix 3: #/badges leads with Operator Codex above collapsed Local Practice Gamification for guests', () => {
  const { App, elements } = loadApp({ hash: '#/badges', signedIn: false });
  App.navigate('codex');
  const html = elements['main-content'].innerHTML;
  assert.match(html, /Engineering Reference \/\/ Operator Codex &amp; Practice Milestones/);
  assert.doesNotMatch(html, /Operator Credentials \/\//);
  assert.doesNotMatch(html, /PRO TIP: CHECK THE QUICKNAV COMMAND PALETTE FOR A HIDDEN BADGE/);
  const codexAt = html.indexOf('id="operator-codex"');
  const practiceAt = html.indexOf('data-local-practice-gamification');
  assert.ok(codexAt > -1 && practiceAt > -1 && codexAt < practiceAt, 'Operator Codex leads');
  assert.match(html, /<details class="panel local-practice-gamification" data-local-practice-gamification>/);
  assert.match(html, /Local Practice Gamification/);
  const practice = html.slice(practiceAt);
  assert.match(practice, /Operator Rank Progression/);
  assert.match(practice, /Achievement Badges/);
  assert.doesNotMatch(html, /Export Save JSON · LOCAL/);
  assert.doesNotMatch(html, /Import Save JSON · PRACTICE/);
  assert.match(html, /<h1>Engineering Codex<\/h1>/);

  const signed = loadApp({ hash: '#/badges', signedIn: true });
  signed.App.navigate('codex');
  assert.match(signed.elements['main-content'].innerHTML, /data-local-practice-gamification open/);
});

test('local practice save export/import keeps XP, streaks, and badges', async () => {
  const store = readFileSync('public/js/state/store.js', 'utf8');
  assert.match(store, /function exportJson\(\)/);
  assert.match(store, /function importJson\(jsonStr\)/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /Store\.exportJson\(\)/);
  assert.match(app, /Store\.importJson\(/);
  assert.match(app, /Export Save JSON · LOCAL/);
  assert.match(app, /Import Save JSON · PRACTICE/);
});

test('Fix 2: dossier mode removes streak/rank/XP pill markup from the DOM and restores it in practice mode', () => {
  const { App, pills } = loadApp({ hash: '#/operator/reference' });
  App.refreshHud();
  for (const pill of pills) {
    assert.equal(pill.hidden, true);
    assert.equal(pill.innerHTML, '');
    assert.equal(pill.attrs.title, undefined);
  }
});

test('Fix 5: #/operator/me exposes Export Save JSON and Import Save JSON controls', () => {
  const profile = loadProfile();
  const me = profile.render(profile.localDossier());
  assert.match(me, /data-local-practice-save/);
  assert.match(me, /Export Save JSON · LOCAL/);
  assert.match(me, /Import Save JSON · PRACTICE/);
  const ref = profile.render(profile.referenceDossier());
  assert.doesNotMatch(ref, /Export Save JSON|Import Save JSON|data-local-practice-save/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /currentView === 'codex' \|\| \(currentView === 'operator' && operatorHandle === 'me'\)/);
});
