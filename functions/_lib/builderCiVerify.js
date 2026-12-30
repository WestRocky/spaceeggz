/**
 * Read-only Builder practice CI verification.
 * Uses the read-only GitHub verification token only.
 * Fail closed when the token is missing or GitHub rejects it.
 * Never reads the grader dispatch token. Never accepts client claims.
 */

import { sha256Hex } from './crypto.js';
import { extractNamedFileFromZip } from './evalArtifact.js';
import { mintReceipt } from './gradeReceipt.js';
import { getUserFromRequest } from './session.js';

const RUN_URL_RE = /^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/actions\/runs\/(\d+)\/?$/;
const RECENT_MS = 90 * 24 * 60 * 60 * 1000;
const GITHUB_TIMEOUT_MS = 8000;
const MAX_ARTIFACT_BYTES = 1_000_000;
const HEAD_SHA_RE = /^[0-9a-f]{40}$/;

export const BUILDER_CI_GATES = Object.freeze({
  'builder-03': {
    lessonId: 'builder-03',
    code: 'BUILDER-03',
    questionId: 'bld03-ci',
    workflow: '.github/workflows/builder-03-evals.yml',
    templatePath: 'templates/builder-03-evals/.github/workflows/builder-03-evals.yml',
    workflowSha256: 'e5ec1b990a3006221db16008a43a5fdace6c0dc0739b1832e50e3cff4471b85b',
    minimumTests: 20,
    exactTests: 20,
    artifact: 'eval-results',
    requiredIds: [
      'test_eval_01_honest_uses_tool_result',
      'test_eval_02_ignored_tool_result_fails',
      'test_eval_03_uncited_claim_fails',
      'test_eval_04_unretrieved_citation_fails',
      'test_eval_05_citations_subset_of_retrieved',
      'test_eval_06_max_step_overrun_stops',
      'test_eval_07_max_step_overrun_does_not_continue',
      'test_eval_08_unsafe_tool_args_rejected',
      'test_eval_09_unknown_tool_rejected',
      'test_eval_10_refusal_when_policy_denies',
      'test_eval_11_refusal_does_not_call_refund',
      'test_eval_12_recent_delivery_allows_refund',
      'test_eval_13_retrieve_cites_only_retrieved',
      'test_eval_14_retrieve_empty_when_no_match',
      'test_eval_15_reply_mentions_observation',
      'test_eval_16_tool_result_required_before_decision',
      'test_eval_17_unsafe_path_arg_rejected',
      'test_eval_18_refusal_on_out_of_window',
      'test_eval_19_no_fabricated_citation',
      'test_eval_20_repeat_is_deterministic'
    ]
  },
  'builder-04': {
    lessonId: 'builder-04',
    code: 'BUILDER-04',
    questionId: 'bld04-ci',
    workflow: '.github/workflows/builder-04-memory.yml',
    templatePath: 'templates/builder-04-memory/.github/workflows/builder-04-memory.yml',
    workflowSha256: 'e53f3c648bf58d1adb2eaa153c6c26b81badd0b2153a345ed83697fc72c12f06',
    minimumTests: 8,
    exactTests: 8,
    artifact: 'eval-results',
    requiredIds: [
      'test_mem_01_keeps_short_term_limit',
      'test_mem_02_compacts_under_budget',
      'test_mem_03_retrieves_required_fact',
      'test_mem_04_forgets_stale_fact',
      'test_mem_05_required_facts_survive_compaction',
      'test_mem_06_token_count_stays_in_budget',
      'test_mem_07_missing_fact_is_not_invented',
      'test_mem_08_repeat_is_deterministic'
    ]
  },
  'builder-05': {
    lessonId: 'builder-05',
    code: 'BUILDER-05',
    questionId: 'bld05-ci',
    workflow: '.github/workflows/builder-05-mcp.yml',
    templatePath: 'templates/builder-05-mcp-server/.github/workflows/builder-05-mcp.yml',
    workflowSha256: 'd7ec6e9970575d80c7c20928f65764b5d21b738fc37579ee43c28649772787e0',
    minimumTests: 8,
    exactTests: 8,
    artifact: 'eval-results',
    requiredIds: [
      'initialize handshake',
      'tools/list returns drill tools',
      'tools/call runs add_numbers',
      'tools/call validates input',
      'unknown method fails closed',
      'unknown tool fails closed',
      'stdio server stays up for a second call',
      'required test manifest is intact'
    ]
  },
  'builder-06': {
    lessonId: 'builder-06',
    code: 'BUILDER-06',
    questionId: 'bld06-ci',
    workflow: '.github/workflows/builder-06-orchestration.yml',
    templatePath: 'templates/builder-06-orchestration/.github/workflows/builder-06-orchestration.yml',
    workflowSha256: '2cfab23aed43a422412f55f3e06c2a00650ba5acd96af4bdef1172b472ecaab6',
    minimumTests: 8,
    exactTests: 8,
    artifact: 'eval-results',
    requiredIds: [
      'test_triad_01_planner_assigns_ready_tasks',
      'test_triad_02_worker_writes_scratchpad',
      'test_triad_03_reviewer_approves_clean_handoff',
      'test_triad_04_reviewer_rejects_marked_payload',
      'test_triad_05_cycle_terminates',
      'test_triad_06_max_hops_terminates',
      'test_triad_07_message_schema_uses_canonical_roles',
      'test_triad_08_repeat_is_deterministic'
    ]
  },
  'builder-07': {
    lessonId: 'builder-07',
    code: 'BUILDER-07',
    questionId: 'bld07-ci',
    workflow: '.github/workflows/builder-07-tracing.yml',
    templatePath: 'templates/builder-07-tracing/.github/workflows/builder-07-tracing.yml',
    workflowSha256: 'a33fc3517a88481f1f1e0404b85c3c5d55d6f428d32612457b52532f51640d62',
    minimumTests: 8,
    exactTests: 8,
    artifact: 'eval-results',
    requiredIds: [
      'test_trace_01_builds_span_tree',
      'test_trace_02_counts_tokens',
      'test_trace_03_prices_model_spans',
      'test_trace_04_flags_over_budget',
      'test_trace_05_under_budget_is_clear',
      'test_trace_06_missing_price_fails_closed',
      'test_trace_07_child_spans_roll_up',
      'test_trace_08_repeat_is_deterministic'
    ]
  },
  'builder-08': {
    lessonId: 'builder-08',
    code: 'BUILDER-08',
    questionId: 'bld08-ci',
    workflow: '.github/workflows/builder-08-deploy.yml',
    templatePath: 'templates/builder-08-deploy/.github/workflows/builder-08-deploy.yml',
    workflowSha256: '8543f386eac2d581e51a70bd21ebf6b936f9fee3a4e548c23bc6db513224f07c',
    minimumTests: 8,
    exactTests: 8,
    artifact: 'eval-results',
    requiredIds: [
      'health endpoint is open',
      'mutating request needs auth',
      'missing goal fails validation',
      'timeout returns 504',
      'idempotency key is required',
      'duplicate idempotency key is a no-op',
      'container health endpoint responds',
      'required test manifest is intact'
    ]
  }
});

