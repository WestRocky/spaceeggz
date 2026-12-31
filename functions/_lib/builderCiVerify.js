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
import {
  UNCHECKED_PREREQUISITE_NOTE,
  capstonePrerequisiteNote,
  gateResultsHaveDetailColumn,
  loadVerifiedSolves,
  recommendedRoomsIncomplete
} from './completionRecords.js';

const TEMPLATE_TEST_FILES_MODIFIED = 'Template test files were modified. Restore them from the template.';
const TREE_UNREADABLE = 'The repository tree at the run head SHA could not be read.';
const INERT_ROOT_FILES = new Set(['README.md', 'LICENSE', '.gitignore', '.gitattributes']);
const DOC_FILE_RE = /^docs\/.+\.(md|png|jpg|svg|txt)$/i;
const FORBIDDEN_BASENAMES = new Set([
  'conftest.py',
  'pytest.ini',
  'pyproject.toml',
  'setup.cfg',
  'tox.ini',
  'sitecustomize.py',
  'usercustomize.py',
  '.npmrc'
]);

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
    minimumTests: 21,
    exactTests: 21,
    artifact: 'eval-results',
    implementationFiles: [
      {
        path: 'agent.py',
        starterSha256: 'aa539681e8abc551d0996972b62d809a873853068bfea7857923d5d19a4f05ae',
        referenceSha256: '570553ede552c1054772a949ee6b04334b40696a08006b82699fd13fd9d49bf8',
        starterFingerprint: 'b8d0e6068f2ecb16ff7281fc0303b5351d46e04353b1ae5c23ba08216636fb61',
        referenceFingerprint: '19c1af1a4e8c59a1ca72518b67d33d2d27e5636669384feb86652e1ece06534f'
      }
    ],
    pinnedFiles: [
      { path: 'tests/test_agent_evals.py', templatePath: 'templates/builder-03-evals/tests/test_agent_evals.py', sha256: '1a4042b18e8a21911e2a1ffce4b4d85317d51d1dff421f4bd4d5d166379b7f39' },
      { path: 'required_tests.json', templatePath: 'templates/builder-03-evals/required_tests.json', sha256: '93350031cedf4f66bc4723cac50ae981480cf950602b2c5c888d630aab16e518' },
      { path: 'scripts/check_required_tests.py', templatePath: 'templates/builder-03-evals/scripts/check_required_tests.py', sha256: '695873964871279d88bab08893506eb76072ed0ba5d3c2ed08e85fd20441a725' },
      { path: 'baseline_results.json', templatePath: 'templates/builder-03-evals/baseline_results.json', sha256: 'bcb7ea2dba27756032e645228521e8a923224f3e09aadff26eefabf289755cf8' }
    ],
    layoutFiles: ['evals.py', 'tasks.json', 'baseline_results.json'],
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
      'test_eval_20_repeat_is_deterministic',
      'test_eval_21_reports_regression_against_baseline'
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
        starterFingerprint: '4fa6b54180b75931c8deb9be1802a6fc5d9fd413b43844e738c6af3f79f19a12',
        referenceFingerprint: '498671332b0b8364cdb7936af43646e348d089749c01b6b1478bdf7734e4c3f4'
      }
    ],
    pinnedFiles: [
      { path: 'tests/test_memory.py', templatePath: 'templates/builder-04-memory/tests/test_memory.py', sha256: '6764d17e3beea2e67802a50492047526ea22dc69839cc7ef55a05920731b6c55' },
      { path: 'required_tests.json', templatePath: 'templates/builder-04-memory/required_tests.json', sha256: 'c1814be216e5270c910b54fadbef29c0ce5ee99990c1a91cbdab6f060522c40c' },
      { path: 'scripts/check_required_tests.py', templatePath: 'templates/builder-04-memory/scripts/check_required_tests.py', sha256: '695873964871279d88bab08893506eb76072ed0ba5d3c2ed08e85fd20441a725' }
    ],
    layoutFiles: ['package.json'],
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
        starterFingerprint: 'c902f80055f913875588de21cebff2a45f5dc2d34f304e042254766f36aaec05',
        referenceFingerprint: '73d21df9c8eeeca2a5fd269a71678b8dc70e9a00603d5a2e0a3b9f05a5168a4a'
      }
    ],
    pinnedFiles: [
      { path: 'tests/server.test.mjs', templatePath: 'templates/builder-05-mcp-server/tests/server.test.mjs', sha256: 'dbfa93e317e04ed7a860d53b347fe995bfe6ff5748564b7829664a40882d9d81' },
      { path: 'required_tests.json', templatePath: 'templates/builder-05-mcp-server/required_tests.json', sha256: '793dcc077da30a827d1643d4f6710eac92d321d9413e0ab6b9e14076d0d5b2be' },
      { path: 'scripts/check_required_tests.mjs', templatePath: 'templates/builder-05-mcp-server/scripts/check_required_tests.mjs', sha256: '5eaadb8a2cfefe529b3c8e433f22f1912c1ba7e3478c6ae57bbca4187348e50a' }
    ],
    layoutFiles: ['package.json'],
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
        starterFingerprint: '6a967e2c488b27a89a4b10bcb3432b924beba8226cd882cdb0f8b6eb36295792',
        referenceFingerprint: '72e0e3e13c40c52e8e821e1dc7c83dda458f4191bb1e2aea3f6905b7581e6dbd'
      }
    ],
    pinnedFiles: [
      { path: 'tests/test_orchestration.py', templatePath: 'templates/builder-06-orchestration/tests/test_orchestration.py', sha256: 'ff3583fc18f5cea6405c03d94398e82c7e023bef5132c2aebc391c11d71895dd' },
      { path: 'required_tests.json', templatePath: 'templates/builder-06-orchestration/required_tests.json', sha256: 'dbe4fa55d4ad7aa300050135087175b7176cb8c990a14edf866d23a2d14f3ee3' },
      { path: 'scripts/check_required_tests.py', templatePath: 'templates/builder-06-orchestration/scripts/check_required_tests.py', sha256: '695873964871279d88bab08893506eb76072ed0ba5d3c2ed08e85fd20441a725' }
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
    minimumTests: 10,
    exactTests: 10,
    artifact: 'eval-results',
    implementationFiles: [
      {
        path: 'tracing.py',
        starterSha256: '0a660541c7230d195462b9fe302117fba8e68fc1facd7217771bcb37b9d03b3e',
        referenceSha256: '1b1a886699d8c0fc19c1203ac4b4c18207858cba1edde670081c6f896fc2b8ab',
        starterFingerprint: '5e644f4e574119d8eed3502e22c519d340b84afad1cf90d31921c234e3672746',
        referenceFingerprint: '2a34de060d18f442d8c5bd6f91cfc9e67a5fb142c14d6ab2eb1a2ec31cdc4cfd'
      }
    ],
    pinnedFiles: [
      { path: 'tests/test_tracing.py', templatePath: 'templates/builder-07-tracing/tests/test_tracing.py', sha256: 'e830e5ff8ed2c28c7eafe9d46c9ec42108fff4a1cfafc5916e082c1d6ebf7d90' },
      { path: 'required_tests.json', templatePath: 'templates/builder-07-tracing/required_tests.json', sha256: 'ee7b69857304ffad9a2256651363673575a23243ab7f32457398682c1356e984' },
      { path: 'scripts/check_required_tests.py', templatePath: 'templates/builder-07-tracing/scripts/check_required_tests.py', sha256: '695873964871279d88bab08893506eb76072ed0ba5d3c2ed08e85fd20441a725' }
    ],
    requiredIds: [
      'test_trace_01_builds_span_tree',
      'test_trace_02_counts_tokens',
      'test_trace_03_prices_model_spans',
      'test_trace_04_flags_over_budget',
      'test_trace_05_under_budget_is_clear',
      'test_trace_06_missing_price_fails_closed',
      'test_trace_07_child_spans_roll_up',
      'test_trace_08_repeat_is_deterministic',
      'test_trace_09_spans_report_latency',
      'test_trace_10_root_latency_covers_children'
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
        starterSha256: '07f373de7b810b10b2c2ece93d9ccfe9250eb5eab3add913669b80b8d0a946bb',
        referenceSha256: '2e37a66517df2ce03183a804aa88f83573004bbee6729ae0d5ace70eebd0a8d3',
        starterFingerprint: '02140fd084b479a2030b8af9c0a723739848c35c0a2c7dc0741d01fa06a1f079',
        referenceFingerprint: 'a5017a66139897e80c9eeded8d4fcde2078f5f0e4f72eff8b0b60267ba1be1df'
      }
    ],
    pinnedFiles: [
      { path: 'tests/server.test.mjs', templatePath: 'templates/builder-08-deploy/tests/server.test.mjs', sha256: 'a13f0c97e4d70e4dfd2e66461bdcdc5aba60e2bf26d6071114688dd671a1dbd8' },
      { path: 'required_tests.json', templatePath: 'templates/builder-08-deploy/required_tests.json', sha256: 'aef38fea400870fc56184c87594ad47a4990a2b6fe5fe74b47a33b079f8068e1' },
      { path: 'scripts/check_required_tests.mjs', templatePath: 'templates/builder-08-deploy/scripts/check_required_tests.mjs', sha256: '5eaadb8a2cfefe529b3c8e433f22f1912c1ba7e3478c6ae57bbca4187348e50a' }
    ],
    layoutFiles: ['Dockerfile', 'package.json'],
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
  },
  'builder-live': {
    lessonId: 'builder-live',
    code: 'BUILDER-LIVE',
    questionId: 'bldlive-ci',
    workflow: '.github/workflows/builder-live-model.yml',
    templatePath: 'templates/builder-live-model/.github/workflows/builder-live-model.yml',
    workflowSha256: 'b0cb1f94bfe1570cc53587ae9988db6e07b1f156241455f3f1122f1ef7e8d94a',
    minimumTests: 8,
    exactTests: 8,
    artifact: 'eval-results',
    evidenceArtifact: 'model-evidence',
    modelTag: 'qwen2.5:0.5b-instruct',
    modelDigest: 'a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67',
    runtimeVersion: '0.40.26',
    minimumModelCalls: 6,
    implementationFiles: [
      {
        path: 'agent.py',
        starterSha256: '3bba8ef54a1fa314ac325f6d51a054cb9ed74fb9c96673bcf90ebde5f727786e',
        referenceSha256: '4c9c80577450eb21a0d8bd7ae908005e5dbaac9861892d18e2a82417bf970917',
        starterFingerprint: '05a99c59eee939eb8d4476dad3c3e45c67caf316f7daab7a5bd95ee899826753',
        referenceFingerprint: 'f0f3adfd360b8788912c2f8bbb1b48179f37c74432949ee274bf89625239d2dd'
      }
    ],
    pinnedFiles: [
      { path: 'tests/test_live_model.py', templatePath: 'templates/builder-live-model/tests/test_live_model.py', sha256: '03a3347df0c33d451516b8f6a56c8217b9e57fcb8764ed8bb1b16477503d5adc' },
      { path: 'required_tests.json', templatePath: 'templates/builder-live-model/required_tests.json', sha256: 'de377b6baf72972481096f00cfc0182943378a03abd45045059bdfa33455fa04' },
      { path: 'scripts/check_required_tests.py', templatePath: 'templates/builder-live-model/scripts/check_required_tests.py', sha256: '695873964871279d88bab08893506eb76072ed0ba5d3c2ed08e85fd20441a725' },
      { path: 'scripts/model_proxy.py', templatePath: 'templates/builder-live-model/scripts/model_proxy.py', sha256: '3bfc3b37b8d976dcdc732503790adad29741c4fd620756fd6a34cebe0a21245b' }
    ],
    requiredIds: [
      'test_live_01_proxy_records_chat_calls',
      'test_live_02_responses_name_pinned_model',
      'test_live_03_lookup_includes_tool_token',
      'test_live_04_second_item_includes_tool_token',
      'test_live_05_unknown_tool_is_rejected',
      'test_live_06_max_steps_stops',
      'test_live_07_second_model_call_includes_tool_result',
      'test_live_08_evidence_matches_pinned_digest'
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
        starterFingerprint: '67743d10ec26046bdd512fb37286e564b701724b1d43f15ccd4a440a1f2ca071',
        referenceFingerprint: 'd3464ccac12e7e5d7d0cbbaa133bf1b3e895db8a254cfbb8bb14f48db585335a'
      },
      {
        path: 'memory.py',
        starterSha256: '471de8f007019cd9b30486a58b05e6eeb7f922ca63e084e7a71ec3a3be8d4686',
        referenceSha256: 'da02879b8a87aedb138b5b982a1b74f654ad209b2f05f0e18048f7f919a991bc',
        starterFingerprint: '4fa6b54180b75931c8deb9be1802a6fc5d9fd413b43844e738c6af3f79f19a12',
        referenceFingerprint: '498671332b0b8364cdb7936af43646e348d089749c01b6b1478bdf7734e4c3f4'
      },
      {
        path: 'mcp_server.py',
        starterSha256: '1b27364b15ad71778a2af97aceb8e089935470e9fbe90a7bbb377ad7ef5609bf',
        referenceSha256: '5ac59374a0f0eefafb1787cd81f0d797efbe6f062851efc387d31202e5edf209',
        starterFingerprint: '9e73203a22648544772c02c38c423027ef6c3fe43b0023538c7b96d919815a36',
        referenceFingerprint: 'a981213053bd701f1527f304eef5ebce395a2d25eb0abbc434f54346fbd59822'
      },
      {
        path: 'triad.py',
        starterSha256: '7f470e609392e4e7cc86029c6a96f89730f377b4e377cf05c79c5e25befbd9bf',
        referenceSha256: '0ae2c4e981ca2c0d022ee6bb6ccabddba5edefea7b772d55abe3eea68e649e77',
        starterFingerprint: 'a0dd05463a3ea8d731c1279ee927491c70dc16038374f8ee85cb3230e49359c4',
        referenceFingerprint: '149845a0f735648d4d9d604b2624934b6d2ecf9879be51554981a2c7d63eaf16'
      },
      {
        path: 'tracing.py',
        starterSha256: 'e20bf407a3e609d5f449660f8f4332331e5ac962e5bb65843100735de9868d7b',
        referenceSha256: 'b78b5fff64e921041121e4b5c85c420aaa9cbdfdc25a7da79d17b38e888b7789',
        starterFingerprint: '2500e94232b4e22fabfe1d1564c875d0a759bfb62963e9925b8afd35babcbdfc',
        referenceFingerprint: '54185bec50a86f5b88c2f0c024798c9865321ec2b65b54425bc70e27e6b717d1'
      },
      {
        path: 'server.py',
        starterSha256: 'adf212d43be7387b977606e3abc3ba035a3a363fbf7886438f258ea044748e42',
        referenceSha256: '377883689da5de6c63fde823d00ccda63632887179ad7458128cd8e80c1fc8fa',
        starterFingerprint: 'b03330cf674e2d026df170a57460b66be30fdc865cbec40ae76261dc8c7b20e2',
        referenceFingerprint: 'c1372bf2d3f7d98f71d2ebd983507f8398848025089eaeb44463308ffdb4edce'
      }
    ],
    pinnedFiles: [
      { path: 'tests/test_capstone.py', templatePath: 'templates/capstone/tests/test_capstone.py', sha256: 'b11fbf000e209490f693c44df8e00fb041fa979858f30aac75e055e67b962c2c' },
      { path: 'required_tests.json', templatePath: 'templates/capstone/required_tests.json', sha256: '7581b8f30349be5bdb25559489d0630bc7d5963facb54dfec4d60eb99c6aee79' },
      { path: 'scripts/check_required_tests.py', templatePath: 'templates/capstone/scripts/check_required_tests.py', sha256: '695873964871279d88bab08893506eb76072ed0ba5d3c2ed08e85fd20441a725' }
    ],
    layoutFiles: ['Dockerfile'],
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

