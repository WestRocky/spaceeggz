const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);
const GIST_HOSTS = new Set(['gist.github.com', 'gist.githubusercontent.com']);
const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_RE = /^[A-Za-z0-9._-]+$/;
const SHA_RE = /^[0-9a-f]{7,40}$/i;
const GIST_ID_RE = /^[0-9a-f]{5,}$/i;
const ALLOWED_TYPES = ['repo', 'workflow', 'prOrCommit', 'gist'];

function fail(error) {
  return { ok: false, error, type: null, url: null, apiUrl: null };
}

function parseUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return { error: 'Paste a public GitHub artifact URL.' };
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { error: 'Enter a valid https GitHub URL.' };
  }
  if (parsed.protocol !== 'https:') return { error: 'Artifact URLs must use https.' };
  if (parsed.username || parsed.password) return { error: 'Artifact URLs cannot include credentials.' };
  return { parsed };
}

function detectType(parsed) {
  const host = parsed.hostname.toLowerCase();
  const parts = parsed.pathname.split('/').filter(Boolean);

  if (GIST_HOSTS.has(host)) {
    const gistId = host === 'gist.githubusercontent.com' ? parts[1] : parts[1] || parts[0];
    if (gistId && GIST_ID_RE.test(gistId)) return 'gist';
    return null;
  }

  if (!GITHUB_HOSTS.has(host) || parts.length < 2) return null;
  if (!OWNER_RE.test(parts[0]) || !REPO_RE.test(parts[1].replace(/\.git$/, ''))) return null;
  if (parts.length === 2) return 'repo';
  if (parts[2] === 'pull' && /^\d+$/.test(parts[3] || '')) return 'prOrCommit';
  if ((parts[2] === 'commit' || parts[2] === 'commits') && SHA_RE.test(parts[3] || '')) return 'prOrCommit';
  if (parts[2] === 'actions' && parts[3] === 'runs' && /^\d+$/.test(parts[4] || '')) return 'workflow';
  if (parts[2] === 'actions' && parts[3] === 'workflows') return 'workflow';
  if (parts[2] === 'blob' && parts.includes('.github') && parts.includes('workflows')) return 'workflow';
  return null;
}

function apiUrlFor(parsed, type) {
  const host = parsed.hostname.toLowerCase();
  const parts = parsed.pathname.split('/').filter(Boolean);

  if (type === 'gist') {
    const gistId = host === 'gist.githubusercontent.com'
      ? parts[1]
      : (GIST_ID_RE.test(parts[1] || '') ? parts[1] : parts[0]);
    return `https://api.github.com/gists/${gistId}`;
  }

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/, '');
  if (type === 'repo') return `https://api.github.com/repos/${owner}/${repo}`;
  if (type === 'prOrCommit' && parts[2] === 'pull') {
    return `https://api.github.com/repos/${owner}/${repo}/pulls/${parts[3]}`;
  }
  if (type === 'prOrCommit') {
    return `https://api.github.com/repos/${owner}/${repo}/commits/${parts[3]}`;
  }
  if (type === 'workflow' && parts[2] === 'actions' && parts[3] === 'runs') {
    return `https://api.github.com/repos/${owner}/${repo}/actions/runs/${parts[4]}`;
  }
  if (type === 'workflow' && parts[2] === 'actions' && parts[3] === 'workflows') {
    return `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${parts[4]}`;
  }
  if (type === 'workflow') {
    const workflowFile = parts[parts.length - 1];
    const ref = parts[3];
    return `https://api.github.com/repos/${owner}/${repo}/contents/.github/workflows/${workflowFile}?ref=${encodeURIComponent(ref)}`;
  }
  return null;
}

export function validateVerifiedArtifactUrl(url) {
  const checked = validateArtifactUrl(url, 'auto');
  if (!checked.ok) {
    return fail('Paste a passing GitHub Actions run URL (https://github.com/<user>/<repo>/actions/runs/...) or a commit link (/commit/...).');
  }
  let parsed;
  try {
    parsed = new URL(checked.url);
  } catch {
    return fail('Enter a valid https GitHub URL.');
  }
  const parts = parsed.pathname.split('/').filter(Boolean);
  const isRun = parts[2] === 'actions' && parts[3] === 'runs' && /^\d+$/.test(parts[4] || '');
  const isCommit = (parts[2] === 'commit' || parts[2] === 'commits') && SHA_RE.test(parts[3] || '');
  if (!isRun && !isCommit) {
    return fail('Verified artifacts must be a passing CI run URL or a commit link, not a generic repo URL.');
  }
  return checked;
}

export function validateArtifactUrl(url, expectedType) {
  const parsedResult = parseUrl(url);
  if (parsedResult.error) return fail(parsedResult.error);

  const detected = detectType(parsedResult.parsed);
  if (!detected) {
    return fail('URL must be a public GitHub repo, workflow, pull request, commit, or gist.');
  }

  const wanted = expectedType && expectedType !== 'auto' ? expectedType : detected;
  if (!ALLOWED_TYPES.includes(wanted)) return fail('Unknown artifact type.');
  if (expectedType && expectedType !== 'auto' && detected !== expectedType) {
    return fail(`URL does not match the selected ${expectedType} artifact type.`);
  }

  const apiUrl = apiUrlFor(parsedResult.parsed, detected);
  if (!apiUrl) return fail('Unable to map that GitHub URL to a public API resource.');

  return {
    ok: true,
    error: null,
    type: detected,
    url: parsedResult.parsed.href.replace(/\/$/, ''),
    apiUrl
  };
}

export const GITHUB_VERIFY_HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'SpaceEggz-AgentBox',
  'X-GitHub-Api-Version': '2022-11-28'
};

export async function checkPassingCiRun(apiUrl, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: GITHUB_VERIFY_HEADERS,
      signal: controller.signal
    });
    if (response.status === 404) {
      return { ok: false, status: 404, error: 'GitHub could not find that public Actions run.' };
    }
    if (response.status === 403 || response.status === 429) {
      return { ok: false, status: 429, error: 'GitHub rate-limited the verification check. Try again shortly.' };
    }
    if (!response.ok) {
      return { ok: false, status: 502, error: `GitHub returned HTTP ${response.status} while verifying the artifact.` };
    }
    const body = await response.json().catch(() => ({}));
    if (String(body.conclusion || '') !== 'success') {
      return { ok: false, status: 400, error: 'That Actions run is not a passing CI result. Link a successful run or a commit from a green workflow.' };
    }
    return { ok: true, status: 200, error: null };
  } catch (err) {
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return { ok: false, status: 504, error: 'GitHub verification timed out. Try again.' };
    }
    return { ok: false, status: 502, error: 'Unable to reach GitHub to verify the artifact.' };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkGithubReachability(apiUrl, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: GITHUB_VERIFY_HEADERS,
      signal: controller.signal
    });
    if (response.status === 404) {
      return { ok: false, status: 404, error: 'GitHub could not find that public artifact.' };
    }
    if (response.status === 403 || response.status === 429) {
      return { ok: false, status: 429, error: 'GitHub rate-limited the verification check. Try again shortly.' };
    }
    if (!response.ok) {
      return { ok: false, status: 502, error: `GitHub returned HTTP ${response.status} while verifying the artifact.` };
    }
    return { ok: true, status: 200, error: null };
  } catch (err) {
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return { ok: false, status: 504, error: 'GitHub verification timed out. Try again.' };
    }
    return { ok: false, status: 502, error: 'Unable to reach GitHub to verify the artifact.' };
  } finally {
    clearTimeout(timer);
  }
}
