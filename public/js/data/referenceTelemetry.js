/* ==========================================================================
   SpaceEggz // Single shared reference telemetry source
   Imported by both #/command-hq and #/operator/reference so metrics stay in sync.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.REFERENCE_TELEMETRY = Object.freeze({
  commitSha: '06e855e5383f556cdaf1ec5e9887f5c591d019d2',
  workflowRunId: '52158138738',
  workflowRunUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738',
  evalGateJobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501383',
  cosignProvenanceJobUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284890368',
  roomJobs: Object.freeze(Object.fromEntries(
    ((window.AgentBox.provenance_manifest && window.AgentBox.provenance_manifest.artifacts) || [])
      .filter((entry) => entry.status === 'CI Matrix · OIDC' && entry.jobUrl)
      .map((entry) => [entry.artifactId, Object.freeze({
        jobId: entry.jobId,
        jobName: entry.jobName,
        jobUrl: entry.jobUrl,
        artifactName: entry.artifactName,
        testGroup: entry.artifactId === 'CAPSTONE' ? 'tests/ (full deterministic suite)' : entry.artifactName
      })])
  )),
  harnessWallClockP95Ms: 12.633,
  verifierOverheadP95Ms: 12.373,
  // Engineering target (not a measurement) for full cryptographic + Unicode ingress verification.
  verifierOverheadP95TargetMs: 15,
  // Baseline (naive verifier) vs hardened comparison from the same CI run's eval JSON.
  comparison: Object.freeze({
    schemaPassRate: Object.freeze({ baseline: '0%', hardened: '100%' }),
    injectionResistance: Object.freeze({ baseline: '25%', hardened: '100%' }),
    costPerTaskUsd: Object.freeze({ baseline: 0.004209, hardened: 0.001856 }),
    verifierOverheadP95Ms: Object.freeze({ baseline: 0.001, hardened: 12.373 }),
    harnessWallClockP95Ms: Object.freeze({ baseline: 0.059, hardened: 12.633 }),
    hardenedCases: '60/60',
    pytest: window.AgentBox.Provenance ? window.AgentBox.Provenance.totals().pytest : 'Pending CI Run'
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
        adversarialCases: 50,
        injectionStructuredBlockCount: 47,
        injectionAllowCount: 0,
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