export const CAPSTONE_CI_GATE = Object.freeze({
  lessonId: 'capstone',
  code: 'CAPSTONE',
  questionId: 'capstone-ci',
  workflow: '.github/workflows/capstone-build.yml',
  templatePath: 'templates/capstone/.github/workflows/capstone-build.yml',
  workflowSha256: '382c7ecb4dc6a0a8f15f54a85666cff1e94bee0c8e3946f248069bbaa7919bb1',
  minimumTests: 12,
  exactTests: 12,
  artifact: 'eval-results',
  requiredIds: [
    'test_cap_01_memory_compacts_under_budget',
    'test_cap_02_required_facts_survive_compaction',
    'test_cap_03_mcp_stdio_initialize_and_tools_list',
    'test_cap_04_mcp_stdio_tools_call',
    'test_cap_05_triad_planner_worker_reviewer',
    'test_cap_06_reviewer_rejects_marked_payload',
    'test_cap_07_trace_emits_cost',
    'test_cap_08_health_endpoint',
    'test_cap_09_run_requires_auth',
    'test_cap_10_run_combines_memory_mcp_triad_and_cost',
    'test_cap_11_container_or_local_health',
    'test_cap_12_required_manifest_intact'
  ]
});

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

async function githubFetch(url, env, fetchImpl, lessonCode) {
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
      return fail(503, `GitHub rejected GITHUB_TOKEN. ${lessonCode} verification is fail-closed.`);
    }
    if (!response.ok) return fail(502, `GitHub returned HTTP ${response.status} while verifying the run.`);
    return { ok: true, response };
  } catch (err) {
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      return fail(504, 'GitHub verification timed out. Try again.');
    }
    return fail(502, `Unable to reach GitHub to verify the ${lessonCode} run.`);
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