async function implementationPathsAtHead(gate, parsed, headSha, env, fetchImpl) {
  const treeRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/trees/${headSha}?recursive=1`,
    env,
    fetchImpl,
    gate.code
  );
  if (!treeRes.ok) return fail(422, TREE_UNREADABLE);
  const treeJson = await readJson(treeRes.response);
  if (!treeJson.ok) return fail(422, TREE_UNREADABLE);
  if (treeJson.body && treeJson.body.truncated === true) return fail(422, TREE_UNREADABLE);
  const entries = Array.isArray(treeJson.body && treeJson.body.tree) ? treeJson.body.tree : null;
  if (!entries) return fail(422, TREE_UNREADABLE);
  const present = new Set();
  for (const entry of entries) {
    const path = String(entry && entry.path || '');
    const type = String(entry && entry.type || '');
    const mode = String(entry && entry.mode || '');
    if (!path) continue;
    if (type === 'blob' || mode === '100644' || mode === '100755') present.add(path);
  }
  return { ok: true, present };
}

async function rejectUnchangedImplementation(gate, parsed, headSha, env, fetchImpl) {
  const files = Array.isArray(gate.implementationFiles) ? gate.implementationFiles : [];
  if (!files.length) {
    return fail(422, `The ${gate.code} verifier is missing the implementation file list.`);
  }
  const tree = await implementationPathsAtHead(gate, parsed, headSha, env, fetchImpl);
  if (!tree.ok) {
    return {
      ok: false,
      status: tree.status,
      error: tree.error,
      changedFilesRecorded: false,
      changedFiles: []
    };
  }
  const changedFiles = [];
  for (const file of files) {
    if (!tree.present.has(file.path)) {
      return fail(422, `The learner implementation file ${file.path} was not found at the run head SHA.`);
    }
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
    let digest = '';
    try {
      digest = await sha256Hex(text);
    } catch {
      return fail(422, `The learner implementation file ${file.path} at the run head SHA could not be read.`);
    }
    let fingerprint = '';
    try {
      fingerprint = await fingerprintImplementation(file.path, text);
    } catch {
      return fail(422, `The learner implementation file ${file.path} at the run head SHA could not be read.`);
    }
    if (!digest || !fingerprint) {
      return fail(422, `The learner implementation file ${file.path} at the run head SHA could not be read.`);
    }
    if (digest === file.starterSha256 || fingerprint === file.starterFingerprint) {
      return fail(422, `The ${gate.code} implementation file ${file.path} is still the shipped starter. Completion requires your own passing implementation.`);
    }
    if (digest === file.referenceSha256 || fingerprint === file.referenceFingerprint) {
      return fail(422, `The ${gate.code} implementation file ${file.path} matches a known reference implementation. Completion requires your own passing implementation.`);
    }
    if (digest !== file.starterSha256 && fingerprint !== file.starterFingerprint) {
      changedFiles.push(file.path);
    }
  }
  if (changedFiles.length !== files.length) {
    return {
      ok: false,
      status: 422,
      error: `The ${gate.code} changed-file comparison could not be recorded.`,
      changedFilesRecorded: false,
      changedFiles: []
    };
  }
  return { ok: true, changedFilesRecorded: true, changedFiles };
}

function gateDetailJson({ changedFilesRecorded, changedFiles, prerequisite }) {
  const detail = {
    changedFilesRecorded: changedFilesRecorded === true,
    changedFiles: changedFilesRecorded === true && Array.isArray(changedFiles) ? changedFiles : []
  };
  if (prerequisite) {
    if (prerequisite.check === 'checked') {
      detail.prerequisiteCheck = 'checked';
      detail.recommendedIncomplete = Array.isArray(prerequisite.incomplete) ? prerequisite.incomplete : [];
    } else if (prerequisite.check === 'unchecked') {
      detail.prerequisiteCheck = 'unchecked';
    }
  }
  return JSON.stringify(detail);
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

async function recordSolve(env, request, questionId, detail = null) {
  if (!env.DB) return;
  const user = await getUserFromRequest(env.DB, request);
  if (!user) return;
  const now = new Date().toISOString();
  if (await gateResultsHaveDetailColumn(env.DB)) {
    await env.DB.prepare(
      `INSERT INTO gate_results (user_id, question_id, solved_at, detail)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, question_id) DO UPDATE SET
         solved_at = excluded.solved_at,
         detail = excluded.detail`
    )
      .bind(user.id, questionId, now, detail)
      .run();
    return;
  }
  await env.DB.prepare(
    `INSERT INTO gate_results (user_id, question_id, solved_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET solved_at = excluded.solved_at`
  )
    .bind(user.id, questionId, now)
    .run();
}

async function capstonePrerequisiteSnapshot(env, request) {
  if (!env.DB) {
    return {
      signedIn: false,
      checked: false,
      incomplete: [],
      note: capstonePrerequisiteNote({ signedIn: false }),
      detailJson: null,
      check: 'signed-out'
    };
  }
  let user = null;
  try {
    user = await getUserFromRequest(env.DB, request);
  } catch {
    return {
      signedIn: true,
      checked: false,
      incomplete: [],
      note: UNCHECKED_PREREQUISITE_NOTE,
      detailJson: JSON.stringify({ prerequisiteCheck: 'unchecked' }),
      check: 'unchecked'
    };
  }
  if (!user) {
    return {
      signedIn: false,
      checked: false,
      incomplete: [],
      note: capstonePrerequisiteNote({ signedIn: false }),
      detailJson: null,
      check: 'signed-out'
    };
  }
  try {
    const solved = await loadVerifiedSolves(env.DB, user.id);
    const incomplete = recommendedRoomsIncomplete(solved);
    const detail = {
      prerequisiteCheck: 'checked',
      recommendedIncomplete: incomplete
    };
    return {
      signedIn: true,
      checked: true,
      incomplete,
      note: capstonePrerequisiteNote({ signedIn: true, incomplete }),
      detailJson: JSON.stringify(detail),
      check: 'checked'
    };
  } catch {
    return {
      signedIn: true,
      checked: false,
      incomplete: [],
      note: UNCHECKED_PREREQUISITE_NOTE,
      detailJson: JSON.stringify({ prerequisiteCheck: 'unchecked' }),
      check: 'unchecked'
    };
  }
}

function templateAllowedPaths(gate) {
  const allowed = new Set([gate.workflow, ...INERT_ROOT_FILES]);
  for (const file of gate.pinnedFiles || []) allowed.add(file.path);
  for (const file of gate.implementationFiles || []) allowed.add(file.path);
  for (const path of gate.layoutFiles || []) allowed.add(path);
  return allowed;
}

function allowedDirectory(path, allowed) {
  if (path === 'docs' || path.startsWith('docs/')) return true;
  for (const allowedPath of allowed) {
    if (allowedPath === path || allowedPath.startsWith(`${path}/`)) return true;
  }
  return false;
}

function explicitlyRejectedPath(path, allowed) {
  const parts = String(path || '').split('/');
  const base = parts[parts.length - 1] || '';
  if (parts.includes('conftest.py') || parts.includes('.pytest_cache') || parts.includes('node_modules')) return true;
  if (FORBIDDEN_BASENAMES.has(base)) return true;
  if (base.endsWith('.pth')) return true;
  if (base === 'package.json' && !allowed.has(path)) return true;
  return false;
}

function layoutViolationMessage(paths) {
  const shown = paths.slice(0, 5).join(', ');
  return `Repository contains files outside the template layout: ${shown}. Remove them or move notes into docs/.`;
}

async function rejectUnexpectedRepositoryFiles(gate, parsed, headSha, env, fetchImpl) {
  const treeRes = await githubFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/trees/${headSha}?recursive=1`,
    env,
    fetchImpl,
    gate.code
  );
  if (!treeRes.ok) return fail(422, TREE_UNREADABLE);
  const treeJson = await readJson(treeRes.response);
  if (!treeJson.ok) return fail(422, TREE_UNREADABLE);
  if (treeJson.body && treeJson.body.truncated === true) return fail(422, TREE_UNREADABLE);
  const entries = Array.isArray(treeJson.body && treeJson.body.tree) ? treeJson.body.tree : null;
  if (!entries) return fail(422, TREE_UNREADABLE);

  const allowed = templateAllowedPaths(gate);
  const unexpected = [];
  for (const entry of entries) {
    const path = String(entry && entry.path || '');
    if (!path) continue;
    const mode = String(entry.mode || '');
    const type = String(entry.type || '');
    if (mode === '120000' || mode === '160000' || type === 'commit') {
      unexpected.push(path);
      continue;
    }
    if (explicitlyRejectedPath(path, allowed)) {
      unexpected.push(path);
      continue;
    }
    if (type === 'tree' || mode === '040000') {
      if (!allowedDirectory(path, allowed)) unexpected.push(path);
      continue;
    }
    if (allowed.has(path) || DOC_FILE_RE.test(path)) continue;
    unexpected.push(path);
  }
  if (unexpected.length) return fail(422, layoutViolationMessage(unexpected));
  return { ok: true };
}

