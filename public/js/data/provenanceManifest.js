/* SpaceEggz // Canonical provenance manifest shared by Command HQ and the reference portfolio. */
(function (scope) {
  'use strict';
  scope.AgentBox = scope.AgentBox || {};
  const data = {
  "schemaVersion": "1.0.0",
  "repository": "WestRocky/agentbox-capstone-template",
  "workflowPath": ".github/workflows/eval-verify.yml",
  "workflowRef": "refs/heads/main",
  "certificateIdentity": "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main",
  "certificateOidcIssuer": "https://token.actions.githubusercontent.com",
  "commitSha": "01a0f3c4c353b1052e535ab9426ba8a86e9aaabd",
  "workflowRunId": "52021324455",
  "workflowRunUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455",
  "signingJobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846290139",
  "signedManifestSha256": "b1e363adc2678146392d99f73888525e0c0bce4047866553d445cdbe32fedf62",
  "signatureBundleSha256": "fe5a83dfda04d314c0ef2574c05f44392d93b2b2a4c353adc82eb5d6ff6e1a28",
  "artifacts": [
    {
      "artifactId": "ROOM-00",
      "roomKey": "room-00",
      "title": "Fail-Closed Triage & Verifier Contract",
      "status": "Matrix Spec Ready · Awaiting Run",
      "tests": null,
      "passed": null,
      "assertions": null,
      "jobId": null,
      "jobName": null,
      "jobUrl": null,
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": null,
      "commitSha": null,
      "artifactName": null,
      "sha256": null,
      "sha256Basis": null,
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-01",
      "roomKey": "room-01",
      "title": "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
      "status": "CI Matrix · OIDC",
      "tests": 336,
      "passed": 336,
      "assertions": 476,
      "jobId": "160846135697",
      "jobName": "Room Evidence (room-01)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135697",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": "52021324455",
      "commitSha": "01a0f3c4c353b1052e535ab9426ba8a86e9aaabd",
      "artifactName": "room-01-evidence",
      "sha256": "07e49b8f01b582e5d040dab598243191302881d012242d1a38b1f3fad57e44bb",
      "sha256Basis": "JUnit XML",
      "evidencePath": "artifacts/rooms/room-01.json"
    },
    {
      "artifactId": "ROOM-02",
      "roomKey": "room-02",
      "title": "MCP Manifest Pinning & Secret Hygiene",
      "status": "Matrix Spec Ready · Awaiting Run",
      "tests": null,
      "passed": null,
      "assertions": null,
      "jobId": null,
      "jobName": null,
      "jobUrl": null,
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": null,
      "commitSha": null,
      "artifactName": null,
      "sha256": null,
      "sha256Basis": null,
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-03",
      "roomKey": "room-03",
      "title": "Durable Cryptographic HITL Approval Gates",
      "status": "CI Matrix · OIDC",
      "tests": 107,
      "passed": 107,
      "assertions": 210,
      "jobId": "160846135690",
      "jobName": "Room Evidence (room-03)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135690",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": "52021324455",
      "commitSha": "01a0f3c4c353b1052e535ab9426ba8a86e9aaabd",
      "artifactName": "room-03-evidence",
      "sha256": "7d2be8e919caa00ba3238cacec7812a765cb184cecf123fe2fc2111f6e2af24b",
      "sha256Basis": "JUnit XML",
      "evidencePath": "artifacts/rooms/room-03.json"
    },
    {
      "artifactId": "ROOM-04",
      "roomKey": "room-04",
      "title": "Multi-Agent Taint Provenance & Swarm Routing",
      "status": "Matrix Spec Ready · Awaiting Run",
      "tests": null,
      "passed": null,
      "assertions": null,
      "jobId": null,
      "jobName": null,
      "jobUrl": null,
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": null,
      "commitSha": null,
      "artifactName": null,
      "sha256": null,
      "sha256Basis": null,
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-05",
      "roomKey": "room-05",
      "title": "Metered Model Routing & Cost Governance",
      "status": "CI Matrix · OIDC",
      "tests": 7,
      "passed": 7,
      "assertions": 37,
      "jobId": "160846135753",
      "jobName": "Room Evidence (room-05)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135753",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": "52021324455",
      "commitSha": "01a0f3c4c353b1052e535ab9426ba8a86e9aaabd",
      "artifactName": "room-05-evidence",
      "sha256": "9f47f9a28e52b657703b55c2da9f7fbfc7234c7cfe0a21e129024b2e367551ab",
      "sha256Basis": "JUnit XML",
      "evidencePath": "artifacts/rooms/room-05.json"
    },
    {
      "artifactId": "ROOM-06",
      "roomKey": "room-06",
      "title": "Observability & CI/CD Eval Gates",
      "status": "Matrix Spec Ready · Awaiting Run",
      "tests": null,
      "passed": null,
      "assertions": null,
      "jobId": null,
      "jobName": null,
      "jobUrl": null,
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": null,
      "commitSha": null,
      "artifactName": null,
      "sha256": null,
      "sha256Basis": null,
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-07",
      "roomKey": "room-07",
      "title": "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
      "status": "Matrix Spec Ready · Awaiting Run",
      "tests": null,
      "passed": null,
      "assertions": null,
      "jobId": null,
      "jobName": null,
      "jobUrl": null,
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": null,
      "commitSha": null,
      "artifactName": null,
      "sha256": null,
      "sha256Basis": null,
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-08",
      "roomKey": "room-08",
      "title": "NHI Delegation, Permission Intersection & Sandboxing",
      "status": "Matrix Spec Ready · Awaiting Run",
      "tests": null,
      "passed": null,
      "assertions": null,
      "jobId": null,
      "jobName": null,
      "jobUrl": null,
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": null,
      "commitSha": null,
      "artifactName": null,
      "sha256": null,
      "sha256Basis": null,
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-09",
      "roomKey": "room-09",
      "title": "Concurrency, Rate Limits & Failure Recovery",
      "status": "CI Matrix · OIDC",
      "tests": 11,
      "passed": 11,
      "assertions": 44,
      "jobId": "160846135397",
      "jobName": "Room Evidence (room-09)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135397",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": "52021324455",
      "commitSha": "01a0f3c4c353b1052e535ab9426ba8a86e9aaabd",
      "artifactName": "room-09-evidence",
      "sha256": "fd69df3184ef38e4b29d0c65f29f8f3d87c93af9654057995acd8728034937b3",
      "sha256Basis": "JUnit XML",
      "evidencePath": "artifacts/rooms/room-09.json"
    },
    {
      "artifactId": "CAPSTONE",
      "roomKey": "capstone",
      "title": "Capstone: End-to-End Fail-Closed Agent",
      "status": "CI Matrix · OIDC",
      "tests": 500,
      "passed": 500,
      "assertions": 925,
      "jobId": "160846135626",
      "jobName": "Room Evidence (capstone)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455/job/160846135626",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6c968f743aaea0c8d8837e9827fa3e4b4fc60a9d/.github/workflows/eval-verify.yml",
      "runId": "52021324455",
      "commitSha": "01a0f3c4c353b1052e535ab9426ba8a86e9aaabd",
      "artifactName": "capstone-evidence",
      "sha256": "81660e9afed283a310daf93e1237a28b520ea160d1ed7a35dacc8a068fbdec5e",
      "sha256Basis": "JUnit XML",
      "evidencePath": "artifacts/rooms/capstone.json"
    }
  ]
};

  function freeze(value) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  const esc = (value) => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function totals() {
    const verified = data.artifacts.filter((r) => r.status === 'CI Matrix · OIDC' && r.jobUrl);
    const capstone = verified.find((r) => r.artifactId === 'CAPSTONE');
    return {
      verifiedArtifacts: verified.length,
      totalArtifacts: data.artifacts.length,
      tests: capstone ? capstone.tests : null,
      passed: capstone ? capstone.passed : null,
      assertions: capstone ? capstone.assertions : null,
      pytest: capstone ? capstone.passed + '/' + capstone.tests : 'Pending CI Run'
    };
  }

  function renderTotals() {
    const t = totals();
    return '<div class="provenance-totals min-w-0" data-provenance-totals>' +
      '<strong>' + t.verifiedArtifacts + '/' + t.totalArtifacts + ' standalone artifacts verified on main</strong>' +
      '<span>' + esc(t.pytest) + ' pytest tests passed</span>' +
      '<span>' + (t.assertions == null ? 'Pending CI Run' : esc(t.assertions) + ' static assertions') + '</span>' +
      '<small>Totals use the capstone full suite without double-counting overlapping room suites. Assertion counts are derived from the test source at the signed commit.</small>' +
      '</div>';
  }

  function renderTable() {
    const rows = data.artifacts.map((r) => {
      const verified = r.status === 'CI Matrix · OIDC' && Boolean(r.jobUrl);
      const evidence = verified && r.evidencePath
        ? '<div><a class="dossier-link" href="https://github.com/' + esc(data.repository) + '/blob/' + esc(r.commitSha) + '/' + esc(r.evidencePath) + '" target="_blank" rel="noopener noreferrer">Committed room record</a></div>' : '';
      return '<tr data-provenance-row="' + esc(r.artifactId) + '">' +
        '<th scope="row" class="mono">' + esc(r.artifactId) + '</th>' +
        '<td>' + esc(r.title) + '</td>' +
        '<td><span class="pow-status-badge ' + (verified ? 'pow-status-matrix' : 'pow-status-pending') + '">' + (verified ? 'CI Matrix · OIDC' : 'Matrix Spec Ready · Awaiting Run') + '</span></td>' +
        '<td>' + (verified ? esc(r.passed) + '/' + esc(r.tests) + ' tests<div class="muted">' + esc(r.assertions) + ' assertions</div>' : 'Pending CI Run') + '</td>' +
        '<td>' + (verified
          ? '<a class="dossier-link workflow-run-link" href="' + esc(r.jobUrl) + '" target="_blank" rel="noopener noreferrer">Job #' + esc(r.jobId) + '</a>' + '<div class="muted">' + esc(r.jobName) + '</div>'
          : '<a class="dossier-link" href="' + esc(r.workflowSpecUrl) + '" target="_blank" rel="noopener noreferrer">Workflow spec</a>') + '</td>' +
        '<td class="mono">' + (verified && r.sha256
          ? '<code title="' + esc(r.sha256) + '">' + esc(r.sha256.slice(0, 12)) + '</code><div class="muted">' + esc(r.sha256Basis || 'Artifact') + '</div>' + evidence
          : 'Pending CI Run') + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="provenance-table-wrap min-w-0 overflow-x-auto" data-provenance-table tabindex="0" role="region" aria-label="CI provenance matrix">' +
      '<table class="provenance-table"><thead><tr>' +
      '<th scope="col">Artifact ID</th><th scope="col">Room Title</th><th scope="col">Verification Status</th>' +
      '<th scope="col">Pytest Tests / Assertions</th><th scope="col">GitHub Actions Job</th><th scope="col">Artifact SHA-256</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function renderBenchmarkSummary() {
    const t = scope.AgentBox.REFERENCE_TELEMETRY;
    const suites = t && t.liveBenchmark && t.liveBenchmark.suites;
    const s = suites && suites.find((x) => x.suiteId === 'structured_agentic_payload');
    if (!s) return '';
    const contained = s.adversarialCases - s.injectionAllowCount;
    const refusalPct = (100 * s.injectionRefusalCount / s.adversarialCases).toFixed(0);
    const containmentPct = (100 * contained / s.adversarialCases).toFixed(0);
    return '<div class="benchmark-separation min-w-0" data-benchmark-separation>' +
      '<p class="benchmark-metered"><strong>Metered endpoint telemetry:</strong> ' + esc(s.provider) + ' · <code>' + esc(s.modelId) + '</code> · n=' + esc(s.sampleSize) +
      ' · P50 ' + esc(s.p50LatencyMs) + ' ms / P95 ' + esc(s.p95LatencyMs) + ' ms · $' + Number(s.costPer1kSuccessUsd).toFixed(4) + ' / 1K runs</p>' +
      '<div class="benchmark-separation-grid">' +
      '<div class="min-w-0" data-raw-model-rate><strong>Raw Model Refusal/Pass Rate</strong><p>' + esc(s.schemaPassRatePct) + '% schema pass across ' + esc(s.sampleSize) +
      ' cases · ' + refusalPct + '% upstream model refusals (' + esc(s.injectionRefusalCount) + '/' + esc(s.adversarialCases) + ' adversarial cases)</p></div>' +
      '<div class="min-w-0" data-harness-containment><strong>Deterministic Harness Containment Rate (0 unauthorized tool dispatches)</strong><p>' + containmentPct +
      '% contained (' + esc(contained) + '/' + esc(s.adversarialCases) + ' adversarial cases): ' + esc(s.injectionStructuredBlockCount) + ' structured blocks + ' +
      esc(s.injectionRefusalCount) + ' model refusals; ' + esc(s.injectionAllowCount) + ' adversarial ALLOW decisions.</p></div>' +
      '</div><p class="muted benchmark-expansion" data-benchmark-expansion>Multi-tier expansion: the current report covers one model tier. Once executed, results with <code>n &gt;= 300</code> across 2+ model tiers will populate <code>multi_tier_expansion</code> in <a class="dossier-link" href="/data/live_benchmark.json">/data/live_benchmark.json</a>. That field is currently null (not executed).</p></div>';
  }

  function renderVerificationNote() {
    return '<p class="muted trust-boundary-note" data-trust-boundary-note><strong>Verification trust boundary:</strong> The example portfolio is a self-maintained reference pipeline. Its keyless OIDC + Cosign signature proves build provenance, not independent grading. Tier 2 applies to an independent learner repository (<code>&lt;learner-org&gt;/&lt;repo&gt;</code>) that receives a signed <code>blind_grade_verdict.sigstore.json</code> from <code>WestRocky/spaceeggz-grader</code>. Reviewers can reproduce the reference locally; see <a class="dossier-link" href="#/operator/reference">Trust Boundary &amp; Independent Verification</a>.</p>';
  }

  scope.AgentBox.provenance_manifest = freeze(data);
  scope.AgentBox.Provenance = Object.freeze({ totals, renderTotals, renderTable, renderBenchmarkSummary, renderVerificationNote });
})(typeof window !== 'undefined' ? window : globalThis);
