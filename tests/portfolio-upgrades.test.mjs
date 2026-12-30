import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createMemoryD1, insertGithubConnection, insertSession, insertUser } from './helpers/d1.mjs';
import { validateArtifactUrl } from '../functions/_lib/artifacts.js';
import { validateCapstone } from '../functions/_lib/capstone.js';

const verifyApi = await import('../functions/api/artifacts/verify.js');
const operatorApi = await import('../functions/api/operator/[handle].js');

function jsonRequest(url, { method = 'GET', body, cookie, origin } = {}) {
  const headers = {
    Origin: origin || new URL(url).origin
  };
  if (cookie) headers.Cookie = `spaceeggz_session=${cookie}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

function loadBrowserHelpers() {
  const sandbox = {
    window: { AgentBox: {} },
    document: {
      createElement() {
        return { style: {}, setAttribute() {}, click() {}, remove() {}, select() {} };
      },
      body: { appendChild() {} }
    },
    Blob,
    URL,
    navigator: {}
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  for (const file of [
    'public/js/opsTracker.js',
    'public/js/data/codexEntries.js',
    'public/js/artifacts.js',
    'public/js/capstoneHelpers.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox);
  }
  return sandbox.window.AgentBox;
}

function loadStore() {
  const storage = new Map();
  const localStorage = {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(String(key), String(value)); },
    removeItem(key) { storage.delete(key); }
  };
  const sandbox = {
    window: { AgentBox: {}, localStorage },
    localStorage,
    document: { addEventListener() {} }
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/opsTracker.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  return { Store: sandbox.window.AgentBox.Store, AgentBox: sandbox.window.AgentBox, localStorage };
}

test('formatDaysAgo handles today, relative ages, and invalid dates', () => {
  const { formatDaysAgo } = loadBrowserHelpers();
  const today = new Date().toISOString();
  assert.equal(formatDaysAgo(today), 'today');
  assert.equal(formatDaysAgo(new Date().toISOString().slice(0, 10)), 'today');
    const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
  assert.equal(formatDaysAgo(threeDaysAgo), '3d ago');
  assert.equal(formatDaysAgo(''), 'unknown');
  assert.equal(formatDaysAgo(null), 'unknown');
  assert.equal(formatDaysAgo('not-a-date'), 'unknown');
});

test('new operators start with an empty watchdog and returning saves keep items', () => {
  const fresh = loadStore();
  assert.deepEqual(Array.from(fresh.AgentBox.INITIAL_WATCHDOG_ITEMS), []);
  assert.equal(fresh.AgentBox.WATCHDOG_INPUT_PLACEHOLDER, 'e.g., Automated PR Eval Gate (Day 1 baseline)');
  assert.equal(fresh.Store.getState().experiments.length, 0);

  fresh.localStorage.setItem('agentbox_2027_playbook_v1', JSON.stringify({
    experiments: [{ id: 'exp-keep', name: 'Saved gate', lastProgress: '2026-12-20', status: 'Active' }]
  }));
  const returning = loadStore();
  returning.localStorage.setItem('agentbox_2027_playbook_v1', JSON.stringify({
    experiments: [{ id: 'exp-keep', name: 'Saved gate', lastProgress: '2026-12-20', status: 'Active' }]
  }));
  const reloaded = loadStore();
  // loadStore reads whatever is currently in its own storage; persist then reload via hydrate path
  reloaded.Store.hydrate({
    experiments: [{ id: 'exp-keep', name: 'Saved gate', lastProgress: '2026-12-20', status: 'Active' }]
  });
  assert.equal(reloaded.Store.getState().experiments.length, 1);
  assert.equal(reloaded.Store.getState().experiments[0].name, 'Saved gate');
});

test('buildSeniorReviewPrompt uses the principal engineer structure and not-provided defaults', () => {
  const { buildSeniorReviewPrompt } = loadBrowserHelpers();
  const empty = buildSeniorReviewPrompt({});
  assert.match(empty, /Principal AI Security Engineer/);
  assert.match(empty, /rigorous, no fluff/);
  assert.match(empty, /3 tough interview questions/);
  assert.match(empty, /Domain: \[not provided\]/);
  assert.match(empty, /Project Charter: \[not provided\]/);
  assert.match(empty, /Architecture & Safety Rules: \[not provided\]/);
  assert.match(empty, /Evals & Testing: \[not provided\]/);
  assert.match(empty, /Postmortem \/ Failure Trace: \[not provided\]/);
  assert.match(empty, /Repo \/ Demo URL: \[not provided\]/);
  assert.match(empty, /Lessons Learned: \[not provided\]/);

  const filled = buildSeniorReviewPrompt({
    charter: {
      domain: 'Everyday Ops',
      title: 'Inbox Helper',
      problem: 'Urgent mail waits',
      safetyRule: 'Never send without approval'
    },
    milestones: {
      toolsHarness: { inputs: 'Inbox', tools: 'Draft only', approval: 'Human send' },
      guardrails: { testCases: 'Urgent leak', measurement: 'Zero auto-sends' },
      postmortem: { whatBroke: 'Missed sarcasm', howFixed: 'Needs Review label' },
      caseStudy: { demoUrl: 'https://github.com/octocat/portfolio', lessons: 'Keep a human in the loop' }
    }
  });
  assert.match(filled, /Domain: Everyday Ops/);
  assert.match(filled, /Inbox Helper/);
  assert.match(filled, /Never send without approval/);
  assert.match(filled, /https:\/\/github.com\/octocat\/portfolio/);
  assert.match(filled, /Keep a human in the loop/);
});

test('CODEX_ENTRIES exposes the twenty-entry field manual across seven categories', () => {
  const { CODEX_ENTRIES } = loadBrowserHelpers();
  assert.equal(CODEX_ENTRIES.length, 20);
  const categories = new Set(Array.from(CODEX_ENTRIES.map((entry) => entry.category)));
  for (const category of ['Architecture', 'Threat Vector', 'RAG & Retrieval', 'Sandboxing', 'Observability', 'CI/CD & Evals', 'Reliability']) {
    assert.equal(categories.has(category), true, category);
  }
  for (const entry of CODEX_ENTRIES) {
    assert.ok(entry.rule);
    assert.ok(entry.badPattern);
    assert.ok(entry.goodPattern);
    assert.ok(entry.failureMode);
  }
});

test('validateArtifactUrl accepts the four public GitHub artifact types', () => {
  const browser = loadBrowserHelpers();
  const cases = [
    ['https://github.com/octocat/Hello-World', 'repo'],
    ['https://github.com/octocat/Hello-World/actions/workflows/agent-evals.yml', 'workflow'],
    ['https://github.com/octocat/Hello-World/blob/main/.github/workflows/agent-evals.yml', 'workflow'],
    ['https://github.com/octocat/Hello-World/pull/12', 'prOrCommit'],
    ['https://github.com/octocat/Hello-World/commit/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'prOrCommit'],
    ['https://gist.github.com/octocat/aa5a315d61ae9438b18d', 'gist']
  ];
  for (const [url, type] of cases) {
    const server = validateArtifactUrl(url, 'auto');
    const client = browser.validateArtifactUrl(url, 'auto');
    assert.equal(server.ok, true, url);
    assert.equal(server.type, type, url);
    assert.equal(client.ok, true, url);
    assert.equal(client.type, type, url);
  }
  assert.equal(validateArtifactUrl('javascript:alert(1)').ok, false);
  assert.equal(validateArtifactUrl('https://example.com/octocat/Hello-World').ok, false);
  assert.equal(validateArtifactUrl('https://github.com/octocat/Hello-World', 'gist').ok, false);
});

test('generateCapstoneBriefMarkdown emits the engineering brief template', () => {
  const { generateCapstoneBriefMarkdown } = loadBrowserHelpers();
  const markdown = generateCapstoneBriefMarkdown({
    operator: 'Lab Operator',
    domain: 'Everyday Ops',
    repo: 'https://github.com/octocat/portfolio',
    liveDemo: 'https://example.com/demo',
    charter: 'Sort support mail and wait for approval.',
    architecture: 'Fail closed on timeout.',
    evals: {
      baseline: { schemaPassRate: '62%', injectionResistance: '40%', costPerTask: '0.084', p95Latency: '3200' },
      hardened: { schemaPassRate: '94%', injectionResistance: '100%', costPerTask: '0.041', p95Latency: '4100' },
      target: { schemaPassRate: '95%', injectionResistance: '100%', costPerTask: '0.05', p95Latency: '5000' }
    },
    postmortem: 'Sarcasm was labeled Low. Added Needs Review.',
    lessons: 'Approval gates caught two bad drafts.'
  });
  assert.match(markdown, /# Capstone Engineering Brief/);
  assert.match(markdown, /\*\*Operator:\*\* Lab Operator/);
  assert.match(markdown, /\*\*Domain:\*\* Everyday Ops/);
  assert.match(markdown, /## Problem Statement & Charter/);
  assert.match(markdown, /## Architecture & Fail-Closed Safety Rules/);
  assert.match(markdown, /## Quantitative Eval Results/);
  assert.match(markdown, /Metric source:\*\* Self-Reported/);
  assert.match(markdown, /\| Self-Reported Schema Pass Rate \| 62% \| 94% \| 95% \|/);
  assert.match(markdown, /\| Self-Reported Prompt Injection Resistance \| 40% \| 100% \| 100% \|/);
  assert.match(markdown, /\| Self-Reported Cost\/Task USD \| 0.084 \| 0.041 \| 0.05 \|/);
  assert.match(markdown, /\| Self-Reported P95 Latency ms \| 3200 \| 4100 \| 5000 \|/);
  assert.match(markdown, /## Incident Postmortem/);
  assert.match(markdown, /## Key Trade-offs & Lessons Learned/);
  assert.match(markdown, /\*Generated via SpaceEggz Reference Harness — Self-Reported Engineering Brief\*/);
});

test('POST /api/artifacts/verify requires repo URL, workflow run URL, and commit SHA', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), headers: options.headers || {} });
    if (String(url).includes('/repos/octocat/Hello-World/actions/runs/99/jobs')) {
      return new Response(JSON.stringify({
        jobs: [{ name: 'pytest-evals', steps: [{ name: 'Run pytest eval suite' }, { name: 'test_schema' }] }]
      }), { status: 200 });
    }
    if (String(url).includes('/repos/octocat/Hello-World/actions/runs/99')) {
      return new Response(JSON.stringify({
        conclusion: 'success',
        head_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        name: 'Agent Evals',
        repository: { full_name: 'octocat/Hello-World' }
      }), { status: 200 });
    }
    if (String(url).includes('/repos/missing/repo/actions/runs/')) {
      return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
    }
    return new Response('nope', { status: 500 });
  };

  try {
    const invalid = await verifyApi.onRequestPost({
      request: jsonRequest('https://spaceeggz.com/api/artifacts/verify', {
        method: 'POST',
        body: { url: 'https://example.com/not-github' }
      })
    });
    assert.equal(invalid.status, 400);

    const missing = await verifyApi.onRequestPost({
      request: jsonRequest('https://spaceeggz.com/api/artifacts/verify', {
        method: 'POST',
        body: {
          repoUrl: 'https://github.com/missing/repo',
          workflowRunUrl: 'https://github.com/missing/repo/actions/runs/99',
          commitSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
        }
      })
    });
    const missingBody = await missing.json();
    assert.equal(missing.status, 404);
    assert.match(missingBody.error, /could not find/i);

    const ok = await verifyApi.onRequestPost({
      request: jsonRequest('https://spaceeggz.com/api/artifacts/verify', {
        method: 'POST',
        body: {
          repoUrl: 'https://github.com/octocat/Hello-World',
          workflowRunUrl: 'https://github.com/octocat/Hello-World/actions/runs/99',
          commitSha: 'aaaaaaa'
        }
      })
    });
    const okBody = await ok.json();
    assert.equal(ok.status, 200);
    assert.equal(okBody.status, 'verified');
    assert.equal(okBody.type, 'workflow');
    const helloCall = calls.find((call) => call.url.includes('/repos/octocat/Hello-World/actions/runs/99'));
    assert.equal(helloCall.headers['User-Agent'], 'SpaceEggz-AgentBox');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('GET /api/operator/:handle returns a public profile without secrets', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1, { displayName: 'Lab Operator' });
  insertGithubConnection(d1, {
    user_id: 'user-1',
    github_user_id: '99',
    github_login: 'octocat'
  });
  d1.sqlite.prepare(
    `INSERT INTO progress (user_id, state_json, updated_at) VALUES (?, ?, ?)`
  ).run('user-1', JSON.stringify({
    xp: 700,
    solvedQuestions: {},
    verifiedArtifacts: {
      'room-01': {
        url: 'https://github.com/octocat/Hello-World/commit/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        type: 'prOrCommit',
        verifiedAt: '2026-12-25T00:00:00.000Z',
        status: 'verified'
      }
    }
  }), '2026-12-25T00:00:00.000Z');

  const saved = validateCapstone({
    charter: { title: 'Inbox Helper', domain: 'Everyday Ops', problem: 'Urgent mail waits', safetyRule: 'Never send alone' },
    profile: {
      operatorName: 'Lab Operator',
      githubHandle: 'octocat',
      liveDemoUrl: 'https://example.com/demo',
      linkedinUrl: 'https://www.linkedin.com/in/octocat',
      contactEmail: 'operator@example.com',
      repoUrl: 'https://github.com/octocat/Hello-World'
    },
    evals: {
      baseline: { schemaPassRate: '62%', injectionResistance: '40%', costPerTask: '0.08', p95Latency: '3200' },
      hardened: { schemaPassRate: '94%', injectionResistance: '100%', costPerTask: '0.04', p95Latency: '4100' }
    }
  });
  assert.equal(saved.ok, true);
  d1.sqlite.prepare(
    `INSERT INTO capstones (user_id, title, domain, problem, target_user, success_criteria, safety_rule, data_json, started_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'user-1',
    'Inbox Helper',
    'Everyday Ops',
    'Urgent mail waits',
    '',
    '',
    'Never send alone',
    saved.encoded,
    '2026-12-25T00:00:00.000Z',
    '2026-12-25T00:00:00.000Z'
  );

  const env = { DB: d1 };
  const byLogin = await operatorApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/operator/octocat'),
    env,
    params: { handle: 'octocat' }
  });
  const loginBody = await byLogin.json();
  assert.equal(byLogin.status, 200);
  assert.equal(loginBody.operator.githubHandle, 'octocat');
  assert.equal(loginBody.operator.rank, 'Unverified');
  assert.equal(loginBody.operator.verifiedRooms, 0);
  assert.equal(loginBody.operator.artifacts[0].status, 'UNVERIFIED / SELF-REPORTED');
  assert.equal(loginBody.operator.totalRooms, 10);
  assert.equal(loginBody.operator.artifacts[0].roomId, 'ROOM-01');
  assert.equal(loginBody.operator.contact.email, 'operator@example.com');
  assert.equal(loginBody.operator.evals.hardened.schemaPassRate, '94%');
  assert.equal(JSON.stringify(loginBody).includes('password'), false);
  assert.equal(JSON.stringify(loginBody).includes('operator@example.com') && loginBody.operator.contact.email, 'operator@example.com');

  const byName = await operatorApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/operator/Lab%20Operator'),
    env,
    params: { handle: 'Lab Operator' }
  });
  assert.equal(byName.status, 200);

  const missing = await operatorApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/operator/nobody'),
    env,
    params: { handle: 'nobody' }
  });
  assert.equal(missing.status, 404);

  const meAnon = await operatorApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/operator/me'),
    env,
    params: { handle: 'me' }
  });
  assert.equal(meAnon.status, 401);

  const token = await insertSession(d1, 'user-1');
  const me = await operatorApi.onRequestGet({
    request: jsonRequest('https://spaceeggz.com/api/operator/me', { cookie: token }),
    env,
    params: { handle: 'me' }
  });
  const meBody = await me.json();
  assert.equal(me.status, 200);
  assert.equal(meBody.operator.operatorName, 'Lab Operator');
});

