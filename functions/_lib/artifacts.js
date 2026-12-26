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

const REPO_URL_RE = /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/i;
const RUN_URL_RE = /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/([A-Za-z0-9._-]+)\/actions\/runs\/(\d+)\/?$/i;
const EVAL_SIGNAL_RE = /(pytest|eval|schema|injection|fail[_-]?closed|junit|enforce_eval_gate)/i;
const STUB_SIGNAL_RE = /(assert\s+true|hello[-_ ]world|placeholder|todo[-_ ]eval|stub)/i;

export function parseGithubRepoUrl(url) {
  const value = String(url || '').trim();
  const match = value.match(REPO_URL_RE);
  if (!match) return { ok: false, error: 'GitHub Repo URL must be https://github.com/<owner>/<repo>.' };
  return { ok: true, owner: match[1], repo: match[2].replace(/\.git$/i, ''), url: `https://github.com/${match[1]}/${match[2].replace(/\.git$/i, '')}` };
}

export function parseWorkflowRunUrl(url) {
  const value = String(url || '').trim();
  const match = value.match(RUN_URL_RE);
  if (!match) {
    return { ok: false, error: 'Workflow Run URL must be https://github.com/<owner>/<repo>/actions/runs/<run-id>.' };
  }
  return {
    ok: true,
    owner: match[1],
    repo: match[2],
    runId: match[3],
    url: `https://github.com/${match[1]}/${match[2]}/actions/runs/${match[3]}`
  };
}

export function parseCommitSha(sha) {
  const value = String(sha || '').trim();
  if (!SHA_RE.test(value)) return { ok: false, error: 'Commit SHA must be 7–40 hexadecimal characters.' };
  return { ok: true, sha: value.toLowerCase() };
}

export function validateVerificationSpec(input = {}) {
  const repo = parseGithubRepoUrl(input.repoUrl || input.repo);
  if (!repo.ok) return { ok: false, error: repo.error };
  const run = parseWorkflowRunUrl(input.workflowRunUrl || input.runUrl || input.url);
  if (!run.ok) return { ok: false, error: run.error };
  const commit = parseCommitSha(input.commitSha || input.sha);
  if (!commit.ok) return { ok: false, error: commit.error };
  if (repo.owner.toLowerCase() !== run.owner.toLowerCase() || repo.repo.toLowerCase() !== run.repo.toLowerCase()) {
    return { ok: false, error: 'Workflow Run URL must belong to the submitted GitHub repository.' };
  }
  return {
    ok: true,
    error: null,
    owner: repo.owner,
    repo: repo.repo,
    repoUrl: repo.url,
    runId: run.runId,
    workflowRunUrl: run.url,
    commitSha: commit.sha,
    runApiUrl: `https://api.github.com/repos/${repo.owner}/${repo.repo}/actions/runs/${run.runId}`,
    jobsApiUrl: `https://api.github.com/repos/${repo.owner}/${repo.repo}/actions/runs/${run.runId}/jobs`
  };
}

function shaMatches(headSha, submitted) {
  const head = String(headSha || '').toLowerCase();
  const want = String(submitted || '').toLowerCase();
  if (!head || !want) return false;
  return head === want || head.startsWith(want) || want.startsWith(head);
}

function collectJobText(jobsPayload) {
  const jobs = Array.isArray(jobsPayload?.jobs) ? jobsPayload.jobs : [];
  const parts = [];
  for (const job of jobs) {
    parts.push(String(job.name || ''));
    for (const step of job.steps || []) parts.push(String(step.name || ''));
  }
  return { jobs, text: parts.join('\n') };
}

async function githubGetJson(apiUrl, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: GITHUB_VERIFY_HEADERS,
      signal: controller.signal
    });
    if (response.status === 404) {
      return { ok: false, status: 404, error: 'GitHub could not find that public Actions run or repository.' };
    }
    if (response.status === 429 || (response.status === 403 && String(response.headers.get('x-ratelimit-remaining') || '') === '0')) {
      return { ok: false, status: 429, error: 'GitHub API rate limit hit; wait and retry' };
    }
    if (response.status === 403) {
      return { ok: false, status: 429, error: 'GitHub API rate limit hit; wait and retry' };
    }
    if (!response.ok) {
      return { ok: false, status: 502, error: `GitHub returned HTTP ${response.status} while verifying the artifact.` };
    }
    const body = await response.json().catch(() => ({}));
    return { ok: true, status: 200, body };
  } catch (err) {
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return { ok: false, status: 504, error: 'GitHub verification timed out. Try again.' };
    }
    return { ok: false, status: 502, error: 'Unable to reach GitHub to verify the artifact.' };
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyGithubActionsEvidence(spec, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const runLive = await githubGetJson(spec.runApiUrl, fetchImpl, timeoutMs);
  if (!runLive.ok) return runLive;
  const run = runLive.body || {};
  const fullName = String(run.repository?.full_name || run.head_repository?.full_name || '').toLowerCase();
  const expected = `${spec.owner}/${spec.repo}`.toLowerCase();
  if (fullName && fullName !== expected) {
    return { ok: false, status: 400, error: `Workflow run belongs to ${fullName}, not ${expected}.` };
  }
  if (String(run.conclusion || '') !== 'success') {
    return {
      ok: false,
      status: 400,
      error: `Actions run conclusion is "${run.conclusion || run.status || 'unknown'}", not success. Link a passing eval workflow.`
    };
  }
  if (!shaMatches(run.head_sha, spec.commitSha)) {
    return {
      ok: false,
      status: 400,
      error: `Commit SHA ${spec.commitSha} does not match the workflow head_sha ${run.head_sha || 'missing'}.`
    };
  }

  const jobsLive = await githubGetJson(spec.jobsApiUrl, fetchImpl, timeoutMs);
  if (!jobsLive.ok) return jobsLive;
  const { jobs, text } = collectJobText(jobsLive.body);
  if (!jobs.length) {
    return { ok: false, status: 400, error: 'That workflow run has no jobs. Blank or unrelated workflows cannot earn VERIFIED.' };
  }
  const workflowName = String(run.name || run.display_title || '');
  const haystack = `${workflowName}\n${text}`;
  if (STUB_SIGNAL_RE.test(haystack) && !EVAL_SIGNAL_RE.test(haystack)) {
    return { ok: false, status: 400, error: 'Workflow looks like a stub (assert True / placeholder). Run the real room eval suite.' };
  }
  if (!EVAL_SIGNAL_RE.test(haystack)) {
    return {
      ok: false,
      status: 400,
      error: 'Workflow jobs/steps do not show a real eval or pytest suite. Expected pytest, eval, schema, injection, or fail-closed gate steps — not an unrelated CI job.'
    };
  }

  return {
    ok: true,
    status: 200,
    error: null,
    headSha: run.head_sha,
    conclusion: run.conclusion,
    workflowName,
    jobNames: jobs.map((job) => job.name)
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
    if (response.status === 429 || (response.status === 403 && String(response.headers.get('x-ratelimit-remaining') || '') === '0')) {
      return { ok: false, status: 429, error: 'GitHub API rate limit hit; wait and retry' };
    }
    if (response.status === 403) {
      return { ok: false, status: 429, error: 'GitHub API rate limit hit; wait and retry' };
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
    if (response.status === 429 || (response.status === 403 && String(response.headers.get('x-ratelimit-remaining') || '') === '0')) {
      return { ok: false, status: 429, error: 'GitHub API rate limit hit; wait and retry' };
    }
    if (response.status === 403) {
      return { ok: false, status: 429, error: 'GitHub API rate limit hit; wait and retry' };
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
