import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

function loadApp() {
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

function loadFoundations() {
  const store = new Map();
  const sandbox = {
    window: {
      AgentBox: {},
      localStorage: {
        getItem(key) { return store.has(key) ? store.get(key) : null; },
        setItem(key, value) { store.set(key, String(value)); }
      }
    }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/foundationsData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/foundations.js', 'utf8'), sandbox);
  return { Foundations: sandbox.window.AgentBox.Foundations, store, sandbox };
}

test('#/foundations and #/primer resolve to the Foundations view and alias to #/foundations', () => {
  const App = loadApp();
  assert.equal(App.parseHash('#/foundations').view, 'foundations');
  assert.equal(App.parseHash('#/primer').view, 'foundations');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /if \(currentView === 'foundations'\) return '\/foundations';/);
});

test('all 5 modules and the Graduation Gate render objective, deliverable, drill, and self-check', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  for (const code of ['P1', 'P2', 'P3', 'P4', 'P5']) {
    assert.match(html, new RegExp(code + ' \\/\\/'));
  }
  assert.equal((html.match(/<h3>Objective<\/h3>/g) || []).length, 5);
  assert.equal((html.match(/<h3>Hands-On Deliverable<\/h3>/g) || []).length, 5);
  assert.equal((html.match(/<h3>Deliberate Fault-Injection Drill<\/h3>/g) || []).length, 5);
  assert.equal((html.match(/<h3>Self-Check Command<\/h3>/g) || []).length, 5);
  assert.match(html, /Graduation Gate: Build your first tool-calling agent/);
  assert.match(html, /PRE-FLIGHT PREP · NOT HIRING EVIDENCE/);
  assert.match(html, /Ready for the Harness\? Enter ROOM-00 →/);
  assert.match(html, /href="\/room\/00"/);
  assert.match(html, /0 of 6 optional local checks\. These don't grade you and don't unlock a room\./);
  assert.match(html, /data-foundations-module-overview/);
  assert.match(html, /href="#p1"/);
  assert.match(html, /href="#p5"/);
});

test('primary top navigation bar includes Foundations and Builder', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const nav = html.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)[0];
  assert.match(nav, /Foundations/);
  assert.match(nav, /Builder/);
  assert.match(nav, /Command HQ/);
  assert.match(nav, /Learning Path/);
  assert.match(nav, /Field Manual/);
  assert.match(nav, /Capstone/);
  assert.match(nav, /Example portfolio/);
  assert.match(html, /data-quicknav-route>Engineering Foundations Primer/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /Missing any of these\? Complete the Engineering Foundations Primer →/);
  assert.match(app, /Free\. Learn to build AI agents, then attack what you built\./);
  assert.match(app, /Beginner, then Foundations Primer, then Builder, then the security tracks/);
});

test('spaceeggz_foundations_v1 local state never leaks into Public Dossier artifacts or AgentBox.Store', () => {
  const foundations = readFileSync('public/js/foundations.js', 'utf8');
  assert.match(foundations, /spaceeggz_foundations_v1/);
  assert.doesNotMatch(foundations, /AgentBox\.Store/);
  const store = readFileSync('public/js/state/store.js', 'utf8');
  const dossier = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.doesNotMatch(store, /spaceeggz_foundations_v1/);
  assert.doesNotMatch(dossier, /spaceeggz_foundations_v1/);
  const { Foundations, store: local } = loadFoundations();
  Foundations.readState();
  assert.equal(local.has('spaceeggz_foundations_v1'), false);
});

