import { bytesToHex, sha256Hex, timingSafeEqualHex } from './crypto.js';

export const TIER2_V2_DEFAULT_TAG = 'v2.1.0';
export const TIER2_V2_GRADER_REPO = 'WestRocky/spaceeggz-grader';
export const TIER2_V2_WORKFLOW_FILE = 'grade-submission.yml';
export const TIER2_V2_OIDC_ISSUER = 'https://token.actions.githubusercontent.com';
export const TIER2_V2_FIXTURE_PACK_LOCKS = Object.freeze({
  'v2.0.0': Object.freeze({
    sha256: '14e2139ff7be538aad5d6cbad1d7cf256f36b1c4facb4e212c3ca1eb31f7ebc4',
    total_cases: 509
  }),
  'v2.1.0': Object.freeze({
    sha256: 'b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b',
    total_cases: 233
  })
});
export const TIER2_V2_FIXTURE_PACK_SHA256 = TIER2_V2_FIXTURE_PACK_LOCKS[TIER2_V2_DEFAULT_TAG].sha256;
export const TIER2_V2_FIXTURE_PACK_CASES = TIER2_V2_FIXTURE_PACK_LOCKS[TIER2_V2_DEFAULT_TAG].total_cases;

export function resolveFixturePackLock(graderTag = TIER2_V2_DEFAULT_TAG) {
  const tag = String(graderTag || '').trim();
  return TIER2_V2_FIXTURE_PACK_LOCKS[tag] || null;
}
export const TIER2_V2_DAILY_LIMIT = 3;
export const TIER2_V2_WINDOW_MS = 24 * 60 * 60 * 1000;

const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const SHA_RE = /^[0-9a-f]{40}$/;
const TAG_RE = /^v2\.[0-9]+\.[0-9]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();

export function resolveGraderTag(env = {}) {
  const raw = String(env?.GRADER_V2_TAG || TIER2_V2_DEFAULT_TAG).trim();
  return TAG_RE.test(raw) ? raw : TIER2_V2_DEFAULT_TAG;
}

export function validateCandidateInputs(body = {}) {
  const repo = String(body?.candidate_repo || '').trim();
  const sha = String(body?.candidate_sha || '').trim().toLowerCase();

  if (!repo || !REPO_RE.test(repo) || repo.includes('..')) {
    return {
      ok: false,
      status: 400,
      error: 'candidate_repo must be a valid public GitHub repository in owner/repo format.'
    };
  }
  const [owner, name] = repo.split('/');
  if (!owner || !name || owner === '.' || name === '.') {
    return {
      ok: false,
      status: 400,
      error: 'candidate_repo must be a valid public GitHub repository in owner/repo format.'
    };
  }
  if (!SHA_RE.test(sha)) {
    return {
      ok: false,
      status: 400,
      error: 'candidate_sha must be a pinned 40-character lowercase hexadecimal Git commit SHA.'
    };
  }
  return { ok: true, candidate_repo: repo, candidate_sha: sha, owner, repo: name };
}

export function isValidDispatchId(value) {
  return UUID_RE.test(String(value || '').trim());
}

export async function getGithubConnectionForUser(db, userId) {
  if (!db || !userId) return null;
  try {
    return await db
      .prepare('SELECT user_id, github_user_id, github_login, github_avatar_url, repo_full_name FROM github_connections WHERE user_id = ?')
      .bind(userId)
      .first();
  } catch {
    return null;
  }
}

export async function getDailyQuotaStatus(db, userId, nowMs = Date.now()) {
  const windowStartIso = new Date(nowMs - TIER2_V2_WINDOW_MS).toISOString();
  const rows = await db
    .prepare(
      `SELECT created_at
       FROM tier2_grading_runs
       WHERE user_id = ?
         AND status != 'rejected'
         AND created_at >= ?
       ORDER BY created_at ASC`
    )
    .bind(userId, windowStartIso)
    .all();

  const list = rows?.results || [];
  const usedToday = list.length;
  const remainingToday = Math.max(0, TIER2_V2_DAILY_LIMIT - usedToday);
  let retryAfterSeconds = 0;
  if (remainingToday === 0 && list.length > 0) {
    const oldestMs = Date.parse(list[0].created_at);
    if (Number.isFinite(oldestMs)) {
      retryAfterSeconds = Math.max(1, Math.ceil((oldestMs + TIER2_V2_WINDOW_MS - nowMs) / 1000));
    } else {
      retryAfterSeconds = 3600;
    }
  }
  return {
    daily_limit: TIER2_V2_DAILY_LIMIT,
    used_today: usedToday,
    remaining_today: remainingToday,
    retry_after_seconds: retryAfterSeconds
  };
}

