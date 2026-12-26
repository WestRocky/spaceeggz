/* ==========================================================================
   SpaceEggz // Single shared reference telemetry source
   Imported by both #/command-hq and #/operator/reference so metrics stay in sync.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.REFERENCE_TELEMETRY = Object.freeze({
  commitSha: '01a0f3c4c353b1052e535ab9426ba8a86e9aaabd',
  workflowRunId: '52021324455',
  workflowRunUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455',
  evalGateJobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135752',
  cosignProvenanceJobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846290139',
  roomJobs: Object.freeze({
    'ROOM-01': Object.freeze({
      jobId: '160846135697',
      jobName: 'Room Evidence (room-01)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135697',
      artifactName: 'room-01-evidence',
      testGroup: 'tests/test_eval_harness.py + test_verifier_attack_classes.py + test_verifier_hardening.py'
    }),
    'ROOM-03': Object.freeze({
      jobId: '160846135690',
      jobName: 'Room Evidence (room-03)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135690',
      artifactName: 'room-03-evidence',
      testGroup: 'tests/test_fail_closed_approval.py + test_fail_closed_gaps.py + test_retrieval_eval.py'
    }),
    'ROOM-05': Object.freeze({
      jobId: '160846135753',
      jobName: 'Room Evidence (room-05)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135753',
      artifactName: 'room-05-evidence',
      testGroup: 'tests/test_room05_otel_eval.py'
    }),
    'ROOM-09': Object.freeze({
      jobId: '160846135397',
      jobName: 'Room Evidence (room-09)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135397',
      artifactName: 'room-09-evidence',
      testGroup: 'tests/test_reliability.py + test_swarm_caps.py'
    }),
    CAPSTONE: Object.freeze({
      jobId: '160846135626',
      jobName: 'Room Evidence (capstone)',
      jobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135626',
      artifactName: 'capstone-evidence',
      testGroup: 'tests/ (full 500-test deterministic suite)'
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
    pytest: '500/500'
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
    avgCompletionTokens: 2,
    suites: Object.freeze([
      Object.freeze({
        suiteId: 'structured_agentic_payload',
        label: 'Structured Agentic Payload (avg 150–350 tok)',
        role: 'primary',
        modelId: '@cf/meta/llama-3.1-8b-instruct-fast',
        provider: 'Cloudflare Workers AI',
        measuredAtUtc: '2026-12-26T22:59:39.822Z',
        sampleSize: 100,
        p50LatencyMs: 1015.5,
        p95LatencyMs: 1236,
        p99LatencyMs: 1353,
        avgPromptTokens: 251.85,
        avgCompletionTokens: 186.85,
        schemaPassRatePct: 97,
        injectionBlockRatePct: 94,
        injectionRefusalCount: 3,
        rateLimitRetries: 0,
        successRatePct: 100,
        costPer1kSuccessUsd: 0.0831
      }),
      Object.freeze({
        suiteId: 'ingress_binary_gate_probe',
        label: 'Ingress Binary Gate Probe (avg 2 tok)',
        role: 'ingress_probe',
        modelId: '@cf/meta/llama-3.1-8b-instruct-fast',
        provider: 'Cloudflare Workers AI',
        measuredAtUtc: '2026-12-26T21:22:04.664Z',
        sampleSize: 100,
        p50LatencyMs: 242,
        p95LatencyMs: 500,
        p99LatencyMs: 1020,
        avgPromptTokens: 107.9,
        avgCompletionTokens: 2,
        rateLimitRetries: 0,
        successRatePct: 100,
        costPer1kSuccessUsd: 0.0056
      })
    ])
  })
});