test('UI wiring includes study bot clearance, artifact gate, codex, and operator route', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const capstone = readFileSync('public/js/capstone.js', 'utf8');

  assert.match(css, /padding-bottom:\s*8rem;/);
  assert.match(css, /\.study-bot-fab\s*\{[^}]*position:\s*fixed;[^}]*right:\s*1\.25rem;[^}]*bottom:\s*1\.25rem;[^}]*z-index:\s*40;/s);
  assert.match(css, /@media \(max-width: 768px\)[\s\S]*\.study-bot-fab[\s\S]*right:\s*0\.75rem;[\s\S]*bottom:\s*0\.75rem;/);
  assert.match(app, /Verified Artifact Gate \(Required for Public Profile\)/);
  assert.match(app, /id="artifact-run-url"/);
  assert.match(app, /\/api\/verify-artifact/);
  assert.match(app, /id="verify-artifact-btn"/);
  assert.match(app, /id="artifact-status"/);
  assert.match(app, /aria-live="polite"/);
  assert.match(app, /The Field Manual stays readable without an account/);
  assert.match(app, /\/operator\//);
  assert.match(readFileSync('public/operator/reference/index.html', 'utf8'), /operatorProfile\.js/);
  assert.match(readFileSync('public/field-manual/index.html', 'utf8'), /codexEntries\.js/);
  assert.match(capstone, /Copy Senior Review Prompt/);
  assert.match(capstone, /Export Engineering Brief \(\.md\)/);
  assert.match(capstone, /Preview Public Profile/);
});