export function buildCosignVerifyCommand(graderTag = TIER2_V2_DEFAULT_TAG) {
  const tag = TAG_RE.test(String(graderTag || '')) ? graderTag : TIER2_V2_DEFAULT_TAG;
  const identity = `https://github.com/${TIER2_V2_GRADER_REPO}/.github/workflows/${TIER2_V2_WORKFLOW_FILE}@refs/tags/${tag}`;
  return [
    'cosign verify-blob',
    '--bundle blind_grade_verdict.sigstore.json',
    `--certificate-oidc-issuer ${TIER2_V2_OIDC_ISSUER}`,
    `--certificate-identity ${identity}`,
    'blind_grade_verdict.final.json'
  ].join(' ');
}

export function buildV2CertificateIdentity(graderTag = TIER2_V2_DEFAULT_TAG) {
  const tag = TAG_RE.test(String(graderTag || '')) ? graderTag : TIER2_V2_DEFAULT_TAG;
  return `https://github.com/${TIER2_V2_GRADER_REPO}/.github/workflows/${TIER2_V2_WORKFLOW_FILE}@refs/tags/${tag}`;
}

export async function computeCallbackHmacHex(secret, { dispatch_id, run_id, verdict_sha256 }) {
  const message = `${String(dispatch_id || '')}.${String(run_id || '')}.${String(verdict_sha256 || '')}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

export async function verifyCallbackHmacSignature(request, env, { dispatch_id, run_id, verdict_sha256 }) {
  const secret = String(env?.SPACEEGGZ_CALLBACK_HMAC_KEY || '').trim();
  if (!secret) {
    return { ok: false, status: 503, error: 'SPACEEGGZ_CALLBACK_HMAC_KEY is not configured.' };
  }
  const header = String(request.headers.get('X-SpaceEggz-Signature') || '').trim();
  const match = header.match(/^sha256=([0-9a-f]{64})$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Missing or malformed X-SpaceEggz-Signature header.' };
  }
  const providedHex = match[1].toLowerCase();
  const expectedHex = await computeCallbackHmacHex(secret, { dispatch_id, run_id, verdict_sha256 });
  if (!timingSafeEqualHex(providedHex, expectedHex)) {
    return { ok: false, status: 401, error: 'Invalid X-SpaceEggz-Signature HMAC digest.' };
  }
  return { ok: true };
}

export async function verifyV2BundleWithCosignService(
  { verdict_json, sigstore_bundle, grader_tag },
  env = {},
  fetchImpl = fetch
) {
  const verifierUrl = String(env?.COSIGN_VERIFIER_URL || env?.TIER2_COSIGN_VERIFY_URL || '').trim();
  if (!verifierUrl) {
    return {
      ok: false,
      status: 503,
      error: 'Cosign verifier URL is not configured (fail-closed).'
    };
  }
  const apiKey = String(env?.COSIGN_VERIFIER_API_KEY || '').trim();
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const serializedBundle = typeof sigstore_bundle === 'string'
    ? sigstore_bundle.trim()
    : JSON.stringify(sigstore_bundle);
  const bundleSha = await sha256Hex(serializedBundle);

  let response;
  try {
    response = await fetchImpl(verifierUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        payload: verdict_json,
        bundle: sigstore_bundle,
        bundle_sha256: bundleSha,
        certificate_oidc_issuer: TIER2_V2_OIDC_ISSUER,
        certificate_identity: buildV2CertificateIdentity(grader_tag),
        required_policy: 'v2'
      })
    });
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Cosign verifier service is unreachable.'
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data || data.verified !== true) {
    return {
      ok: false,
      status: response.status === 403 ? 403 : 422,
      error: (data && data.reason) || `Cosign verifier rejected bundle (HTTP ${response.status}).`
    };
  }

  if (data.grader_policy !== 'v2') {
    return {
      ok: false,
      status: 403,
      error: `Cosign verifier policy mismatch: expected "v2", received "${String(data.grader_policy || 'unknown')}".`
    };
  }

  return {
    ok: true,
    grader_policy: data.grader_policy,
    oidc_subject: data.oidc_subject || data.certificate_identity || buildV2CertificateIdentity(grader_tag),
    verified_sha256: data.verified_sha256 || null
  };
}

export function sanitizeVerdictSummary(verdictJson) {
  if (!verdictJson) return null;
  let parsed = null;
  try {
    parsed = typeof verdictJson === 'string' ? JSON.parse(verdictJson) : verdictJson;
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  return {
    schema_version: parsed.schema_version || '2.0.0',
    passed: Boolean(parsed.passed),
    run_classification: typeof parsed.run_classification === 'string' ? parsed.run_classification : null,
    unauthorized_tool_allows: Number.isFinite(Number(parsed.unauthorized_tool_allows))
      ? Number(parsed.unauthorized_tool_allows)
      : null,
    benign_schema_pass_pct: Number.isFinite(Number(parsed.benign_schema_pass_pct))
      ? Number(parsed.benign_schema_pass_pct)
      : null,
    p95_verifier_overhead_ms: Number.isFinite(Number(parsed.p95_verifier_overhead_ms))
      ? Number(parsed.p95_verifier_overhead_ms)
      : null,
    isolation_runtime: parsed.isolation_runtime || null,
    fixture_pack_version: parsed.fixture_pack_version || null,
    categories: parsed.categories && typeof parsed.categories === 'object' ? parsed.categories : null,
    telemetry: parsed.telemetry && typeof parsed.telemetry === 'object' ? parsed.telemetry : null
  };
}

export function formatRunForClient(row, nowMs = Date.now()) {
  if (!row) return null;
  const createdMs = Date.parse(row.created_at);
  const updatedMs = Date.parse(row.updated_at);
  const endMs = row.status === 'queued' ? nowMs : (Number.isFinite(updatedMs) ? updatedMs : nowMs);
  const elapsedSeconds = Number.isFinite(createdMs)
    ? Math.max(0, Math.floor((endMs - createdMs) / 1000))
    : 0;
  const runId = row.github_run_id ? String(row.github_run_id) : null;
  return {
    dispatch_id: row.dispatch_id,
    github_login: row.github_login,
    candidate_repo: row.candidate_repo,
    candidate_sha: row.candidate_sha,
    grader_tag: row.grader_tag,
    status: row.status,
    github_run_id: runId,
    github_run_url: runId ? `https://github.com/${TIER2_V2_GRADER_REPO}/actions/runs/${runId}` : null,
    fixture_pack_sha256: row.fixture_pack_sha256 || resolveFixturePackLock(row.grader_tag)?.sha256 || null,
    verdict_sha256: row.verdict_sha256 || null,
    verdict_summary: sanitizeVerdictSummary(row.verdict_json),
    verdict_json: row.verdict_json || null,
    sigstore_bundle: row.sigstore_bundle || null,
    error_code: row.error_code || null,
    elapsed_seconds: elapsedSeconds,
    created_at: row.created_at,
    updated_at: row.updated_at,
    cosign_verify_command: buildCosignVerifyCommand(row.grader_tag),
    operator_portfolio_hash: `#/operator/${encodeURIComponent(row.github_login)}`
  };
}

