/**
 * Read-only Builder practice CI verification.
 * Uses the read-only GitHub verification token only.
 * Fail closed when the token is missing or GitHub rejects it.
 * Never reads the grader dispatch token. Never accepts client claims.
 */

import { sha256Hex } from './crypto.js';
import { fingerprintImplementation } from './implFingerprint.js';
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
    implementationFiles: [
      {
        path: 'agent.py',
        starterSha256: 'aa539681e8abc551d0996972b62d809a873853068bfea7857923d5d19a4f05ae',
        referenceSha256: '570553ede552c1054772a949ee6b04334b40696a08006b82699fd13fd9d49bf8',
        starterFingerprint: '23a9800dd2154aec850eb5c063681262c4bce1af04f4624ae15a7f96989a76b3',
        referenceFingerprint: '2f24b0bdf8acad102da833c856b3ffcb13d14bdcc157290f915c91e8d8ee7ac4'
      }
    ],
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
    implementationFiles: [
      {
        path: 'memory.py',
        starterSha256: 'dff7220a2e8f9b5cc13ca26d855f2a69ba7521277e134d792b663d9ef8a92bba',
        referenceSha256: '22d7f4c49aff4f6d31e12a9584dbb6f747adeb5d9661b6147304b38cf39f9410',
        starterFingerprint: 'c098097ab2f1f6cdd289fd6898c318f0b4799a42bc3608df5078a2863fb7f690',
        referenceFingerprint: '25b0f63927a5f9a1ba940cb07e84beb62a6731b6640f25b2ca65a96e103e7dbd'
      }
    ],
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
    implementationFiles: [
      {
        path: 'server.mjs',
        starterSha256: 'd28c8ef399f02818f086b62cb07b9eec55f1733ec12127b550c0042f6131e116',
        referenceSha256: '701a6f2cacc8210ac0a316dca63f8c3e810716299876f24c7a78bb81291bc298',
        starterFingerprint: '6d88c068764ae7bd42342cc1b5110eaddbf9b32a16e296a3aa4bb1c9d82f79bd',
        referenceFingerprint: 'a6fa7239ca608cdfd499cd530f20dad0a4eab0e5ae69a28675d7da97f62cd2b3'
      }
    ],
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
    implementationFiles: [
      {
        path: 'triad.py',
        starterSha256: '1a40f53f0954af374b7992c42b1c598ecddb362caea2023044981b94cc4a1f54',
        referenceSha256: 'b98f432c4d4752c9535c0f3c410424731e195766f441d0fdd2744a4e1bb6a1a4',
        starterFingerprint: '076ef56d1975ea801904e3e4ec753b8b68530d8064f3813b093a6251b5556bc9',
        referenceFingerprint: '81fe2d6550b367583c4265d2f49f33b2d5f9318203bcec3f5f89849e08e55773'
      }
    ],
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
    implementationFiles: [
      {
        path: 'tracing.py',
        starterSha256: '35980b812a7b03976b6783ae9435e9f41a2ebc4c4919ccc5978393ccd7572693',
        referenceSha256: '2bb039726f22a69124ecb9033884157b6917444e7616c91d393b7b505170bc03',
        starterFingerprint: 'ad754bb44a39a9dd1bae7bad305f92a306f6e3e8eb0c9f057fd8c5aaf3c17203',
        referenceFingerprint: '27e60425bedd6bb756c799bef605e01fc1abb6df1eeba5ce193ca2ee86736003'
      }
    ],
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
    implementationFiles: [
      {
        path: 'server.mjs',
        starterSha256: '446d09ec9d82183ca80fd8576ae2225826f3d5fc143193444392c5ebbac2cd5d',
        referenceSha256: '2e37a66517df2ce03183a804aa88f83573004bbee6729ae0d5ace70eebd0a8d3',
        starterFingerprint: '9bfa103d8795c13b1f803c228adb081cc1382603f176b6d4adf444b19af29d5a',
        referenceFingerprint: '311f36c93e3c3b1094f111f66ee35644aa2a92be70e16bd857be6bfe9e78e6fb'
      }
    ],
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
  implementationFiles: [
      {
        path: 'agent.py',
        starterSha256: 'debbad34b5d55f841d5243349a0e0db1b21a6b72ce07922fe181f28841bba3dc',
        referenceSha256: '21d8a9d5c2da27a710847ecd017e9264a425a619e7b4cc527a08d0949e0fe722',
        starterFingerprint: 'd6900102aee128567feaa33fa74fd32498f6ed428c2fea24b0e4b733ea4b6984',
        referenceFingerprint: '80106e0b6c68913b0c3d33ca057502cc456755bc06488bf41f4ab8dd6a5a8198'
      },
      {
        path: 'memory.py',
        starterSha256: '471de8f007019cd9b30486a58b05e6eeb7f922ca63e084e7a71ec3a3be8d4686',
        referenceSha256: 'da02879b8a87aedb138b5b982a1b74f654ad209b2f05f0e18048f7f919a991bc',
        starterFingerprint: 'c098097ab2f1f6cdd289fd6898c318f0b4799a42bc3608df5078a2863fb7f690',
        referenceFingerprint: '25b0f63927a5f9a1ba940cb07e84beb62a6731b6640f25b2ca65a96e103e7dbd'
      },
      {
        path: 'mcp_server.py',
        starterSha256: '1b27364b15ad71778a2af97aceb8e089935470e9fbe90a7bbb377ad7ef5609bf',
        referenceSha256: '5ac59374a0f0eefafb1787cd81f0d797efbe6f062851efc387d31202e5edf209',
        starterFingerprint: 'c32bca6f25eb6d62f39994873df5765837791a2ebcd72261429469b694205ded',
        referenceFingerprint: '8275981770a52536d90fc22c9fe2e473ec7c6bc96d8179b1acf1b3a806cfd56b'
      },
      {
        path: 'triad.py',
        starterSha256: '7f470e609392e4e7cc86029c6a96f89730f377b4e377cf05c79c5e25befbd9bf',
        referenceSha256: '0ae2c4e981ca2c0d022ee6bb6ccabddba5edefea7b772d55abe3eea68e649e77',
        starterFingerprint: '8daf9b00bc80e9d1b30115e7cfea2895a76752fa9827901c0ed6207564fc12d2',
        referenceFingerprint: '94fb1847490c2265e3a5d27181b638872d95d8aa7b4ecbf12b69a0d92fd64153'
      },
      {
        path: 'tracing.py',
        starterSha256: 'e20bf407a3e609d5f449660f8f4332331e5ac962e5bb65843100735de9868d7b',
        referenceSha256: 'b78b5fff64e921041121e4b5c85c420aaa9cbdfdc25a7da79d17b38e888b7789',
        starterFingerprint: 'ad754bb44a39a9dd1bae7bad305f92a306f6e3e8eb0c9f057fd8c5aaf3c17203',
        referenceFingerprint: '7fb770b2baaac77d38098302de0fa2a23bfea61cda846cc1dd9281e8d1419c0c'
      },
      {
        path: 'server.py',
        starterSha256: 'adf212d43be7387b977606e3abc3ba035a3a363fbf7886438f258ea044748e42',
        referenceSha256: '377883689da5de6c63fde823d00ccda63632887179ad7458128cd8e80c1fc8fa',
        starterFingerprint: '385ed34818cfaad7c31811f48e1cde52abbcd90905d1ea3eaedc1384711fa47e',
        referenceFingerprint: '9156cf15b31a87f19539e25d51761ac122f04bf9f59b4f8dbfc348b57eaed546'
      }
    ],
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