test('Graduation Gate links to the Pre-Flight starter template without leaking into other surfaces', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  const gate = html.match(/<section class="panel foundations-gate" data-foundations-gate>[\s\S]*?<\/section>/);
  assert.ok(gate, 'Graduation Gate card must render');
  const links = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).filter((a) => a.includes('spaceeggz-preflight-gate'));
  assert.equal(links.length, 1);
  assert.ok(gate[0].includes(links[0]), 'starter template link must be inside the Graduation Gate card');
  assert.match(links[0], /href="https:\/\/github\.com\/WestRocky\/spaceeggz-preflight-gate"/);
  assert.match(links[0], /target="_blank"/);
  assert.match(links[0], /rel="noopener noreferrer"/);
  assert.equal((html.match(/spaceeggz-preflight-gate/g) || []).length, 1);

  const index = readFileSync('public/index.html', 'utf8');
  const nav = index.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)[0];
  assert.doesNotMatch(nav, /spaceeggz-preflight-gate/);
  assert.doesNotMatch(index, /spaceeggz-preflight-gate/);

  const app = readFileSync('public/js/app.js', 'utf8');
  const dashboardStart = app.indexOf('function renderDashboard(');
  assert.notEqual(dashboardStart, -1);
  const dashboardEnd = app.indexOf('\n  function ', dashboardStart + 1);
  const dashboard = app.slice(dashboardStart, dashboardEnd === -1 ? undefined : dashboardEnd);
  assert.doesNotMatch(dashboard, /spaceeggz-preflight-gate/);
  assert.doesNotMatch(app, /spaceeggz-preflight-gate/);
  for (const path of ['public/js/operatorProfile.js', 'public/js/state/store.js']) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /spaceeggz-preflight-gate/, path);
  }

  const references = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile() && readFileSync(path).includes('spaceeggz-preflight-gate')) references.push(path);
    }
  }
  for (const dir of ['public', 'functions', 'artifacts']) walk(dir);
  assert.deepEqual(references.sort(), ['public/foundations/index.html', 'public/js/foundations.js', 'public/js/sitePages.js', 'public/llms.txt']);
});

