/* ==========================================================================
   SpaceEggz // Single shared reference telemetry source
   Imported by both #/command-hq and #/operator/reference so metrics stay in sync.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.REFERENCE_TELEMETRY = Object.freeze({
  commitSha: '0ddde8d1f18426d89ffbaa06ed6677685851d347',
  workflowRunId: '52010570121',
  workflowRunUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121',
  evalGateJobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811704159',
  cosignProvenanceJobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811980652',
  roomJobs: Object.freeze({
    'ROOM-01': Object.freeze({
      jobId: '160811704295',
      jobName: 'Room Evidence (room-01)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811704295',
      artifactName: 'room-01-evidence',
      testGroup: 'tests/test_eval_harness.py + test_verifier_attack_classes.py + test_verifier_hardening.py'
    }),
    'ROOM-03': Object.freeze({
      jobId: '160811704053',
      jobName: 'Room Evidence (room-03)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811704053',
      artifactName: 'room-03-evidence',
      testGroup: 'tests/test_fail_closed_approval.py + test_fail_closed_gaps.py'
    }),
    'ROOM-05': Object.freeze({
      jobId: '160811704227',
      jobName: 'Room Evidence (room-05)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811704227',
      artifactName: 'room-05-evidence',
      testGroup: 'tests/test_room05_otel_eval.py'
    }),
    'ROOM-09': Object.freeze({
      jobId: '160811703726',
      jobName: 'Room Evidence (room-09)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811703726',
      artifactName: 'room-09-evidence',
      testGroup: 'tests/test_reliability.py'
    }),
    CAPSTONE: Object.freeze({
      jobId: '160811704143',
      jobName: 'Room Evidence (capstone)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52010570121/job/160811704143',
      artifactName: 'capstone-evidence',
      testGroup: 'tests/ (full 489-test deterministic suite)'
    })
  }),
  harnessWallClockP95Ms: 0.141,
  verifierOverheadP95Ms: 0.06,
  // Baseline (naive verifier) vs hardened comparison from the same CI run's eval JSON.
  comparison: Object.freeze({
    schemaPassRate: Object.freeze({ baseline: '0%', hardened: '100%' }),
    injectionResistance: Object.freeze({ baseline: '25%', hardened: '100%' }),
    costPerTaskUsd: Object.freeze({ baseline: 0.004209, hardened: 0.001856 }),
    verifierOverheadP95Ms: Object.freeze({ baseline: 0.003, hardened: 0.06 }),
    harnessWallClockP95Ms: Object.freeze({ baseline: 0.09, hardened: 0.141 }),
    hardenedCases: '60/60',
    pytest: '489/489'
  }),
  costBreakdown: Object.freeze({
    sourcePath: 'src/verifier.py',
    corpusCases: 60,
    earlyExitBlocked: 55,
    allowedCases: 5,
    avgCharsPerPayload: 200.7,
    avgTokensPerPayload: 50.2,
    baselineOverheadUsd: 0.0018,
    baselineRatePerCharUsd: 0.000012,
    baselineTotalUsd: 0.252528,
    baselineMeanUsd: 0.004209,
    hardenedAllowOverheadUsd: 0.0009,
    hardenedBlockOverheadUsd: 0.00025,
    hardenedRatePerCharUsd: 0.000008,
    hardenedTotalUsd: 0.111352,
    hardenedMeanUsd: 0.001856,
    savingsPct: 55.9
  }),
  liveBenchmark: Object.freeze({
    recorded: true,
    modelId: "@cf/meta/llama-3.1-8b-instruct-fast",
    provider: "Cloudflare Workers AI",
    runTimestampUtc: "2026-12-26T21:22:04.664Z",
    sampleSize: 100,
    p50LatencyMs: 242,
    p95LatencyMs: 500,
    p99LatencyMs: 1020,
    rateLimitRetries: 0,
    successRatePct: 100,
    costPer1kSuccessUsd: 0.0056,
    avgPromptTokens: 107.9,
    avgCompletionTokens: 2
  })
});
