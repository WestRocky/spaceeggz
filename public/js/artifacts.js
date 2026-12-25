/* ==========================================================================
   AGENTBOX // Public GitHub artifact URL validation
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);
  const GIST_HOSTS = new Set(['gist.github.com', 'gist.githubusercontent.com']);
  const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
  const REPO_RE = /^[A-Za-z0-9._-]+$/;
  const SHA_RE = /^[0-9a-f]{7,40}$/i;
  const GIST_ID_RE = /^[0-9a-f]{5,}$/i;

  function fail(error) {
    return { ok: false, error, type: null, url: null, apiUrl: null };
  }

  function parseUrl(raw) {
    const value = String(raw || '').trim();
    if (!value) return { error: 'Paste a public GitHub artifact URL.' };
    let parsed;
    try {
      parsed = new URL(value);
    } catch (_) {
      return { error: 'Enter a valid https GitHub URL.' };
    }
    if (parsed.protocol !== 'https:') {
      return { error: 'Artifact URLs must use https.' };
    }
    if (parsed.username || parsed.password) {
      return { error: 'Artifact URLs cannot include credentials.' };
    }
    return { parsed, href: parsed.href };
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
      const gistId = host === 'gist.githubusercontent.com' ? parts[1] : (GIST_ID_RE.test(parts[1] || '') ? parts[1] : parts[0]);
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

  function validateArtifactUrl(url, expectedType) {
    const parsedResult = parseUrl(url);
    if (parsedResult.error) return fail(parsedResult.error);

    const detected = detectType(parsedResult.parsed);
    if (!detected) {
      return fail('URL must be a public GitHub repo, workflow, pull request, commit, or gist.');
    }

    const allowed = ['repo', 'workflow', 'prOrCommit', 'gist'];
    const wanted = expectedType && expectedType !== 'auto' ? expectedType : detected;
    if (!allowed.includes(wanted)) {
      return fail('Unknown artifact type.');
    }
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

  function validateVerifiedArtifactUrl(url) {
    const checked = validateArtifactUrl(url, 'auto');
    if (!checked.ok) {
      return fail('Paste a passing GitHub Actions run URL (https://github.com/<user>/<repo>/actions/runs/...) or a commit link (/commit/...).');
    }
    let parsed;
    try {
      parsed = new URL(checked.url);
    } catch (_) {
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

  const REPO_URL_RE = /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/i;
  const RUN_URL_RE = /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/([A-Za-z0-9._-]+)\/actions\/runs\/(\d+)\/?$/i;

  function validateVerificationSpec(input) {
    const source = input && typeof input === 'object' ? input : {};
    const repoUrl = String(source.repoUrl || '').trim();
    const workflowRunUrl = String(source.workflowRunUrl || source.runUrl || '').trim();
    const commitSha = String(source.commitSha || source.sha || '').trim();
    const repoMatch = repoUrl.match(REPO_URL_RE);
    if (!repoMatch) return fail('GitHub Repo URL must be https://github.com/<owner>/<repo>.');
    const runMatch = workflowRunUrl.match(RUN_URL_RE);
    if (!runMatch) return fail('Workflow Run URL must be https://github.com/<owner>/<repo>/actions/runs/<run-id>.');
    if (!SHA_RE.test(commitSha)) return fail('Commit SHA must be 7–40 hexadecimal characters.');
    const repoOwner = repoMatch[1];
    const repoName = repoMatch[2].replace(/\.git$/i, '');
    if (repoOwner.toLowerCase() !== runMatch[1].toLowerCase() || repoName.toLowerCase() !== runMatch[2].toLowerCase()) {
      return fail('Workflow Run URL must belong to the submitted GitHub repository.');
    }
    return {
      ok: true,
      error: null,
      type: 'workflow',
      repoUrl: `https://github.com/${repoOwner}/${repoName}`,
      workflowRunUrl: `https://github.com/${runMatch[1]}/${runMatch[2]}/actions/runs/${runMatch[3]}`,
      commitSha: commitSha.toLowerCase(),
      url: `https://github.com/${runMatch[1]}/${runMatch[2]}/actions/runs/${runMatch[3]}`
    };
  }

  window.AgentBox.validateArtifactUrl = validateArtifactUrl;
  window.AgentBox.validateVerifiedArtifactUrl = validateVerifiedArtifactUrl;
  window.AgentBox.validateVerificationSpec = validateVerificationSpec;
})();