function decodeHtml(value) {
  return value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

function moduleHtml(html, id) {
  const start = html.indexOf('<details class="panel foundations-module" data-foundations-module="' + id + '"');
  assert.notEqual(start, -1, id + ' accordion card must render');
  const nextModule = html.indexOf('<details class="panel foundations-module"', start + 1);
  const gate = html.indexOf('<section class="panel foundations-gate"', start + 1);
  const ends = [nextModule, gate].filter(index => index !== -1);
  assert.ok(ends.length, id + ' accordion card must end');
  return html.slice(start, Math.min(...ends));
}

function sectionHtml(card, key) {
  const match = card.match(new RegExp('<section class="foundations-lesson" data-foundations-section="' + key + '">([\\s\\S]*?)</section>'));
  assert.ok(match, key + ' section must render');
  return match[1];
}

test('P1–P5 each render four teaching sections with escaped code and a Copy button per block', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  const ids = new Set();
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) {
    const card = moduleHtml(html, id);
    for (const [key, title] of [
      ['mental', 'Mental Model'],
      ['commands', 'Exact Commands'],
      ['reference', 'Annotated Reference Code'],
      ['fault', 'Guided Fault-Injection']
    ]) {
      const section = sectionHtml(card, key);
      assert.ok(section.startsWith('<h3>' + title + '</h3>'), id + ' ' + title);
      assert.ok(decodeHtml(section.replace(/<[^>]+>/g, '')).length > 40);
      if (key !== 'mental') assert.match(section, /<pre[^>]*><code>[\s\S]+?<\/code><\/pre>/);
    }
    const blocks = [...card.matchAll(/<div class="foundations-code"(?: [^>]*)?>([\s\S]*?<\/pre>)/g)];
    const pres = [...card.matchAll(/<pre[^>]*id="([^"]+)"[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)];
    assert.ok(pres.length >= 4, id + ' must contain code blocks');
    assert.equal(blocks.length, pres.length);
    assert.equal((card.match(/<pre\b/g) || []).length, pres.length);
    for (const [, blockId, code] of pres) {
      assert.equal(ids.has(blockId), false, 'unique code block id ' + blockId);
      ids.add(blockId);
      assert.doesNotMatch(code, /[<>"']/);
      assert.doesNotMatch(code, /&(?!amp;|lt;|gt;|quot;|#39;)/);
      assert.ok(card.includes('<button type="button" class="btn btn-sm foundations-copy" data-foundations-copy="' + blockId + '"'));
    }
    assert.equal((card.match(/data-foundations-copy=/g) || []).length, pres.length);
    assert.match(card, new RegExp('data-foundations-check="' + id + '"'));
  }
});

test('Foundations lessons teach the required commands, contracts, and fault drills', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  const expected = {
    p1: {
      mental: ['virtual environment', 'Type annotations', 'bottom up', 'first frame in your own code'],
      commands: ['uv init preflight-p1', 'uv add pytest pydantic httpx'],
      reference: ['math_ops.py', 'test_math_ops.py', '@pytest.fixture', 'assert divide(*pair) == 4.0', 'with pytest.raises(ValueError):'],
      fault: ['assert divide("8", 2) == 4.0', "TypeError: unsupported operand type(s) for /: 'str' and 'int'"]
    },
    p2: {
      mental: ['ignores undeclared keys by default', 'fail closed', 'ConfigDict(extra="forbid")', 'model_validate_json()'],
      commands: ['uv add pytest pydantic httpx'],
      reference: ['class Triage(BaseModel)', 'ConfigDict(extra="forbid"', 'Field(ge=0.0, le=1.0)', 'try:', 'except ValidationError as exc:'],
      fault: ['json_invalid', '"confidence": "high"', 'float_type', '"override": true', 'extra_forbidden', 'Extra inputs are not permitted']
    },
    p3: {
      mental: ['cascading hang', '429 Too Many Requests', '503 Service Unavailable', '401 Unauthorized', '400 Bad Request'],
      commands: ['uv add pytest pydantic httpx'],
      reference: ['httpx.Client(timeout=3.0', 'max_retries = 2', 'r.status_code == 429', 'except httpx.TimeoutException:', 'return None'],
      fault: ['httpx.MockTransport', '429', '503', 'httpx.ReadTimeout', 'no API key']
    },
    p4: {
      mental: ['stdout', 'stderr', 'structured JSON', '0 means success', '1 means a data or contract failure', '2 means a transport failure'],
      commands: [
        'uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo "exit=$?"',
        'cat err.log | jq .',
        'curl -v http://127.0.0.1:8787/v1/triage',
        'uv run python -m pdb cli.py',
        'n — next', 's — step', 'p var', 'c — continue'
      ],
      reference: ['argparse', 'json.dumps(', 'file=sys.stderr', 'raise SystemExit(code)'],
      fault: ['/bad', '/unavailable', 'exit=1', 'exit=2', 'cat err.log | jq .']
    },
    p5: {
      mental: ['fresh, temporary machine', 'works on my machine', 'first failed step'],
      commands: ['git checkout -b feat/preflight'],
      reference: [
        '.github/workflows/ci.yml', 'permissions:', 'contents: read',
        'actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0',
        'astral-sh/setup-uv@d4b2f3b6ecc6e67c4457f6d3e41ec42d3d0fcb86 # v5.4.2',
        'uv run pytest -v'
      ],
      fault: ['git add -A && git commit -m "test: add failing case"', 'git push -u origin feat/preflight', 'assert divide(*pair) == 5.0', 'FAILED tests/test_math_ops.py::test_divide', 'second commit', 'green']
    }
  };
  for (const [id, sections] of Object.entries(expected)) {
    const card = moduleHtml(html, id);
    for (const [key, phrases] of Object.entries(sections)) {
      const text = decodeHtml(sectionHtml(card, key).replace(/<[^>]+>/g, ''));
      for (const phrase of phrases) assert.ok(text.includes(phrase), id + ' ' + key + ' missing: ' + phrase);
    }
  }
});

test('Foundations rendering escapes hostile lesson text, labels, and code', () => {
  const { Foundations, sandbox } = loadFoundations();
  const mod = sandbox.window.AgentBox.FoundationsData.MODULES[0];
  const attack = '<img src=x onerror="alert(1)"> & \'quoted\'';
  mod.lesson.reference = [{ label: attack, code: attack }, { p: attack + ' `<script>alert(2)</script>`' }];
  const html = Foundations.render();
  assert.doesNotMatch(html, /<img|<script>/);
  assert.ok(html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;quoted&#39;'));
  assert.ok(html.includes('<code>&lt;script&gt;alert(2)&lt;/script&gt;</code>'));
});

function fakeRoot(codeText = '') {
  const listeners = new Map();
  const on = (name) => (event, fn) => {
    if (!listeners.has(name)) listeners.set(name, []);
    listeners.get(name).push(fn);
  };
  const attrs = new Map([['data-foundations-copy', 'block']]);
  const status = { textContent: '' };
  const header = { textContent: 'math_ops.py' };
  const wrapper = {
    querySelector(selector) {
      if (selector === 'pre code') return { textContent: codeText };
      if (selector === '.foundations-copy-status') return status;
      if (selector === '.foundations-code-header span') return header;
      return null;
    }
  };
  const button = {
    textContent: 'Copy',
    getAttribute(key) { return attrs.has(key) ? attrs.get(key) : null; },
    setAttribute(key, value) { attrs.set(key, value); },
    addEventListener: on('button'),
    closest() { return wrapper; },
    focus() {}
  };
  const inputAttrs = new Map([['data-foundations-check', 'p2']]);
  const input = {
    checked: false,
    getAttribute(key) { return inputAttrs.get(key); },
    addEventListener: on('input')
  };
  const counter = { textContent: '' };
  const root = {
    querySelector(selector) { return selector === '[data-foundations-counter]' ? counter : null; },
    querySelectorAll(selector) {
      if (selector === '[data-foundations-check]') return [input];
      if (selector === '[data-foundations-copy]') return [button];
      return [];
    }
  };
  return { root, listeners, button, status, input, counter };
}

test('Foundations Copy buttons copy exact code, show feedback, and handle clipboard failure', async () => {
  const { Foundations, sandbox, store } = loadFoundations();
  const copied = [];
  const timers = [];
  sandbox.window.navigator = { clipboard: { async writeText(text) { copied.push(text); } } };
  sandbox.window.setTimeout = (fn) => { timers.push(fn); return timers.length; };
  sandbox.window.clearTimeout = () => {};
  const text = 'if a < b && c > d:\n    print("quoted")';
  const fake = fakeRoot(text);
  Foundations.bind(fake.root);
  Foundations.bind(fake.root);
  assert.equal(fake.listeners.get('button').length, 1);
  await fake.listeners.get('button')[0]();
  assert.deepEqual(copied, [text]);
  assert.equal(fake.button.textContent, 'Copied');
  assert.equal(fake.status.textContent, 'Copied to clipboard.');
  timers.at(-1)();
  assert.equal(fake.button.textContent, 'Copy');

  sandbox.window.navigator.clipboard.writeText = async () => { throw new Error('denied'); };
  await fake.listeners.get('button')[0]();
  assert.equal(fake.button.textContent, 'Copy failed');
  assert.equal(store.size, 0);
});

test('Foundations preserves local checkbox progress, boundary banner, Graduation Gate, and ROOM-00 CTA', () => {
  const { Foundations, store } = loadFoundations();
  const fake = fakeRoot();
  Foundations.bind(fake.root);
  fake.input.checked = true;
  fake.listeners.get('input')[0]();
  assert.deepEqual([...store.keys()], ['spaceeggz_foundations_v1']);
  assert.deepEqual(JSON.parse(store.get('spaceeggz_foundations_v1')), {
    p1: false, p2: true, p3: false, p4: false, p5: false, gate: false
  });
  assert.equal(fake.counter.textContent, '1 of 6 optional local checks. These don\'t grade you and don\'t unlock a room.');
  const html = Foundations.render();
  assert.match(html, /data-foundations-check="p2" checked/);
  assert.match(html, /PRE-FLIGHT PREP · NOT HIRING EVIDENCE/);
  assert.match(html, /<a class="btn btn-cyan" href="https:\/\/github\.com\/WestRocky\/spaceeggz-preflight-gate" target="_blank" rel="noopener noreferrer" data-foundations-preflight>/);
  assert.match(html, /<a class="btn btn-primary" href="\/room\/00" data-foundations-room00>Ready for the Harness\? Enter ROOM-00 →<\/a>/);

  fake.input.checked = false;
  fake.listeners.get('input')[0]();
  assert.equal(JSON.parse(store.get('spaceeggz_foundations_v1')).p2, false);
  assert.equal(fake.counter.textContent, '0 of 6 optional local checks. These don\'t grade you and don\'t unlock a room.');
});

test('Foundations lesson data loads before its renderer and stays out of telemetry and dossiers', () => {
  const index = readFileSync('public/foundations/index.html', 'utf8');
  assert.match(index, /src="\/js\/homeBoot\.js"/);
  const registry = readFileSync('public/js/data/rooms.config.js', 'utf8');
  const dataAt = registry.indexOf('add("/js/data/foundationsData.js")');
  const renderAt = registry.indexOf('add("/js/foundations.js")');
  assert.ok(dataAt >= 0 && renderAt > dataAt);
  const data = readFileSync('public/js/data/foundationsData.js', 'utf8');
  assert.doesNotMatch(data, /localStorage|AgentBox\.Store|spaceeggz-preflight-gate/);
  for (const path of ['public/js/operatorProfile.js', 'public/js/state/store.js', 'public/js/data/referenceTelemetry.js']) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /spaceeggz_foundations_v1|FoundationsData|spaceeggz-preflight-gate/, path);
  }
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.foundations-code pre\.foundations-command \{[^}]*overflow-x: auto;[^}]*\}/);
  assert.match(css, /\.foundations-code pre\.foundations-command \{[^}]*max-width: 100%;/);
  assert.match(css, /\.foundations-module-body \{ grid-template-columns: minmax\(0, 1fr\); \}/);
});