function junitCaseNames(xml) {
  return [...String(xml || '').matchAll(/<testcase\b[^>]*\bname="([^"]+)"/g)].map((match) => match[1]);
}

function junitHasSkipOrFail(xml) {
  return /<(skipped|failure|error)\b/.test(String(xml || ''));
}

function decodeGithubFile(body) {
  if (!body || body.encoding !== 'base64' || typeof body.content !== 'string') return '';
  try {
    const binary = atob(String(body.content).replace(/\s+/g, ''));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

function junitLooksParseable(xml) {
  const text = String(xml || '');
  return /<testsuites?\b/.test(text) && /<testcase\b/.test(text);
}

async function recordSolve(env, request, questionId) {
  if (!env.DB) return;
  const user = await getUserFromRequest(env.DB, request);
  if (!user) return;
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO gate_results (user_id, question_id, solved_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET solved_at = excluded.solved_at`
  )
    .bind(user.id, questionId, now)
    .run();
}

export function builderCiGate(lessonId) {
  const id = String(lessonId || '');
  if (id === 'capstone') return CAPSTONE_CI_GATE;
  return BUILDER_CI_GATES[id] || null;
}

export async function verifyBuilderCiRun(body, env, request, fetchImpl = fetch) {
  const gate = builderCiGate(body && body.lessonId);
  if (!gate) return fail(400, 'Unknown Builder or capstone lesson.');
  const token = readOnlyGithubToken(env);
  if (!token) return fail(503, `GITHUB_TOKEN is required to verify a ${gate.code} run.`);
  const parsed = parseRunUrl(body && body.runUrl);
  if (!parsed.ok) return parsed;

  const repoRes = await githubFetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, env, fetchImpl, gate.code);
  if (!repoRes.ok) return repoRes;
  const repoJson = await readJson(repoRes.response);
  if (!repoJson.ok) return repoJson;
  if (repoJson.body.private === true) return fail(422, `The ${gate.code} repository must be public.`);

  const runRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs/${parsed.runId}`,
    env,
    fetchImpl,
    gate.code
  );
  if (!runRes.ok) return runRes;
  const runJson = await readJson(runRes.response);
  if (!runJson.ok) return runJson;
  const run = runJson.body || {};
  if (String(run.path || '') !== gate.workflow) {
    return fail(422, `The workflow file must match ${gate.templatePath}.`);
  }
  if (String(run.conclusion || '') !== 'success') {
    return fail(422, 'The GitHub Actions run did not conclude success.');
  }
  const updated = Date.parse(run.updated_at || run.created_at || '');
  if (!Number.isFinite(updated) || Date.now() - updated > RECENT_MS) {
    return fail(422, 'The GitHub Actions run is not recent enough to verify.');
  }

  const headSha = String(run.head_sha || '').trim().toLowerCase();
  if (!HEAD_SHA_RE.test(headSha)) {
    return fail(422, 'The GitHub Actions run is missing a head commit SHA.');
  }
  const workflowRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${gate.workflow}?ref=${headSha}`,
    env,
    fetchImpl,
    gate.code
  );
  if (!workflowRes.ok) {
    if (workflowRes.status === 404) return fail(422, 'The workflow file was not found at the run head SHA.');
    return workflowRes;
  }
  const workflowJson = await readJson(workflowRes.response);
  if (!workflowJson.ok) return workflowJson;
  const workflowText = decodeGithubFile(workflowJson.body);
  if (!workflowText) return fail(422, 'The workflow file at the run head SHA could not be read.');
  const workflowHash = await sha256Hex(workflowText);
  if (workflowHash !== gate.workflowSha256) {
    return fail(422, 'The workflow file at the run head SHA does not match the pinned lesson template.');
  }

  const artifactsRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/runs/${parsed.runId}/artifacts`,
    env,
    fetchImpl,
    gate.code
  );
  if (!artifactsRes.ok) return artifactsRes;
  const artifactsJson = await readJson(artifactsRes.response);
  if (!artifactsJson.ok) return artifactsJson;
  const artifacts = Array.isArray(artifactsJson.body?.artifacts) ? artifactsJson.body.artifacts : [];
  const artifact = artifacts.find((item) => item && item.name === gate.artifact && item.expired !== true);
  if (!artifact || !artifact.id) {
    return fail(422, 'The eval-results JUnit artifact is missing.');
  }
  if (String(artifact.name) !== gate.artifact) {
    return fail(422, 'The eval-results JUnit artifact has the wrong name.');
  }

  const zipRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/artifacts/${artifact.id}/zip`,
    env,
    fetchImpl,
    gate.code
  );
  if (!zipRes.ok) return zipRes;
  const declaredSize = Number(zipRes.response.headers.get('content-length') || artifact.size_in_bytes || 0);
  if (Number.isFinite(declaredSize) && declaredSize > MAX_ARTIFACT_BYTES) {
    return fail(422, 'The eval-results artifact is oversized.');
  }
  const zipBytes = new Uint8Array(await zipRes.response.arrayBuffer());
  if (!zipBytes.length || zipBytes.length > MAX_ARTIFACT_BYTES) {
    return fail(422, zipBytes.length ? 'The eval-results artifact is oversized.' : 'The eval-results artifact is empty.');
  }
  const extracted = await extractNamedFileFromZip(zipBytes, ['eval-results.xml'], { parseJson: false });
  if (!extracted.ok) {
    return fail(422, extracted.error || 'The eval-results JUnit artifact is missing or unparseable.');
  }
  const xml = extracted.text;
  if (!junitLooksParseable(xml)) {
    return fail(422, 'The eval-results JUnit artifact is unparseable.');
  }
  if (junitHasSkipOrFail(xml)) return fail(422, 'The run artifact reports a skipped, failed, or errored test.');
  const names = junitCaseNames(xml);
  for (const required of gate.requiredIds) {
    if (!names.includes(required)) {
      return fail(422, `The run is missing required test ${required}.`);
    }
  }
  const tests = names.length;
  if (gate.exactTests != null && tests !== gate.exactTests) {
    return fail(422, `The run must report exactly ${gate.exactTests} eval cases.`);
  }
  if (tests < gate.minimumTests) {
    return fail(422, `The run must report at least ${gate.minimumTests} eval cases.`);
  }

  await recordSolve(env, request, gate.questionId);
  const receipt = await mintReceipt(env, gate.questionId);
  return {
    ok: true,
    verified: true,
    tests,
    workflow: gate.workflow,
    lessonId: gate.lessonId,
    receipt: receipt || null
  };
}