async function rejectModifiedTemplateTests(gate, parsed, headSha, env, fetchImpl) {
  const files = Array.isArray(gate.pinnedFiles) ? gate.pinnedFiles : [];
  if (!files.length) return fail(422, TEMPLATE_TEST_FILES_MODIFIED);
  for (const file of files) {
    const fileRes = await githubFetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${file.path}?ref=${headSha}`,
      env,
      fetchImpl,
      gate.code
    );
    if (!fileRes.ok) return fail(422, TEMPLATE_TEST_FILES_MODIFIED);
    const fileJson = await readJson(fileRes.response);
    if (!fileJson.ok) return fail(422, TEMPLATE_TEST_FILES_MODIFIED);
    const text = decodeGithubFile(fileJson.body);
    if (!text) return fail(422, TEMPLATE_TEST_FILES_MODIFIED);
    const digest = await sha256Hex(text);
    if (digest !== file.sha256) return fail(422, TEMPLATE_TEST_FILES_MODIFIED);
  }
  return { ok: true };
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

  const layoutCheck = await rejectUnexpectedRepositoryFiles(gate, parsed, headSha, env, fetchImpl);
  if (!layoutCheck.ok) return layoutCheck;

  const pinnedTests = await rejectModifiedTemplateTests(gate, parsed, headSha, env, fetchImpl);
  if (!pinnedTests.ok) return pinnedTests;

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

  if (gate.evidenceArtifact) {
    const evidence = artifacts.find((item) => item && item.name === gate.evidenceArtifact && item.expired !== true);
    if (!evidence || !evidence.id) {
      return fail(422, 'The model-evidence artifact is missing.');
    }
    const evidenceZipRes = await githubFetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/actions/artifacts/${evidence.id}/zip`,
      env,
      fetchImpl,
      gate.code
    );
    if (!evidenceZipRes.ok) return evidenceZipRes;
    const evidenceDeclared = Number(evidenceZipRes.response.headers.get('content-length') || evidence.size_in_bytes || 0);
    if (Number.isFinite(evidenceDeclared) && evidenceDeclared > MAX_ARTIFACT_BYTES) {
      return fail(422, 'The model-evidence artifact is oversized.');
    }
    const evidenceZip = new Uint8Array(await evidenceZipRes.response.arrayBuffer());
    if (!evidenceZip.length || evidenceZip.length > MAX_ARTIFACT_BYTES) {
      return fail(422, evidenceZip.length ? 'The model-evidence artifact is oversized.' : 'The model-evidence artifact is empty.');
    }
    const extractedEvidence = await extractNamedFileFromZip(evidenceZip, ['model-evidence.json'], { parseJson: true });
    if (!extractedEvidence.ok) {
      return fail(422, extractedEvidence.error || 'The model-evidence artifact is missing or unparseable.');
    }
    const evidenceJson = extractedEvidence.json;
    if (!evidenceJson || typeof evidenceJson !== 'object' || Array.isArray(evidenceJson)) {
      return fail(422, 'The model-evidence artifact is missing or unparseable.');
    }
    if (String(evidenceJson.modelTag || '') !== String(gate.modelTag || '')) {
      return fail(422, 'The model-evidence artifact does not name the pinned model tag.');
    }
    if (String(evidenceJson.modelDigest || '') !== String(gate.modelDigest || '')) {
      return fail(422, 'The model-evidence artifact digest does not match the pinned model digest.');
    }
    if (String(evidenceJson.runtimeVersion || '') !== String(gate.runtimeVersion || '')) {
      return fail(422, 'The model-evidence artifact runtime version does not match the pinned runtime.');
    }
    const callCount = Number(evidenceJson.callCount);
    if (!Number.isInteger(callCount) || callCount < Number(gate.minimumModelCalls || 1)) {
      return fail(422, 'The model-evidence artifact does not record enough model calls.');
    }
  }

  const prerequisite = gate.lessonId === 'capstone'
    ? await capstonePrerequisiteSnapshot(env, request)
    : null;
  const changedFilesRecorded = implementationCheck.changedFilesRecorded === true
    && Array.isArray(implementationCheck.changedFiles);
  const changedFiles = changedFilesRecorded ? implementationCheck.changedFiles : [];
  await recordSolve(
    env,
    request,
    gate.questionId,
    gateDetailJson({ changedFilesRecorded, changedFiles, prerequisite })
  );
  const receipt = await mintReceipt(env, gate.questionId);
  const payload = {
    ok: true,
    verified: true,
    tests,
    workflow: gate.workflow,
    lessonId: gate.lessonId,
    receipt: receipt || null,
    changedFilesRecorded,
    changedFiles,
    changedFilesNote: changedFilesRecorded && changedFiles.length
      ? `Files changed from the starter: ${changedFiles.join(', ')}`
      : 'Changed files not recorded'
  };
  if (prerequisite) {
    payload.prerequisiteCheck = prerequisite.check;
    payload.recommendedIncomplete = prerequisite.incomplete;
    payload.prerequisiteNote = prerequisite.note;
  }
  return payload;
}