async function rejectUnchangedImplementation(gate, parsed, headSha, env, fetchImpl) {
  const files = Array.isArray(gate.implementationFiles) ? gate.implementationFiles : [];
  if (!files.length) {
    return fail(422, `The ${gate.code} verifier is missing the implementation file list.`);
  }
  for (const file of files) {
    const fileRes = await githubFetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${file.path}?ref=${headSha}`,
      env,
      fetchImpl,
      gate.code
    );
    if (!fileRes.ok) {
      if (fileRes.status === 404) {
        return fail(422, `The learner implementation file ${file.path} was not found at the run head SHA.`);
      }
      return fileRes;
    }
    const fileJson = await readJson(fileRes.response);
    if (!fileJson.ok) return fileJson;
    const text = decodeGithubFile(fileJson.body);
    if (!text) {
      return fail(422, `The learner implementation file ${file.path} at the run head SHA could not be read.`);
    }
    const digest = await sha256Hex(text);
    let fingerprint = '';
    try {
      fingerprint = await fingerprintImplementation(file.path, text);
    } catch {
      return fail(422, `The learner implementation file ${file.path} at the run head SHA could not be read.`);
    }
    if (!fingerprint) {
      return fail(422, `The learner implementation file ${file.path} at the run head SHA could not be read.`);
    }
    if (digest === file.starterSha256 || fingerprint === file.starterFingerprint) {
      return fail(422, `The ${gate.code} implementation file ${file.path} is still the shipped starter. Completion requires your own passing implementation.`);
    }
    if (digest === file.referenceSha256 || fingerprint === file.referenceFingerprint) {
      return fail(422, `The ${gate.code} implementation file ${file.path} matches a known reference implementation. Completion requires your own passing implementation.`);
    }
  }
  return { ok: true };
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

  const implementationCheck = await rejectUnchangedImplementation(
    gate,
    parsed,
    headSha,
    env,
    fetchImpl
  );
  if (!implementationCheck.ok) return implementationCheck;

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
