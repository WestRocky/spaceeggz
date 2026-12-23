import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import {
  createMemoryD1,
  githubEnv,
  insertGithubConnection,
  insertSession,
  insertUser
} from './helpers/d1.mjs';

const install = await import('../functions/api/github/install/callback.js');
const sync = await import('../functions/api/github/sync.js');
const selectRepo = await import('../functions/api/github/select-repo.js');
const settings = await import('../functions/api/github/settings.js');
const disconnect = await import('../functions/api/github/disconnect.js');
const githubApp = await import('../functions/_lib/githubApp.js');

function pem() {
  return generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs1', format: 'pem' });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

test('installationBelongsToGithubUser matches id or login', () => {
  assert.equal(githubApp.installationBelongsToGithubUser({ account: { id: 7, login: 'octocat' } }, '7', 'other'), true);
  assert.equal(githubApp.installationBelongsToGithubUser({ account: { id: 8, login: 'OctoCat' } }, '7', 'octocat'), true);
  assert.equal(githubApp.installationBelongsToGithubUser({ account: { id: 8, login: 'other' } }, '7', 'octocat'), false);
});

test('pickDefaultRepo prefers spaceeggz-agentbox-portfolio then a single repo', () => {
  assert.equal(
    githubApp.pickDefaultRepo([
      { name: 'other', full_name: 'octocat/other' },
      { name: 'spaceeggz-agentbox-portfolio', full_name: 'octocat/spaceeggz-agentbox-portfolio' }
    ]).full_name,
    'octocat/spaceeggz-agentbox-portfolio'
  );
  assert.equal(
    githubApp.pickDefaultRepo([{ name: 'only', full_name: 'octocat/only' }]).full_name,
    'octocat/only'
  );
  assert.equal(
    githubApp.pickDefaultRepo([
      { name: 'a', full_name: 'octocat/a' },
      { name: 'b', full_name: 'octocat/b' }
    ]),
    null
  );
});

test('install callback verifies the installation belongs to the signed-in GitHub user', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  insertGithubConnection(d1, {
    user_id: user.id,
    github_user_id: '4242',
    github_login: 'octocat'
  });
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const href = String(url);
    if (href.endsWith('/app/installations/555')) {
      return jsonResponse({ id: 555, account: { id: 4242, login: 'octocat', type: 'User' } });
    }
    if (href.includes('/access_tokens')) {
      return jsonResponse({ token: 'ghs_install' });
    }
    if (href.includes('/installation/repositories')) {
      return jsonResponse({
        repositories: [
          { full_name: 'octocat/spaceeggz-agentbox-portfolio', name: 'spaceeggz-agentbox-portfolio', private: false, html_url: 'https://github.com/octocat/spaceeggz-agentbox-portfolio', default_branch: 'main' }
        ]
      });
    }
    throw new Error(`unexpected fetch ${href} ${options.method || 'GET'}`);
  };

  try {
    const res = await install.onRequestGet({
      request: new Request('https://spaceeggz.com/api/github/install/callback?installation_id=555&setup_action=install', {
        headers: { Cookie: `spaceeggz_session=${token}` }
      }),
      env
    });
    assert.equal(res.status, 302);
    assert.match(res.headers.get('Location'), /github=installed/);
    const row = d1.sqlite.prepare('SELECT installation_id, repo_full_name FROM github_connections WHERE user_id = ?').get(user.id);
    assert.equal(row.installation_id, '555');
    assert.equal(row.repo_full_name, 'octocat/spaceeggz-agentbox-portfolio');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('install callback rejects an installation owned by someone else', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  insertGithubConnection(d1, {
    user_id: user.id,
    github_user_id: '4242',
    github_login: 'octocat'
  });
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).endsWith('/app/installations/777')) {
      return jsonResponse({ id: 777, account: { id: 1, login: 'intruder', type: 'User' } });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  try {
    const res = await install.onRequestGet({
      request: new Request('https://spaceeggz.com/api/github/install/callback?installation_id=777&setup_action=install', {
        headers: { Cookie: `spaceeggz_session=${token}` }
      }),
      env
    });
    assert.match(res.headers.get('Location'), /github=install-mismatch/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sync writes proof-of-work files to an empty repo and records the commit', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  insertGithubConnection(d1, {
    user_id: user.id,
    github_user_id: '4242',
    github_login: 'octocat',
    installation_id: '555',
    repo_full_name: 'octocat/spaceeggz-agentbox-portfolio'
  });
  d1.sqlite.prepare('INSERT INTO progress (user_id, state_json, updated_at) VALUES (?, ?, ?)').run(
    user.id,
    JSON.stringify({
      xp: 120,
      solvedQuestions: { 'r0-q1': true, 'r0-q2': true, 'r0-q3': true },
      unlockedBadges: { 'one-percent-doctrine': '2026-12-23T02:00:00.000Z' }
    }),
    '2026-12-23T02:00:00.000Z'
  );

  const puts = [];
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const href = String(url);
    const method = options.method || 'GET';
    if (href.includes('/access_tokens') && method === 'POST') {
      const body = JSON.parse(options.body);
      assert.deepEqual(body.repositories, ['spaceeggz-agentbox-portfolio']);
      return jsonResponse({ token: 'ghs_install' });
    }
    if (href === 'https://api.github.com/repos/octocat/spaceeggz-agentbox-portfolio') {
      return jsonResponse({ default_branch: 'main', full_name: 'octocat/spaceeggz-agentbox-portfolio' });
    }
    if (href.includes('/git/ref/heads/main')) {
      return jsonResponse({ message: 'Git Repository is empty.' }, 409);
    }
    if (href.includes('/contents/') && method === 'PUT') {
      const path = href.split('/contents/')[1];
      puts.push(path);
      return jsonResponse({
        commit: {
          sha: 'commit-empty-1',
          html_url: 'https://github.com/octocat/spaceeggz-agentbox-portfolio/commit/commit-empty-1'
        }
      });
    }
    throw new Error(`unexpected fetch ${method} ${href}`);
  };

  try {
    const res = await sync.onRequestPost({
      request: new Request('https://spaceeggz.com/api/github/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          Cookie: `spaceeggz_session=${token}`
        },
        body: '{}'
      }),
      env
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.last_commit_sha || data.lastCommitSha, 'commit-empty-1');
    assert.ok(puts.includes('README.md'));
    assert.ok(puts.includes('progress.json'));
    assert.ok(puts.includes('rooms/room-01.md'));
    assert.equal(puts.includes('capstone/README.md'), false);
    const row = d1.sqlite.prepare('SELECT last_commit_sha, last_commit_url FROM github_connections WHERE user_id = ?').get(user.id);
    assert.equal(row.last_commit_sha, 'commit-empty-1');
    assert.match(row.last_commit_url, /commit-empty-1/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sync writes capstone portfolio files when a learner has started a Capstone', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  insertGithubConnection(d1, {
    user_id: user.id,
    github_user_id: '4242',
    github_login: 'octocat',
    installation_id: '555',
    repo_full_name: 'octocat/spaceeggz-agentbox-portfolio'
  });
  d1.sqlite.prepare(
    `INSERT INTO capstones (
       user_id, title, domain, problem, target_user, success_criteria, safety_rule,
       data_json, started_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    user.id,
    'Inbox & Support Triage Helper',
    'Everyday Ops',
    'Urgent tickets wait too long.',
    'Ops lead',
    'Drafts wait for approval.',
    'Never send without approval.',
    JSON.stringify({
      starterId: 'inbox-triage',
      charter: {
        title: 'Inbox & Support Triage Helper',
        domain: 'Everyday Ops',
        problem: 'Urgent tickets wait too long.',
        targetUser: 'Ops lead',
        successCriteria: 'Drafts wait for approval.',
        safetyRule: 'Never send without approval.'
      },
      milestones: {
        toolsHarness: { inputs: '', tools: '', approval: '' },
        guardrails: { testCases: '', edgeCases: '', measurement: '' },
        postmortem: { whatBroke: '', howFixed: '' },
        caseStudy: { demoUrl: '', architecture: '', lessons: '' }
      }
    }),
    '2026-12-23T03:00:00.000Z',
    '2026-12-23T03:00:00.000Z'
  );

  const puts = [];
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const href = String(url);
    const method = options.method || 'GET';
    if (href.includes('/access_tokens') && method === 'POST') return jsonResponse({ token: 'ghs_install' });
    if (href === 'https://api.github.com/repos/octocat/spaceeggz-agentbox-portfolio') {
      return jsonResponse({ default_branch: 'main', full_name: 'octocat/spaceeggz-agentbox-portfolio' });
    }
    if (href.includes('/git/ref/heads/main')) {
      return jsonResponse({ message: 'Git Repository is empty.' }, 409);
    }
    if (href.includes('/contents/') && method === 'PUT') {
      puts.push(decodeURIComponent(href.split('/contents/')[1]));
      return jsonResponse({
        commit: {
          sha: 'commit-capstone-1',
          html_url: 'https://github.com/octocat/spaceeggz-agentbox-portfolio/commit/commit-capstone-1'
        }
      });
    }
    throw new Error(`unexpected fetch ${method} ${href}`);
  };

  try {
    const res = await sync.onRequestPost({
      request: new Request('https://spaceeggz.com/api/github/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          Cookie: `spaceeggz_session=${token}`
        },
        body: '{}'
      }),
      env
    });
    assert.equal(res.status, 200);
    assert.ok(puts.includes('capstone/README.md'));
    assert.ok(puts.includes('capstone/01-charter.md'));
    assert.ok(puts.includes('capstone/05-case-study.md'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sync commits to an existing repo with the Git Data API', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  insertGithubConnection(d1, {
    user_id: user.id,
    github_user_id: '4242',
    github_login: 'octocat',
    installation_id: '555',
    repo_full_name: 'octocat/spaceeggz-agentbox-portfolio'
  });

  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  let sawTree = false;
  globalThis.fetch = async (url, options = {}) => {
    const href = String(url);
    const method = options.method || 'GET';
    if (href.includes('/access_tokens')) return jsonResponse({ token: 'ghs_install' });
    if (href === 'https://api.github.com/repos/octocat/spaceeggz-agentbox-portfolio') {
      return jsonResponse({ default_branch: 'main' });
    }
    if (href.includes('/git/ref/heads/main') && method === 'GET') {
      return jsonResponse({ object: { sha: 'parentsha' } });
    }
    if (href.includes('/git/commits/parentsha')) {
      return jsonResponse({ sha: 'parentsha', tree: { sha: 'basetree' } });
    }
    if (href.includes('/git/blobs') && method === 'POST') {
      return jsonResponse({ sha: `blob-${Math.random().toString(16).slice(2)}` });
    }
    if (href.endsWith('/git/trees') && method === 'POST') {
      sawTree = true;
      const body = JSON.parse(options.body);
      assert.equal(body.base_tree, 'basetree');
      assert.ok(body.tree.some((item) => item.path === 'README.md'));
      return jsonResponse({ sha: 'newtree' });
    }
    if (href.endsWith('/git/commits') && method === 'POST') {
      return jsonResponse({
        sha: 'newcommit',
        html_url: 'https://github.com/octocat/spaceeggz-agentbox-portfolio/commit/newcommit'
      });
    }
    if (href.includes('/git/refs/heads/main') && method === 'PATCH') {
      return jsonResponse({ object: { sha: 'newcommit' } });
    }
    throw new Error(`unexpected fetch ${method} ${href}`);
  };

  try {
    const res = await sync.onRequestPost({
      request: new Request('https://spaceeggz.com/api/github/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          Cookie: `spaceeggz_session=${token}`
        },
        body: '{}'
      }),
      env
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.lastCommitSha, 'newcommit');
    assert.equal(sawTree, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('select-repo, settings, and disconnect update the connection', async () => {
  const d1 = createMemoryD1();
  const user = await insertUser(d1);
  const token = await insertSession(d1, user.id);
  insertGithubConnection(d1, {
    user_id: user.id,
    github_user_id: '4242',
    github_login: 'octocat',
    installation_id: '555',
    repo_full_name: 'octocat/other'
  });
  const env = { ...githubEnv(pem()), DB: d1 };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href.includes('/access_tokens')) return jsonResponse({ token: 'ghs_install' });
    if (href.includes('/installation/repositories')) {
      return jsonResponse({
        repositories: [
          { full_name: 'octocat/spaceeggz-agentbox-portfolio', name: 'spaceeggz-agentbox-portfolio', private: false, html_url: 'https://github.com/octocat/spaceeggz-agentbox-portfolio' }
        ]
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };

  try {
    const selected = await selectRepo.onRequestPost({
      request: new Request('https://spaceeggz.com/api/github/select-repo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          Cookie: `spaceeggz_session=${token}`
        },
        body: JSON.stringify({ repo_full_name: 'octocat/spaceeggz-agentbox-portfolio' })
      }),
      env
    });
    assert.equal(selected.status, 200);

    const toggled = await settings.onRequestPost({
      request: new Request('https://spaceeggz.com/api/github/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          Cookie: `spaceeggz_session=${token}`
        },
        body: JSON.stringify({ auto_sync: true })
      }),
      env
    });
    assert.equal(toggled.status, 200);
    const row = d1.sqlite.prepare('SELECT repo_full_name, auto_sync FROM github_connections WHERE user_id = ?').get(user.id);
    assert.equal(row.repo_full_name, 'octocat/spaceeggz-agentbox-portfolio');
    assert.equal(row.auto_sync, 1);

    const gone = await disconnect.onRequestPost({
      request: new Request('https://spaceeggz.com/api/github/disconnect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://spaceeggz.com',
          Cookie: `spaceeggz_session=${token}`
        },
        body: '{}'
      }),
      env
    });
    assert.equal(gone.status, 200);
    const remaining = d1.sqlite.prepare('SELECT COUNT(*) AS n FROM github_connections').get();
    assert.equal(remaining.n, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
