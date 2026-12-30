import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: 'inherit', encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed`);
  }
}

async function waitFor(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 401) return;
    } catch (_) {}
    await delay(500);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function cookieFrom(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (raw.length) return raw.map((c) => c.split(';')[0]).join('; ');
  const single = res.headers.get('set-cookie');
  return single ? single.split(';')[0] : '';
}

async function jsonFetch(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

run('npm', ['test']);
run('npx', ['wrangler', 'd1', 'migrations', 'apply', 'spaceeggz-agentbox-db', '--local']);

const server = spawn('npx', ['wrangler', 'pages', 'dev', '--port', '8788', '--binding', 'AI=local'], {
  stdio: ['ignore', 'pipe', 'pipe']
});

let logs = '';
server.stdout.on('data', (d) => { logs += d.toString(); });
server.stderr.on('data', (d) => { logs += d.toString(); });

try {
  await waitFor('http://127.0.0.1:8788/');
  const home = await fetch('http://127.0.0.1:8788/');
  const homeHtml = await home.text();
  if (!homeHtml.includes('SpaceEggz')) throw new Error('Root page is not SpaceEggz');
  if (homeHtml.includes('west@agentbox')) throw new Error('AgentBox still has personal prompt');
  if (!homeHtml.includes('/favicon.ico') || !homeHtml.includes('/styles/core.css')) {
    throw new Error('Root AgentBox page is missing favicon or stylesheet links');
  }

  for (const path of ['/agentbox', '/agentbox/', '/agentbox/index.html']) {
    const redirected = await fetch(`http://127.0.0.1:8788${path}`, { redirect: 'manual' });
    if (redirected.status !== 301) throw new Error(`${path} did not 301 redirect`);
    const location = redirected.headers.get('location') || '';
    if (!location.endsWith('/')) throw new Error(`${path} redirected to ${location}`);
  }

  const email = `operator-${Date.now()}@example.com`;
  const password = 'lab-password-1';
  const register = await jsonFetch('http://127.0.0.1:8788/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:8788' },
    body: JSON.stringify({ email, password, displayName: 'Lab Operator' })
  });
  if (register.res.status !== 201) {
    throw new Error(`Register failed: ${register.res.status} ${JSON.stringify(register.data)}\n${logs}`);
  }
  const cookie = cookieFrom(register.res);
  if (!cookie.includes('spaceeggz_session=')) throw new Error('Missing session cookie');
  const setCookie = register.res.headers.get('set-cookie') || '';
  if (!/HttpOnly/i.test(setCookie) || !/SameSite=Lax/i.test(setCookie)) {
    throw new Error(`Cookie flags incomplete: ${setCookie}`);
  }
  if (/Secure/i.test(setCookie)) throw new Error('Local HTTP cookie should omit Secure');

  const me = await jsonFetch('http://127.0.0.1:8788/api/auth/me', { headers: { Cookie: cookie } });
  if (!me.res.ok || me.data.user.email !== email) throw new Error('GET /api/auth/me failed');

  const save = await jsonFetch('http://127.0.0.1:8788/api/progress', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://127.0.0.1:8788',
      Cookie: cookie
    },
    body: JSON.stringify({ progress: { xp: 120, solvedQuestions: { 'r0-q1': true } } })
  });
  if (!save.res.ok) throw new Error(`PUT progress failed: ${JSON.stringify(save.data)}`);

  const load = await jsonFetch('http://127.0.0.1:8788/api/progress', { headers: { Cookie: cookie } });
  if (load.data.progress.xp !== 120) throw new Error('GET progress did not round-trip');

  const unauthCapstone = await jsonFetch('http://127.0.0.1:8788/api/capstone');
  if (unauthCapstone.res.status !== 401) throw new Error('GET /api/capstone should require sign-in');

  const saveCapstone = await jsonFetch('http://127.0.0.1:8788/api/capstone', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://127.0.0.1:8788',
      Cookie: cookie
    },
    body: JSON.stringify({
      capstone: {
        charter: {
          title: 'Inbox & Support Triage Helper',
          domain: 'Everyday Ops',
          problem: 'Urgent tickets wait too long.',
          targetUser: 'Ops lead',
          successCriteria: 'Drafts wait for approval.',
          safetyRule: 'Never send without approval.'
        }
      }
    })
  });
  if (!saveCapstone.res.ok) throw new Error(`PUT capstone failed: ${JSON.stringify(saveCapstone.data)}`);

  const loadCapstone = await jsonFetch('http://127.0.0.1:8788/api/capstone', { headers: { Cookie: cookie } });
  if (loadCapstone.data.capstone?.charter?.title !== 'Inbox & Support Triage Helper') {
    throw new Error('GET capstone did not round-trip');
  }

  const logout = await jsonFetch('http://127.0.0.1:8788/api/auth/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:8788', Cookie: cookie },
    body: '{}'
  });
  if (!logout.res.ok) throw new Error('Logout failed');

  const meAfter = await jsonFetch('http://127.0.0.1:8788/api/auth/me', { headers: { Cookie: cookie } });
  if (!meAfter.res.ok || meAfter.data.user) throw new Error('Session remained valid after logout');

  const login = await jsonFetch('http://127.0.0.1:8788/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:8788' },
    body: JSON.stringify({ email, password })
  });
  if (!login.res.ok) throw new Error('Login failed');

  const githubStatus = await jsonFetch('http://127.0.0.1:8788/api/github/status');
  if (!githubStatus.res.ok) throw new Error('GET /api/github/status failed');
  if (githubStatus.data.configured !== false && githubStatus.data.configured !== true) {
    throw new Error('GitHub status missing configured flag');
  }

  const githubStart = await fetch('http://127.0.0.1:8788/api/auth/github/start', { redirect: 'manual' });
  if (githubStart.status !== 302) throw new Error('GitHub OAuth start did not redirect');

  if (!homeHtml.includes('Sign in with GitHub') || !homeHtml.includes('GitHub Proof of Work')) {
    throw new Error('Root page is missing GitHub proof-of-work UI');
  }
  if (!homeHtml.includes('data-view="capstone"')) {
    throw new Error('Root page is missing the Capstone nav tab');
  }

  console.log('verify.mjs: all checks passed');
} finally {
  server.kill('SIGTERM');
}
