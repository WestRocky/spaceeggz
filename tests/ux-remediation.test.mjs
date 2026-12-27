import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function loadAppHelpers() {
  const sandbox = {
    window: {
      AgentBox: {},
      location: { hash: '' },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {}
    },
    document: {
      addEventListener() {},
      getElementById() { return null; },
      querySelectorAll() { return []; },
      querySelector() { return null; }
    },
    history: { replaceState() {} }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/app.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.App;
}

test('hash routing maps every tab and room 00-09', () => {
  const App = loadAppHelpers();
  const expectRoute = (hash, view, roomId) => {
    const parsed = App.parseHash(hash);
    assert.equal(parsed.view, view);
    assert.equal(parsed.roomId, roomId);
  };
  expectRoute('', 'dashboard', null);
  expectRoute('#/command-hq', 'dashboard', null);
  expectRoute('#/start-here', 'start', null);
  expectRoute('#/learning-path', 'rooms', null);
  expectRoute('#/ops-tracker', 'tracker', null);
  expectRoute('#/badges', 'codex', null);
  expectRoute('#/capstone', 'capstone', null);
  for (const num of ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09']) {
    expectRoute(`#/room/${num}`, 'room', `room-${num}`);
    const pow = App.parseHash(`#/room/${num}/pow`);
    assert.equal(pow.view, 'pow');
    assert.equal(pow.roomId, `room-${num}`);
    const alias = App.parseHash(`#/room/room-${num}/pow`);
    assert.equal(alias.view, 'pow');
    assert.equal(alias.roomId, `room-${num}`);
  }

  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /hashchange/);
  assert.match(app, /#\/command-hq/);
  assert.match(app, /#\/start-here/);
  assert.match(app, /#\/learning-path/);
  assert.match(app, /#\/ops-tracker/);
  assert.match(app, /#\/field-manual/);
  assert.match(app, /#\/capstone/);
  assert.match(app, /#\/room\//);
});

test('ROOM-01 copy uses scan wording and responsive LAB 01 directions', () => {
  const data = loadPlaybook();
  const room = data.rooms.find((item) => item.id === 'room-01');
  const intel = room.tasks.find((task) => task.id === 'r1-t2').intel;
  assert.match(intel, /Operator’s Weekday inbox &amp; open-loop scan in the inbox triage agent/);
  assert.doesNotMatch(intel, /inbox scam/);
  assert.match(intel, /Use <strong>ROOM-01<\/strong> to configure/);
  assert.doesNotMatch(intel, /LAB 01<\/strong> on the right/);

  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.match(engine, /structured JSON scan\/open-loop output/);
  assert.doesNotMatch(engine, /structured JSON scam\/open-loop output/);
  assert.match(engine, /\[INFO\] Configure harness controls above, then launch the 4-case Red Team Suite\./);
  assert.doesNotMatch(engine, /Configure harness controls below/);
});

test('Study Bot drawer always exposes composer, Send, and a square close button', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  const bot = readFileSync('public/js/studyBot.js', 'utf8');

  assert.match(html, /id="study-bot-form"/);
  assert.match(html, /id="study-bot-input"/);
  assert.match(html, />Send</);
  assert.match(html, /class="mini-btn study-bot-close"/);
  assert.match(html, /aria-label="Close Study Bot"/);
  assert.match(html, /class="study-bot-label"/);
  assert.match(html, /aria-label="Open Study Bot"/);

  assert.match(css, /\.study-bot-close\s*\{[^}]*width:\s*2rem;[^}]*height:\s*2rem;[^}]*flex:\s*0 0 2rem;/s);
  assert.match(css, /@media \(max-width: 768px\)[\s\S]*\.study-bot-fab[\s\S]*width:\s*48px;[\s\S]*height:\s*48px;/);
  assert.match(css, /body\.attackbox-open \.study-bot-fab[\s\S]*opacity:\s*0;[\s\S]*pointer-events:\s*none;/);
  assert.match(css, /padding-bottom:\s*8rem;/);

  assert.match(bot, /composer\.hidden = false/);
  assert.match(bot, /starters\.hidden = !visible/);
  assert.match(bot, /input\.disabled = !enabled/);
  assert.doesNotMatch(bot, /composer\.hidden = true/);
});

test('QuickNav ASCII banner rows share one monospace column width', () => {
  const attack = readFileSync('public/js/components/attackBox.js', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  const rows = [
    '╔════════════════════════════════════════════╗',
    '║         SpaceEggz QuickNav v1.0            ║',
    '╚════════════════════════════════════════════╝'
  ];
  for (const row of rows) {
    assert.match(attack, new RegExp(row.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal([...row].length, 46);
  }
  assert.match(css, /ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace/);
  assert.match(css, /\.attackbox-banner[\s\S]*white-space:\s*pre;/);
});

test('Playbook Intel citations are outbound https links', () => {
  const data = loadPlaybook();
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.equal(data.references.length, 3);
  const expected = {
    'x.com': 'https://x.com/eladgil/status/2133665154470683001',
    'docs.n8n.io': 'https://docs.n8n.io/build/build-and-manage-agents/guardrails-and-approvals',
    'docs.langchain.com': 'https://docs.langchain.com/oss/python/langgraph/checkpointers'
  };
  for (const ref of data.references) {
    assert.equal(ref.href, expected[ref.host]);
    assert.match(ref.href, /^https:\/\//);
  }
  assert.match(app, /data-hq-direct-ctas/);
  assert.match(app, /target="_blank" rel="noopener noreferrer"/);
});

test('layout, auth CTA, dates, GitHub PoW, and tracker remediations are present', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const pow = readFileSync('public/js/githubPow.js', 'utf8');
  const App = loadAppHelpers();

  assert.match(html, /id="nav-toggle"/);
  assert.match(html, /aria-controls="primary-nav"/);
  assert.match(html, /aria-label="Toggle navigation menu"/);
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*\.nav-toggle[\s\S]*display:\s*inline-flex;/);
  assert.match(css, /\.rank-grid[\s\S]*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.badges-grid[\s\S]*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.tracker-table-scroll[\s\S]*overflow-x:\s*auto;/);
  assert.match(css, /\.dash-grid > \*[\s\S]*min-width:\s*0;/);
  assert.match(css, /\.tracker-milestone[\s\S]*min-width:\s*220px;/);
  assert.match(css, /\.tracker-sync-pill[\s\S]*white-space:\s*nowrap;/);
  assert.match(css, /#github-pow-sync:disabled[\s\S]*background:\s*#334155;/);

  assert.match(app, /Signed in as \$\{escapeHtml\(user\.displayName\)\} ✓/);
  assert.match(app, /Learning Path \(10 Rooms\)/);
  assert.doesNotMatch(app, /6 interactive hands-on labs/);
  assert.doesNotMatch(app, /DUE DEC 27, 2026/);
  assert.equal(App.formatDueTag(''), '');
  assert.equal(App.formatDueTag('Dec 27, 2026'), 'DUE DEC 27, 2026');
  assert.equal(App.formatDueTag('Jun 30, 2027'), 'DUE JUN 30, 2027');

  assert.match(pow, /<strong>Step 1 — Link GitHub<\/strong>/);
  assert.match(pow, /<strong>Step 2 — Create a public repo and install the app<\/strong>/);
  assert.match(pow, /<strong>Step 3 — Sync proof of work<\/strong>/);
  assert.doesNotMatch(pow, /1\. Step 1/);
  assert.match(pow, /id="github-pow-sync"/);
  assert.match(pow, /disabled/);
});

test('Recommended Lectures section and branding stay intact', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const videos = readFileSync('public/js/data/roomVideos.js', 'utf8');
  assert.match(app, /renderRoomVideosSection\(room\.id\)/);
  assert.match(videos, /Recommended Lectures &amp; Talks/);
});
