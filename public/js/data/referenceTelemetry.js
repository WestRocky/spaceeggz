/* ==========================================================================
   AGENTBOX // Single shared reference telemetry source
   Imported by both #/command-hq and #/operator/reference so metrics stay in sync.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.REFERENCE_TELEMETRY = Object.freeze({
  workflowRunId: '51904074759',
  workflowRunUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/51904074759',
  harnessWallClockP95Ms: 0.141,
  verifierOverheadP95Ms: 0.06,
  liveBenchmark: Object.freeze({
    recorded: true,
    modelId: '@cf/meta/llama-3.1-8b-instruct-fast',
    provider: 'Cloudflare Workers AI',
    runTimestampUtc: '2026-12-26T18:19:06.044Z',
    sampleSize: 25,
    p50LatencyMs: 382.0,
    p95LatencyMs: 518.0,
    rateLimitRetries: 0,
    successRatePct: 100.0,
    costPer1kSuccessUsd: 0.0133
  })
});