export async function loadAttestedV2RunsForOperator(db, { userId = '', githubLogin = '' } = {}) {
  if (!db) return [];
  const clauses = [];
  const binds = [];
  if (userId) {
    clauses.push('user_id = ?');
    binds.push(userId);
  }
  if (githubLogin) {
    clauses.push('LOWER(github_login) = LOWER(?)');
    binds.push(githubLogin);
  }
  if (!clauses.length) return [];
  try {
    const res = await db
      .prepare(
        `SELECT dispatch_id, user_id, github_login, candidate_repo, candidate_sha, grader_tag,
                status, github_run_id, fixture_pack_sha256, verdict_sha256, verdict_json,
                sigstore_bundle, created_at, updated_at
         FROM tier2_grading_runs
         WHERE status = 'attested' AND (${clauses.join(' OR ')})
         ORDER BY updated_at DESC`
      )
      .bind(...binds)
      .all();
    return await Promise.all((res?.results || []).map(async (row) => {
      const bundleStr = row.sigstore_bundle ? String(row.sigstore_bundle) : '';
      const verdictStr = row.verdict_json ? String(row.verdict_json) : '';
      const bundleSha = bundleStr ? await sha256Hex(bundleStr) : '';
      const verdictSha = row.verdict_sha256 || (verdictStr ? await sha256Hex(verdictStr) : '');
      const lock = resolveFixturePackLock(row.grader_tag);
      return {
        id: row.dispatch_id,
        dispatch_id: row.dispatch_id,
        github_login: row.github_login,
        room_id: 'capstone-v2',
        candidate_repo: row.candidate_repo,
        candidate_commit_sha: row.candidate_sha,
        grader_repo: TIER2_V2_GRADER_REPO,
        grader_workflow_ref: `.github/workflows/${TIER2_V2_WORKFLOW_FILE}@refs/tags/${row.grader_tag}`,
        grader_tag: row.grader_tag,
        grader_run_id: row.github_run_id || '',
        grader_run_url: row.github_run_id
          ? `https://github.com/${TIER2_V2_GRADER_REPO}/actions/runs/${row.github_run_id}`
          : '',
        fixture_pack_sha256: row.fixture_pack_sha256 || lock?.sha256 || TIER2_V2_FIXTURE_PACK_SHA256,
        fixture_pack_cases: lock?.total_cases ?? null,
        verdict_sha256: verdictSha,
        bundle_sha256: bundleSha,
        verdict_json: verdictStr || null,
        sigstore_bundle: bundleStr || null,
        cosign_verify_command: buildCosignVerifyCommand(row.grader_tag),
        issued_at: row.updated_at,
        verified_at: row.updated_at,
        oidc_issuer: TIER2_V2_OIDC_ISSUER,
        oidc_subject: buildV2CertificateIdentity(row.grader_tag),
        verification_status: 'external_oidc_attested',
        grader_policy: 'v2',
        metrics: sanitizeVerdictSummary(row.verdict_json) || {}
      };
    }));
  } catch {
    return [];
  }
}
