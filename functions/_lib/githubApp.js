import { signGithubAppJwt } from './githubJwt.js';

export const GITHUB_API = 'https://api.github.com';
export const GITHUB_OAUTH_AUTHORIZE = 'https://github.com/login/oauth/authorize';
export const GITHUB_OAUTH_TOKEN = 'https://github.com/login/oauth/access_token';
export const PREFERRED_REPO_NAME = 'spaceeggz-agentbox-portfolio';

export function githubAppConfig(env) {
  const appId = String(env.GITHUB_APP_ID || '').trim();
  const slug = String(env.GITHUB_APP_SLUG || '').trim();
  const clientId = String(env.GITHUB_APP_CLIENT_ID || '').trim();
  const clientSecret = String(env.GITHUB_APP_CLIENT_SECRET || '').trim();
  const privateKey = String(env.GITHUB_APP_PRIVATE_KEY || '').trim();
  const configured = Boolean(appId && slug && clientId && clientSecret && privateKey);
  return { appId, slug, clientId, clientSecret, privateKey, configured };
}

export function requestOrigin(request) {
  return new URL(request.url).origin;
}

export function githubCallbackUrl(request) {
  return `${requestOrigin(request)}/api/auth/github/callback`;
}

export function installUrl(slug) {
  return slug ? `https://github.com/apps/${encodeURIComponent(slug)}/installations/new` : null;
}

export function githubHeaders(token, extra = {}) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'User-Agent': 'SpaceEggz-AgentBox',
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra
  };
}

export async function githubFetch(url, options = {}) {
  const fetchImpl = globalThis.fetch;
  const res = await fetchImpl(url, options);
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }
  return { res, data, ok: res.ok, status: res.status };
}

export async function mintAppJwt(env) {
  const cfg = githubAppConfig(env);
  if (!cfg.configured) throw Object.assign(new Error('GitHub App is not configured.'), { status: 503 });
  return signGithubAppJwt(cfg.appId, cfg.privateKey);
}

export async function getInstallation(env, installationId) {
  const jwt = await mintAppJwt(env);
  return githubFetch(`${GITHUB_API}/app/installations/${encodeURIComponent(installationId)}`, {
    headers: githubHeaders(jwt)
  });
}

export async function mintInstallationToken(env, installationId, repoFullName) {
  const jwt = await mintAppJwt(env);
  const repoName = String(repoFullName || '').split('/')[1];
  if (!repoName) {
    throw Object.assign(new Error('A repository must be selected before syncing.'), { status: 400 });
  }
  const { ok, status, data } = await githubFetch(
    `${GITHUB_API}/app/installations/${encodeURIComponent(installationId)}/access_tokens`,
    {
      method: 'POST',
      headers: githubHeaders(jwt, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        repositories: [repoName],
        permissions: {
          contents: 'write',
          metadata: 'read'
        }
      })
    }
  );
  if (!ok || !data || !data.token) {
    throw Object.assign(new Error((data && data.message) || 'Unable to mint installation token.'), {
      status: status === 401 || status === 403 ? 403 : 502
    });
  }
  return data.token;
}

export async function listInstallationRepos(env, installationId, repoFullName) {
  const token = repoFullName
    ? await mintInstallationToken(env, installationId, repoFullName)
    : await mintUnscopedInstallationToken(env, installationId);
  const repos = [];
  let page = 1;
  while (page <= 5) {
    const { ok, data } = await githubFetch(
      `${GITHUB_API}/installation/repositories?per_page=100&page=${page}`,
      { headers: githubHeaders(token) }
    );
    if (!ok) break;
    const batch = (data && data.repositories) || [];
    repos.push(...batch.map((repo) => ({
      full_name: repo.full_name,
      name: repo.name,
      private: !!repo.private,
      html_url: repo.html_url,
      default_branch: repo.default_branch || 'main'
    })));
    if (batch.length < 100) break;
    page += 1;
  }
  return repos;
}

async function mintUnscopedInstallationToken(env, installationId) {
  const jwt = await mintAppJwt(env);
  const { ok, status, data } = await githubFetch(
    `${GITHUB_API}/app/installations/${encodeURIComponent(installationId)}/access_tokens`,
    {
      method: 'POST',
      headers: githubHeaders(jwt, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        permissions: {
          contents: 'write',
          metadata: 'read'
        }
      })
    }
  );
  if (!ok || !data || !data.token) {
    throw Object.assign(new Error((data && data.message) || 'Unable to mint installation token.'), {
      status: status === 401 || status === 403 ? 403 : 502
    });
  }
  return data.token;
}

export function installationBelongsToGithubUser(installation, githubUserId, githubLogin) {
  if (!installation || !installation.account) return false;
  const accountId = String(installation.account.id);
  const accountLogin = String(installation.account.login || '').toLowerCase();
  return accountId === String(githubUserId) || accountLogin === String(githubLogin || '').toLowerCase();
}

export function pickDefaultRepo(repos) {
  if (!Array.isArray(repos) || repos.length === 0) return null;
  const preferred = repos.find((repo) => repo.name === PREFERRED_REPO_NAME);
  if (preferred) return preferred;
  if (repos.length === 1) return repos[0];
  return null;
}

export async function getGithubConnection(db, userId) {
  return db.prepare('SELECT * FROM github_connections WHERE user_id = ?').bind(userId).first();
}

export async function getGithubConnectionByGithubId(db, githubUserId) {
  return db
    .prepare('SELECT * FROM github_connections WHERE github_user_id = ?')
    .bind(String(githubUserId))
    .first();
}
