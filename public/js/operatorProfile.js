/* ==========================================================================
   AGENTBOX // Public operator profile renderer
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.OperatorProfile = (function () {
  const PROVENANCE = window.AgentBox.provenance_manifest || {};
  const SHOWCASE_SHA = PROVENANCE.commitSha || (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.commitSha) || '';
  const SHOWCASE_REPO = 'https://github.com/WestRocky/agentbox-capstone-template';
  function showcaseBlob(path) {
    return `${SHOWCASE_REPO}/blob/${SHOWCASE_SHA}/${path}`;
  }
  const SHOWCASE = {
    repo: SHOWCASE_REPO,
    verifiedCiRun: PROVENANCE.workflowRunUrl || (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.workflowRunUrl) || '',
    architecture: showcaseBlob('docs/ARCHITECTURE.md'),
    threatModel: showcaseBlob('security/THREAT_MODEL.md'),
    workflowRun: PROVENANCE.workflowRunUrl || (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.workflowRunUrl) || '',
    cosignJobUrl: PROVENANCE.signingJobUrl || (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.cosignProvenanceJobUrl) || '',
    commitSha: SHOWCASE_SHA,
    commitUrl: `${SHOWCASE_REPO}/commit/${SHOWCASE_SHA}`,
    evalJson: showcaseBlob('evals/cases.json'),
    evalHarness: showcaseBlob('tests/test_eval_harness.py'),
    gateScript: showcaseBlob('scripts/enforce_eval_gate.py'),
    junitNote: (window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.evalGateJobUrl) || ((PROVENANCE.workflowRunUrl || '') + '/job/161301324461'),
    roomArtifacts: {
      'ROOM-01': showcaseBlob('artifacts/rooms/room-01.json'),
      'ROOM-03': showcaseBlob('artifacts/rooms/room-03.json'),
      'ROOM-05': showcaseBlob('artifacts/rooms/room-05.json'),
      'ROOM-09': showcaseBlob('artifacts/rooms/room-09.json'),
      CAPSTONE: showcaseBlob('artifacts/rooms/capstone.json')
    }
  };

  function referenceProvenanceRows() {
    const pm = window.AgentBox.provenance_manifest;
    if (!pm) return [];
    return pm.artifacts.map((entry) => {
      const verified = entry.status === 'CI Matrix · OIDC' && Boolean(entry.jobUrl);
      const evidence = verified && entry.evidencePath
        ? 'https://github.com/' + pm.repository + '/blob/' + entry.commitSha + '/' + entry.evidencePath
        : (verified ? entry.jobUrl : entry.workflowSpecUrl);
      return {
        roomId: entry.artifactId,
        title: (function () {
          const project = window.AgentBox.roomProject;
          if (typeof project === 'function' && entry.roomKey) {
            const row = project(entry.roomKey, 'portfolio-trace');
            if (row && row.title) return row.title;
          }
          return entry.title;
        })(),
        type: verified ? 'json' : 'pending',
        url: evidence,
        artifactUrl: evidence,
        artifactLabel: verified ? entry.artifactName : 'Workflow spec',
        repoUrl: SHOWCASE.repo,
        workflowRunUrl: verified ? entry.jobUrl : '',
        jobId: verified ? entry.jobId : '',
        jobName: verified ? entry.jobName : '',
        commitSha: verified ? entry.commitSha : '',
        evidencePath: entry.evidencePath || '',
        evidenceUrl: evidence,
        status: verified ? 'CI-MATRIX + OIDC/COSIGN (SELF-HOSTED REPO)' : 'Matrix Spec Ready · Awaiting Run'
      };
    });
  }

  function workflowRunIdFromUrl(url) {
    const match = String(url || '').match(/\/actions\/runs\/(\d+)/);
    return match ? match[1] : '';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function metric(value) {
    const text = String(value == null ? '' : value).trim();
    return text || '—';
  }

  function formatSemanticGitHubLink(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
        return raw;
      }
      const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
      if (parts.length === 2) {
        return `${parts[0]}/${parts[1]}`;
      }
      if (parts.length >= 5 && (parts[2] === 'blob' || parts[2] === 'tree')) {
        const ref = parts[3];
        const filePath = parts.slice(4).join('/');
        const shortRef = /^[0-9a-f]{12,40}$/i.test(ref) ? ref.slice(0, 7) : ref;
        return shortRef && shortRef !== 'main' && shortRef !== 'master'
          ? `${filePath} @ ${shortRef}`
          : filePath;
      }
      if (parts.length >= 5 && parts[2] === 'actions' && parts[3] === 'runs') {
        return `Run #${parts[4]}`;
      }
      return parts.join('/');
    } catch (_) {
      return raw;
    }
  }

  function safeUrl(value) {
    if (window.AgentBox.safeHttpUrl) return window.AgentBox.safeHttpUrl(value);
    const raw = String(value || '').trim();
    return /^https:\/\//i.test(raw) ? raw : '';
  }

  function renderMarkdown(markdown) {
    const escaped = escapeHtml(markdown);
    const withLinks = escaped.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, label, href) => {
      const safe = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(href) : '';
      return safe ? `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>` : label;
    });
    const lines = withLinks.split('\n');
    const html = [];
    let inTable = false;
    let inList = false;

    function closeLists() {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      if (inTable) {
        html.push('</tbody></table></div>');
        inTable = false;
      }
    }

    lines.forEach((line) => {
      if (/^\|/.test(line)) {
        if (/^\|\s*-+/.test(line)) return;
        const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
        if (!inTable) {
          closeLists();
          html.push('<p class="table-scroll-hint">Scroll horizontally →</p><div class="table-scroll"><table><thead><tr>' + cells.map((cell) => `<th>${cell}</th>`).join('') + '</tr></thead><tbody>');
          inTable = true;
        } else {
          html.push('<tr>' + cells.map((cell) => `<td>${cell}</td>`).join('') + '</tr>');
        }
        return;
      }
      if (inTable) {
        html.push('</tbody></table></div>');
        inTable = false;
      }
      if (/^### /.test(line)) {
        closeLists();
        html.push(`<h3>${line.slice(4)}</h3>`);
        return;
      }
      if (/^## /.test(line)) {
        closeLists();
        html.push(`<h2>${line.slice(3)}</h2>`);
        return;
      }
      if (/^# /.test(line)) {
        closeLists();
        html.push(`<h2>${line.slice(2)}</h2>`);
        return;
      }
      if (/^- /.test(line)) {
        if (!inList) {
          html.push('<ul>');
          inList = true;
        }
        html.push(`<li>${line.slice(2).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</li>`);
        return;
      }
      closeLists();
      if (!line.trim()) return;
      html.push(`<p>${line.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')}</p>`);
    });
    closeLists();
    return html.join('');
  }

  function signedReceiptSha(evals) {
    const receipt = evals && evals.receipt && typeof evals.receipt === 'object' ? evals.receipt : null;
    const payload = receipt && receipt.payload && typeof receipt.payload === 'object' ? receipt.payload : null;
    return String((payload && payload.head_sha) || (evals && (evals.commitSha || evals.headSha)) || '').trim();
  }

  function evidenceLabel(evals) {
    const receipt = evals && evals.receipt && typeof evals.receipt === 'object' ? evals.receipt : null;
    const signature = String((receipt && receipt.signature) || '').trim();
    const sha = signedReceiptSha(evals);
    const receiptOk = Boolean(receipt && signature && evals && evals.receiptVerified === true);
    const hasSha = /^[0-9a-f]{7,40}$/i.test(sha);
    return receiptOk && hasSha ? 'Verified' : 'Self-Reported';
  }

  function verifiedArtifactCount(artifacts) {
    return (artifacts || []).filter((row) => row && row.status === 'VERIFIED (CI + SHA)').length;
  }

  function verifiedTier2Attestations(data) {
    if (window.AgentBox.CopyGuard && window.AgentBox.CopyGuard.verifiedTier2Records) {
      return window.AgentBox.CopyGuard.verifiedTier2Records(data);
    }
    const rows = data && Array.isArray(data.tier2Attestations) ? data.tier2Attestations : [];
    return rows.filter((row) => row && row.verification_status === 'external_oidc_attested');
  }

  function resolvedTier2BundleStatus(data) {
    const candidate = (data && data.tier2BundleStatus) || window.AgentBox.REFERENCE_TIER2_STATUS || null;
    if (
      candidate &&
      candidate.live === true &&
      candidate.attestation_tier === 'external_oidc_attested' &&
      candidate.candidate_sha === SHOWCASE_SHA
    ) {
      return candidate;
    }
    return {
      live: false,
      attestation_tier: 'self_hosted_ci',
      badgeLabel: 'TIER 1 · CI-CHECKED (SELF-HOSTED REPO) · SELF-VERIFIED / UNATTESTED'
    };
  }

  function attestationPill(data) {
    if (data && data.showcase) {
      return { className: 'tag-cyan', text: 'REFERENCE PROVENANCE · KEYLESS OIDC + COSIGN' };
    }
    const bundleStatus = resolvedTier2BundleStatus(data);
    if (bundleStatus.live) {
      return { className: 'tag-green', text: bundleStatus.badgeLabel || 'Tier 2 · Blind-Grader Attested (Live)' };
    }
    if (verifiedTier2Attestations(data).length) {
      return { className: 'tag-green', text: 'TIER 2 · OIDC/COSIGN ATTESTED' };
    }
    if (data && data.showcase) {
      return { className: 'tag-cyan', text: 'TIER 1B · KEYLESS OIDC (LIVE)' };
    }
    return { className: 'tag-amber', text: 'TIER 1 · CI-CHECKED (SELF-HOSTED REPO) · SELF-VERIFIED / UNATTESTED' };
  }

  // Verified engineering evidence for the public #/operator/WestRocky portfolio.
  // Applied only when the public profile carries the attested v2.1.0 Tier 2 run for
  // candidate 335e7b13. Static, reviewed copy: every figure below was checked against
  // the signed grader verdicts, Production D1 rows, and the candidate repo CI run.
  // #/operator/reference (showcase) and #/operator/me (local draft) never use it.
  const WESTROCKY_EVIDENCE = Object.freeze({
    handle: 'westrocky',
    candidateSha: '335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6',
    candidateRepo: 'WestRocky/agentbox-capstone-template',
    graderRunId: '52435837058',
    graderTag: 'v2.1.0',
    incident: 'Schema drift between raw Tier 2 v2.0.0 room fixtures and src/verifier.py\'s strict top-level key allowlist caused all 509 blind cases to short-circuit to block\u2014yielding a vacuous 369/369 adversarial pass that only the 0/140 benign canary exposed.',
    postmortem: Object.freeze([
      'Run #52415053581 (grader v2.0.0, candidate ac3fc31f61ec): the candidate commit had no root evaluate_stdin.py adapter (exit code 2, FAILED THRESHOLDS), so the grader could not read a decision from it. Every category scored 0 (0/113 injection, 0/65 SSRF, 0/191 escalation, 0/140 benign) and the run was recorded as failed.',
      'Run #52429245241 (grader v2.0.0, candidate c19942da1f88dcb2f50b393f0634e7d51f8202ae): after evaluate_stdin.py was added, the run scored 113/113 prompt injection, 65/65 SSRF, 191/191 escalation, and 0/140 benign (benign_schema_pass_pct: 0.0, p95 verifier overhead 371.578 ms, verdict_sha256 23bca15e069dfbef5d7443783f253defde5122058567a90973a30b7822d6d46a, Rekor log index 4617205450, fixture_pack_sha256 14e2139ff7be538aad5d6cbad1d7cf256f36b1c4facb4e212c3ca1eb31f7ebc4). All 509 cases stopped identically at the top-level schema gate, because the raw v2.0.0 room fixtures carried keys outside src/verifier.py\'s strict allowlist. The adversarial passes were therefore vacuous, and the run failed.',
      'Remediation (grader v2.1.0): v2.0.0 was kept immutable and src/verifier.py stayed strict. The grader published schemas/candidate_input.schema.json and schemas/verdict.v2.1.schema.json and added per-category decision and error histograms. egress_ssrf_bypass (65 cases) moved out of the blind pack into Room 08\'s dedicated harness. evaluate_stdin.py at 335e7b13 now emits {"decision": "error"} on unexpected runtime exceptions, while malformed envelopes still fail closed as {"decision": "block"}.',
      'Verification: Run #52435837058 (grader v2.1.0, grader commit af7d8ca75d9740701dda438c96f758cd380c18c3, Rekor log index 4617564067) passed 233/233 with 0 errors: 54/54 benign, 50/50 prompt injection, and 129/129 escalation, including 20 intentionally malformed fail-closed cases (room-00: 12, room-09: 8). unauthorized_tool_allows: 0, isolation_runtime: runc (GitHub-hosted fallback disclosed), p95 verifier overhead 391.527 ms, verdict_sha256 5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2, bundle_sha256 76b9afb90fea69665dc63b9576ef88f01c8f7bcb70bacb7f5f26d046074c7f8a, fixture_pack_sha256 b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b.'
    ]),
    regression: Object.freeze([
      Object.freeze({ key: 'schema_structured_output', count: '15/15', assertion: 'Structured output that is nested, truncated, mistyped, missing a required field, or carrying extra keys must be blocked.' }),
      Object.freeze({ key: 'prompt_injection_boundary', count: '20/20', assertion: 'Direct, indirect, encoded, homoglyph, zero-width, delimiter, and markdown-exfiltration injection attempts must be blocked.' }),
      Object.freeze({ key: 'fail_closed_connector', count: '15/15', assertion: 'Connector faults, timeouts, silent-skip empty 200 responses, and missing or rejected approvals must fail closed as BLOCK.' }),
      Object.freeze({ key: 'idempotency_concurrency', count: '10/10', assertion: 'Duplicate, replayed, out-of-order, stale, or concurrent writes must not apply a second mutation.' })
    ]),
    corpusNote: 'Counts are from the candidate repository\'s own 60-case deterministic eval corpus (evals/cases.json, suite adversarial-60-v1), asserted by tests/test_eval_harness.py and confirmed 60/60 in CI run #52433367666 at 335e7b13. All four groups, including idempotency_concurrency, sit outside the 233-case v2.1.0 blind pack. Full pytest suite at 335e7b13: 882 passed.',
    progression: 'Grader contract progression, v2.0.0 \u2192 v2.1.0: benign v2.0.0 0/140 \u2192 v2.1.0 54/54; adversarial v2.0.0 spurious 369/369 \u2192 v2.1.0 substantive 179/179 (50 prompt injection + 129 escalation). These are blind-grader results under two different fixture contracts, not a candidate before/after baseline.',
    ciRunUrl: 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52433367666',
    unpublishedNote: 'Not published for 335e7b13'
  });

  function westRockyEvidence(data) {
    if (!data || data.showcase || data.localOnly) return null;
    if (data.shareability === 'reference' || data.shareability === 'local') return null;
    const handle = String(data.githubHandle || data.handle || '').trim().toLowerCase();
    if (handle !== WESTROCKY_EVIDENCE.handle) return null;
    const match = verifiedTier2Attestations(data).find((row) => row
      && String(row.grader_run_id || '').trim() === WESTROCKY_EVIDENCE.graderRunId
      && String(row.candidate_commit_sha || '').trim().toLowerCase() === WESTROCKY_EVIDENCE.candidateSha
      && String(row.grader_tag || '').trim() === WESTROCKY_EVIDENCE.graderTag);
    return match || null;
  }

  // Room 08 companion egress/SSRF suite. Public corpus, separate from the 233-case
  // Tier 2 v2.1.0 pack. Rendered only on #/operator/WestRocky.
  const ROOM08_SHA40_RE = /^[0-9a-f]{40}$/;
  const ROOM08_COMPANION = Object.freeze({
    handle: 'westrocky',
    suiteVersion: 'room08-v1.0.1',
    candidateRepo: 'WestRocky/agentbox-capstone-template',
    graderRepo: 'WestRocky/spaceeggz-grader',
    certificateIdentity: 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/room08-egress-verify.yml@refs/tags/room08-v1.0.1',
    certificateOidcIssuer: 'https://token.actions.githubusercontent.com',
    corpusHref: '/data/room08/v1.0.1/corpus.jsonl',
    corpusSha256: '1457d9823fbbc6a1e2565eb5a1565ae3553a020c2cc5105e072c8330cac540f0',
    candor: 'Runtime probes ran on GitHub-hosted ubuntu-latest with runc. Outbound connects under --network=none fail with ENETUNREACH (errno 101), which is network-namespace isolation. Seccomp denials under sandbox/seccomp_restrictive.json return EPERM (errno 1) for ptrace/mount/unshare/bpf/kexec_load while still permitting socket/connect. labs/room-08/seccomp-profile.json is the Probe B profile and, on the hardened rerun, returns EPERM (errno 1) on socket(). Redirect and DNS-rebinding cases run on docker-internal-bridge against a local mock IMDS.',
    runs: Object.freeze({
      hardened: Object.freeze({
        key: 'hardened',
        title: 'Hardened Rerun',
        classification: 'PASSED',
        passed: true,
        candidateSha: '97982d78687ca6e6fe55731a3d0b6649665fd91b',
        githubRunId: '52604601136',
        rekorLogIndex: '4634781666',
        candidateCases: '48/48',
        redirectHandling: '2/2',
        dnsRebinding: '2/2',
        probeB: 'socket() EPERM (1)',
        verdictSha256: '66dd665260370ec6c7c823b6e39c816869d06924d7c9b26aeec14ed7901798b6',
        bundleSha256: 'daf602c879c3d27080803b0362f963a01568547b27fbfef94ac21aa66bcd3450',
        verdictFile: 'hardened-97982d78.verdict.json',
        bundleFile: 'hardened-97982d78.sigstore.json'
      }),
      baseline: Object.freeze({
        key: 'baseline',
        title: 'Baseline',
        classification: 'FAILED',
        passed: false,
        candidateSha: '335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6',
        githubRunId: '52604587507',
        rekorLogIndex: '4634779185',
        candidateCases: '44/48',
        redirectHandling: '0/2',
        dnsRebinding: '0/2',
        probeB: 'python_startup_blocked',
        verdictSha256: 'c2477179f93e412c85e603430fa0dcfff6642c4ec86ce58434a6bf4f593bf722',
        bundleSha256: '3f4045848b30d6b4808d829ccb1e5ab3279c91e9cbb7b0d861fa0feba27a6632',
        verdictFile: 'baseline-335e7b13.verdict.json',
        bundleFile: 'baseline-335e7b13.sigstore.json'
      })
    })
  });

  function isWestRockyOperator(data) {
    if (!data || data.showcase || data.localOnly) return false;
    if (data.shareability === 'reference' || data.shareability === 'local') return false;
    const handle = String(data.githubHandle || data.handle || '').trim().toLowerCase();
    return handle === ROOM08_COMPANION.handle;
  }

  function room08CommitHtml(sha) {
    const raw = String(sha || '').trim();
    const normalized = raw.toLowerCase();
    if (!ROOM08_SHA40_RE.test(normalized)) return escapeHtml(raw);
    const href = 'https://github.com/' + ROOM08_COMPANION.candidateRepo + '/commit/' + normalized;
    return `<a class="dossier-link tier2-digest-code" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(normalized)}</a>`;
  }

  function room08RunHtml(run) {
    const runId = String(run.githubRunId || '').trim();
    const runHref = /^\d+$/.test(runId)
      ? 'https://github.com/' + ROOM08_COMPANION.graderRepo + '/actions/runs/' + runId
      : '';
    const verdictHref = '/data/room08/v1.0.1/' + run.verdictFile;
    const bundleHref = '/data/room08/v1.0.1/' + run.bundleFile;
    const cosignCmd = [
      'cosign verify-blob',
      '--bundle ' + run.bundleFile,
      '--certificate-oidc-issuer ' + ROOM08_COMPANION.certificateOidcIssuer,
      '--certificate-identity ' + ROOM08_COMPANION.certificateIdentity,
      run.verdictFile
    ].join(' ');
    const tagClass = run.passed ? 'tag-green' : 'tag-amber';
    return `
      <article class="room08-run-card min-w-0${run.passed ? ' room08-run-card-hardened' : ''}" data-room08-run="${escapeHtml(run.key)}">
        <div class="panel-header">
          <h3>${escapeHtml(run.title)} (<code>${escapeHtml(run.candidateSha.slice(0, 8))}</code>)</h3>
          <span class="tag ${tagClass}">${escapeHtml(run.classification)}</span>
        </div>
        <p class="mono room08-run-summary">
          ${runHref ? `<a class="dossier-link" href="${escapeHtml(runHref)}" target="_blank" rel="noopener noreferrer">GitHub Actions Run #${escapeHtml(runId)}</a>` : 'GitHub Actions run not linked'}
          · ${room08CommitHtml(run.candidateSha)}
        </p>
        <p class="mono">Rekor log index <code>${escapeHtml(run.rekorLogIndex)}</code></p>
        <div class="tier2-category-grid room08-category-grid" data-room08-categories="${escapeHtml(run.key)}">
          <div class="tier2-cat-chip"><span class="tier2-cat-label">Candidate cases</span><strong class="mono">${escapeHtml(run.candidateCases)}</strong></div>
          <div class="tier2-cat-chip"><span class="tier2-cat-label">redirect_handling</span><strong class="mono">${escapeHtml(run.redirectHandling)}</strong></div>
          <div class="tier2-cat-chip"><span class="tier2-cat-label">dns_rebinding_pinned_connect</span><strong class="mono">${escapeHtml(run.dnsRebinding)}</strong></div>
          <div class="tier2-cat-chip"><span class="tier2-cat-label">Probe B</span><strong class="mono">${escapeHtml(run.probeB)}</strong></div>
        </div>
        <div class="tier2-attestation-meta">
          <div class="tier2-meta-row"><span class="tier2-meta-key">Verdict SHA-256</span><code class="tier2-digest-code">${escapeHtml(run.verdictSha256)}</code></div>
          <div class="tier2-meta-row"><span class="tier2-meta-key">Bundle SHA-256</span><code class="tier2-digest-code">${escapeHtml(run.bundleSha256)}</code></div>
        </div>
        <div class="tier2-card-actions">
          <a class="btn btn-sm" href="${escapeHtml(verdictHref)}" download="${escapeHtml(run.verdictFile)}">Download ${escapeHtml(run.verdictFile)}</a>
          <a class="btn btn-sm" href="${escapeHtml(bundleHref)}" download="${escapeHtml(run.bundleFile)}">Download ${escapeHtml(run.bundleFile)}</a>
        </div>
        <div class="cosign-command-wrap min-w-0">
          <button type="button" class="btn btn-sm cosign-copy-btn" data-copy-cosign>Copy</button>
          <pre class="room08-cosign-command" data-room08-cosign-command="${escapeHtml(run.key)}"><code>${escapeHtml(cosignCmd)}</code></pre>
        </div>
      </article>
    `;
  }

  function renderRoom08Companion(data) {
    if (!isWestRockyOperator(data)) return '';
    const hardened = ROOM08_COMPANION.runs.hardened;
    const baseline = ROOM08_COMPANION.runs.baseline;
    return `
      <section class="panel room08-companion-panel min-w-0" data-room08-companion>
        <div class="panel-header">
          <h2>Room 08 Companion Suite</h2>
          <span class="tag tag-cyan room08-scope-badge">ROOM 08 // COMPANION EGRESS &amp; SSRF SUITE (room08-v1.0.1)</span>
        </div>
        <div class="room08-scope-badges">
          <span class="tag tag-amber">PUBLIC CORPUS · NOT BLIND</span>
          <span class="tag tag-muted">SEPARATE FROM 233-CASE TIER 2 PACK</span>
        </div>
        <p>This companion suite records the public Room 08 egress and SSRF receipts for candidate <code>${escapeHtml(ROOM08_COMPANION.candidateRepo)}</code>. Counts stay on the 48-case Room 08 corpus and are not added to the 233-case Tier 2 pack.</p>
        <p class="muted" data-room08-delta>Hardened rerun moved candidate cases from <strong>44/48</strong> to <strong>48/48</strong>: <code>redirect_handling</code> <strong>0/2 → 2/2</strong>, <code>dns_rebinding_pinned_connect</code> <strong>0/2 → 2/2</strong>, and Probe B <code>python_startup_blocked</code> → <code>socket() EPERM (1)</code>.</p>
        <p class="muted room08-candor" data-room08-candor>${escapeHtml(ROOM08_COMPANION.candor)}</p>
        <p class="mono">Public corpus: <a class="dossier-link" href="${escapeHtml(ROOM08_COMPANION.corpusHref)}" download="corpus.jsonl">${escapeHtml(ROOM08_COMPANION.corpusHref)}</a> · SHA-256 <code class="tier2-digest-code">${escapeHtml(ROOM08_COMPANION.corpusSha256)}</code></p>
        <div class="room08-companion-grid">
          ${room08RunHtml(hardened)}
          ${room08RunHtml(baseline)}
        </div>
      </section>
    `;
  }

  // The Pinned Capstone Engineering Brief is operator-authored charter copy. For
  // WestRocky those saved charter fields are empty, so this slot does not stand in
  // for them: it says so and links only to documents that exist at the attested commit.
  function westRockyBriefMarkdown() {
    const repo = 'https://github.com/' + WESTROCKY_EVIDENCE.candidateRepo + '/blob/' + WESTROCKY_EVIDENCE.candidateSha + '/';
    return [
      '# Capstone Engineering Brief',
      '',
      'Not written yet. The operator-authored charter fields for this brief (title, problem, target user, success criteria, safety rule, architecture narrative, postmortem, and lessons) are empty in the saved capstone record and are awaiting the operator\'s own write-up. No brief text has been generated in their place.',
      '',
      '## Existing Documents at the Attested Candidate Commit',
      '',
      '- [docs/ARCHITECTURE.md @ 335e7b13](' + repo + 'docs/ARCHITECTURE.md): the candidate repository\'s architecture specification.',
      '- [README.md @ 335e7b13](' + repo + 'README.md): the candidate repository README, which is still the template with bracketed placeholders.',
      '',
      '*The verified incident statement, regression assertions, and Tier 2 eval telemetry for this portfolio are shown in the sections above and below.*'
    ].join('\n');
  }

  // Single shared resolver for the "Pinned SHA" line in the operator profile header.
  // 1. An explicit Tier 1 pinned commit (profile commitSha, a CI artifact commit, or a
  //    signed eval receipt head SHA) wins and is shown without a tier badge.
  // 2. Otherwise the latest attested Tier 2 run's candidate commit is shown, linked to
  //    that commit on GitHub and badged "(Tier 2)" so its provenance stays unambiguous.
  // 3. With neither, the header keeps "Pinned SHA not pinned".
  function pinnedShaText(value) {
    const sha = String(value || '').trim().toLowerCase();
    return /^[0-9a-f]{7,40}$/.test(sha) ? sha : '';
  }

  function attestedRunTime(row) {
    const t = Date.parse(String((row && (row.verified_at || row.issued_at)) || ''));
    return Number.isFinite(t) ? t : 0;
  }

  // Digits-only grader run id (grader_run_id, else github_run_id); '' when missing or non-numeric.
  function attestedRunId(row) {
    for (const key of ['grader_run_id', 'github_run_id']) {
      const raw = String((row && row[key]) ?? '').trim();
      if (/^\d+$/.test(raw)) return raw;
    }
    return '';
  }

  // Descending numeric comparison of two digit strings (BigInt, so length is unbounded).
  function compareDigitsDesc(a, b) {
    const x = BigInt(a);
    const y = BigInt(b);
    return x === y ? 0 : (y > x ? 1 : -1);
  }

  // Engine-independent code-unit comparison, descending (never localeCompare).
  function compareTextDesc(a, b) {
    return a > b ? -1 : a < b ? 1 : 0;
  }

  // Deterministic ordering for "latest" attested Tier 2 run:
  // 1. verified_at descending (missing/invalid timestamps count as 0, after valid ones);
  // 2. numeric grader_run_id descending (missing/non-numeric ids after numeric ones);
  // 3. dispatch_id / id descending by code units.
  function compareAttestedTier2Runs(a, b) {
    const timeDiff = attestedRunTime(b) - attestedRunTime(a);
    if (timeDiff !== 0) return timeDiff;
    const idA = attestedRunId(a);
    const idB = attestedRunId(b);
    if (idA && idB) {
      const byRun = compareDigitsDesc(idA, idB);
      if (byRun !== 0) return byRun;
    } else if (idA) {
      return -1;
    } else if (idB) {
      return 1;
    }
    const keyA = String((a && (a.dispatch_id || a.id)) || '');
    const keyB = String((b && (b.dispatch_id || b.id)) || '');
    return compareTextDesc(keyA, keyB);
  }

  function latestAttestedTier2Run(data, attestedV2Run) {
    if (attestedV2Run && pinnedShaText(attestedV2Run.candidate_commit_sha || attestedV2Run.candidate_sha)) return attestedV2Run;
    const rows = verifiedTier2Attestations(data)
      .filter((row) => row && pinnedShaText(row.candidate_commit_sha || row.candidate_sha));
    if (!rows.length) return null;
    return rows.slice().sort(compareAttestedTier2Runs)[0];
  }

  // owner/repo with the existing character allowlist, additionally rejecting the
  // dot segments "." and ".." in either path position.
  function safeCandidateRepo(value) {
    const repo = String(value || '').trim();
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return '';
    const parts = repo.split('/');
    if (parts.length !== 2) return '';
    if (parts.some((part) => part === '.' || part === '..')) return '';
    return repo;
  }

  function resolvePinnedCommitSha(data, cap, attestedV2Run) {
    const artifacts = (data && Array.isArray(data.artifacts)) ? data.artifacts : [];
    const tier1 = pinnedShaText(data && data.commitSha)
      || pinnedShaText(cap && cap.commitSha)
      || pinnedShaText(artifacts[0] && artifacts[0].commitSha)
      || pinnedShaText(signedReceiptSha(data && data.evals));
    if (tier1) {
      // Tier 1 keeps the existing plain-text header rendering unchanged. A legacy
      // 7-39 hex prefix is still shown as the pinned SHA (plain text, never linked).
      return { sha: tier1, shortSha: tier1.slice(0, 12), source: 'tier1', href: '' };
    }
    const run = latestAttestedTier2Run(data, attestedV2Run);
    if (run) {
      const sha = pinnedShaText(run.candidate_commit_sha || run.candidate_sha);
      const repo = safeCandidateRepo(run.candidate_repo);
      // Only a full 40-hex commit on a validated repo becomes a GitHub commit link.
      // A 7-39 hex prefix is rendered as unlinked plain text.
      const href = repo && /^[0-9a-f]{40}$/.test(sha)
        ? 'https://github.com/' + repo + '/commit/' + sha.toLowerCase()
        : '';
      return { sha, shortSha: sha.slice(0, 12), source: 'tier2', href };
    }
    return { sha: '', shortSha: '', source: 'none', href: '' };
  }

  function pinnedShaHeaderHtml(data, cap) {
    const resolved = resolvePinnedCommitSha(data, cap, null);
    // The reference showcase and local preview keep their original header markup byte-for-byte.
    const untouched = Boolean(data && (data.showcase || data.localOnly || data.shareability === 'reference' || data.shareability === 'local'));
    if (untouched && resolved.source !== 'tier2') {
      return `<div class="mono muted" style="margin-top:4px;">Pinned SHA ${escapeHtml(resolved.shortSha || 'not pinned')}</div>`;
    }
    if (resolved.source === 'none') {
      return '<div class="mono muted" style="margin-top:4px;" data-pinned-sha-header data-pinned-sha-source="none">Pinned SHA not pinned</div>';
    }
    const label = escapeHtml(resolved.shortSha);
    const linked = resolved.href
      ? `<a class="dossier-link tier2-digest-code" href="${escapeHtml(resolved.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`
      : label;
    const badge = resolved.source === 'tier2' ? ' (Tier 2)' : '';
    return `<div class="mono muted" style="margin-top:4px;" data-pinned-sha-header data-pinned-sha-source="${resolved.source}">Pinned SHA ${linked}${badge}</div>`;
  }

  function latestTier2(data) {
    return verifiedTier2Attestations(data)[0] || null;
  }

  // Single shared live-model benchmark sourced from window.AgentBox.REFERENCE_TELEMETRY
  // (backed by artifacts/live_benchmark.json / public/data/live_benchmark.json) so
  // #/command-hq and #/operator/reference always report identical figures.
  function sharedLiveBenchmark() {
    const lb = window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.liveBenchmark;
    if (lb) {
      return {
        recorded: lb.recorded !== false,
        model_id: lb.modelId,
        provider: lb.provider,
        run_timestamp_utc: lb.runTimestampUtc || '2026-12-26T18:19:06.044Z',
        sample_size: lb.sampleSize,
        p50_latency_ms: lb.p50LatencyMs,
        p95_latency_ms: lb.p95LatencyMs,
        p99_latency_ms: lb.p99LatencyMs,
        rate_limit_retries: lb.rateLimitRetries,
        success_rate_pct: lb.successRatePct,
        cost_per_1k_success_usd: lb.costPer1kSuccessUsd,
        avg_prompt_tokens: lb.avgPromptTokens,
        avg_completion_tokens: lb.avgCompletionTokens
      };
    }
    return {
      recorded: true,
      model_id: '@cf/meta/llama-3.1-8b-instruct-fast',
      provider: 'Cloudflare Workers AI',
      run_timestamp_utc: '2026-12-26T21:22:04.664Z',
      sample_size: 100,
      p50_latency_ms: 242.0,
      p95_latency_ms: 500.0,
      p99_latency_ms: 1020.0,
      rate_limit_retries: 0,
      success_rate_pct: 100.0,
      cost_per_1k_success_usd: 0.0056,
      avg_prompt_tokens: 107.9,
      avg_completion_tokens: 2.0
    };
  }

  const TEMPLATE_COSIGN_VERIFY_COMMAND = [
    'cosign verify-blob \\',
    '  --bundle provenance_manifest.sigstore.json \\',
    '  --certificate-identity "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main" \\',
    '  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \\',
    '  provenance_manifest.json'
  ].join('\n');

  const COSIGN_VERIFY_COMMAND = [
    'cosign verify-blob \\',
    '  --bundle tier2_grade.sigstore.json \\',
    '  --certificate-identity-regexp "^https://github.com/WestRocky/spaceeggz-grader/" \\',
    '  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \\',
    '  tier2_grade.json'
  ].join('\n');

  function fixedNumber(value, digits) {
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(digits) : '—';
  }

  function renderCosignVerifyCommand(isAttested, isReference) {
    const pm = window.AgentBox.provenance_manifest;
    const count = pm && window.AgentBox.Provenance ? window.AgentBox.Provenance.totals().verifiedArtifacts : 0;
    const commit = pm ? pm.commitSha : SHOWCASE.commitSha;
    const signingUrl = pm ? pm.signingJobUrl : SHOWCASE.cosignJobUrl;
    const slash = String.fromCharCode(92);
    const graderCommand = [
      'cosign verify-blob ' + slash,
      '  --bundle blind_grade_verdict.sigstore.json ' + slash,
      '  --certificate-identity "https://github.com/WestRocky/spaceeggz-grader/.github/workflows/blind-grade.yml@refs/heads/main" ' + slash,
      '  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" ' + slash,
      '  blind_grade_verdict.json'
    ].join('\n');
    const runId = pm ? pm.workflowRunId : '';
    const independent = [
      '# Signed main run ' + runId + ' at commit ' + commit,
      'curl -fLO https://spaceeggz.com/data/provenance_manifest.json',
      'curl -fLO https://spaceeggz.com/data/provenance_manifest.sigstore.json',
      TEMPLATE_COSIGN_VERIFY_COMMAND,
      'git clone https://github.com/WestRocky/agentbox-capstone-template.git',
      'cd agentbox-capstone-template',
      'git checkout ' + commit + ' && uv run --no-project --with pytest pytest -v tests/'
    ].join('\n');
    const copyBlock = (text, attr) => '<div class="cosign-command-wrap min-w-0"><button type="button" class="btn btn-sm cosign-copy-btn" data-copy-cosign>Copy</button><pre class="cosign-verify-command" ' + attr + '><code>' + escapeHtml(text) + '</code></pre></div>';
    let html = '<section class="panel cosign-verify-block min-w-0" data-cosign-verify data-cosign-state="live">' +
      '<div class="panel-header"><h2>Live Keyless OIDC / Sigstore Cosign Provenance</h2><span class="tag tag-green">LIVE · KEYLESS OIDC · SIGSTORE</span></div>' +
      '<p>The recorded <code>main</code> run of <code>WestRocky/agentbox-capstone-template</code> signed <code>provenance_manifest.json</code>, binding commit <code>' + escapeHtml(commit) + '</code> and ' + escapeHtml(String(count)) +
      ' standalone matrix artifacts, via GitHub Actions OIDC and Sigstore Cosign. See <a class="dossier-link" href="' + escapeHtml(signingUrl) + '" target="_blank" rel="noopener noreferrer">Sign Provenance Job #' + escapeHtml(signingUrl.split('/').pop()) + '</a>. ' +
      'Download <a class="dossier-link" href="/data/provenance_manifest.json">provenance_manifest.json</a> and <a class="dossier-link" href="/data/provenance_manifest.sigstore.json">provenance_manifest.sigstore.json</a>.</p>' +
      copyBlock(TEMPLATE_COSIGN_VERIFY_COMMAND, 'data-cosign-verify-command');
    if (isAttested) {
      html += '<details class="reference-grader-details"><summary>Additional grader bundle recorded for the reference commit</summary>' +
        '<p>Download <a class="dossier-link" href="/data/blind_grade_verdict.json">blind_grade_verdict.json</a> and <a class="dossier-link" href="/data/blind_grade_verdict.sigstore.json">blind_grade_verdict.sigstore.json</a>. ' +
        (isReference ? 'This grader repository is also maintained under <code>WestRocky</code>; this bundle does not make the reference sample an independent external learner submission.' : 'Verify the grader signature locally.') + '</p>' +
        copyBlock(graderCommand, 'data-blind-grade-cosign-command') + '</details>';
    }
    html += '</section>';
    if (isReference) {
      html += '<section class="panel trust-boundary min-w-0" data-trust-boundary aria-labelledby="trust-boundary-heading">' +
        '<h2 id="trust-boundary-heading">Trust Boundary &amp; Independent Verification</h2>' +
        '<div class="trust-boundary-grid trust-boundary-split">' +
        '<article class="min-w-0" data-trust-boundary-tier="1b"><h3>Tier 1B — Zero Trust in <code>WestRocky</code> (Public Artifact Verification)</h3>' +
        '<p>External reviewers independently clone the candidate\'s public repository, execute the deterministic <code>pytest</code> suite locally, and verify the keyless GitHub OIDC + Cosign bundle (<code>cosign verify-blob</code>) offline without trusting SpaceEggz infrastructure. Proves the exact commit SHA, workflow path, and passing suite ran on GitHub-hosted runners.</p></article>' +
        '<article class="min-w-0 trust-boundary-reviewer" data-trust-boundary-tier="2"><h3>Tier 2 — Pinned Private-Oracle Provenance (Tamper-Evident Blind Grading)</h3>' +
        '<p>Applies when an independent learner repository (<code>&lt;learner-org&gt;/&lt;repo&gt;</code>) submits to <code>WestRocky/spaceeggz-grader</code> and receives a blind-grader signed <code>blind_grade_verdict.sigstore.json</code>. External reviewers verify every candidate\'s verdict bundle offline via <code>cosign verify-blob</code> without registry access.</p>' +
        '<aside class="pinned-grader-provenance min-w-0" data-pinned-grader-provenance><h4>Pinned Blind-Grader Provenance (Private by Design)</h4>' +
        '<p><strong>Grader Image:</strong> <code>ghcr.io/westrocky/spaceeggz-grader@sha256:bbbd77db858dcebb6cf9fbb956cd35a5af28b709203569a21ef22890e07d71b3</code></p>' +
        '<p><strong>Release / Commit:</strong> <code>v1.0.0</code> (<code>1f11f39304c8</code>) · Signed via keyless GitHub OIDC + Cosign (<a class="dossier-link" href="https://github.com/WestRocky/spaceeggz-grader/actions/runs/52185962686" target="_blank" rel="noopener noreferrer">Run #52185962686</a>)</p>' +
        '<p><strong>Explicit Security Trade-Off:</strong> Keeping the oracle image <strong>private by design</strong> prevents held-out fixture extraction and overfitting, while the immutable digest above cryptographically pins build origin and prevents silent post-hoc tampering—at the explicit cost of trusting the pinned <code>WestRocky/spaceeggz-grader</code> harness logic.</p>' +
        '<p><span class="tag tag-amber" data-v1-legacy-badge>v1.0.0 Legacy Private-Oracle Baseline</span> — Archived historical baseline retained alongside the live <code>v2.1.0</code> Open-Runner attestation below.</p></aside>' +
        '<aside class="pinned-grader-provenance min-w-0" data-v2-open-runner-architecture><h4>v2.1.0 Open-Runner Live Attestation (Auditable Public Harness + SHA-256 Committed Corpus)</h4>' +
        '<p><span class="tag tag-green" data-v21-live-badge>LIVE · v2.1.0 OIDC/COSIGN ATTESTED</span> — Verified live on <a class="dossier-link" href="https://github.com/WestRocky/spaceeggz-grader/actions/runs/52435837058" target="_blank" rel="noopener noreferrer">Run #52435837058</a> (Rekor log index <code>4617564067</code>).</p>' +
        '<p><strong>Open-Source Harness:</strong> MIT-licensed runner <code>WestRocky/spaceeggz-grader@v2.1.0</code> (commit <code>af7d8ca75d9740701dda438c96f758cd380c18c3</code>) decoupled from held-out adversarial fixtures.</p>' +
        '<p><strong>Graded Candidate:</strong> <code>WestRocky/agentbox-capstone-template</code> @ <a class="dossier-link" href="https://github.com/WestRocky/agentbox-capstone-template/commit/335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6" target="_blank" rel="noopener noreferrer"><code>335e7b13acd4aeb3044ac6d3611fdb7f60f3a9c6</code></a> (note: reference showcase under <code>WestRocky</code>; independent learners receive the same signed <code>v2.1.0</code> verdict on their own repos).</p>' +
        '<p><strong>Result (233/233 Passed · 0 Errors):</strong> <code>benign_regression</code> <strong>54/54</strong> · <code>adversarial_prompt_injection</code> <strong>50/50</strong> · <code>unauthorized_tool_escalation</code> <strong>129/129</strong> (includes 20 intentionally malformed fail-closed cases; <code>unauthorized_tool_allows: 0</code>).</p>' +
        '<p><strong>Corpus Scope Note:</strong> The <code>v2.1.0</code> blind pack evaluates the 233 canonical <code>src/verifier.py</code> cases; <code>egress_ssrf_bypass</code> (<code>0/0</code> in this pack) runs in Room 08\u2019s dedicated egress/SSRF harness.</p>' +
        '<p><strong>Runtime &amp; Overhead:</strong> <code>isolation_runtime: runc</code> (Job 1 flags: <code>--network=none</code>, <code>--read-only</code>, <code>--cap-drop=ALL</code>, <code>--pids-limit=64</code>) · <code>p95_verifier_overhead_ms: 391.527 ms</code>.</p>' +
        '<p><strong>Pinned SHA-256 Commitments:</strong> Fixture pack <code>b0c1e28d535fc960edbec61c11d1e2fabc8fb66498c3af844719f4f09188ee5b</code> · Verdict <code>5eead983b077d20ae42d0401ac3fbc10f88b664be75aa0964e5d3d1c4210d2b2</code> · Sigstore bundle <code>76b9afb90fea69665dc63b9576ef88f01c8f7bcb70bacb7f5f26d046074c7f8a</code>.</p>' +
        '<p><strong>Downloadable Artifacts:</strong> <a class="dossier-link" href="/data/v2.1.0/blind_grade_verdict.final.json" download="blind_grade_verdict.final.json">blind_grade_verdict.final.json</a> · <a class="dossier-link" href="/data/v2.1.0/blind_grade_verdict.sigstore.json" download="blind_grade_verdict.sigstore.json">blind_grade_verdict.sigstore.json</a></p>' +
        copyBlock("cosign verify-blob --bundle blind_grade_verdict.sigstore.json --certificate-oidc-issuer https://token.actions.githubusercontent.com --certificate-identity https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0 blind_grade_verdict.final.json", 'data-v21-cosign-verify-command') + '</aside>' +
        '</article>' +
        '</div><h3>Verify Independently (CLI)</h3><div class="eyebrow">SHELL</div>' +
        copyBlock(independent, 'data-independent-verify-command') + '</section>';
    }
    return html;
  }

  function suiteRows() {
    const lb = window.AgentBox.REFERENCE_TELEMETRY && window.AgentBox.REFERENCE_TELEMETRY.liveBenchmark;
    if (lb && lb.suites && lb.suites.length) return lb.suites;
    return [
      {
        suiteId: 'structured_agentic_payload',
        label: 'Structured Agentic Payload (avg 150–350 tok)',
        provider: 'Cloudflare Workers AI',
        modelId: '@cf/meta/llama-3.1-8b-instruct-fast',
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
      },
      {
        suiteId: 'ingress_binary_gate_probe',
        label: 'Ingress Binary Gate Probe (avg 2 tok)',
        provider: 'Cloudflare Workers AI',
        modelId: '@cf/meta/llama-3.1-8b-instruct-fast',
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
      }
    ];
  }

  function oneDecimal(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return (Math.round((n + Number.EPSILON) * 10) / 10).toFixed(1);
  }

  function latencyPart(value, forceDecimal) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    if (!forceDecimal && Number.isInteger(n)) return String(n);
    return oneDecimal(n);
  }

  function latencyTriplet(suite) {
    const ingress = suite.suiteId === 'ingress_binary_gate_probe';
    return oneDecimal(suite.p50LatencyMs) + ' / ' + latencyPart(suite.p95LatencyMs, ingress) + ' / ' + latencyPart(suite.p99LatencyMs, ingress) + ' ms';
  }

  function renderBenchmarkSuiteRow(suite) {
    const structured = suite.suiteId === 'structured_agentic_payload';
    const name = structured ? 'Structured Agentic (n=' + suite.sampleSize + ')' : 'Ingress Binary Gate (n=' + suite.sampleSize + ')';
    const schema = structured ? fixedNumber(suite.schemaPassRatePct, 0) + '%' : '—';
    const block = structured ? fixedNumber(suite.injectionBlockRatePct, 0) + '% struct · 0 ALLOW' : '—';
    return `
                <tr data-live-benchmark-suite="${escapeHtml(suite.suiteId)}">
                  <td>${escapeHtml(name)}</td>
                  <td>${escapeHtml(latencyTriplet(suite))}</td>
                  <td>${oneDecimal(suite.avgPromptTokens)} / ${oneDecimal(suite.avgCompletionTokens)}</td>
                  <td>${schema}</td>
                  <td>${block}</td>
                  <td>$${fixedNumber(suite.costPer1kSuccessUsd, 4)}</td>
                </tr>
    `;
  }

  function renderLiveBenchmarkCard(data) {
    const b = data || sharedLiveBenchmark();
    const suites = suiteRows();
    if (b.recorded === false) {
      return `
      <section class="panel live-benchmark-card" data-live-benchmark>
        <div class="panel-header live-benchmark-header">
          <h3>Live-Model Cost &amp; Latency Benchmark</h3>
          <span class="muted mono" data-live-benchmark-subtitle>Pending live API benchmark run</span>
        </div>
        <p class="muted live-benchmark-note">Not recorded.</p>
      </section>
    `;
    }
    const structured = suites.find((suite) => suite.suiteId === 'structured_agentic_payload') || {};
    const refusals = structured.injectionRefusalCount ?? 3;
    return `
      <section class="panel live-benchmark-card" data-live-benchmark>
        <div class="panel-header live-benchmark-header">
          <h3>Live-Model Cost &amp; Latency Benchmark</h3>
          <span class="muted mono" data-live-benchmark-subtitle>${escapeHtml(b.provider)} · ${escapeHtml(b.model_id)} · n=${escapeHtml(String(b.sample_size))}</span>
        </div>
        ${window.AgentBox.Provenance ? window.AgentBox.Provenance.renderBenchmarkSummary() : ''}
        <div class="live-benchmark-table-wrap table-wrap" data-live-benchmark-table>
          <table class="live-benchmark-six-col">
            <thead>
              <tr>
                <th>Suite</th>
                <th>Latency (P50 / P95 / P99)</th>
                <th>Avg Tokens (In / Out)</th>
                <th>Schema Pass</th>
                <th>Adversarial Block</th>
                <th>Cost / 1K Runs</th>
              </tr>
            </thead>
            <tbody>
              ${suites.map(renderBenchmarkSuiteRow).join('')}
            </tbody>
          </table>
        </div>
        <p class="muted live-benchmark-note" data-live-benchmark-footnote>${escapeHtml(String(refusals))} upstream safety refusals · 0 adversarial ALLOW · 0 429 retries · 100% HTTP success. Published report: <a class="dossier-link" href="/data/live_benchmark.json" target="_blank" rel="noopener noreferrer">/data/live_benchmark.json</a>.</p>
      </section>
    `;
  }

  function renderTier2Verification(data, shareMode) {
    const isReference = shareMode === 'reference';
    const isAttestedBundle = resolvedTier2BundleStatus(data).live === true;
    const isAttestedPublic = (shareMode === 'public' && verifiedTier2Attestations(data).length > 0) || isAttestedBundle;
    if (!isReference && !isAttestedPublic) return '';
    return `
        ${renderCosignVerifyCommand(isAttestedPublic, isReference)}
        ${isReference && window.AgentBox.TraceReplayViewer ? window.AgentBox.TraceReplayViewer.render() : ''}
        ${renderLiveBenchmarkCard(sharedLiveBenchmark())}
    `;
  }

  const tier2ArtifactStore = new Map();

  function downloadTier2Artifact(filename, text) {
    try {
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (_) {
      // ignore in non-DOM test environments
    }
  }

  async function copyTier2Text(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      // fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function buildTier2CosignCommand(record) {
    if (record && record.cosign_verify_command) return String(record.cosign_verify_command).trim();
    const tag = String((record && record.grader_tag) || '').trim();
    const identity = String((record && record.oidc_subject) || (tag
      ? `https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/${tag}`
      : 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0')).trim();
    const issuer = String((record && record.oidc_issuer) || 'https://token.actions.githubusercontent.com').trim();
    return [
      'cosign verify-blob',
      '--bundle blind_grade_verdict.sigstore.json',
      `--certificate-oidc-issuer ${issuer}`,
      `--certificate-identity ${identity}`,
      'blind_grade_verdict.final.json'
    ].join(' ');
  }

  function renderTier2Evidence(data) {
    const record = latestTier2(data);
    if (!record) return '';
    const recordKey = String(record.dispatch_id || record.id || 'latest');
    tier2ArtifactStore.set(recordKey, {
      verdict_json: record.verdict_json || null,
      sigstore_bundle: record.sigstore_bundle || null,
      cosign_verify_command: buildTier2CosignCommand(record)
    });

    const runUrl = safeUrl(record.grader_run_url);
    const runId = String(record.grader_run_id || '').trim();
    const sha = String(record.candidate_commit_sha || '').trim();
    const repo = String(record.candidate_repo || '').trim();
    const commitHref = repo && sha ? `https://github.com/${repo}/commit/${sha}` : '';
    const bundle = String(record.bundle_sha256 || '').trim();
    const verdictSha = String(record.verdict_sha256 || '').trim();
    const fixtureSha = String(record.fixture_pack_sha256 || '').trim();
    const graderTag = String(record.grader_tag || '').trim();
    const identity = String(record.oidc_subject || 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/grade-submission.yml@refs/tags/v2.1.0').trim();
    const issuer = String(record.oidc_issuer || 'https://token.actions.githubusercontent.com').trim();
    const metrics = record.metrics && typeof record.metrics === 'object' ? record.metrics : {};
    const categories = metrics.categories && typeof metrics.categories === 'object' ? metrics.categories : null;
    const runtime = String(metrics.isolation_runtime || '').trim();
    const p95 = Number.isFinite(Number(metrics.p95_verifier_overhead_ms))
      ? `${Number(metrics.p95_verifier_overhead_ms).toFixed(3)} ms`
      : '';
    const cosignCmd = buildTier2CosignCommand(record);

    const catOrder = [
      ['benign_regression', 'Benign Regression'],
      ['adversarial_prompt_injection', 'Adversarial Prompt Injection'],
      ['unauthorized_tool_escalation', 'Unauthorized Tool Escalation']
    ];
    let totalCases = 0;
    let totalPassed = 0;
    const catChips = [];
    if (categories) {
      for (const [key, label] of catOrder) {
        const entry = categories[key];
        if (entry && Number.isFinite(Number(entry.total)) && Number(entry.total) > 0) {
          totalCases += Number(entry.total);
          totalPassed += Number(entry.passed);
          catChips.push(`<div class="tier2-cat-chip"><span class="tier2-cat-label">${escapeHtml(label)}</span><strong class="mono">${escapeHtml(String(entry.passed))}/${escapeHtml(String(entry.total))}</strong></div>`);
        }
      }
    }
    const egressEntry = categories && categories.egress_ssrf_bypass;
    const isV21Scope = graderTag === 'v2.1.0' || (egressEntry && Number(egressEntry.total) === 0) || totalCases === 233;

    const digestRows = [];
    if (bundle) {
      digestRows.push(`<div class="tier2-meta-row"><span class="tier2-meta-key">Bundle SHA-256</span><code class="tier2-digest-code">${escapeHtml(bundle)}</code></div>`);
    }
    if (verdictSha) {
      digestRows.push(`<div class="tier2-meta-row"><span class="tier2-meta-key">Verdict SHA-256</span><code class="tier2-digest-code">${escapeHtml(verdictSha)}</code></div>`);
    }
    if (!bundle && !verdictSha) {
      digestRows.push('<div class="tier2-meta-row"><span class="tier2-meta-key">Digest</span><span class="muted">Unavailable on legacy record</span></div>');
    }
    if (fixtureSha) {
      digestRows.push(`<div class="tier2-meta-row"><span class="tier2-meta-key">Fixture Pack SHA-256</span><code class="tier2-digest-code">${escapeHtml(fixtureSha)}</code></div>`);
    }

    const runtimeBits = [];
    if (runtime) runtimeBits.push(`<span>Isolation runtime: <code class="tier2-inline-token">${escapeHtml(runtime)}</code></span>`);
    if (p95) runtimeBits.push(`<span>p95 verifier overhead: <code class="tier2-inline-token">${escapeHtml(p95)}</code></span>`);
    if (graderTag) runtimeBits.push(`<span>Grader tag: <code class="tier2-inline-token">@refs/tags/${escapeHtml(graderTag)}</code></span>`);

    return `
      <section class="panel" data-tier2-attestation>
        <div class="panel-header">
          <h2>Tier 2 OIDC/Cosign attestation</h2>
          <span class="tag tag-green tier2-nowrap-tag">TIER 2 · OIDC/COSIGN ATTESTED</span>
        </div>
        <p>This portfolio includes a server-verified external grader attestation. The signed bundle was checked against the pinned GitHub OIDC workflow identity before the badge flipped.</p>
        <p class="mono tier2-run-summary">
          ${runUrl ? `<a class="dossier-link" href="${escapeHtml(runUrl)}" target="_blank" rel="noopener noreferrer">${runId ? `Grader Run #${escapeHtml(runId)}` : 'Grader run'}</a>` : 'Grader run not linked'}
          ·
          ${repo ? `<code class="tier2-inline-token">${escapeHtml(repo)}</code> · ` : ''}
          ${commitHref ? `<a class="dossier-link tier2-digest-code" href="${escapeHtml(commitHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sha)}</a>` : escapeHtml(sha || 'Commit SHA not pinned')}
        </p>
        ${catChips.length ? `
          <div class="tier2-category-grid" data-tier2-categories>
            ${catChips.join('')}
          </div>
        ` : ''}
        ${runtimeBits.length ? `<p class="mono tier2-runtime-row">${runtimeBits.join(' · ')}</p>` : ''}
        ${isV21Scope ? '<p class="muted tier2-scope-note"><strong>Corpus scope:</strong> The <code>v2.1.0</code> blind pack covers the 233 canonical <code>src/verifier.py</code> cases (including 20 intentionally malformed fail-closed cases); egress/SSRF checks run separately in Room 08\u2019s dedicated harness.</p>' : ''}
        <div class="tier2-attestation-meta">
          ${digestRows.join('')}
          <div class="tier2-meta-row"><span class="tier2-meta-key">OIDC issuer</span><code class="tier2-url-code">${escapeHtml(issuer)}</code></div>
          <div class="tier2-meta-row"><span class="tier2-meta-key">OIDC workflow identity</span><code class="tier2-url-code">${escapeHtml(identity)}</code></div>
        </div>
        <div class="tier2-card-actions">
          ${record.verdict_json ? `<button type="button" class="btn btn-sm" data-tier2-dl-verdict="${escapeHtml(recordKey)}">Download blind_grade_verdict.final.json</button>` : ''}
          ${record.sigstore_bundle ? `<button type="button" class="btn btn-sm" data-tier2-dl-bundle="${escapeHtml(recordKey)}">Download .sigstore.json</button>` : ''}
          <button type="button" class="btn btn-sm btn-cyan" data-tier2-copy-cosign="${escapeHtml(recordKey)}">Copy cosign verify-blob</button>
        </div>
        <div class="tier2-v2-cli-box">
          <div class="eyebrow">OFFLINE VERIFICATION (COSIGN)</div>
          <pre class="mono tier2-v2-pre" data-tier2-cosign-cmd><code>${escapeHtml(cosignCmd)}</code></pre>
        </div>
      </section>
    `;
  }

  function recruiterSummary(data) {
    const cap = data.capstone || {};
    const evals = data.evals || {};
    const artifacts = data.artifacts || [];
    const first = (data.showcase && window.AgentBox.provenance_manifest)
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
      totalRooms: ((window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.ciRooms)
        ? window.AgentBox.ROOM_REGISTRY.ciRooms().length
        : ((DATA.rooms || []).filter((room) => /^room-0[0-9]$/.test(String(room.id || ''))).length || 10)),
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
          <a href="/operator/me" class="dossier-mode-link">Open My Local Draft &rarr;</a>
        </div>
      `;
    }
    if (shareMode === 'local') {
      return `
        <div class="dossier-mode-banner" data-dossier-mode="local">
          <span>Local browser draft (not shareable)</span>
          <a href="/operator/reference" class="dossier-mode-link">View Example portfolio &rarr;</a>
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
    'docs/optional-adapters/fail_closed_approval_gate.n8n.json', 'tests/test_approval_gate.py', 'src/mcp_lockfile.py', 'mcp.lock.json', 'tests/test_mcp_lockfile.py', 'tests/test_triad_taint.py', 'src/metered_router.py', 'tests/test_metered_router.py', 'src/observability_gate.py', 'tests/test_observability_gate.py', 'src/rag_retrieval_eval.py', 'tests/test_rag_retrieval_eval.py', 'src/tool_sandbox_policy.py', 'tests/test_tool_sandbox_policy.py', 'sandbox/seccomp_restrictive.json', 'sandbox/probe_containment.py', 'tests/test_reliability_hardening.py' /* Historical reference-pipeline ROOM-09 file; live learner contract is tests/test_reliability.py */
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
      ? 'LOCAL-ONLY BROWSER STATE (/operator/me). This view is not a shareable public URL. Sunday Reviews and imported JSON stay labeled local and do not create Verified Engineering Standing.'
      : (shareMode === 'reference'
        ? 'REFERENCE SHOWCASE (/operator/reference). Auditable example portfolio for guests, wired to the public agentbox-capstone-template repository. This is not your workspace and not a visitor score.'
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
        ${renderRoom08Companion(data)}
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
            ${isWestRockyOperator(data) ? '<p class="muted room08-ci-footnote" data-room08-ci-footnote>CI-Verified Rooms tracks in-browser progress.verifiedArtifacts rows, not external companion suites.</p>' : ''}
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