function codeBlocks(card) {
  return [...card.matchAll(/<div class="foundations-code"([^>]*)>([\s\S]*?)<\/pre>/g)].map((match) => {
    const attrs = match[1];
    const body = match[2];
    const kind = (attrs.match(/data-foundations-kind="([^"]+)"/) || [])[1];
    const file = (attrs.match(/data-foundations-file="([^"]+)"/) || [])[1];
    const header = body.match(/<div class="foundations-code-header"><span class="mono">([\s\S]*?)<\/span>/);
    const badge = body.match(/<strong class="foundations-badge[^"]*">([^<]+)<\/strong>/);
    const code = body.match(/<pre[^>]*><code>([\s\S]*?)<\/code>/);
    assert.ok(header && code);
    return {
      kind,
      file: file && decodeHtml(file),
      label: decodeHtml(header[1].replace(/<[^>]+>/g, '')),
      badge: badge && decodeHtml(badge[1]),
      code: decodeHtml(code[1]),
      index: match.index
    };
  });
}

function findBlock(blocks, predicate, message = 'expected code block') {
  const index = blocks.findIndex(predicate);
  assert.notEqual(index, -1, message);
  return index;
}

function assertOrder(indices, message) {
  for (let i = 0; i < indices.length; i++) {
    assert.ok(indices[i] >= 0, message);
    if (i > 0) assert.ok(indices[i - 1] < indices[i], message + ': ' + indices.join(', '));
  }
}

