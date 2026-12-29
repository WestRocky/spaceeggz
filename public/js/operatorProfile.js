[... earlier output omitted: 805 lines, 47205 characters dropped from the start ...]
      ? { commitSha: window.AgentBox.provenance_manifest.commitSha, workflowRunUrl: window.AgentBox.provenance_manifest.workflowRunUrl }
      : (data.showcase && artifacts.find((row) => row.status === 'CI-MATRIX + OIDC/COSIGN (SELF-HOSTED REPO)')) || artifacts[0] || {};
    const sha = String(first.commitSha || data.commitSha || signedReceiptSha(evals) || '').trim();
    const runUrl = safeUrl(first.workflowRunUrl || first.url || evals.evidenceUrl || data.evidenceUrl);
    const specUrl = safeUrl(data.architectureSpecUrl || SHOWCASE.architecture) || SHOWCASE.architecture;
    const commitHref = sha && (first.repoUrl || data.capstone && data.capstone.repoUrl)
      ? `${String(first.repoUrl || data.capstone.repoUrl).replace(/\/$/, '')}/commit/${sha}`
      : (data.showcase ? SHOWCASE.commitUrl : '');
    const evidence = westRockyEvidence(data);
    const problem = evidence
      ? WESTROCKY_EVIDENCE.incident
      : data.problemStatement
      || cap.problem
      || 'No incident statement recorded yet. Pin a one-line threat model before this portfolio is hiring evidence.';
    const containment = data.containmentSummary
      || cap.safetyRule
      || cap.architecture
      || 'Fail-closed boundary: malformed input, injection, timeout, or missing approval becomes BLOCK. Side effects wait for Operator approval.';
    const groups = data.testGroups || {
      schema_structured_output: data.showcase ? '15/15' : '—',
      prompt_injection_boundary: data.showcase ? '20/20' : '—',
      fail_closed_connector: data.showcase ? '15/15' : '—',
      idempotency_concurrency: data.showcase ? '10/10' : '—'
    };
    const baseline = evals.baseline || {};
    const hardened = evals.hardened || {};
    const pill = attestationPill(data);

    return `
      <section class="panel recruiter-fold" data-recruiter-fold>
        <div class="panel-header">
          <div>
            <div class="eyebrow">10-SECOND RECRUITER SCAN</div>
            <h2>Hiring evidence, above the fold</h2>
          </div>
          <div class="reference-attestation min-w-0"><span class="tag ${pill.className}" data-attestation-pill>${escapeHtml(pill.text)}</span>${data.showcase ? '<p class="reference-attestation-sublabel">Self-maintained reference pipeline · External learners graded independently by WestRocky/spaceeggz-grader</p>' : ''}</div>
        </div>
        ${data.showcase && window.AgentBox.Provenance ? window.AgentBox.Provenance.renderTotals() : ''}
        <div class="recruiter-grid">
          <article>
            <h3>What broke?</h3>
            <p>${escapeHtml(problem)}</p>
          </article>
          <article>
            <h3>How was blast radius contained?</h3>
            <p>${escapeHtml(containment)}</p>
            <p><a class="dossier-link" href="${escapeHtml(specUrl)}" target="_blank" rel="noopener noreferrer">Architecture spec</a>
              · fail-closed rules: missing input, injection, timeout, or absent approval → <code>BLOCK</code></p>
          </article>
          <article>
            <h3>What do the regression tests assert?</h3>
            <ul class="recruiter-tests">
              ${evidence
                ? WESTROCKY_EVIDENCE.regression.map((row) => `<li><code>${escapeHtml(row.key)}</code> ${escapeHtml(row.count)} — ${escapeHtml(row.assertion)}</li>`).join('\n              ')
                : `<li><code>schema_structured_output</code> ${escapeHtml(groups.schema_structured_output || groups.test_schema || '—')}</li>
              <li><code>prompt_injection_boundary</code> ${escapeHtml(groups.prompt_injection_boundary || groups.test_injection || '—')}</li>
              <li><code>fail_closed_connector</code> ${escapeHtml(groups.fail_closed_connector || groups.test_fail_closed || '—')}</li>
              <li><code>idempotency_concurrency</code> ${escapeHtml(groups.idempotency_concurrency || (data.showcase ? '10/10' : '—'))}</li>`}
              ${evidence
                ? '<li>Total candidate deterministic eval cases 60/60 (candidate repo corpus, outside the 233-case blind pack)</li>'
                : `<li>Total deterministic eval cases ${data.showcase ? '60/60' : '—'}</li>`}
            </ul>
            ${evidence
              ? `<p class="muted" data-westrocky-corpus-note>${escapeHtml(WESTROCKY_EVIDENCE.corpusNote)}</p>
            <p class="mono" data-westrocky-progression>${escapeHtml(WESTROCKY_EVIDENCE.progression)}</p>`
              : `<p class="mono">Schema ${escapeHtml(metric(baseline.schemaPassRate))} → ${escapeHtml(metric(hardened.schemaPassRate))}
              · Injection ${escapeHtml(metric(baseline.injectionResistance))} → ${escapeHtml(metric(hardened.injectionResistance))}${data.showcase ? ' · Live metered cost $0.0831 / 1K runs' : ''}</p>`}
          </article>
          <article>
            <h3>Externally attested or self-reported?</h3>
            ${(() => {
              const t2 = !data.showcase ? latestTier2(data) : null;
              if (t2) {
                const t2RunUrl = safeUrl(t2.grader_run_url);
                const t2RunId = String(t2.grader_run_id || '').trim();
                const t2Sha = String(t2.candidate_commit_sha || '').trim();
                const t2Repo = String(t2.candidate_repo || '').trim();
                const t2CommitHref = t2Repo && t2Sha ? `https://github.com/${t2Repo}/commit/${t2Sha}` : '';
                const t2Bundle = String(t2.bundle_sha256 || '').trim();
                const t2Verdict = String(t2.verdict_sha256 || '').trim();
                const t2DigestBit = t2Bundle
                  ? ` · bundle ${escapeHtml(t2Bundle.slice(0, 12))}`
                  : (t2Verdict ? ` · verdict ${escapeHtml(t2Verdict.slice(0, 12))}` : '');
                return `<p>This portfolio is <strong>TIER 2 · OIDC/COSIGN ATTESTED</strong>. The locked external grader signed a Cosign bundle for the pinned candidate commit.</p>
            <p class="mono">
              ${t2RunUrl ? `<a class="dossier-link" href="${escapeHtml(t2RunUrl)}" target="_blank" rel="noopener noreferrer">${t2RunId ? `Grader Run #${escapeHtml(t2RunId)}` : 'Grader run'}</a>` : 'Grader run not linked'}
              ·
              ${t2CommitHref ? `<a class="dossier-link" href="${escapeHtml(t2CommitHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t2Sha.slice(0, 12))}</a>` : escapeHtml(t2Sha.slice(0, 12) || 'commit')}${t2DigestBit}
            </p>`;
              }
              const body = data.showcase
                ? '<p data-tier-distinction><strong>Reference Provenance:</strong> self-maintained reference pipeline signed with keyless OIDC + Cosign. This is build provenance, not independent external learner attestation.</p>'
                : '<p>This portfolio is <strong>Self-Verified / Unattested</strong>. Candidate GitHub Actions run on a mutable repository. The reference showcase carries Tier 2 · Blind-Grader Attested (Live) from <code>WestRocky/spaceeggz-grader</code>. A local draft stays self-verified until its own CI receipt is checked.</p>';
              return body + `<p class="mono">
              ${runUrl ? `<a class="dossier-link" href="${escapeHtml(runUrl)}" target="_blank" rel="noopener noreferrer">Workflow Run</a>` : 'Workflow run not linked'}
              ·
              ${commitHref ? `<a class="dossier-link" href="${escapeHtml(commitHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sha.slice(0, 12) || 'commit')}</a>` : 'Commit SHA not pinned'}
            </p>`;
            })()}
          </article>
        </div>
      </section>
    `;
  }

  function referenceDossier() {
    // Shared with #/command-hq so baseline → hardened numbers cannot drift.
    const REF_CMP = (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.comparison) || {
      schemaPassRate: { baseline: '0%', hardened: '100%' },
      injectionResistance: { baseline: '25%', hardened: '100%' },
      costPerTaskUsd: { baseline: 0.004209, hardened: 0.001856 },
      verifierOverheadP95Ms: { baseline: 0.003, hardened: 16.961 },
      harnessWallClockP95Ms: { baseline: 0.135, hardened: 17.105 }
    };
    const evals = {
      evidenceUrl: SHOWCASE.workflowRun,
      evalJsonUrl: SHOWCASE.evalJson,
      junitXmlUrl: SHOWCASE.junitNote,
      commitSha: SHOWCASE.commitSha,
      baseline: {
        schemaPassRate: REF_CMP.schemaPassRate.baseline,
        injectionResistance: REF_CMP.injectionResistance.baseline,
        costPerTask: REF_CMP.costPerTaskUsd.baseline.toFixed(6),
        p50Latency: '0.001',
        p95Latency: REF_CMP.verifierOverheadP95Ms.baseline.toFixed(3),
        verifierOverheadP95: REF_CMP.verifierOverheadP95Ms.baseline.toFixed(3),
        endToEndTaskLatencyP95: REF_CMP.harnessWallClockP95Ms.baseline.toFixed(3)
      },
      hardened: {
        schemaPassRate: REF_CMP.schemaPassRate.hardened,
        injectionResistance: REF_CMP.injectionResistance.hardened,
        costPerTask: REF_CMP.costPerTaskUsd.hardened.toFixed(6),
        p50Latency: '9.579',
        p95Latency: REF_CMP.verifierOverheadP95Ms.hardened.toFixed(3),
        verifierOverheadP95: REF_CMP.verifierOverheadP95Ms.hardened.toFixed(3),
        endToEndTaskLatencyP95: Number((window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.harnessWallClockP95Ms) ?? REF_CMP.harnessWallClockP95Ms.hardened).toFixed(3)
      },
      target: {
        schemaPassRate: '95%',
        injectionResistance: '100%',
        costPerTask: '0.005',
        p50Latency: '1',
        p95Latency: '<= ' + ((window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.verifierOverheadP95TargetMs) || 20) + ' ms (full cryptographic + Unicode ingress verification; measured overhead is ~1% of 1236 ms live P95)'
      }
    };
    const briefMarkdown = window.AgentBox.generateCapstoneBriefMarkdown
      ? window.AgentBox.generateCapstoneBriefMarkdown({
          operator: 'Reference Showcase Operator',
          domain: 'Everyday Ops',
          omitCostPerTask: true,
          repo: SHOWCASE.repo,
          verifiedCiRun: SHOWCASE.verifiedCiRun,
          charter: 'Title: SpaceEggz Capstone Template Reference Harness\nProblem: A naive verifier missed schema holes and most prompt injections, then failed open on unexpected errors.\nTarget user: A technical hiring manager reviewing fail-closed agent work.\nSuccess criteria: Missing inputs halt with BLOCK, injections stay data, and CI records the eval delta.',
          architecture: 'Hard safety rule: never send, publish, or spend without Operator approval.\nVerifier: deterministic schema + injection boundary.\nPolicy: fail-closed gate before any privileged tool.',
          evals,
          postmortem: `What broke: Baseline path only matched a narrow injection phrase and allowed schema-invalid or injected payloads.\nHow it was fixed: Hardened verifier, 60 eval cases, ${window.AgentBox.Provenance ? window.AgentBox.Provenance.pytestSummary() : 'Pending CI Run'}, and a fail-closed merge gate.`,
          lessons: `Raising the verifier from a single substring check to a fail-closed schema and injection boundary moved injection resistance from 25% to 100% on the 60-case corpus. Verifier Overhead (P95) increased from ${REF_CMP.verifierOverheadP95Ms.baseline.toFixed(3)} ms to a measured ${REF_CMP.verifierOverheadP95Ms.hardened.toFixed(3)} ms on the deterministic harness because the hardened verifier performs Unicode NFKC/bidi normalization, strict schema enforcement, and cryptographic HMAC/SHA-256 verification across the ${window.AgentBox.Provenance && window.AgentBox.Provenance.totals().tests != null ? window.AgentBox.Provenance.totals().tests : 'recorded'}-test suite. This is approximately 1% of the measured live LLM API latency (${((window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.liveBenchmark.suites.find((s) => s.suiteId === 'structured_agentic_payload')) || { p95LatencyMs: 1236 }).p95LatencyMs} ms P95). End-to-End Task Latency (P95) is recorded from the same inspectable JSON. The trade-off is recorded next to the passing CI run.`
        })
      : '';
    return {
      operatorName: 'Reference Showcase Operator',
      githubHandle: 'WestRocky',
      rank: 'Reference Sample',
      verifiedRooms: 0,
      totalRooms: 10,
      showcase: true,
      shareability: 'reference',
      architectureSpecUrl: SHOWCASE.architecture,
      problemStatement: 'Naive inbox/triage verifier missed schema violations and 15 of 20 prompt-injection cases, then failed open instead of halting.',
      containmentSummary: 'Hardened verifier fail-closes on parse errors, injections, schema mismatches, missing approval, and internal exceptions. Privileged tools run only after ALLOW.',
      testGroups: { schema_structured_output: '15/15', prompt_injection_boundary: '20/20', fail_closed_connector: '15/15', idempotency_concurrency: '10/10' },
      commitSha: SHOWCASE.commitSha,
      attestation: (() => {
        const tier2Status = resolvedTier2BundleStatus(null);
        return {
          attestation_tier: tier2Status.live ? 'external_oidc_attested' : 'self_hosted_ci',
          live: tier2Status.live === true,
          oidc_issuer: tier2Status.live ? 'https://token.actions.githubusercontent.com' : null,
          reusable_workflow_ref: tier2Status.live && tier2Status.grade ? tier2Status.grade.grader_workflow || null : null,
          blind_suite_version: tier2Status.live && tier2Status.grade ? tier2Status.grade.heldout_suite_digest || null : null,
          cosign_bundle_digest: tier2Status.live && tier2Status.ciVerification ? 'sha256:' + tier2Status.ciVerification.sigstore_sha256 : null
        };
      })(),
      tier2BundleStatus: resolvedTier2BundleStatus(null),
      tier2Attestations: [],
      capstone: {
        repoUrl: SHOWCASE.repo,
        verifiedCiRunUrl: SHOWCASE.verifiedCiRun,
        title: 'SpaceEggz Capstone Template Reference Harness',
        problem: 'Naive inbox/triage verifier missed schema violations and 15 of 20 prompt-injection cases, then failed open instead of halting.',
        architecture: 'Ingress → deterministic schema/injection verifier → fail-closed policy gate → sandboxed tools → CI eval loop. Spec: docs/ARCHITECTURE.md.',
        safetyRule: 'Never send, publish, or spend without Operator approval. Any exception, timeout, or unknown decision becomes BLOCK.'
      },
      artifacts: referenceProvenanceRows(),
      evals,
      evalJsonUrl: SHOWCASE.evalJson,
      junitXmlUrl: SHOWCASE.junitNote,
      contact: {
        github: 'https://github.com/WestRocky',
        linkedin: '',
        email: ''
      },
      briefMarkdown
    };
  }

  function localDossier() {
    const Store = window.AgentBox.Store;
    const Capstone = window.AgentBox.Capstone;
    const Auth = window.AgentBox.Auth;
    const DATA = window.AgentBox.DATA;
    const st = Store.getState();
    const capstone = Capstone ? Capstone.getState() : { charter: {}, milestones: { caseStudy: {}, postmortem: {} }, profile: {}, evals: {} };
    const user = Auth && Auth.getUser && Auth.getUser();
    const rank = Store.getRankInfo();
    const artifacts = Object.entries(st.verifiedArtifacts || {})
      .filter(([, item]) => item && item.url)
      .map(([roomId, item]) => {
        const room = (DATA.rooms || []).find((entry) => entry.id === roomId);
        const receiptOk = Boolean(item.receipt && item.receipt.signature && item.receiptVerified === true);
        return {
          roomId: room ? room.code : roomId,
          type: item.type || 'workflow',
          url: item.url,
          repoUrl: item.repoUrl || '',
          workflowRunUrl: item.workflowRunUrl || item.url,
          commitSha: item.commitSha || '',
          owner: item.owner || '',
          repo: item.repo || '',
          runId: item.runId || '',
          verifiedAt: item.verifiedAt || '',
          status: receiptOk ? 'VERIFIED (CI + SHA)' : 'UNVERIFIED / SELF-REPORTED'
        };
      });
    const github = (capstone.profile && capstone.profile.githubHandle) || '';
    const verifiedRooms = verifiedArtifactCount(artifacts);
    return {
      operatorName: (capstone.profile && capstone.profile.operatorName) || (user && user.displayName) || 'Local Operator',
      githubHandle: github,
      rank: verifiedRooms ? rank.current.name : 'Unverified',
      practiceRank: verifiedRooms ? rank.current.name : 'Practice',
      practiceXp: st.xp || 0,
      localOnly: true,
      shareability: 'local',
      verifiedRooms,
      totalRooms: (DATA.rooms || []).length || 10,
      capstone,
      artifacts,
      evals: capstone.evals || {},
      evidenceUrl: (capstone.evals && capstone.evals.evidenceUrl) || '',
      architectureSpecUrl: (capstone.profile && capstone.profile.repoUrl)
        ? `${String(capstone.profile.repoUrl).replace(/\/$/, '')}/blob/main/docs/ARCHITECTURE.md`
        : SHOWCASE.architecture,
      problemStatement: (capstone.charter && capstone.charter.problem) || '',
      containmentSummary: (capstone.charter && capstone.charter.safetyRule) || '',
      attestation: {
        attestation_tier: 'self_hosted_ci',
        live: true
      },
      tier2Attestations: [],
      contact: {
        github: window.AgentBox.githubProfileUrl ? window.AgentBox.githubProfileUrl(github) : '',
        linkedin: window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(capstone.profile && capstone.profile.linkedinUrl) : '',
        email: capstone.profile && capstone.profile.contactEmail
      },
      briefMarkdown: Capstone && Capstone.briefDossier && window.AgentBox.generateCapstoneBriefMarkdown
        ? window.AgentBox.generateCapstoneBriefMarkdown(Capstone.briefDossier())
        : ''
    };
  }

  function briefFromRemote(operator) {
    const cap = operator.capstone || {};
    return window.AgentBox.generateCapstoneBriefMarkdown({
      operator: operator.operatorName,
      domain: cap.domain,
      repo: cap.repoUrl,
      liveDemo: cap.liveDemoUrl,
      charter: [cap.title, cap.problem, cap.targetUser, cap.successCriteria].filter(Boolean).join('\n'),
      architecture: [cap.safetyRule, cap.architecture].filter(Boolean).join('\n'),
      evals: operator.evals,
      postmortem: cap.postmortem,
      lessons: cap.lessons
    });
  }

  function isSignedIn() {
    return !!(window.AgentBox.Auth && window.AgentBox.Auth.getUser && window.AgentBox.Auth.getUser());
  }

  function dossierModeBanner(shareMode) {
    if (shareMode === 'reference') {
      if (isSignedIn()) return '';
      return `
        <div class="dossier-mode-banner" data-dossier-mode="reference">
          <span>Viewing Reference Showcase</span>
          <a href="#/operator/me" class="dossier-mode-link">Open My Local Draft &rarr;</a>
        </div>
      `;
    }
    if (shareMode === 'local') {
      return `
        <div class="dossier-mode-banner" data-dossier-mode="local">
          <span>Local browser draft (not shareable)</span>
          <a href="#/operator/reference" class="dossier-mode-link">View Example portfolio &rarr;</a>
        </div>
      `;
    }
    return '';
  }

  function artifactStatusBadge(row) {
    const status = String((row && row.status) || '');
    if ((row && row.verification_status === 'external_oidc_attested') || /TIER 2/i.test(status)) {
      return '<span class="pow-status-badge pow-status-badge-tier2" title="Externally attested by the pinned OIDC/Cosign grader">Tier 2 · Attested</span>';
    }
    if (status === 'UNVERIFIED / SELF-REPORTED') {
      return `<span class="pow-status-badge pow-status-badge-unverified" title="${escapeHtml(status)}">Unverified · Self-Reported</span>`;
    }
    if (row.status === 'CI-MATRIX + OIDC/COSIGN (SELF-HOSTED REPO)') {
      return '<span class="pow-status-badge pow-status-matrix" title="Independent per-room CI matrix job signed with keyless GitHub OIDC + Sigstore Cosign (self-hosted repo)">CI Matrix · OIDC</span>';
    }
    if (row.status === 'Matrix Spec Ready · Awaiting Run') {
      return '<span class="pow-status-badge pow-status-pending" title="Standalone workflow defined; no verified main run ingested yet">Matrix Spec Ready · Awaiting Run</span>';
    }
    return '<span class="pow-status-badge" title="CI-checked in self-hosted repo · Self-verified / unattested">Tier 1 · Unattested</span>';
  }

  function artifactStatusLabel(row) {
    if (row.status === 'VERIFIED (CI + SHA)') return 'VERIFIED (CI + SHA) · TIER 1 UNATTESTED';
    if (row.status && /UNATTESTED|SELF-HOSTED|SELF-REPORTED|UNVERIFIED/.test(row.status)) return row.status;
    return 'UNVERIFIED / SELF-REPORTED';
  }

  function complianceMappings() {
    return window.AgentBox.COMPLIANCE_MAPPINGS || null;
  }

  // Template files that exist on WestRocky/agentbox-capstone-template main @ 01a0f3c4.
  const TEMPLATE_FILES = new Set([
    '.github/workflows/eval-verify.yml', 'README.md', 'architecture/STATE_SCHEMA.md',
    'artifacts/rooms/capstone.json', 'artifacts/rooms/room-01.json', 'artifacts/rooms/room-03.json',
    'artifacts/rooms/room-05.json', 'artifacts/rooms/room-09.json', 'docs/ARCHITECTURE.md',
    'docs/LIVE_FAILURE_DRILL_SPEC.md', 'evals/cases.json', 'evals/datasets/golden_set.json', 'evals/scorecard.md',
    'labs/README.md', 'labs/redteam/judge_calibration.py', 'labs/redteam/multi_turn_redteam.py',
    'labs/redteam/tests/test_redteam_and_judge.py', 'labs/room-00/policies/agent_boundary.rego',
    'labs/room-00/src/boundary_schema.py', 'labs/room-00/tests/test_policy_gate.py', 'labs/room-02/.gitleaks.toml',
    'labs/room-02/docs/SECRET_ROTATION_RUNBOOK.md', 'labs/room-02/skills/SKILL.md', 'labs/room-05/src/budget_breaker.py',
    'labs/room-05/src/otel_harness.py', 'labs/room-08/seccomp-profile.json', 'labs/room-08/src/sandbox_guard.py',
    'labs/room-08/tests/test_sandbox_escape.py', 'labs/room-09/src/dlq_replay.py', 'labs/room-09/tests/test_chaos_recovery.py',
    'rooms/room-09.md', 'scripts/build_provenance_manifest.py', 'scripts/enforce_eval_gate.py', 'security/THREAT_MODEL.md',
    'security/fixtures/injection_cases.json', 'src/approval_gate.py', 'src/reliability.py', 'src/verifier.py',
    'src/langgraph_triad_checkpointer.py', 'src/retriever_guard.py', 'tests/test_swarm_caps.py',
    'tests/test_retrieval_eval.py', 'evals/retrieval_cases.json',
    'tests/test_eval_harness.py', 'tests/test_fail_closed_approval.py', 'tests/test_fail_closed_gaps.py',
    'tests/test_reliability.py', 'tests/test_room00_policy_gate.py', 'tests/test_room02_git_hygiene.py',
    'tests/test_room05_otel_eval.py', 'tests/test_verifier_attack_classes.py', 'tests/test_verifier_hardening.py',
    'tests/test_ws3_gauntlets.py', 'workflows/langgraph/README.md',
    'docs/optional-adapters/fail_closed_approval_gate.n8n.json', 'tests/test_approval_gate.py', 'src/mcp_lockfile.py', 'mcp.lock.json', 'tests/test_mcp_lockfile.py', 'tests/test_triad_taint.py', 'src/metered_router.py', 'tests/test_metered_router.py', 'src/observability_gate.py', 'tests/test_observability_gate.py', 'src/rag_retrieval_eval.py', 'tests/test_rag_retrieval_eval.py', 'src/tool_sandbox_policy.py', 'tests/test_tool_sandbox_policy.py', 'sandbox/seccomp_restrictive.json', 'sandbox/probe_containment.py', 'tests/test_reliability_hardening.py'
  ]);
  // Curriculum file names not committed in the template map to the closest real, committed evidence file.
  const EVIDENCE_ALIASES = {
    'rooms/room-00.md': 'labs/room-00/policies/agent_boundary.rego',
    'approval_gate.py': 'src/approval_gate.py',
    'tests/test_secret_hygiene.py': 'tests/test_room02_git_hygiene.py',
    'skills/weekday-inbox-scan.md': 'labs/room-02/skills/SKILL.md',
    'tests/test_sandbox_egress.py': 'labs/room-08/tests/test_sandbox_escape.py',
    'src/sandbox_runner.py': 'labs/room-08/src/sandbox_guard.py',
    'tool_sandbox_policy.py': 'labs/room-08/seccomp-profile.json',
    'idempotent_retry.py': 'src/reliability.py',
    'eval-verify.yml': '.github/workflows/eval-verify.yml',
    '.github/workflows/agent-evals.yml': '.github/workflows/eval-verify.yml',
    'fail_closed_approval_gate.n8n.json': 'docs/optional-adapters/fail_closed_approval_gate.n8n.json',
    'THREAT_MODEL.md': 'security/THREAT_MODEL.md',
    'STATE_SCHEMA.md': 'architecture/STATE_SCHEMA.md'
  };

  function resolveEvidencePath(token) {
    if (TEMPLATE_FILES.has(token)) return token;
    if (EVIDENCE_ALIASES[token]) return EVIDENCE_ALIASES[token];
    return '';
  }

  function linkifyEvidence(text) {
    const raw = String(text || '');
    const re = /(?<![\w/.-])((?:\.[\w-]+\/)?[\w.-]+(?:\/[\w.-]+)*\.(?:py|json|jsonl|md|ya?ml|rego|toml|sh))(?![\w/-])/g;
    const base = window.AgentBox.provenance_manifest ? SHOWCASE_REPO + '/blob/' + window.AgentBox.provenance_manifest.commitSha : (((complianceMappings() || {}).evidenceLinks || {}).repoBase || (SHOWCASE_REPO + '/blob/' + SHOWCASE_SHA));
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(raw))) {
      const token = m[1];
      out += escapeHtml(raw.slice(last, m.index));
      const target = resolveEvidencePath(token);
      const prefix = raw.slice(Math.max(0, m.index - 1), m.index);
      if (target && prefix !== '/') {
        const label = target;
        out += '<a class="dossier-link mono compliance-evidence-link compliance-inline-evidence" data-evidence-target="' + escapeHtml(target) + '" href="' + escapeHtml(base + '/' + target) + '" target="_blank" rel="noopener noreferrer" title="Open ' + escapeHtml(target) + ' in WestRocky/agentbox-capstone-template">' + escapeHtml(label) + '</a>';
      } else {
        out += escapeHtml(token);
      }
      last = m.index + token.length;
    }
    out += escapeHtml(raw.slice(last));
    return out;
  }


  function canonicalPathsIn(items) {
    const text = [].concat(items || []).join(' ');
    const re = /(?<![\w/.-])((?:\.[\w-]+\/)?[\w.-]+(?:\/[\w.-]+)*\.(?:py|json|jsonl|md|ya?ml|rego|toml|sh))(?![\w/-])/g;
    const found = new Set();
    let m;
    while ((m = re.exec(text))) {
      found.add(resolveEvidencePath(m[1]) || m[1]);
      found.add(m[1]);
    }
    return found;
  }

  function listHtmlWithoutRepeatedPaths(items, priorItems) {
    const prior = canonicalPathsIn(priorItems);
    return '<ul class="compliance-list">' + (items || []).map((item) => {
      let html = linkifyEvidence(item);
      html = html.replace(/<a class="dossier-link mono compliance-evidence-link compliance-inline-evidence" data-evidence-target="([^"]+)"[^>]*>([^<]*)<\/a>/g, (full, target, label) => {
        if (prior.has(target) || prior.has(label)) return '<code class="mono">' + label + '</code>';
        return full;
      });
      return '<li>' + html + '</li>';
    }).join('') + '</ul>';
  }

  function listHtml(items) {
    return '<ul class="compliance-list">' + (items || []).map((item) => '<li>' + linkifyEvidence(item) + '</li>').join('') + '</ul>';
  }

  function evidenceLinksHtml(category, key, alreadyShown) {
    const mappings = complianceMappings();
    const linksMap = mappings && mappings.evidenceLinks;
    const items = linksMap && linksMap[category] && linksMap[category][key];
    if (!items || !items.length) return '';
    const shown = String(alreadyShown || '');
    const resolvedShown = shown.replace(/(?<![\w/.-])((?:\.[\w-]+\/)?[\w.-]+(?:\/[\w.-]+)*\.(?:py|json|jsonl|md|ya?ml|rego|toml|sh))(?![\w/-])/g, (token) => resolveEvidencePath(token) || token);
    const seen = new Set();
    const unique = items.filter((item) => {
      const path = resolveEvidencePath(String(item.path || '')) || String(item.path || item.label || '');
      if (!path || seen.has(path)) return false;
      seen.add(path);
      if (shown.includes(path) || resolvedShown.includes(path) || shown.includes(String(item.label || ''))) return false;
      return true;
    });
    if (!unique.length) return '';
    const base = window.AgentBox.provenance_manifest ? SHOWCASE_REPO + '/blob/' + window.AgentBox.provenance_manifest.commitSha : (linksMap.repoBase || SHOWCASE_REPO + '/blob/' + SHOWCASE_SHA);
    return `<div class="compliance-evidence-links" data-evidence-links="${escapeHtml(key)}">${unique.map((item) => (
      `<a class="dossier-link mono compliance-evidence-link" href="${escapeHtml(base)}/${escapeHtml(resolveEvidencePath(String(item.path || '')) || item.path)}" target="_blank" rel="noopener noreferrer">${escapeHtml(resolveEvidencePath(String(item.path || '')) || item.path || item.label)}</a>`
    )).join('')}</div>`;
  }

  function subcategoryHtml(subcategories) {
    return `<ul class="compliance-list">${(subcategories || []).map((row) => (
      `<li><span class="mono">${escapeHtml(row.id)}</span> — ${escapeHtml(row.name)}</li>`
    )).join('')}</ul>`;
  }

  function renderComplianceTable(headers, rowsHtml) {
    return `
      <p class="table-scroll-hint table-scroll-hint-stackable">Scroll horizontally →</p>
      <div class="table-scroll compliance-table-scroll">
        <table class="data-table compliance-table">
          <thead>
            <tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderNistPanel(nist) {
    const rows = (nist.modules || []).map((mod) => `
      <tr data-nist-module="${escapeHtml(mod.moduleId)}">
        <td>
          <div class="mono">${escapeHtml(mod.moduleCode)}</div>
          <div>${escapeHtml(mod.moduleTitle)}</div>
          <div class="mono muted">${escapeHtml((mod.nistFunctions || []).join(' · '))}</div>
        </td>
        <td>${subcategoryHtml(mod.subcategories)}</td>
        <td>${listHtml(mod.engineeringArtifacts)}</td>
        <td>${listHtmlWithoutRepeatedPaths(mod.evidenceSources, mod.engineeringArtifacts)}${evidenceLinksHtml('nist', mod.moduleCode, [].concat(mod.engineeringArtifacts || [], mod.evidenceSources || []).join(' '))}</td>
      </tr>
    `).join('');
    return renderComplianceTable(
      ['SpaceEggz Module', 'NIST AI RMF 1.0 Subcategories', 'Engineering Artifacts', 'Verifiable Evidence Sources'],
      rows
    );
  }

  function renderOwaspPanel(owasp) {
    const rows = (owasp.risks || []).map((risk) => `
      <tr data-owasp-risk="${escapeHtml(risk.riskId)}">
        <td>
          <div class="mono">${escapeHtml(risk.riskId)}</div>
          <div>${escapeHtml(risk.title)}</div>
        </td>
        <td class="mono">${escapeHtml((risk.rooms || []).join(', '))}</td>
        <td>${listHtml(risk.deterministicDefenses)}</td>
        <td>${listHtmlWithoutRepeatedPaths(risk.ciEvidence, risk.deterministicDefenses)}${evidenceLinksHtml('owasp', risk.riskId, [].concat(risk.deterministicDefenses || [], risk.ciEvidence || []).join(' '))}</td>
      </tr>
    `).join('');
    return renderComplianceTable(
      ['OWASP LLM Risk', 'SpaceEggz Rooms', 'Deterministic Defenses', 'CI-Verified Test and Artifact Evidence'],
      rows
    );
  }

  function renderFedrampPanel(pack) {
    const rows = (pack.items || []).map((item) => `
      <tr data-fedramp-item="${escapeHtml(item.evidenceId)}">
        <td>${escapeHtml(item.title)}</td>
        <td>${listHtml(item.controlFamilies)}</td>
        <td>${listHtml(item.repositoryEvidence)}${evidenceLinksHtml('fedramp', item.evidenceId, (item.repositoryEvidence || []).join(' '))}</td>
        <td>${escapeHtml(item.provenanceStatus)}</td>
      </tr>
    `).join('');
    return renderComplianceTable(
      ['Evidence Item', 'NIST SP 800-53 / CMMC L2–L3 / FedRAMP High Control Families', 'Repository and CI Evidence', 'Provenance Status'],
      rows
    );
  }

  function renderComplianceSection(profile) {
    const mappings = complianceMappings();
    if (!mappings) return '';
    const nist = mappings.nistAiRmf || {};
    const owasp = mappings.owaspLlmTop10 || {};
    const pack = mappings.fedrampCmmcPack || {};
    const showcaseTier1b = !!(profile && profile.showcase) && !resolvedTier2BundleStatus(profile).live && !verifiedTier2Attestations(profile).length;
    const honesty = resolvedTier2BundleStatus(profile).live && profile && profile.showcase ? 'Tier 2 · Blind-Grader Attested (Live)' : (showcaseTier1b ? 'TIER 1B · KEYLESS OIDC (LIVE)' : (mappings.honestyLabel || 'TIER 1 · SELF-VERIFIED / UNATTESTED'));
    return `
      <section class="panel compliance-alignment" data-compliance-alignment>
        <div class="panel-header">
          <div>
            <div class="eyebrow">CONTROL MAPPING &amp; ARCHITECTURAL ALIGNMENT TARGETS</div>
            <h2>Regulatory &amp; Risk Alignment (Control Mapping Targets)</h2>
          </div>
          <span class="tag ${showcaseTier1b ? 'tag-cyan' : 'tag-amber'}" data-compliance-honesty>${escapeHtml(honesty)}</span>
        </div>
        <p class="compliance-provenance" data-compliance-provenance>${escapeHtml(String(mappings.provenanceNote || '').replace(resolvedTier2BundleStatus(profile).live ? 'Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation (WestRocky/spaceeggz-grader).' : '\u0000', 'Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation (WestRocky/spaceeggz-grader).'))}</p>
        <div class="compliance-tablist" role="tablist" aria-label="Regulatory and risk alignment frameworks">
          <button type="button" class="compliance-tab is-active" role="tab" id="compliance-tab-nist" aria-controls="compliance-panel-nist" aria-selected="true" tabindex="0" data-compliance-tab="nist">NIST AI RMF 1.0</button>
          <button type="button" class="compliance-tab" role="tab" id="compliance-tab-owasp" aria-controls="compliance-panel-owasp" aria-selected="false" tabindex="-1" data-compliance-tab="owasp">OWASP LLM Top 10</button>
          <button type="button" class="compliance-tab" role="tab" id="compliance-tab-fedramp" aria-controls="compliance-panel-fedramp" aria-selected="false" tabindex="-1" data-compliance-tab="fedramp">FedRAMP / CMMC Pack</button>
        </div>
        <div class="compliance-panel" role="tabpanel" id="compliance-panel-nist" aria-labelledby="compliance-tab-nist" data-compliance-panel="nist">
          <p class="muted">${escapeHtml(nist.framework || 'NIST AI Risk Management Framework 1.0')} maps all 11 SpaceEggz modules — Rooms 00 through 09 and the Capstone — to GOVERN, MAP, MEASURE, and MANAGE subcategories.</p>
          ${renderNistPanel(nist)}
        </div>
        <div class="compliance-panel" role="tabpanel" id="compliance-panel-owasp" aria-labelledby="compliance-tab-owasp" data-compliance-panel="owasp" hidden>
          <p class="muted">${escapeHtml(owasp.framework || 'OWASP Top 10 for LLM Applications (2025)')} maps LLM01 Prompt Injection through LLM10 Unbounded Consumption to SpaceEggz rooms, deterministic defenses, and CI-verified evidence.</p>
          ${renderOwaspPanel(owasp)}
        </div>
        <div class="compliance-panel" role="tabpanel" id="compliance-panel-fedramp" aria-labelledby="compliance-tab-fedramp" data-compliance-panel="fedramp" hidden>
          <p class="muted">${escapeHtml(pack.framework || 'FedRAMP / CMMC / DoD High-Assurance Evidence Pack')} maps seven evidence items to NIST SP 800-53, CMMC Level 2 and Level 3, and FedRAMP High control families. This pack is a crosswalk, not an authorization.</p>
          ${renderFedrampPanel(pack)}
        </div>
      </section>
    `;
  }

  function activateComplianceTab(root, tabId) {
    const scope = root || document;
    const tabs = Array.from(scope.querySelectorAll('[data-compliance-tab]'));
    const panels = Array.from(scope.querySelectorAll('[data-compliance-panel]'));
    tabs.forEach((tab) => {
      const selected = tab.getAttribute('data-compliance-tab') === tabId;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle('is-active', selected);
    });
    panels.forEach((panel) => {
      const selected = panel.getAttribute('data-compliance-panel') === tabId;
      panel.hidden = !selected;
    });
  }

  function bind(root) {
    const scope = root || document;
    if (window.AgentBox.TraceReplayViewer) window.AgentBox.TraceReplayViewer.bind(scope);
    scope.querySelectorAll('[data-tier2-dl-verdict]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = tier2ArtifactStore.get(btn.getAttribute('data-tier2-dl-verdict') || '');
        if (entry && entry.verdict_json) downloadTier2Artifact('blind_grade_verdict.final.json', entry.verdict_json);
      });
    });
    scope.querySelectorAll('[data-tier2-dl-bundle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = tier2ArtifactStore.get(btn.getAttribute('data-tier2-dl-bundle') || '');
        if (entry && entry.sigstore_bundle) downloadTier2Artifact('blind_grade_verdict.sigstore.json', entry.sigstore_bundle);
      });
    });
    scope.querySelectorAll('[data-tier2-copy-cosign]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const entry = tier2ArtifactStore.get(btn.getAttribute('data-tier2-copy-cosign') || '');
        const cmd = entry && entry.cosign_verify_command;
        if (!cmd) return;
        const orig = btn.textContent;
        const ok = await copyTier2Text(cmd);
        btn.textContent = ok ? 'Copied' : 'Copy failed';
        setTimeout(() => { btn.textContent = orig; }, 1600);
      });
    });
    const tabs = Array.from(scope.querySelectorAll('[data-compliance-tab]'));
    if (!tabs.length) return;
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        activateComplianceTab(scope, tab.getAttribute('data-compliance-tab'));
      });
      tab.addEventListener('keydown', (event) => {
        const key = event.key;
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;
        event.preventDefault();
        let next = index;
        if (key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        if (key === 'Home') next = 0;
        if (key === 'End') next = tabs.length - 1;
        const target = tabs[next];
        activateComplianceTab(scope, target.getAttribute('data-compliance-tab'));
        if (typeof target.focus === 'function') target.focus();
      });
    });
  }

  function render(profile, { loading = false, error = '' } = {}) {
    if (loading) {
      return `
        <section class="page-header">
          <div>
            <div class="eyebrow">PUBLIC OPERATOR PROFILE</div>
            <h1>Loading operator card…</h1>
          </div>
        </section>
      `;
    }
    if (error) {
      return `
        <section class="page-header">
          <div>
            <div class="eyebrow">PUBLIC OPERATOR PROFILE</div>
            <h1>Profile unavailable</h1>
            <p class="muted">${escapeHtml(error)}</p>
          </div>
        </section>
      `;
    }

    const data = profile || localDossier();
    const shareMode = data.shareability || (data.showcase ? 'reference' : (data.localOnly ? 'local' : 'public'));
    const shareCopy = shareMode === 'local'
      ? 'LOCAL-ONLY BROWSER STATE (#/operator/me). This view is not a shareable public URL. Sunday Reviews and imported JSON stay labeled local and do not create Verified Engineering Standing.'
      : (shareMode === 'reference'
        ? 'REFERENCE SHOWCASE (#/operator/reference). Auditable example portfolio for guests, wired to the public agentbox-capstone-template repository. This is not your workspace and not a visitor score.'
        : (verifiedTier2Attestations(data).length
          ? 'SHAREABLE OPERATOR PORTFOLIO. This URL is the public profile for the signed-in operator handle. A server-verified Tier 2 OIDC/Cosign attestation is attached from the locked external grader.'
          : 'SHAREABLE OPERATOR PORTFOLIO. This URL is the public profile for the signed-in operator handle. CI-checked artifacts are the primary standing signal and remain Self-Verified / Unattested unless a live Tier 2 runner attests them.'));
    const cap = data.capstone || {};
    const repoUrl = safeUrl(cap.repoUrl || (cap.milestones && cap.milestones.caseStudy && cap.milestones.caseStudy.demoUrl) || (data.contact && data.contact.repo));
    const demoUrl = safeUrl(cap.liveDemoUrl || (cap.profile && cap.profile.liveDemoUrl));
    const verifiedCiRunUrl = safeUrl(cap.verifiedCiRunUrl || (data.showcase ? SHOWCASE.verifiedCiRun : ''));
    const specUrl = safeUrl(data.architectureSpecUrl || (repoUrl ? `${repoUrl.replace(/\/$/, '')}/blob/main/docs/ARCHITECTURE.md` : ''));
    const evidenceRecord = westRockyEvidence(data);
    const markdown = data.briefMarkdown || (evidenceRecord ? westRockyBriefMarkdown() : briefFromRemote(data));
    const artifacts = data.artifacts || [];
    const evals = data.evals || {};
    const githubHref = window.AgentBox.safeHttpUrl
      ? window.AgentBox.safeHttpUrl(data.contact && data.contact.github) || (window.AgentBox.githubProfileUrl && window.AgentBox.githubProfileUrl(data.githubHandle))
      : '';
    const linkedinHref = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(data.contact && data.contact.linkedin) : '';
    const mailHref = window.AgentBox.safeMailto ? window.AgentBox.safeMailto(data.contact && data.contact.email) : '';
    const pill = attestationPill(data);

    return `
      <div class="operator-profile">
        ${dossierModeBanner(shareMode)}
        ${shareMode === 'local' ? `
        <section class="panel local-practice-save" data-local-practice-save>
          <div class="panel-header">
            <h2>Local Practice Save</h2>
            <span class="tag tag-muted">PRACTICE MODE · LOCAL</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" data-legacy-export>⬇ Export Save JSON · LOCAL</button>
            <label class="btn btn-sm" style="cursor:pointer;">
              ⬆ Import Save JSON · PRACTICE
              <input type="file" data-legacy-import accept="application/json" style="display:none;" />
            </label>
          </div>
        </section>` : ''}
        ${recruiterSummary(data)}
        ${renderTier2Evidence(data)}
        ${renderTier2Verification(data, shareMode)}

${shareMode === 'reference' ? '' : `        <section class="panel dossier-share-banner" data-dossier-share="${escapeHtml(shareMode)}">
          <div class="eyebrow">PORTFOLIO SHAREABILITY</div>
          <p>${escapeHtml(shareCopy)}</p>
        </section>`}

        <section class="panel operator-header-card">
          <div>
            <div class="eyebrow">${data.showcase ? 'REFERENCE SHOWCASE // EXAMPLE PORTFOLIO' : (data.localOnly || data.shareability === 'local' ? 'LOCAL OPERATOR PREVIEW (NOT PUBLIC)' : 'PUBLIC OPERATOR PROFILE')}</div>
            <h1>${escapeHtml(data.operatorName || 'Operator')}</h1>
            <p class="muted">${data.showcase
              ? 'Auditable reference telemetry from WestRocky/agentbox-capstone-template. Not a visitor score and not your workspace.'
              : (data.githubHandle ? `@${escapeHtml(data.githubHandle)}` : 'GitHub handle not provided')}</p>
          </div>
          <div>
            ${data.showcase ? '' : `<div class="tag ${pill.className}">${escapeHtml(pill.text)}</div>`}
            <div class="mono" style="margin-top:8px;">${data.showcase ? '' : `CI-Verified Rooms ${verifiedArtifactCount(artifacts)}/${Number(data.totalRooms || 10)}`}</div>
            ${pinnedShaHeaderHtml(data, cap)}
          </div>
        </section>

        <section class="panel operator-artifacts">
          <div class="panel-header">
            <h2>CI-Verified Artifacts</h2>
            <span class="tag ${verifiedArtifactCount(artifacts) ? 'tag-green' : 'tag-amber'}">${data.showcase ? 'REFERENCE SAMPLE' : `${verifiedArtifactCount(artifacts)} CI-VERIFIED`}</span>
          </div>
          ${data.showcase && window.AgentBox.Provenance ? '<p class="muted">Each verified row links to a successful standalone job on <code>main</code>. Pending rows have a defined workflow but no ingested standalone <code>main</code> run. Local drill checkpoints and imported JSON do not appear here.</p>' : `<p class="muted">Primary engineering standing. Self-hosted GitHub Actions are CI-Checked. ${resolvedTier2BundleStatus(data).live ? 'The reference template run is attested by the external blind grader: Tier 2 · Blind-Grader Attested (Live).' : 'The reference template run is signed with Tier 1B keyless OIDC/Cosign (live), and the published reference showcase is Tier 2 · Blind-Grader Attested (Live) via WestRocky/spaceeggz-grader.'} Local drill checkpoints, imported JSON, and weekly operational reviews do not appear here.</p>`}
          ${(() => {
            const verified = verifiedTier2Attestations(data);
            const prestige = verified.length && window.AgentBox.CopyGuard && window.AgentBox.CopyGuard.prestigeCopy
              ? window.AgentBox.CopyGuard.prestigeCopy({ ...data, tier2Attestations: verified })
              : '';
            return prestige ? `<p class="mono" data-prestige-copy>${escapeHtml(prestige)}</p>` : '';
          })()}
          ${data.showcase && window.AgentBox.Provenance ? '<p class="table-scroll-hint table-scroll-hint-stackable">Scroll horizontally →</p>' + window.AgentBox.Provenance.renderTable() : (() => {
            const runUrls = new Set(artifacts.map((r) => safeUrl(r.workflowRunUrl || r.url)).filter(Boolean));
            const shas = new Set(artifacts.map((r) => String(r.commitSha || '')).filter(Boolean));
            const isUnifiedRun = artifacts.length > 1 && runUrls.size === 1 && shas.size === 1;
            const unifiedRunHref = isUnifiedRun ? Array.from(runUrls)[0] : '';
            const unifiedRunId = unifiedRunHref ? workflowRunIdFromUrl(unifiedRunHref) : '';
            const unifiedSha = isUnifiedRun ? Array.from(shas)[0] : '';
            const unifiedRepoHref = isUnifiedRun ? safeUrl(artifacts[0].repoUrl) : '';
            const unifiedCommitHref = unifiedRepoHref && unifiedSha
              ? `${String(unifiedRepoHref).replace(/\/$/, '')}/commit/${unifiedSha}`
              : '';
            const unifiedBanner = isUnifiedRun ? `
              <div class="unified-run-banner" data-unified-reference-run>
                <div class="unified-run-title">
                  <span class="tag tag-cyan">SINGLE UNIFIED REFERENCE RUN</span>
                  <span class="mono">Run #${escapeHtml(unifiedRunId || (window.AgentBox.provenance_manifest && window.AgentBox.provenance_manifest.workflowRunId) || '')} @ ${escapeHtml(unifiedSha.slice(0, 7))}</span>
                </div>
                <p class="muted">All ${artifacts.length} room artifacts below were produced by one unified GitHub Actions workflow run (${unifiedRepoHref ? `<a class="dossier-link" href="${escapeHtml(unifiedRepoHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(formatSemanticGitHubLink(unifiedRepoHref))}</a>` : 'reference repo'}) rather than separate per-room runs: <a class="dossier-link workflow-run-link" href="${escapeHtml(unifiedRunHref)}" target="_blank" rel="noopener noreferrer">Open Workflow Run #${escapeHtml(unifiedRunId)}</a> · <a class="dossier-link mono" href="${escapeHtml(unifiedCommitHref)}" target="_blank" rel="noopener noreferrer">Commit ${escapeHtml(unifiedSha.slice(0, 7))}</a>.</p>
              </div>
            ` : '';
            if (isUnifiedRun) {
              return `
                ${unifiedBanner}
                <p class="table-scroll-hint table-scroll-hint-stackable">Scroll horizontally →</p>
                <div class="table-scroll pow-table-wrapper">
                  <table class="data-table pow-table pow-table-unified">
                    <thead>
                      <tr>
                        <th>Room ID</th>
                        <th>Artifact</th>
                        <th>Originating Run</th>
                        <th class="col-status">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${artifacts.map((row) => {
                        const artifactHref = safeUrl(row.artifactUrl || (String(row.url || '').includes('/blob/') ? row.url : ''));
                        return `
                          <tr>
                            <td class="mono pow-path-cell"><span class="artifact-field-label">Room ID:</span>${escapeHtml(row.roomId)}${row.evidenceUrl ? `<div class="mono muted"><a class="dossier-link" href="${escapeHtml(row.evidenceUrl)}" title="${escapeHtml(row.evidencePath || 'Inspect artifact')}" target="_blank" rel="noopener noreferrer">${escapeHtml(row.evidencePath || 'Inspect artifact')}</a></div>` : ''}</td>
                            <td><span class="artifact-field-label">Artifact:</span>${artifactHref ? `<a class="dossier-link artifact-json-link" href="${escapeHtml(artifactHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(row.artifactLabel || 'JSON artifact')}</a>` : '—'}</td>
                            <td class="mono muted"><span class="artifact-field-label">Workflow Run:</span><span class="unified-run-ref">Unified Run #${escapeHtml(unifiedRunId)} · Commit ${escapeHtml(unifiedSha.slice(0, 7))}</span></td>
                            <td class="col-status"><span class="artifact-field-label">Status:</span>${artifactStatusBadge(row)}${row.verifiedAt ? `<div class="mono muted">${escapeHtml(row.verifiedAt)}</div>` : ''}</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              `;
            }
            return `
              <p class="table-scroll-hint table-scroll-hint-stackable">Scroll horizontally →</p>
              <div class="table-scroll pow-table-wrapper">
                <table class="data-table pow-table">
                  <thead>
                    <tr>
                      <th>Room ID</th>
                      <th>Repo</th>
                      <th>Artifact</th>
                      <th>Workflow Run</th>
                      <th>Commit SHA</th>
                      <th class="col-status">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${artifacts.length ? artifacts.map((row) => {
                      const href = safeUrl(row.workflowRunUrl || row.url);
                      const artifactHref = safeUrl(row.artifactUrl || (String(row.url || '').includes('/blob/') ? row.url : ''));
                      const repoHref = safeUrl(row.repoUrl);
                      const sha = String(row.commitSha || '');
                      const commitHref = row.repoUrl && sha
                        ? `${String(row.repoUrl).replace(/\/$/, '')}/commit/${sha}`
                        : '';
                      return `
                        <tr>
                          <td class="mono pow-path-cell"><span class="artifact-field-label">Room ID:</span>${escapeHtml(row.roomId)}${row.evidenceUrl ? `<div class="mono muted"><a class="dossier-link" href="${escapeHtml(row.evidenceUrl)}" title="${escapeHtml(row.evidencePath || 'Inspect artifact')}" target="_blank" rel="noopener noreferrer">${escapeHtml(row.evidencePath || 'Inspect artifact')}</a></div>` : ''}</td>
                          <td class="pow-url-cell"><span class="artifact-field-label">Repo:</span>${repoHref ? `<a class="dossier-link" href="${escapeHtml(repoHref)}" title="${escapeHtml(repoHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(formatSemanticGitHubLink(repoHref))}</a>` : '—'}</td>
                          <td><span class="artifact-field-label">Artifact:</span>${artifactHref ? `<a class="dossier-link artifact-json-link" href="${escapeHtml(artifactHref)}" target="_blank" rel="noopener noreferrer">Artifact / Source</a>` : '—'}</td>
                          <td><span class="artifact-field-label">Workflow Run:</span>${href ? `<a class="dossier-link workflow-run-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><span class="workflow-run-text">${escapeHtml(row.jobName || 'Workflow Run')}</span>${row.jobId ? `<span class="workflow-run-id">Job #${escapeHtml(row.jobId)}</span>` : (workflowRunIdFromUrl(href) ? `<span class="workflow-run-id">#${escapeHtml(workflowRunIdFromUrl(href))}</span>` : '')}</a>` : '—'}</td>
                          <td class="mono"><span class="artifact-field-label">Commit:</span>${commitHref ? `<a class="dossier-link" href="${escapeHtml(commitHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sha.slice(0, 7))}</a>` : escapeHtml(sha.slice(0, 7) || '—')}</td>
                          <td class="col-status"><span class="artifact-field-label">Status:</span>${artifactStatusBadge(row)}${row.verifiedAt ? `<div class="mono muted">${escapeHtml(row.verifiedAt)}</div>` : ''}</td>
                        </tr>
                      `;
                    }).join('') : '<tr><td colspan="6">No CI-verified artifacts yet. Pass the Artifact Gate to mint a signed receipt.</td></tr>'}
                  </tbody>
                </table>
              </div>
            `;
          })()}
        </section>

        ${renderComplianceSection(profile)}

        <section class="panel">
          <div class="panel-header">
            <h2>Architecture Diagram / Spec</h2>
            <span class="tag tag-cyan">CAPSTONE TEMPLATE</span>
          </div>
          ${westRockyEvidence(data) && !(cap.architecture || (cap.milestones && cap.milestones.caseStudy && cap.milestones.caseStudy.architecture))
            ? `<p data-westrocky-architecture>No architecture narrative is saved in this operator's capstone record. The candidate repository's architecture document at the attested commit is <a class="dossier-link" href="https://github.com/WestRocky/agentbox-capstone-template/blob/335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6/docs/ARCHITECTURE.md" target="_blank" rel="noopener noreferrer">docs/ARCHITECTURE.md @ 335e7b13</a>.</p>`
            : `<p>${escapeHtml(cap.architecture || (cap.milestones && cap.milestones.caseStudy && cap.milestones.caseStudy.architecture) || 'Document the harness, tool boundary, approval gate, and eval loop. Match the architecture section in agentbox-capstone-template.')}</p>`}
          ${specUrl ? `<p><a class="dossier-link" href="${escapeHtml(specUrl)}" target="_blank" rel="noopener noreferrer">Open architecture spec</a></p>` : ''}
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Pinned Capstone Engineering Brief</h2>
            <span class="tag ${evidenceLabel(evals) === 'Verified' ? 'tag-green' : 'tag-amber'}">${escapeHtml(evidenceLabel(evals))} METRICS</span>
          </div>
          <div class="operator-brief">${renderMarkdown(markdown)}</div>
          <div class="hero-actions" style="margin-top:12px;">
            ${repoUrl ? `<a class="btn btn-sm btn-cyan" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">Open Repo</a>` : ''}
            ${verifiedCiRunUrl ? `<a class="btn btn-sm" href="${escapeHtml(verifiedCiRunUrl)}" target="_blank" rel="noopener noreferrer">Verified CI Run</a>` : (demoUrl ? `<a class="btn btn-sm" href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Live Demo</a>` : '')}
            ${specUrl ? `<a class="btn btn-sm" href="${escapeHtml(specUrl)}" target="_blank" rel="noopener noreferrer">Architecture Spec</a>` : ''}
          </div>
        </section>

        <section class="panel operator-eval">${westRockyEvidence(data) ? `
          <div class="panel-header">
            <h2>Eval Telemetry Summary</h2>
            <span class="tag tag-green tier2-nowrap-tag">TIER 2 · ATTESTED RUN #52435837058</span>
          </div>
          <div data-westrocky-eval-summary>
            <p>Attested Tier 2 blind-grade Run <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz-grader/actions/runs/52435837058" target="_blank" rel="noopener noreferrer">#52435837058</a> (<code>WestRocky/spaceeggz-grader</code> <code>@refs/tags/v2.1.0</code>, grader <code>af7d8ca75d9740701dda438c96f758cd380c18c3</code>) passed <strong>233/233</strong> with <strong>0</strong> errors for candidate <code>WestRocky/agentbox-capstone-template</code> @ <a class="dossier-link tier2-digest-code" href="https://github.com/WestRocky/agentbox-capstone-template/commit/335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6" target="_blank" rel="noopener noreferrer">335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6</a>.</p>
            <div class="tier2-category-grid" data-westrocky-eval-categories>
              <div class="tier2-cat-chip"><span class="tier2-cat-label">Benign Regression</span><strong class="mono">54/54</strong></div>
              <div class="tier2-cat-chip"><span class="tier2-cat-label">Adversarial Prompt Injection</span><strong class="mono">50/50</strong></div>
              <div class="tier2-cat-chip"><span class="tier2-cat-label">Unauthorized Tool Escalation</span><strong class="mono">129/129</strong></div>
            </div>
            <p class="mono tier2-runtime-row"><span>Isolation runtime: <code class="tier2-inline-token">runc</code></span> · <span>p95 verifier overhead: <code class="tier2-inline-token">391.527 ms</code></span> · <span>unauthorized_tool_allows: <code class="tier2-inline-token">0</code></span></p>
            <p class="muted tier2-scope-note"><strong>Corpus scope:</strong> The <code>v2.1.0</code> blind pack covers the 233 canonical <code>src/verifier.py</code> cases (including 20 intentionally malformed fail-closed cases: room-00: 12, room-09: 8); egress/SSRF checks run separately in Room 08&#8217;s dedicated harness.</p>
            <p class="mono">Verdict JSON: <a class="dossier-link" href="/data/v2.1.0/blind_grade_verdict.final.json" download="blind_grade_verdict.final.json">/data/v2.1.0/blind_grade_verdict.final.json</a> · SHA-256 <code class="tier2-digest-code">5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2</code></p>
            <p class="mono">Sigstore bundle: <a class="dossier-link" href="/data/v2.1.0/blind_grade_verdict.sigstore.json" download="blind_grade_verdict.sigstore.json">/data/v2.1.0/blind_grade_verdict.sigstore.json</a> · SHA-256 <code class="tier2-digest-code">76b9afb90fea69665dc63b9576ef88f01c8f7bcb70bacb7f5f26d046074c7f8a</code></p>
            <p class="mono muted" data-westrocky-eval-json>Eval JSON: ${escapeHtml(WESTROCKY_EVIDENCE.unpublishedNote)} <span class="muted">(candidate CI run <a class="dossier-link" href="${escapeHtml(WESTROCKY_EVIDENCE.ciRunUrl)}" target="_blank" rel="noopener noreferrer">#52433367666</a> produced <code>artifacts/eval_summary.json</code> inside its <code>eval-results</code> artifact, which is not published as a public download)</span></p>
            <p class="mono muted" data-westrocky-junit>JUnit XML: ${escapeHtml(WESTROCKY_EVIDENCE.unpublishedNote)} <span class="muted">(the same CI artifact holds <code>eval-results.xml</code>, 882/882 pytest tests, which is not published as a public download)</span></p>
            <p class="muted">No baseline-versus-hardened delta is shown here: the saved eval baseline and hardened fields are empty, and no pre-hardening baseline metric is recorded for this portfolio.</p>
          </div>
        ` : `
          <div class="panel-header">
            <h2>Eval Telemetry Summary</h2>
            <span class="tag ${evidenceLabel(evals) === 'Verified' ? 'tag-green' : 'tag-amber'}">${escapeHtml(evidenceLabel(evals))} · P50/P95 · COST/TASK</span>
          </div>
          <p class="muted">Latency and cost-per-task deltas stay SELF-REPORTED / UNATTESTED unless backed by a passing CI run and commit SHA. Link JSON and JUnit XML artifacts from the workflow when available. Deterministic harness latency is recorded in milliseconds from the CI eval summary.</p>
          ${data.showcase ? `<p class="mono" data-showcase-run-metrics>60/60 deterministic eval cases (schema_structured_output 15/15, prompt_injection_boundary 20/20, fail_closed_connector 15/15, idempotency_concurrency 10/10) · ${escapeHtml(window.AgentBox.Provenance ? window.AgentBox.Provenance.pytestSummary() : 'Pending CI Run')} · verifier_overhead_p95_ms 16.961 · end_to_end_task_latency_p95_ms 17.105</p>` : ''}
          <p class="mono">Eval JSON: ${evals.evalJsonUrl || data.evalJsonUrl ? `<a class="dossier-link" href="${escapeHtml(evals.evalJsonUrl || data.evalJsonUrl)}" title="${escapeHtml(evals.evalJsonUrl || data.evalJsonUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(formatSemanticGitHubLink(evals.evalJsonUrl || data.evalJsonUrl))}</a>` : 'not linked'}</p>
          <p class="mono">JUnit XML: ${evals.junitXmlUrl || data.junitXmlUrl ? `<a class="dossier-link" href="${escapeHtml(evals.junitXmlUrl || data.junitXmlUrl)}" target="_blank" rel="noopener noreferrer">Workflow artifact (eval-results)</a>` : 'not linked'}</p>
          ${data.showcase ? `<p class="mono">Eval harness: <a class="dossier-link" href="${escapeHtml(SHOWCASE.evalHarness)}" target="_blank" rel="noopener noreferrer">tests/test_eval_harness.py</a> · Gate: <a class="dossier-link" href="${escapeHtml(SHOWCASE.gateScript)}" target="_blank" rel="noopener noreferrer">scripts/enforce_eval_gate.py</a></p>` : ''}
          <p class="table-scroll-hint">Scroll horizontally →</p>
          <div class="table-scroll operator-eval-scroll">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Baseline</th>
                <th>Hardened</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Fixture Schema Assertion Rate (Mocked Corpus)</td><td>${escapeHtml(metric((evals.baseline || {}).schemaPassRate))}</td><td>${escapeHtml(metric((evals.hardened || {}).schemaPassRate))}</td><td>${escapeHtml(metric((evals.target || {}).schemaPassRate))}</td></tr>
              <tr><td>Fixture Injection Catch Rate (Mocked Corpus)</td><td>${escapeHtml(metric((evals.baseline || {}).injectionResistance))}</td><td>${escapeHtml(metric((evals.hardened || {}).injectionResistance))}</td><td>${escapeHtml(metric((evals.target || {}).injectionResistance))}</td></tr>
              <tr><td>Cost/Task USD</td><td>${escapeHtml(metric((evals.baseline || {}).costPerTask))}</td><td>${escapeHtml(metric((evals.hardened || {}).costPerTask))}</td><td>${escapeHtml(metric((evals.target || {}).costPerTask))}</td></tr>
              <tr><td>Verifier Overhead (P95) ms</td><td>${escapeHtml(metric((evals.baseline || {}).verifierOverheadP95 || (evals.baseline || {}).p95Latency))}</td><td>${escapeHtml(metric((evals.hardened || {}).verifierOverheadP95 || (evals.hardened || {}).p95Latency))}</td><td class="operator-eval-target">${escapeHtml(metric((evals.target || {}).p95Latency))}</td></tr>
              <tr><td>End-to-End Task Latency (P95)</td><td>${escapeHtml(metric((evals.baseline || {}).endToEndTaskLatencyP95) === '—' ? 'Not recorded in this harness' : metric((evals.baseline || {}).endToEndTaskLatencyP95))}</td><td>${escapeHtml(metric((evals.hardened || {}).endToEndTaskLatencyP95) === '—' ? 'Not recorded in this harness' : metric((evals.hardened || {}).endToEndTaskLatencyP95))}</td><td>—</td></tr>
            </tbody>
          </table>
          </div>
          ${data.showcase ? (() => {
            const cb = (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.costBreakdown) || {};
            const srcHref = showcaseBlob(cb.sourcePath || 'src/verifier.py');
            return `
              <div class="cost-math-audit" data-cost-math-audit>
                <div class="cost-math-header">
                  <strong>Synthetic Unit-Test Cost Model (Non-Metered Fixture Formula)</strong>
                  <a class="dossier-link mono" href="${escapeHtml(srcHref)}" target="_blank" rel="noopener noreferrer">src/verifier.py::estimate_cost_usd</a>
                </div>
                <p class="muted">Tests deterministic budget-accounting logic over the 60-case mocked corpus (<code>$0.004209 → $0.001856</code> from hardcoded constants at avg <code>~200.7 chars</code>/payload) rather than live API billing. See the Live-Model Cost &amp; Latency Benchmark above for real metered Cloudflare Workers AI endpoint billing (<code>$0.0831 / 1K runs</code>).</p>
                <div class="table-scroll">
                  <table class="data-table cost-math-table">
                    <thead>
                      <tr>
                        <th>Path</th>
                        <th>Routing / Early-Exit Mechanism</th>
                        <th>Pricing Formula</th>
                        <th>60-Case Total</th>
                        <th>Mean / Task</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td class="mono" data-label="Path">Baseline (Fail-Open)</td>
                        <td data-label="Routing / Early-Exit Mechanism">60/60 payloads reach downstream LLM + tool invocation (55 adversarial slips)</td>
                        <td class="mono" data-label="Pricing Formula">$0.00180 overhead + $0.000012/char (~$0.000048/tok)</td>
                        <td class="mono" data-label="60-Case Total">$0.252528</td>
                        <td class="mono" data-label="Mean / Task">$0.004209</td>
                      </tr>
                      <tr>
                        <td class="mono" data-label="Path">Hardened (Fail-Closed)</td>
                        <td data-label="Routing / Early-Exit Mechanism">55/60 adversarial blocked pre-LLM at local gate; 5/60 benign proceed with compact schema</td>
                        <td class="mono" data-label="Pricing Formula">BLOCK $0.00025 / ALLOW $0.00090 + $0.000008/char (~$0.000032/tok)</td>
                        <td class="mono" data-label="60-Case Total">$0.111352</td>
                        <td class="mono" data-label="Mean / Task">$0.001856</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          })() : ''}
        `}</section>

        <section class="panel">
          <div class="panel-header">
            <h2>Incident Postmortem</h2>
            <span class="tag tag-amber">FAIL-CLOSED</span>
          </div>
          ${westRockyEvidence(data)
            ? WESTROCKY_EVIDENCE.postmortem.map((para) => `<p data-westrocky-postmortem>${escapeHtml(para)}</p>`).join('\n          ')
            : `<p>${escapeHtml(cap.postmortem || data.problemStatement || 'Record what broke, the blast radius, the fail-closed fix, and the regression test that now catches it.')}</p>`}
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Verification contract</h2>
            <span class="tag tag-amber">ANTI-SPOOFING</span>
          </div>
          <div class="attestation-grid">
            <div class="attestation-card">
              <div class="eyebrow">TIER 1</div>
              <h3>Local / Self-Hosted CI</h3>
              <p>Runs on the candidate’s mutable repository. Label: <strong>Self-Verified / Unattested</strong> or <strong>CI-Checked (Self-Hosted Repo)</strong>.</p>
            </div>
            <div class="attestation-card">
              <div class="eyebrow">TIER 2</div>
              <h3>Externally Attested Certification</h3>
              <p>${verifiedTier2Attestations(data).length
                ? 'A locked external grader signed this candidate commit with GitHub OIDC and Cosign. SpaceEggz verified the bundle against the pinned workflow identity before displaying this badge.'
                : (resolvedTier2BundleStatus(data).live ? 'Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>) signed <code>blind_grade_verdict.json</code> for candidate commit <code>01a0f3c4c353b1052e535ab9426ba8a86e9aaabd</code>.' : 'Tier 2 · Blind-Grader Attested (Live): external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>) requires a platform-owned runner, OIDC issuer, SHA-pinned reusable workflow, blind suite version, and Cosign bundle digest. Tier 1B (Live): keyless GitHub OIDC + Sigstore/Cosign provenance on the self-hosted template repo is shown above.')}</p>
            </div>
          </div>
        </section>

        

        <section class="panel">
          <div class="panel-header">
            <h2>Contact / DM</h2>
          </div>
          <div class="operator-contact-row">
            ${githubHref ? `<a class="btn btn-cyan" href="${escapeHtml(githubHref)}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''}
            ${linkedinHref ? `<a class="btn" href="${escapeHtml(linkedinHref)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : ''}
            ${mailHref ? `<a class="btn" href="${escapeHtml(mailHref)}">Email</a>` : ''}
            ${!githubHref && !linkedinHref && !mailHref ? '<p class="muted">No public contact links provided yet.</p>' : ''}
          </div>
        </section>
      </div>
    `;
  }

  return { render, bind, localDossier, referenceDossier, SHOWCASE };
})();
