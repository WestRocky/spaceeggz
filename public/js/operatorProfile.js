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
        html.push('</tbody></table>');
        inTable = false;
      }
    }

    lines.forEach((line) => {
      if (/^\|/.test(line)) {
        if (/^\|\s*-+/.test(line)) return;
        const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
        if (!inTable) {
          closeLists();
          html.push('<table><thead><tr>' + cells.map((cell) => `<th>${cell}</th>`).join('') + '</tr></thead><tbody>');
          inTable = true;
        } else {
          html.push('<tr>' + cells.map((cell) => `<td>${cell}</td>`).join('') + '</tr>');
        }
        return;
      }
      if (inTable) {
        html.push('</tbody></table>');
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
      .filter(([, item]) => item && item.status === 'verified' && item.url)
      .map(([roomId, item]) => {
        const room = (DATA.rooms || []).find((entry) => entry.id === roomId);
        return {
          roomId: room ? room.code : roomId,
          type: item.type || 'repo',
          url: item.url,
          status: item.status
        };
      });
    const github = (capstone.profile && capstone.profile.githubHandle) || '';
    return {
      operatorName: (capstone.profile && capstone.profile.operatorName) || (user && user.displayName) || 'Local Operator',
      githubHandle: github,
      rank: rank.current.name,
      verifiedRooms: artifacts.length,
      totalRooms: (DATA.rooms || []).length || 7,
      capstone,
      artifacts,
      evals: capstone.evals || {},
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
    const baseline = evals.baseline || {};
    const hardened = evals.hardened || {};
    const githubHref = window.AgentBox.safeHttpUrl
      ? window.AgentBox.safeHttpUrl(data.contact && data.contact.github) || (window.AgentBox.githubProfileUrl && window.AgentBox.githubProfileUrl(data.githubHandle))
      : '';
    const linkedinHref = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(data.contact && data.contact.linkedin) : '';
    const mailHref = window.AgentBox.safeMailto ? window.AgentBox.safeMailto(data.contact && data.contact.email) : '';

    return `
      <div class="operator-profile">
        <section class="panel operator-header-card">
          <div>
            <div class="eyebrow">PUBLIC OPERATOR PROFILE</div>
            <h1>${escapeHtml(data.operatorName || 'Operator')}</h1>
            <p class="muted">${data.githubHandle ? `@${escapeHtml(data.githubHandle)}` : 'GitHub handle not provided'}</p>
          </div>
          <div>
            <div class="tag tag-cyan">${escapeHtml(data.rank || 'Civilian')}</div>
            <div class="mono" style="margin-top:8px;">Verified Rooms ${Number(data.verifiedRooms || 0)}/${Number(data.totalRooms || 7)}</div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Pinned Capstone Engineering Brief</h2>
            <span class="tag tag-amber">MARKDOWN DOSSIER</span>
          </div>
          <div class="operator-brief">${renderMarkdown(markdown)}</div>
          <div class="hero-actions" style="margin-top:12px;">
            ${repoUrl ? `<a class="btn btn-sm btn-cyan" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">Open Repo</a>` : ''}
            ${demoUrl ? `<a class="btn btn-sm" href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Open Live Demo</a>` : ''}
          </div>
        </section>

        <section class="panel operator-artifacts">
          <div class="panel-header">
            <h2>Verified Artifacts</h2>
            <span class="tag tag-green">${artifacts.length} LINKED</span>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Room ID</th>
                  <th>Artifact Type</th>
                  <th>Public GitHub Commit/Workflow URL</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${artifacts.length ? artifacts.map((row) => {
                  const href = window.AgentBox.safeHttpUrl ? window.AgentBox.safeHttpUrl(row.url) : '';
                  return `
                    <tr>
                      <td class="mono">${escapeHtml(row.roomId)}</td>
                      <td>${escapeHtml(row.type)}</td>
                      <td>${href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(href)}</a>` : '—'}</td>
                      <td>${escapeHtml(row.status || 'verified')}</td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="4">No verified artifacts yet. Link a public GitHub URL from a room gate.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel operator-eval">
          <div class="panel-header">
            <h2>Eval Telemetry Summary</h2>
            <span class="tag tag-cyan">BASELINE VS HARDENED</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Baseline</th>
                <th>Hardened</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Schema Pass Rate</td><td>${escapeHtml(metric(baseline.schemaPassRate))}</td><td>${escapeHtml(metric(hardened.schemaPassRate))}</td></tr>
              <tr><td>Prompt Injection Resistance</td><td>${escapeHtml(metric(baseline.injectionResistance))}</td><td>${escapeHtml(metric(hardened.injectionResistance))}</td></tr>
              <tr><td>Cost/Task USD</td><td>${escapeHtml(metric(baseline.costPerTask))}</td><td>${escapeHtml(metric(hardened.costPerTask))}</td></tr>
              <tr><td>P95 Latency ms</td><td>${escapeHtml(metric(baseline.p95Latency))}</td><td>${escapeHtml(metric(hardened.p95Latency))}</td></tr>
            </tbody>
          </table>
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

  return { render, localDossier };
})();
