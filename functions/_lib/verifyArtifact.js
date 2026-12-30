const encoder = new TextEncoder();
const RUN_URL_RE = /^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/actions\/runs\/(\d+)\/?$/;
const ALLOWED_WORKFLOW_PATHS = new Set([
  '.github/workflows/agent-evals.yml',
  '.github/workflows/eval-verify.yml'
]);
const GATE_SCRIPT_PATH = 'scripts/enforce_eval_gate.py';
const GITHUB_TIMEOUT_MS = 8000;

function fail(status, error) {
  return { ok: false, status, error };
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

function parseAllowlist(raw) {
  return String(raw || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function parseGithubRunUrl(url) {
  const value = String(url || '').trim();
  const match = value.match(RUN_URL_RE);
  if (!match) {
    return fail(400, 'Invalid URL format. Use https://github.com/<owner>/<repo>/actions/runs/<run_id>.');
  }
  return {
    ok: true,
    owner: match[1],
    repo: match[2],
    runId: match[3],
    url: `https://github.com/${match[1]}/${match[2]}/actions/runs/${match[3]}`
  };
}

export async function sha256HexBytes(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(new Uint8Array(digest));
}

function canonicalPayload(payload) {
  return JSON.stringify({
    room_id: payload.room_id,
    owner: payload.owner,
    repo: payload.repo,
    run_id: payload.run_id,
    head_sha: payload.head_sha,
    workflow_hash: payload.workflow_hash,
    gate_script_hash: payload.gate_script_hash,
    verified_at: payload.verified_at
  });
}

async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(new Uint8Array(signature));
}

function toBase64Url(text) {
  const bytes = encoder.encode(text);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function signVerificationReceipt(payload, secret) {
  if (!secret) return fail(503, 'Verification signing secret is not configured.');
  const signature = await hmacSha256Hex(secret, canonicalPayload(payload));
  return {
    ok: true,
    receipt: {
      payload,
      signature,
      token: `${toBase64Url(canonicalPayload(payload))}.${signature}`
    }
  };
}

export async function verifySignedReceipt(receipt, secret) {
  if (!secret) return fail(503, 'Verification signing secret is not configured.');
  const source = receipt && typeof receipt === 'object' ? receipt : {};
  const payload = source.payload && typeof source.payload === 'object' ? source.payload : null;
  const signature = String(source.signature || '').toLowerCase();
  if (!payload || !signature) return fail(422, 'Signed verification receipt is missing.');
  const expected = await hmacSha256Hex(secret, canonicalPayload(payload));
  if (!timingSafeEqual(expected, signature)) {
    return fail(422, 'Signed verification receipt is invalid or forged.');
  }
  return { ok: true, payload };
}

function readOnlyGithubToken(env) {
  // Least privilege: this path is read-only GitHub verification.
  return String(env && env.GITHUB_TOKEN ? env.GITHUB_TOKEN : '').trim();
}

function githubHeaders(env, accept = 'application/vnd.github+json') {
  const headers = {
    Accept: accept,
    'User-Agent': 'SpaceEggz-AgentBox',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  const token = readOnlyGithubToken(env);
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function isGithubRateLimited(response) {
  if (!response) return false;
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  const remaining = String(response.headers.get('x-ratelimit-remaining') || '').trim();
  if (remaining === '0') return true;
  try {
    const text = await response.clone().text();
    return /rate limit/i.test(text);
  } catch {
    return false;
  }
}

async function githubFetch(url, env, { fetchImpl = fetch, accept, timeoutMs = GITHUB_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: githubHeaders(env, accept),
      signal: controller.signal
    });
    if (response.status === 404) return fail(404, 'GitHub could not find that public Actions run or file.');
    if (await isGithubRateLimited(response)) {
      return fail(429, 'GitHub API rate limit hit; wait and retry');
    }
    if (response.status === 401 || response.status === 403) {
      return fail(503, 'GitHub rejected GITHUB_TOKEN. Artifact verification is fail-closed.');
    }
    if (!response.ok) return fail(502, `GitHub returned HTTP ${response.status} while verifying the artifact.`);
    return { ok: true, response };
  } catch (err) {
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return fail(504, 'GitHub verification timed out. Try again.');
    }
    return fail(502, 'Unable to reach GitHub to verify the artifact.');
  } finally {
    clearTimeout(timer);
  }
}

async function readJsonResponse(response) {
  try {
    return { ok: true, body: await response.json() };
  } catch {
    return fail(502, 'GitHub returned an unreadable JSON payload.');
  }
}

async function fetchFileBytes(owner, repo, filePath, ref, env, fetchImpl) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(ref)}`;
  const raw = await githubFetch(url, env, { fetchImpl, accept: 'application/vnd.github.raw+json' });
  if (raw.ok) {
    const buffer = await raw.response.arrayBuffer();
    return { ok: true, bytes: new Uint8Array(buffer) };
  }
  if (raw.status !== 404) return raw;

  const encoded = await githubFetch(url, env, { fetchImpl });
  if (!encoded.ok) return encoded;
  const parsed = await readJsonResponse(encoded.response);
  if (!parsed.ok) return parsed;
  const content = String(parsed.body?.content || '').replace(/\n/g, '');
  if (!content) return fail(422, `Missing ${filePath} at commit`);
  try {
    const binary = atob(content);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return { ok: true, bytes };
  } catch {
    return fail(502, `Unable to decode ${filePath} from GitHub.`);
  }
}

export async function boundGithubLogin(db, userId) {
  if (!db || !userId) return '';
  const row = await db
    .prepare('SELECT github_login FROM github_connections WHERE user_id = ?')
    .bind(userId)
    .first();
  return String(row?.github_login || '').trim();
}

export async function verifyArtifactRequest(body, env, { fetchImpl = fetch, boundLogin = '' } = {}) {
  const claimedRaw = body?.claimed_github_username;
  const claimed = claimedRaw == null ? '' : String(claimedRaw).trim();
  const sessionLogin = String(boundLogin || '').trim();
  if (!claimed && !sessionLogin) {
    return fail(400, 'claimed_github_username is required unless a GitHub OAuth session provides the username.');
  }

  const parsed = parseGithubRunUrl(body?.github_run_url);
  if (!parsed.ok) return parsed;

  const roomId = String(body?.room_id || '').trim();
  if (!roomId) return fail(400, 'room_id is required.');

  if (sessionLogin && parsed.owner.toLowerCase() !== sessionLogin.toLowerCase()) {
    return fail(403, 'Repository ownership mismatch.');
  }
  if (claimed && parsed.owner.toLowerCase() !== claimed.toLowerCase()) {
    return fail(403, 'Repository ownership mismatch.');
  }

  const workflowAllow = parseAllowlist(env?.EXPECTED_WORKFLOW_SHA256);
  const gateAllow = parseAllowlist(env?.EXPECTED_GATE_SCRIPT_SHA256);
  if (!workflowAllow.length || !gateAllow.length) {
    return fail(503, 'Canonical workflow and gate-script hashes are not configured.');
  }
  if (!env?.VERIFICATION_SIGNING_SECRET) {
    return fail(503, 'Verification signing secret is not configured.');
  }

  const runUrl = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs/${parsed.runId}`;
  const runLive = await githubFetch(runUrl, env, { fetchImpl });
  if (!runLive.ok) return runLive;
  const runParsed = await readJsonResponse(runLive.response);
  if (!runParsed.ok) return runParsed;
  const run = runParsed.body || {};

  const repoName = String(run.repository?.full_name || '').toLowerCase();
  const headRepo = String(run.head_repository?.full_name || repoName).toLowerCase();
  if (repoName && repoName !== `${parsed.owner}/${parsed.repo}`.toLowerCase()) {
    return fail(403, 'Repository ownership mismatch.');
  }
  if (env?.ALLOW_FORKED_RUNS !== 'true' && headRepo && repoName && headRepo !== repoName) {
    return fail(403, 'Forked workflow runs are rejected.');
  }
  if (String(run.status || '') !== 'completed' || String(run.conclusion || '') !== 'success') {
    return fail(422, 'Workflow did not succeed.');
  }
  if (run.event !== 'push' && run.event !== 'pull_request') {
    return fail(422, 'Workflow event must be push or pull_request.');
  }

  const workflowPath = String(run.path || '').replace(/^\.\//, '');
  const isRoom00 = ['room-00', 'ROOM-00'].includes(roomId);
  const isRoom00Workflow = isRoom00 && workflowPath === '.github/workflows/room00-gate.yml';
  if (!ALLOWED_WORKFLOW_PATHS.has(workflowPath) && !isRoom00Workflow) {
    return fail(422, isRoom00
      ? 'Workflow path must be .github/workflows/room00-gate.yml or .github/workflows/eval-verify.yml.'
      : 'Workflow path must be .github/workflows/agent-evals.yml or .github/workflows/eval-verify.yml.');
  }
  const headSha = String(run.head_sha || '').toLowerCase();
  if (!/^[0-9a-f]{7,40}$/.test(headSha)) {
    return fail(422, 'Workflow run is missing a commit SHA.');
  }

  const workflowFile = await fetchFileBytes(parsed.owner, parsed.repo, workflowPath, headSha, env, fetchImpl);
  if (!workflowFile.ok) {
    if (workflowFile.status === 404) return fail(422, 'Tampered workflow file detected');
    return workflowFile;
  }
  const gateFile = await fetchFileBytes(parsed.owner, parsed.repo, GATE_SCRIPT_PATH, headSha, env, fetchImpl);
  if (!gateFile.ok) {
    if (gateFile.status === 404) return fail(422, 'Missing scripts/enforce_eval_gate.py at commit');
    return gateFile;
  }

  const workflowHash = await sha256HexBytes(workflowFile.bytes);
  const gateHash = await sha256HexBytes(gateFile.bytes);
  if (!workflowAllow.includes(workflowHash)) {
    return fail(422, 'Tampered workflow file detected');
  }
  if (!gateAllow.includes(gateHash)) {
    return fail(422, 'Tampered gate script detected');
  }

  const payload = {
    room_id: roomId,
    owner: parsed.owner,
    repo: parsed.repo,
    run_id: parsed.runId,
    head_sha: headSha,
    workflow_hash: workflowHash,
    gate_script_hash: gateHash,
    verified_at: new Date().toISOString()
  };
  const signed = await signVerificationReceipt(payload, env.VERIFICATION_SIGNING_SECRET);
  if (!signed.ok) return signed;
  if (body?.include_eval_metrics === true || String(roomId).toUpperCase() === 'CAPSTONE') {
    const { fetchEvalMetricsFromRun } = await import('./evalArtifact.js');
    const metrics = await fetchEvalMetricsFromRun(
      { owner: parsed.owner, repo: parsed.repo, runId: parsed.runId },
      env,
      fetchImpl
    );
    if (!metrics.ok) return metrics;
    if (String(roomId).toUpperCase() === 'CAPSTONE') {
      const { enforceCapstoneGates } = await import('./attestation.js');
      const gates = enforceCapstoneGates({ junitXml: metrics.junitXml, summary: metrics.summary });
      if (!gates.ok) return gates;
    }
    return { ...signed, metrics: metrics.metrics, evalJsonUrl: metrics.artifactUrl, summary: metrics.summary };
  }
  return signed;
}


/**
 * Read-only GitHub pre-flight check for Tier 2 v2.0.0 blind grading.
 * Strictly uses the read-only GitHub API token (no workflow-dispatch fallback).
 * Confirms the repository is public, the 40-char commit SHA exists, and
 * ownership matches the signed-in GitHub login (or .spaceeggz-operator.json).
 */
export async function preflightCandidateRepo(
  { candidate_repo, candidate_sha, github_login },
  env = {},
  fetchImpl = fetch
) {
  const repoRaw = String(candidate_repo || '').trim();
  const sha = String(candidate_sha || '').trim().toLowerCase();
  const login = String(github_login || '').trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repoRaw) || repoRaw.includes('..')) {
    return fail(400, 'candidate_repo must be owner/repo format.');
  }
  if (!/^[0-9a-f]{40}$/.test(sha)) {
    return fail(400, 'candidate_sha must be a 40-character lowercase hex SHA.');
  }
  if (!login) {
    return fail(403, 'GitHub OAuth connection is required.');
  }

  const [owner, repo] = repoRaw.split('/');
  const token = String(env?.GITHUB_TOKEN || '').trim();
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'spaceeggz-agentbox-preflight',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  async function ghGet(url) {
    let res;
    try {
      res = await fetchImpl(url, { headers });
    } catch {
      return { ok: false, status: 502, error: 'GitHub API is unreachable.' };
    }
    if ((res.status === 401 || res.status === 403) && token) {
      return { ok: false, status: 503, error: `GitHub API rejected GITHUB_TOKEN (${res.status}).` };
    }
    if (res.status === 404) {
      return { ok: false, status: 404, error: 'Not found on GitHub.' };
    }
    if (res.status === 429) {
      return { ok: false, status: 503, error: 'GitHub API rate limit exceeded.' };
    }
    if (!res.ok) {
      return { ok: false, status: 502, error: `GitHub API returned HTTP ${res.status}.` };
    }
    try {
      return { ok: true, data: await res.json() };
    } catch {
      return { ok: false, status: 502, error: 'GitHub API returned invalid JSON.' };
    }
  }

  const repoRes = await ghGet(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
  if (!repoRes.ok) {
    if (repoRes.status === 404) {
      return fail(422, 'Repository not found or is private. Tier 2 grading requires a public GitHub repository.');
    }
    return fail(repoRes.status, repoRes.error);
  }
  if (repoRes.data?.private !== false) {
    return fail(422, 'Repository must be public (private === false) for Tier 2 blind grading.');
  }

  const commitRes = await ghGet(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${encodeURIComponent(sha)}`
  );
  if (!commitRes.ok) {
    if (commitRes.status === 404) {
      return fail(422, `Commit ${sha.slice(0, 12)} was not found in ${repoRaw}.`);
    }
    return fail(commitRes.status, commitRes.error);
  }
  if (String(commitRes.data?.sha || '').toLowerCase() !== sha) {
    return fail(422, 'GitHub commit response SHA did not match the requested candidate_sha.');
  }

  let ownershipMethod = null;
  if (owner.toLowerCase() === login.toLowerCase()) {
    ownershipMethod = 'repo_owner';
  } else {
    const manifestRes = await ghGet(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/.spaceeggz-operator.json?ref=${encodeURIComponent(sha)}`
    );
    if (manifestRes.ok && typeof manifestRes.data?.content === 'string') {
      try {
        const decoded = atob(manifestRes.data.content.replace(/\s+/g, ''));
        const parsed = JSON.parse(decoded);
        const claimed = String(parsed?.github_login || parsed?.operator || '').trim();
        if (claimed && claimed.toLowerCase() === login.toLowerCase()) {
          ownershipMethod = 'operator_manifest';
        }
      } catch {
        // invalid manifest falls through to fail-closed 403
      }
    }
  }

  if (!ownershipMethod) {
    return fail(
      403,
      `Repository ${repoRaw} is not owned by @${login} and does not contain a matching .spaceeggz-operator.json claim at ${sha.slice(0, 12)}.`
    );
  }

  return {
    ok: true,
    candidate_repo: repoRes.data.full_name || repoRaw,
    candidate_sha: sha,
    is_public: true,
    commit_exists: true,
    ownership_verified: true,
    ownership_method: ownershipMethod,
    default_branch: repoRes.data.default_branch || 'main',
    commit_url: commitRes.data.html_url || `https://github.com/${repoRaw}/commit/${sha}`
  };
}
