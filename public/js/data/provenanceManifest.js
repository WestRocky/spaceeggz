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
  "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
  "workflowRunId": "52158138738",
  "workflowRunUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738",
  "signingJobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284890368",
  "signedManifestSha256": "63b3bf8e40ef85fa684b76d2e8b890a10980ce79463a0cdfb2844ca1e73a19b4",
  "signatureBundleSha256": "32ace3b9957517871a2388ada5a275e753abd1c5276683890c9e8bbc65731095",
  "artifacts": [
    {
      "artifactId": "ROOM-00",
      "roomKey": "room-00",
      "title": "Fail-Closed Triage & Verifier Contract",
      "status": "CI Matrix · OIDC",
      "tests": 15,
      "passed": 15,
      "assertions": 43,
      "jobId": "161284501811",
      "jobName": "Room Evidence (room-00)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501811",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-00-evidence",
      "sha256": "ba4717446be2eb586a6662f45bf48af01f5564eb6fed62f1b9450d255fa29dde",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-01",
      "roomKey": "room-01",
      "title": "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
      "status": "CI Matrix · OIDC",
      "tests": 338,
      "passed": 338,
      "assertions": 483,
      "jobId": "161284501775",
      "jobName": "Room Evidence (room-01)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501775",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-01-evidence",
      "sha256": "b7a1dc2dfdf304eb125b185901fbe53ae8873c21706e74248db8041767ae8474",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-02",
      "roomKey": "room-02",
      "title": "MCP Manifest Pinning & Secret Hygiene",
      "status": "CI Matrix · OIDC",
      "tests": 6,
      "passed": 6,
      "assertions": 26,
      "jobId": "161284501807",
      "jobName": "Room Evidence (room-02)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501807",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-02-evidence",
      "sha256": "a551f8069a72469ef2e7df43d399b80c96487c7f61b77e78fab485210e009450",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-03",
      "roomKey": "room-03",
      "title": "Durable Cryptographic HITL Approval Gates",
      "status": "CI Matrix · OIDC",
      "tests": 102,
      "passed": 102,
      "assertions": 189,
      "jobId": "161284501814",
      "jobName": "Room Evidence (room-03)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501814",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-03-evidence",
      "sha256": "f919331beaafa14e3489286d0431c121a5dbd4109ce0bf532a24e2786862a75c",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-04",
      "roomKey": "room-04",
      "title": "Multi-Agent Taint Provenance & Swarm Routing",
      "status": "CI Matrix · OIDC",
      "tests": 5,
      "passed": 5,
      "assertions": 30,
      "jobId": "161284501730",
      "jobName": "Room Evidence (room-04)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501730",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-04-evidence",
      "sha256": "768cab730f2ab8baf4e753029497a3718398a95273cfac085d52eb3b296410f6",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-05",
      "roomKey": "room-05",
      "title": "Metered Model Routing & Cost Governance",
      "status": "CI Matrix · OIDC",
      "tests": 8,
      "passed": 8,
      "assertions": 39,
      "jobId": "161284501822",
      "jobName": "Room Evidence (room-05)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501822",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-05-evidence",
      "sha256": "d10992fa8ecc0b2ad0aa6da661928d7dfb0d34aef9571a91c73f39775a18fca8",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-06",
      "roomKey": "room-06",
      "title": "Observability & CI/CD Eval Gates",
      "status": "CI Matrix · OIDC",
      "tests": 13,
      "passed": 13,
      "assertions": 26,
      "jobId": "161284501888",
      "jobName": "Room Evidence (room-06)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501888",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-06-evidence",
      "sha256": "432db3a4353157ab979f478f71bfc1ab23d32b8312d1ff2d2a16cd3d77c7ea54",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-07",
      "roomKey": "room-07",
      "title": "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
      "status": "CI Matrix · OIDC",
      "tests": 9,
      "passed": 9,
      "assertions": 34,
      "jobId": "161284501792",
      "jobName": "Room Evidence (room-07)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501792",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-07-evidence",
      "sha256": "b6242ce75623f6f3773f9dd89122007e68a91f0ef3c507307af44b9152e4ffeb",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-08",
      "roomKey": "room-08",
      "title": "NHI Delegation, Permission Intersection & Sandboxing",
      "status": "CI Matrix · OIDC",
      "tests": 10,
      "passed": 10,
      "assertions": 45,
      "jobId": "161284501823",
      "jobName": "Room Evidence (room-08)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501823",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-08-evidence",
      "sha256": "8fc87a150e1dead15bbe1833ef0253480b7d453084dd1e6ef3a4f6e822eed345",
      "sha256Basis": "JUnit XML + evaluation summary",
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
      "jobId": "161284501760",
      "jobName": "Room Evidence (room-09)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501760",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "room-09-evidence",
      "sha256": "51b2479c281dbc69b710f21fbfca3fe7cd3079289f8995c9ce6f85e4c6893bb4",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "CAPSTONE",
      "roomKey": "capstone",
      "title": "Capstone: End-to-End Fail-Closed Agent",
      "status": "CI Matrix · OIDC",
      "tests": 525,
      "passed": 525,
      "assertions": 986,
      "jobId": "161284501713",
      "jobName": "Room Evidence (capstone)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52158138738/job/161284501713",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/06e855e5383f556cdaf1ec5e9887f5c591d019d2/.github/workflows/eval-verify.yml",
      "runId": "52158138738",
      "commitSha": "06e855e5383f556cdaf1ec5e9887f5c591d019d2",
      "artifactName": "capstone-evidence",
      "sha256": "831e863d1ea730ef023f2ee1923ab2e6496dc5078731c04fce4dd2eac65676b1",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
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
        '<td><span class="pow-status-badge ' + (verified ? 'pow-status-matrix' : 'pow-status-pending') + '">' + (verified ? 'CI Matrix · OIDC' : 'Unverified') + '</span></td>' +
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

  function pytestSummary() {
    const t = totals();
    if (t.tests == null || t.assertions == null) return 'Pending CI Run';
    return t.pytest + ' pytest tests (' + t.assertions + ' static assertions)';
  }

  scope.AgentBox.provenance_manifest = freeze(data);
  scope.AgentBox.Provenance = Object.freeze({ totals, pytestSummary, renderTotals, renderTable, renderBenchmarkSummary, renderVerificationNote });
})(typeof window !== 'undefined' ? window : globalThis);
