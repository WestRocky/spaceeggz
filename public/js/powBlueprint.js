/* ==========================================================================
   AGENTBOX // Room Proof of Work blueprint renderer
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.PowBlueprint = (function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function roomNumber(roomId) {
    return String(roomId || '').replace('room-', '');
  }

  function render(roomId) {
    const catalog = window.AgentBox.POW_BLUEPRINTS;
    const DATA = window.AgentBox.DATA;
    const spec = catalog && catalog.blueprintFor ? catalog.blueprintFor(roomId) : null;
    const room = DATA && DATA.rooms ? DATA.rooms.find((item) => item.id === roomId) : null;
    const powIdentity = room && typeof window.AgentBox.roomProject === 'function'
      ? window.AgentBox.roomProject(room.id, 'pow')
      : null;
    const roomTitle = (powIdentity && powIdentity.title) || (room && room.title) || '';
    if (!spec || !room) {
      return `
        <section class="page-header">
          <div>
            <div class="eyebrow">PROOF OF WORK BLUEPRINT</div>
            <h1>Room blueprint unavailable</h1>
            <p class="muted">Open a room from the <a href="/learning-path">Learning Path</a>.</p>
          </div>
        </section>
      `;
    }

    const num = roomNumber(room.id);
    const receiptJson = JSON.stringify(spec.sampleReceipt, null, 2);
    const Store = window.AgentBox.Store;
    const gate = Store && typeof Store.getRoomGateState === 'function' ? Store.getRoomGateState(room.id) : null;
    const isLockedPreview = !!(gate && gate.status === 'LOCKED');
    const prevCode = gate && gate.blockedByRoomId ? String(gate.blockedByRoomId).toUpperCase() : 'ROOM-00';
    const readonlyBanner = isLockedPreview ? `
        <section class="panel pow-readonly-banner" role="note" data-pow-readonly-banner="${escapeHtml(room.id)}">
          <div class="panel-header">
            <div>
              <div class="eyebrow">REVIEWER PREVIEW // READ-ONLY SPECIFICATION</div>
              <h2>Sequential Learner Lock Active</h2>
            </div>
            <span class="tag tag-cyan">READ-ONLY</span>
          </div>
          <p>You are inspecting the Proof-of-Work specification for <strong>${escapeHtml(room.code)}</strong> in read-only reviewer preview mode. Learner task submission and room workspace execution remain sequentially locked until <code>${escapeHtml(prevCode)}</code> is completed (${escapeHtml(String(gate.completed))}/${escapeHtml(String(gate.total))} tasks done).</p>
        </section>
    ` : '';
    const primaryAction = isLockedPreview
      ? `<a class="btn btn-primary" href="/learning-path">← Back to Learning Path</a>`
      : `<a class="btn btn-primary" href="/room/${escapeHtml(num)}">Back to ${escapeHtml(room.code)}</a>
            <a class="btn btn-cyan" href="/learning-path">Learning Path</a>`;

    return `
      <article class="pow-blueprint" data-pow-blueprint="${escapeHtml(room.id)}" data-pow-preview-mode="${isLockedPreview ? 'readonly' : 'unlocked'}">
        ${readonlyBanner}
        <section class="page-header">
          <div>
            <div class="eyebrow">PROOF OF WORK BLUEPRINT // ${escapeHtml(room.code)}</div>
            <h1>${escapeHtml(roomTitle)}</h1>
            ${['room-01', 'room-02', 'room-04', 'room-07', 'room-08'].includes(room.id) ? '<p class="mono muted">' + escapeHtml(room.pillar) + ' · ' + escapeHtml(room.durationLabel) + '</p><p class="mono muted">' + escapeHtml(room.labTitle) + '</p><p class="muted"><strong>Core concept:</strong> ' + escapeHtml(room.subtitle) + '</p><ol>' + room.tasks.map((task) => '<li>' + escapeHtml(task.title) + '</li>').join('') + '</ol>' : ''}
            <p class="muted">${escapeHtml(spec.problem)}</p>
          </div>
          <div class="hero-actions">
            ${primaryAction}
            <a class="btn" href="/capstone">Capstone</a>
            <a class="btn" href="/operator/reference">Example portfolio</a>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>What broke / blast radius</h2>
            <span class="tag tag-amber">THREAT MODEL</span>
          </div>
          <p>${escapeHtml(spec.blastRadius)}</p>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Expected deliverable files</h2>
            <span class="tag tag-cyan">REPOSITORY STRUCTURE</span>
          </div>
          ${room.id === 'room-01' ? '<p class="muted" data-pow-starter-mapping><strong>Starter mapping:</strong> The downloadable starter <code>verifier_harness.py</code> maps to <code>src/verifier.py</code>. Copy <code>multiturn_injection_corpus.json</code> into <code>evals/cases.json</code> and extend it with your additional evaluation cases.</p>' : ''}
          ${room.id === 'room-04' ? '<p class="muted" data-pow-starter-mapping><strong>Starter mapping:</strong> The downloadable starter <code>langgraph_triad_checkpointer.py</code> maps to <code>src/langgraph_triad_checkpointer.py</code>.</p>' : ''}
          <ul class="pow-file-list">
            ${spec.files.map((file) => `<li><code>${escapeHtml(file)}</code></li>`).join('')}
          </ul>
          ${(() => {
            const registry = window.AgentBox.ROOM_REGISTRY;
            if (!registry || typeof registry.workflowSnippet !== 'function') return '';
            const yaml = registry.workflowSnippet(room.id);
            const workflow = (registry.roomById(room.id).ci && registry.roomById(room.id).ci.workflow) || '';
            return `<div class="portfolio-asset" data-registry-workflow="${escapeHtml(room.id)}"><div class="portfolio-asset-header"><strong class="mono">${escapeHtml(workflow)}</strong></div><pre class="sim-console portfolio-yaml">${escapeHtml(yaml)}</pre><p class="muted">Generated from the canonical room registry so workflow, test file, and gate script cannot drift.</p></div>`;
          })()}
          <pre class="pow-tree" aria-label="Expected repository structure">${escapeHtml(spec.tree.join('\n'))}</pre>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Artifact Gate test groups</h2>
            <span class="tag tag-green">PASSING SUITE</span>
          </div>
          <p class="muted">A recruiter-facing receipt requires these groups in the JUnit XML, plus the room-specific assertions below. Practice checkpoints do not substitute for this gate.</p>
          ${room.id === 'room-00' && window.AgentBox.Room00Lab && window.AgentBox.Room00Lab.renderGateContract ? window.AgentBox.Room00Lab.renderGateContract() : ''}
          <ul class="pow-group-list">
            ${spec.groups.map((group) => `<li><code>${escapeHtml(group)}</code></li>`).join('')}
          </ul>
          <ul>
            ${spec.assertions.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Attestation tiers</h2>
            <span class="tag tag-amber">SELF-VERIFIED / UNATTESTED</span>
          </div>
          ${room.id === 'room-00' && window.AgentBox.Provenance ? window.AgentBox.Provenance.renderVerificationNote() : ''}
          <div class="attestation-grid">
            <div class="attestation-card">
              <div class="eyebrow">TIER 1</div>
              <h3>Local / Self-Hosted CI Runs</h3>
              <p>Candidate-owned mutable repository. GitHub Actions on that repo is <strong>CI-Checked (Self-Hosted Repo)</strong> and <strong>Self-Verified / Unattested</strong>. SpaceEggz may check hashes and mint an HMAC receipt. That is not external cryptographic provenance.</p>
              <p class="mono">attestation_tier: self_hosted_ci</p>
            </div>
            <div class="attestation-card">
              <div class="eyebrow">TIER 2</div>
              <h3>Externally Attested Certification Runs</h3>
              <p>Platform-owned runner or reusable workflow with OIDC, Cosign, and a SHA-pinned attestation over blind held-out payloads. <strong>Tier 2 · Blind-Grader Attested (Live):</strong> external blind-grader attestation (<code>WestRocky/spaceeggz-grader</code>). <strong>Tier 1B (Live):</strong> keyless GitHub OIDC + Sigstore/Cosign attestation on the self-hosted template repo. The contract fields stay empty until a blind-grader bundle is published for this commit.</p>
              <p class="mono">attestation_tier: external_oidc_attested · live: true</p>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2>Sample passing receipt JSON</h2>
            <span class="tag tag-amber">SCHEMA SAMPLE</span>
          </div>
          <p class="muted">This preview shows the receipt shape a passing Artifact Gate would mint. Placeholder hash fields are intentional. It is not a live signature and not a Tier 2 attestation.</p>
          <div class="verification-badge-preview" role="status">
            <span class="tag tag-amber">CI-CHECKED (SELF-HOSTED REPO)</span>
            <span class="mono">Self-Verified / Unattested · ${escapeHtml(room.code)}</span>
          </div>
          <pre class="pow-receipt-sample" data-pow-receipt-sample>${escapeHtml(receiptJson)}</pre>
        </section>
      </article>
    `;
  }

  return { render };
})();
