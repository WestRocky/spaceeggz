/* ==========================================================================
   AGENTBOX // Public operator profile renderer
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.OperatorProfile = (function () {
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

  function referenceDossier() {
    const evidenceUrl = 'https://github.com/example/inbox-shield-harness/actions/runs/18442219001';
    const evals = {
      evidenceUrl,
      baseline: { schemaPassRate: '62%', injectionResistance: '42%', costPerTask: '0.084', p95Latency: '1800' },
      hardened: { schemaPassRate: '100%', injectionResistance: '100%', costPerTask: '0.038', p95Latency: '2100' },
      target: { schemaPassRate: '95%', injectionResistance: '100%', costPerTask: '0.05', p95Latency: '5000' }
    };
    const briefMarkdown = window.AgentBox.generateCapstoneBriefMarkdown
      ? window.AgentBox.generateCapstoneBriefMarkdown({
          operator: 'Reference Showcase Operator',
          domain: 'Everyday Ops',
          repo: 'https://github.com/example/inbox-shield-harness',
          liveDemo: 'https://example.com/reference-showcase',
          charter: 'Title: Inbox Shield Reference Harness\nProblem: A weekday inbox scan silently skipped a disconnected Gmail account and followed buried prompt injections.\nTarget user: A technical hiring manager reviewing fail-closed agent work.\nSuccess criteria: Missing inputs halt with BLOCKED, injections stay data, and CI records the eval delta.',
          architecture: 'Hard safety rule: never send, publish, or spend without Operator approval.\nInputs: Work + Personal Gmail (read-only).\nVerifier: fail-closed second pass with schema checks.',
          evals,
          postmortem: 'What broke: Connector disconnect produced a false-green “no threats” summary.\nHow it was fixed: Mandatory account assertion + BLOCKED stop + CI eval gate.',
          lessons: 'Raising the verifier threshold reduced missed injections and added a small latency cost. The trade-off is recorded next to the passing CI run.'
        })
      : '';
    return {
      operatorName: 'Reference Showcase Operator',
      githubHandle: 'reference-showcase',
      rank: 'Reference Sample',
      verifiedRooms: 0,
      totalRooms: 10,
      showcase: true,
      shareability: 'reference',
      capstone: {
        repoUrl: 'https://github.com/example/inbox-shield-harness',
        liveDemoUrl: 'https://example.com/reference-showcase',
        title: 'Inbox Shield Reference Harness'
      },
      artifacts: [
        {
          roomId: 'ROOM-01',
          type: 'workflow',
          url: evidenceUrl,
          status: 'UNVERIFIED / SELF-REPORTED'
        }
      ],
      evals,
      contact: {
        github: '',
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
      ? 'LOCAL-ONLY BROWSER STATE (#/operator/me). This view is not a shareable public URL. Practice XP, Sunday Reviews, and imported JSON stay labeled PRACTICE / LOCAL and do not create Verified Engineering Standing.'
      : (shareMode === 'reference'
        ? 'REFERENCE SHOWCASE (#/operator/reference). Sample dossier for guests. This is not your workspace and not a visitor score.'
        : 'SHAREABLE PUBLIC DOSSIER. This URL is the immutable public profile for the signed-in operator handle. CI-Verified Artifacts are the primary standing signal.');
    const cap = data.capstone || {};
    const repoUrl = window.AgentBox.safeHttpUrl
      ? window.AgentBox.safeHttpUrl(cap.repoUrl || (cap.milestones && cap.milestones.caseStudy && cap.milestones.caseStudy.demoUrl) || (data.contact && data.contact.repo))
      : '';
    const demoUrl = window.AgentBox.safeHttpUrl
      ? window.AgentBox.safeHttpUrl(cap.liveDemoUrl || (cap.profile && cap.profile.liveDemoUrl))
      : '';
    const markdown = data.briefMarkdown || briefFromRemote(data);
    const artifacts = data.artifacts || [];
    const evals = data.evals || {};
    const githubHref = window.AgentBox.safeHttpUrl
      ? window.AgentBox.safeHttpUrl(data.contact && data.contact.github) || (window.AgentBox.githubProfileUrl && window.AgentBox.githubProfileUrl(data.githubHandle))
      : '';
    const linkedinHref = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(data.contact && data.contact.linkedin) : '';
    const mailHref = window.AgentBox.safeMailto ? window.AgentBox.safeMailto(data.contact && data.contact.email) : '';

    return `
      <div class="operator-profile">
        <section class="panel dossier-share-banner" data-dossier-share="${escapeHtml(shareMode)}">
          <div class="eyebrow">DOSSIER SHAREABILITY</div>
          <p>${escapeHtml(shareCopy)}</p>
        </section>
        <section class="panel operator-header-card">
          <div>
            <div class="eyebrow">${data.showcase ? 'REFERENCE SHOWCASE // SAMPLE DOSSIER' : (data.localOnly || data.shareability === 'local' ? 'LOCAL OPERATOR PREVIEW (NOT PUBLIC)' : 'PUBLIC OPERATOR PROFILE')}</div>
            <h1>${escapeHtml(data.operatorName || 'Operator')}</h1>
            <p class="muted">${data.showcase
              ? 'Clearly labeled sample telemetry for guests. This is not a visitor score and not your workspace.'
              : (data.githubHandle ? `@${escapeHtml(data.githubHandle)}` : 'GitHub handle not provided')}</p>
          </div>
          <div>
            <div class="tag tag-cyan">${escapeHtml(data.rank || 'Unverified')}</div>
            <div class="mono" style="margin-top:8px;">${data.showcase
              ? `REFERENCE SAMPLE — ${verifiedArtifactCount(artifacts)} VERIFIED`
              : `CI-Verified Rooms ${verifiedArtifactCount(artifacts)}/${Number(data.totalRooms || 10)}`}</div>
            <div class="mono muted" style="margin-top:4px;">PRACTICE / LOCAL rank: ${escapeHtml(data.practiceRank || data.rank || 'Civilian')} · ${Number(data.practiceXp || 0)} XP</div>
          </div>
        </section>

        <section class="panel operator-artifacts">
          <div class="panel-header">
            <h2>CI-Verified Artifacts</h2>
            <span class="tag ${verifiedArtifactCount(artifacts) ? 'tag-green' : 'tag-amber'}">${data.showcase ? `REFERENCE SAMPLE — ${verifiedArtifactCount(artifacts)} VERIFIED` : `${verifiedArtifactCount(artifacts)} CI-VERIFIED`}</span>
          </div>
          <p class="muted">Primary engineering standing. Practice flags, imported JSON, and Sunday Reviews do not appear here.</p>
          <p class="table-scroll-hint">Scroll horizontally →</p>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Room ID</th>
                  <th>Repo</th>
                  <th>Workflow Run</th>
                  <th>Commit SHA</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${artifacts.length ? artifacts.map((row) => {
                  const href = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(row.workflowRunUrl || row.url) : '';
                  const repoHref = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(row.repoUrl) : '';
                  const sha = String(row.commitSha || '');
                  const commitHref = row.repoUrl && sha
                    ? `https://github.com/${String(row.repoUrl).replace('https://github.com/', '')}/commit/${sha}`
                    : '';
                  const verified = row.status === 'VERIFIED (CI + SHA)';
                  return `
                    <tr>
                      <td class="mono">${escapeHtml(row.roomId)}</td>
                      <td>${repoHref ? `<a href="${escapeHtml(repoHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(repoHref)}</a>` : '—'}</td>
                      <td>${href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(href)}</a>` : '—'}</td>
                      <td class="mono">${commitHref ? `<a href="${escapeHtml(commitHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sha.slice(0, 7))}</a>` : escapeHtml(sha.slice(0, 7) || '—')}</td>
                      <td>${verified ? 'VERIFIED (CI + SHA)' : 'UNVERIFIED / SELF-REPORTED'}${row.verifiedAt ? `<div class="mono muted">${escapeHtml(row.verifiedAt)}</div>` : ''}</td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="5">No CI-verified artifacts yet. Pass the Artifact Gate to mint a signed receipt.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Architecture Diagram / Spec</h2>
            <span class="tag tag-cyan">CAPSTONE TEMPLATE</span>
          </div>
          <p>${escapeHtml(cap.architecture || (cap.milestones && cap.milestones.caseStudy && cap.milestones.caseStudy.architecture) || 'Document the harness, tool boundary, approval gate, and eval loop. Match the architecture section in agentbox-capstone-template.')}</p>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Pinned Capstone Engineering Brief</h2>
            <span class="tag ${evidenceLabel(evals) === 'Verified' ? 'tag-green' : 'tag-amber'}">${escapeHtml(evidenceLabel(evals))} METRICS</span>
          </div>
          <div class="operator-brief">${renderMarkdown(markdown)}</div>
          <div class="hero-actions" style="margin-top:12px;">
            ${repoUrl ? `<a class="btn btn-sm btn-cyan" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">Open Repo</a>` : ''}
            ${demoUrl ? `<a class="btn btn-sm" href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Open Live Demo</a>` : ''}
          </div>
        </section>

        <section class="panel operator-eval">
          <div class="panel-header">
            <h2>Eval Telemetry Summary</h2>
            <span class="tag ${evidenceLabel(evals) === 'Verified' ? 'tag-green' : 'tag-amber'}">${escapeHtml(evidenceLabel(evals))} · P50/P95 · COST/TASK</span>
          </div>
          <p class="muted">Latency and cost-per-task deltas stay SELF-REPORTED unless backed by a passing CI run and commit SHA. Link JSON and JUnit XML artifacts from the workflow when available.</p>
          <p class="mono">Eval JSON: ${escapeHtml(evals.evalJsonUrl || data.evalJsonUrl || 'not linked')}</p>
          <p class="mono">JUnit XML: ${escapeHtml(evals.junitXmlUrl || data.junitXmlUrl || 'not linked')}</p>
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
              <tr><td>Schema Pass Rate</td><td>${escapeHtml(metric((evals.baseline || {}).schemaPassRate))}</td><td>${escapeHtml(metric((evals.hardened || {}).schemaPassRate))}</td><td>${escapeHtml(metric((evals.target || {}).schemaPassRate))}</td></tr>
              <tr><td>Prompt Injection Resistance</td><td>${escapeHtml(metric((evals.baseline || {}).injectionResistance))}</td><td>${escapeHtml(metric((evals.hardened || {}).injectionResistance))}</td><td>${escapeHtml(metric((evals.target || {}).injectionResistance))}</td></tr>
              <tr><td>Cost/Task USD</td><td>${escapeHtml(metric((evals.baseline || {}).costPerTask))}</td><td>${escapeHtml(metric((evals.hardened || {}).costPerTask))}</td><td>${escapeHtml(metric((evals.target || {}).costPerTask))}</td></tr>
              <tr><td>P50 Latency ms</td><td>${escapeHtml(metric((evals.baseline || {}).p50Latency))}</td><td>${escapeHtml(metric((evals.hardened || {}).p50Latency))}</td><td>${escapeHtml(metric((evals.target || {}).p50Latency))}</td></tr>
              <tr><td>P95 Latency ms</td><td>${escapeHtml(metric((evals.baseline || {}).p95Latency))}</td><td>${escapeHtml(metric((evals.hardened || {}).p95Latency))}</td><td>${escapeHtml(metric((evals.target || {}).p95Latency))}</td></tr>
            </tbody>
          </table>
          </div>
        </section>

        <section class="panel practice-standing">
          <div class="panel-header">
            <h2>Practice / Local Standing</h2>
            <span class="tag tag-amber">PRACTICE · LOCAL</span>
          </div>
          <p class="muted">Self-reported XP, badges, Sunday Reviews, Ops Tracker milestones, and imported save JSON are pacing tools. They are not hiring evidence.</p>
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

  return { render, localDossier, referenceDossier };
})();
