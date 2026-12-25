import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function createStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    removeItem(key) {
      delete data[key];
    }
  };
}

function loadOpsTracker(storage = createStorage()) {
  const sandbox = {
    window: {},
    localStorage: storage,
    console
  };
  sandbox.window.AgentBox = {};
  sandbox.window.localStorage = storage;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/opsTrackerSeed.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('formatDaysAgo returns today, 1d ago, and 7d ago', () => {
  const AgentBox = loadOpsTracker();
  const { formatDaysAgo } = AgentBox.OpsTracker;
  const now = Date.now();

  assert.equal(formatDaysAgo(new Date(now).toISOString()), 'today');
  assert.equal(formatDaysAgo(new Date(now - 86_400_000).toISOString()), '1d ago');
  assert.equal(formatDaysAgo(new Date(now - 7 * 86_400_000).toISOString()), '7d ago');
});

test('formatDaysAgo handles missing and invalid dates safely', () => {
  const AgentBox = loadOpsTracker();
  const { formatDaysAgo } = AgentBox.OpsTracker;

  assert.equal(formatDaysAgo(null), 'unknown');
  assert.equal(formatDaysAgo(''), 'unknown');
  assert.equal(formatDaysAgo('not-a-date'), 'unknown');
  assert.equal(formatDaysAgo(undefined), 'unknown');
});

test('watchdog starts empty for new users and keeps saved experiments', () => {
  const AgentBox = loadOpsTracker();
  assert.equal(AgentBox.OpsTracker.INITIAL_WATCHDOG_ITEMS.length, 0);
  assert.equal(
    AgentBox.OpsTracker.WATCHDOG_INPUT_PLACEHOLDER,
    'e.g., Automated PR Eval Gate (Day 1 baseline)'
  );
  assert.equal(AgentBox.Store.getState().experiments.length, 0);

  const saved = {
    experiments: [
      {
        id: 'exp-1',
        name: 'Weekday Inbox Scan (Grok Bot)',
        lastProgress: '2026-12-21',
        status: 'Active'
      }
    ]
  };
  const returning = loadOpsTracker(createStorage({
    agentbox_2027_playbook_v1: JSON.stringify(saved)
  }));
  assert.equal(returning.Store.getState().experiments.length, 1);
  assert.equal(returning.Store.getState().experiments[0].name, 'Weekday Inbox Scan (Grok Bot)');
  assert.equal(returning.Store.getState().experiments[0].lastProgress, '2026-12-21');
});

test('adding an experiment records today and Ops Tracker renders relative ages', () => {
  const AgentBox = loadOpsTracker();
  AgentBox.Store.addExperiment('Automated PR Eval Gate (Day 1 baseline)');
  const experiments = AgentBox.Store.getState().experiments;
  assert.equal(experiments.length, 1);
  assert.equal(experiments[0].name, 'Automated PR Eval Gate (Day 1 baseline)');
  assert.equal(
    AgentBox.OpsTracker.formatDaysAgo(experiments[0].lastProgress),
    'today'
  );

  const app = readFileSync('public/js/app.js', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const store = readFileSync('public/js/state/store.js', 'utf8');
  assert.match(app, /formatDaysAgo\(exp\.lastProgress\)/);
  assert.match(app, /WATCHDOG_INPUT_PLACEHOLDER/);
  assert.match(app, /watchdog-empty/);
  assert.match(app, /e\.g\., Automated PR Eval Gate \(Day 1 baseline\)/);
  assert.doesNotMatch(app, /n8n Gmail Approval Gate/);
  assert.doesNotMatch(store, /Weekday Inbox Scan \(Grok Bot\)/);
  assert.doesNotMatch(store, /2026-12-21/);
  assert.match(html, /\/js\/opsTrackerSeed\.js/);
  assert.ok(html.indexOf('/js/opsTrackerSeed.js') < html.indexOf('/js/state/store.js'));
});

test('layout shell clears the Study Bot pill and FAB stays below overlays', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.main-content,\s*main\s*\{[\s\S]*padding-bottom:\s*6rem;/);
  assert.match(css, /\.study-bot-fab\s*\{[^}]*position:\s*fixed;[^}]*right:\s*1\.25rem;[^}]*bottom:\s*1\.25rem;[^}]*z-index:\s*40;/s);
  assert.match(css, /@media \(max-width: 768px\)[\s\S]*\.study-bot-fab[\s\S]*right:\s*0\.75rem;[\s\S]*bottom:\s*0\.75rem;/);
  assert.match(css, /\.study-bot-drawer\s*\{[^}]*z-index:\s*90;/s);
  assert.match(css, /\.attackbox-drawer\s*\{[^}]*z-index:\s*60;/s);
  assert.match(css, /\.auth-modal\s*\{[^}]*z-index:\s*80;/s);
});