test('Foundations code blocks have clear badges and collapsible heredoc alternatives', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  const files = [];
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) {
    const card = moduleHtml(html, id);
    const blocks = codeBlocks(card);
    assert.equal(blocks.length, (card.match(/<pre\b/g) || []).length);
    const details = [...card.matchAll(/<details class="foundations-heredoc" data-foundations-heredoc="([^"]+)">([\s\S]*?)<\/details>/g)];
    for (const [i, block] of blocks.entries()) {
      assert.ok(['SHELL', 'FILE', 'FILE EDIT', 'OUTPUT'].includes(block.kind), id + ': ' + block.label);
      assert.equal(block.badge, block.kind);
      assert.ok(block.label.startsWith(block.kind));
      if (block.kind === 'FILE') {
        files.push(block.file);
        const expected = block.file === '.github/workflows/ci.yml'
          ? 'FILE — save at .github/workflows/ci.yml, do NOT paste into terminal'
          : 'FILE — ' + block.file + ' — save in project root, do NOT paste into terminal';
        assert.equal(block.label, expected);
        const next = blocks[i + 1];
        assert.equal(next.kind, 'SHELL');
        assert.equal(next.label, 'SHELL (create via heredoc) — ' + block.file);
        const start = block.file === '.github/workflows/ci.yml'
          ? "mkdir -p .github/workflows && cat << 'EOF' > .github/workflows/ci.yml"
          : "cat << 'EOF' > " + block.file;
        assert.equal(next.code, start + '\n' + block.code + '\nEOF');
        const detail = details.find(d => decodeHtml(d[1]) === block.file);
        assert.ok(detail, block.file + ' heredoc must start collapsed');
        assert.ok(detail[2].includes('<summary>SHELL (create via heredoc)</summary>'));
        assert.equal(codeBlocks(detail[2])[0].code, next.code);
      } else if (block.kind === 'FILE EDIT' || block.kind === 'OUTPUT') {
        assert.match(block.label, /do NOT paste into terminal/);
      }
      if (block.kind === 'SHELL') {
        assert.doesNotMatch(block.code, /\[[^\]]+\]\(https?:\/\/[^)]+\)/);
        assert.doesNotMatch(block.code, /--url \.\.\./);
        if (!block.label.startsWith('SHELL (create via heredoc)')) {
          if (/^(?:uv init|uv add)\b/m.test(block.code)) {
            assert.doesNotMatch(block.code, /\buv run\b/, 'setup must be separate from execution');
          }
        }
      }
    }
  }
  assert.deepEqual(files, [
    'math_ops.py', 'test_math_ops.py', 'contract_demo.py', 'http_client_demo.py',
    'test_http_client_demo.py', 'cli.py', 'mock_triage.py', '.github/workflows/ci.yml'
  ]);
});

