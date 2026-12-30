/**
 * Read-only BUILDER-03 practice CI verification.
 * Uses the read-only GitHub verification token only.
 * Fail closed when the token is missing or GitHub rejects it.
 */

import { extractNamedFileFromZip } from './evalArtifact.js';
import { mintReceipt } from './gradeReceipt.js';
import { getUserFromRequest } from './session.js';

const RUN_URL_RE = /^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/actions\/runs\/(\d+)\/?$/;
const EXPECTED_WORKFLOW = '.github/workflows/builder-03-evals.yml';
const MIN_TESTS = 20;
const RECENT_MS = 90 * 24 * 60 * 60 * 1000;
const GITHUB_TIMEOUT_MS = 8000;

function fail(status, error) {
  return { ok: false, status, error };
}

function readOnlyGithubToken(env) {
  return String(env && env.GITHUB_TOKEN ? env.GITHUB_TOKEN : '').trim();
}

function githubHeaders(env) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SpaceEggz-AgentBox',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  const token = readOnlyGithubToken(env);
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function githubFetch(url, env, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: githubHeaders(env),
      signal: controller.signal
    });
    if (response.status === 404) return fail(404, 'GitHub could not find that public Actions run.');
    if (response.status === 401 || response.status === 403) {
      return fail(503, 'GitHub rejected GITHUB_TOKEN. BUILDER-03 verification is fail-closed.');
    }
    if (!response.ok) return fail(502, `GitHub returned HTTP ${response.status} while verifying the run.`);
    return { ok: true, response };
  } catch (err) {
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return fail(504, 'GitHub verification timed out. Try again.');
    }
    return fail(502, 'Unable to reach GitHub to verify the BUILDER-03 run.');
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(response) {
  try {
    return { ok: true, body: await response.json() };
  } catch {
    return fail(502, 'GitHub returned an unreadable JSON payload.');
  }
}

function parseRunUrl(url) {
  const match = String(url || '').trim().match(RUN_URL_RE);
  if (!match) return fail(400, 'Invalid URL format. Use https://github.com/<owner>/<repo>/actions/runs/<run_id>.');
  return { ok: true, owner: match[1], repo: match[2], runId: match[3] };
}

function countJunitTests(xml) {
  const text = String(xml || '');
  const suites = [...text.matchAll(/<testsuite\b[^>]*>/g)];
  if (!suites.length) return 0;
  return suites.reduce((sum, match) => {
    const tests = match[0].match(/\btests="(\d+)"/);
    return sum + (tests ? Number(tests[1]) : 0);
  }, 0);
}

function countLogTests(logText) {
  const text = String(logText || '');
  const collected = text.match(/collected\s+(\d+)\s+items/);
  if (collected) return Number(collected[1]);
  const passed = text.match(/(\d+)\s+passed/);
  return passed ? Number(passed[1]) : 0;
}

async function recordSolve(env, request) {
  if (!env.DB) return;
  const user = await getUserFromRequest(env.DB, request);
  if (!user) return;
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO gate_results (user_id, question_id, solved_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET solved_at = excluded.solved_at`
  )
    .bind(user.id, 'bld03-ci', now)
    .run();
}

export async function verifyBuilder03Run(body, env, request, fetchImpl = fetch) {
  const token = readOnlyGithubToken(env);
  if (!token) return fail(503, 'GITHUB_TOKEN is required to verify a BUILDER-03 run.');
  const parsed = parseRunUrl(body && body.runUrl);
  if (!parsed.ok) return parsed;

  const repoRes = await githubFetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, env, fetchImpl);
  if (!repoRes.ok) return repoRes;
  const repoJson = await readJson(repoRes.response);
  if (!repoJson.ok) return repoJson;
  if (repoJson.body.private === true) return fail(422, 'The BUILDER-03 repository must be public.');

  const runRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs/${parsed.runId}`,
    env,
    fetchImpl
  );
  if (!runRes.ok) return runRes;
  const runJson = await readJson(runRes.response);
  if (!runJson.ok) return runJson;
  const run = runJson.body || {};
  if (String(run.path || '') !== EXPECTED_WORKFLOW) {
    return fail(422, 'The workflow file must match templates/builder-03-evals/.github/workflows/builder-03-evals.yml.');
  }
  if (String(run.conclusion || '') !== 'success') {
    return fail(422, 'The GitHub Actions run did not conclude success.');
  }
  const updated = Date.parse(run.updated_at || run.created_at || '');
  if (!Number.isFinite(updated) || Date.now() - updated > RECENT_MS) {
    return fail(422, 'The GitHub Actions run is not recent enough to verify.');
  }

  let tests = 0;
  const artifactsRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs/${parsed.runId}/artifacts`,
    env,
    fetchImpl
  );
  if (!artifactsRes.ok) return artifactsRes;
  const artifactsJson = await readJson(artifactsRes.response);
  if (!artifactsJson.ok) return artifactsJson;
  const artifacts = Array.isArray(artifactsJson.body?.artifacts) ? artifactsJson.body.artifacts : [];
  const artifact = artifacts.find((item) => item && item.name === 'eval-results' && item.expired !== true);
  if (artifact && artifact.id) {
    const zipRes = await githubFetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/artifacts/${artifact.id}/zip`,
      env,
      fetchImpl
    );
    if (!zipRes.ok) return zipRes;
    const zipBytes = new Uint8Array(await zipRes.response.arrayBuffer());
    const extracted = await extractNamedFileFromZip(zipBytes, ['eval-results.xml', 'artifacts/eval-results.xml'], { parseJson: false });
    if (extracted.ok) tests = countJunitTests(extracted.text);
  }

  if (tests < MIN_TESTS) {
    const jobsRes = await githubFetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs/${parsed.runId}/jobs`,
      env,
      fetchImpl
    );
    if (!jobsRes.ok) return jobsRes;
    const jobsJson = await readJson(jobsRes.response);
    if (!jobsJson.ok) return jobsJson;
    const jobs = Array.isArray(jobsJson.body?.jobs) ? jobsJson.body.jobs : [];
    for (const job of jobs) {
      if (!job || !job.id) continue;
      const logRes = await githubFetch(
        `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/jobs/${job.id}/logs`,
        env,
        fetchImpl
      );
      if (!logRes.ok) continue;
      const logText = await logRes.response.text();
      tests = Math.max(tests, countLogTests(logText));
    }
  }

  if (tests < MIN_TESTS) {
    return fail(422, `The run must report at least ${MIN_TESTS} eval cases.`);
  }

  await recordSolve(env, request);
  const receipt = await mintReceipt(env, 'bld03-ci');
  return {
    ok: true,
    verified: true,
    tests,
    workflow: EXPECTED_WORKFLOW,
    receipt: receipt || null
  };
}