test('P1–P3 follow setup, file creation, and execution order', () => {
  const { Foundations } = loadFoundations();
  const html = Foundations.render();
  const cases = [
    ['p1', 'SHELL — Step 1: Initialize project & install pytest', 'uv init preflight-p1\ncd preflight-p1\nuv add pytest pydantic httpx',
      ['math_ops.py', 'test_math_ops.py'], 'SHELL — Step 2: Run tests', 'uv run pytest -v'],
    ['p2', 'SHELL — Step 1: Install Pydantic', 'uv add pytest pydantic httpx',
      ['contract_demo.py'], 'SHELL — Step 2: Run contract check', 'uv run python contract_demo.py'],
    ['p3', 'SHELL — Step 1: Install httpx', 'uv add pytest pydantic httpx',
      ['http_client_demo.py'], 'SHELL — Step 2: Run offline mock demo', 'uv run python http_client_demo.py']
  ];
  for (const [id, setupLabel, setup, files, runLabel, run] of cases) {
    const blocks = codeBlocks(moduleHtml(html, id));
    const setupAt = findBlock(blocks, b => b.kind === 'SHELL' && b.label === setupLabel && b.code === setup, setupLabel);
    const fileAts = files.map(name => findBlock(blocks, b => b.kind === 'FILE' && b.file === name, name));
    const runAt = findBlock(blocks, b => b.kind === 'SHELL' && b.label === runLabel && b.code === run, runLabel);
    assertOrder([setupAt, ...fileAts, runAt], id);
  }

  const p1 = codeBlocks(moduleHtml(html, 'p1'));
  assert.equal(p1.find(b => b.file === 'math_ops.py').code.split('\n')[3], '    return a / b');
  assert.equal(p1.find(b => b.file === 'test_math_ops.py').code.split('\n')[6], '    assert divide(*pair) == 4.0  # happy path');
  const p1Edit = p1.find(b => b.kind === 'FILE EDIT');
  assert.equal(p1Edit.label, 'FILE EDIT — replace line 7 in test_math_ops.py (do NOT paste into terminal)');
  assert.equal(p1Edit.code, '    assert divide("8", 2) == 4.0');

  const p2 = codeBlocks(moduleHtml(html, 'p2'));
  const edits = p2.filter(b => b.kind === 'FILE EDIT' && b.label === 'FILE EDIT — replace raw in contract_demo.py (do NOT paste into terminal)');
  assert.equal(edits.length, 3);
  for (const edit of edits) assert.match(edit.code, /^raw = '.*'$/);

  const p3 = codeBlocks(moduleHtml(html, 'p3'));
  const client = p3.filter(b => b.kind === 'FILE' && b.file === 'http_client_demo.py');
  assert.equal(client.length, 1);
  assert.match(client[0].code, /def fetch\(/);
  assert.match(client[0].code, /if __name__ == "__main__":\n    demo = httpx\.MockTransport/);
  assertOrder([
    findBlock(p3, b => b.kind === 'FILE' && b.file === 'test_http_client_demo.py'),
    findBlock(p3, b => b.kind === 'SHELL' && b.code === 'uv run pytest -v test_http_client_demo.py')
  ], 'P3 fault tests');
});

test('P4 creates files before separate terminal sessions and fault checks', () => {
  const { Foundations } = loadFoundations();
  const card = moduleHtml(Foundations.render(), 'p4');
  const blocks = codeBlocks(card);
  const base = 'http://127.0.0.1:8787';
  const success = 'uv run python cli.py --url ' + base + '/v1/triage 2>err.log; echo "exit=$?"';
  const expected = [
    ['SHELL — Terminal 1: Start local mock server (leave running)', 'uv run python mock_triage.py'],
    ['SHELL — Terminal 2: Inspect streams, exit code, and headers', success + '\ncat err.log | jq .\ncurl -v ' + base + '/v1/triage'],
    ['SHELL — Optional interactive debugger session (standalone)', 'uv run python -m pdb cli.py --url ' + base + '/v1/triage']
  ];
  assertOrder([
    findBlock(blocks, b => b.kind === 'FILE' && b.file === 'cli.py'),
    findBlock(blocks, b => b.kind === 'FILE' && b.file === 'mock_triage.py'),
    ...expected.map(([label, code]) => findBlock(blocks, b => b.kind === 'SHELL' && b.label === label && b.code === code, label))
  ], 'P4 files and terminals');

  const faults = codeBlocks(sectionHtml(card, 'fault')).filter(b => b.kind === 'SHELL');
  assert.equal(faults.length, 3);
  ['/v1/triage', '/bad', '/unavailable'].forEach((path, i) => {
    assert.equal(faults[i].code, 'uv run python cli.py --url ' + base + path + ' 2>err.log; echo "exit=$?"\ncat err.log | jq .');
  });
  assert.equal(blocks.at(-1).kind, 'SHELL');
  assert.equal(blocks.at(-1).code, success);
  assert.doesNotMatch(card, /validator\.py/);
  assert.ok(decodeHtml(card.replace(/<[^>]+>/g, '')).includes(
    'Run with mock_triage.py active in another terminal (expect exit=0); if stopped, expect exit=2.'
  ));
});

test('P5 separates repository setup, warnings, and fault-injection commits', () => {
  const { Foundations } = loadFoundations();
  const card = moduleHtml(Foundations.render(), 'p5');
  const blocks = codeBlocks(card);
  const byLabel = label => findBlock(blocks, b => b.label === label, label);
  const workflow = findBlock(blocks, b => b.kind === 'FILE' && b.file === '.github/workflows/ci.yml');
  assert.match(blocks[workflow].code, /permissions:\n  contents: read/);
  assert.match(blocks[workflow].code, /actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/);
  assert.match(blocks[workflow].code, /astral-sh\/setup-uv@d4b2f3b6ecc6e67c4457f6d3e41ec42d3d0fcb86/);

  const initial = byLabel('SHELL — Step 1: Local initial commit');
  const remote = byLabel('SHELL — Step 2: Connect GitHub remote (edit YOUR-USERNAME before running)');
  const branch = byLabel('SHELL — Step 3: Create feature branch');
  assert.equal(blocks[initial].code, 'git status --short\ngit add -A\ngit commit -m "chore: save preflight project"\ngit branch -M main');
  assert.equal(blocks[remote].code, 'git remote add origin https://github.com/YOUR-USERNAME/preflight-p1.git && git push -u origin main');
  assert.equal(blocks[branch].code, 'git checkout -b feat/preflight');

  const warnings = [...card.matchAll(/<p class="foundations-warning">([\s\S]*?)<\/p>/g)]
    .map(match => ({ index: match.index, text: decodeHtml(match[1].replace(/<[^>]+>/g, '')) }));
  const ignore = warnings.find(w => w.text.includes('.gitignore'));
  assert.ok(ignore);
  assert.match(ignore.text, /\.venv/);
  assert.match(ignore.text, /err\.log/);
  assert.match(ignore.text, /git add -A/);
  const username = warnings.find(w => w.text.includes('Replace YOUR-USERNAME'));
  assert.ok(username);
  assert.equal(username.text, 'Replace YOUR-USERNAME with your GitHub username before executing. If you accidentally ran it unedited, fix it with git remote set-url origin https://github.com/<YOUR-USERNAME>/preflight-p1.git.');
  assertOrder([blocks[workflow].index, ignore.index, blocks[initial].index, username.index, blocks[remote].index, blocks[branch].index], 'P5 setup');

  const fault = codeBlocks(sectionHtml(card, 'fault'));
  assert.deepEqual(fault.map(b => b.kind), ['FILE EDIT', 'SHELL', 'OUTPUT', 'FILE EDIT', 'SHELL', 'SHELL']);
  assert.equal(fault[0].code, '    assert divide(*pair) == 5.0');
  assert.match(fault[1].code, /git commit -m "test: add failing case"/);
  assert.match(fault[1].code, /git push -u origin feat\/preflight/);
  assert.equal(fault[3].code, '    assert divide(*pair) == 4.0  # happy path');
  assert.equal(fault[4].code, 'uv run pytest -v');
  assert.match(fault[5].code, /git commit -m "fix: restore division assertion"/);
  assert.ok(blocks[branch].index < card.indexOf('data-foundations-section="fault"'));
  assert.equal(blocks.at(-1).code, 'git status --short && git log -1 --oneline');
});

test('Foundations preserves lesson content and self-check commands', () => {
  const { Foundations, sandbox } = loadFoundations();
  const modules = sandbox.window.AgentBox.FoundationsData.MODULES;
  const html = Foundations.render();
  const preserved = {
    objectives: modules.map(m => [m.id, m.title, m.objective, m.deliverable, m.drill]),
    mental: modules.map(m => m.lesson.mental),
    gate: html.match(/<section class="panel foundations-gate"[\s\S]*?<\/section>/)[0]
  };
  const digest = createHash('sha256').update(JSON.stringify(preserved)).digest('hex');
  assert.equal(digest, '7a8710b33cb382c4c4d2f0b3bafdbd422206553e72ff351d077e5e1c9e5b259a');
  const checks = [
    'uv run pytest -q',
    'uv run python -c "from pydantic import BaseModel, ConfigDict, ValidationError"',
    'uv run python -c "import httpx; print(httpx.Timeout(5.0))"',
    'uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo "exit=$?"'
  ];
  checks.forEach((code, i) => {
    const last = codeBlocks(moduleHtml(html, 'p' + (i + 1))).at(-1);
    assert.equal(last.kind, 'SHELL');
    assert.equal(last.code, code);
  });
});
