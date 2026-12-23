/* ==========================================================================
   AGENTBOX // Resume & Interview Translation Card
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  const openByRoom = {};

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTalkingPoint(text) {
    let html = escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/(^|[^A-Za-z0-9_>])workflow_id(?![A-Za-z0-9_<])/g, '$1<code>workflow_id</code>');
    return html;
  }

  function isValidCareerCard(card) {
    return !!(
      card
      && typeof card.heading === 'string' && card.heading.trim()
      && typeof card.resumeBullet === 'string' && card.resumeBullet.trim()
      && typeof card.interviewQuestion === 'string' && card.interviewQuestion.trim()
      && Array.isArray(card.interviewTalkingPoints)
      && card.interviewTalkingPoints.length === 4
      && card.interviewTalkingPoints.every((point) => typeof point === 'string' && point.trim())
    );
  }

  window.AgentBox.isValidCareerCard = isValidCareerCard;

  window.AgentBox.renderCareerCard = function renderCareerCard(room) {
    const card = room && room.careerCard;
    if (!isValidCareerCard(card)) return '';

    const roomId = escapeHtml(room.id || '');
    const openAttr = openByRoom[room.id] ? ' open' : '';
    const points = card.interviewTalkingPoints
      .map((point) => `<li>${formatTalkingPoint(point)}</li>`)
      .join('');

    return `
      <details class="career-card" data-career-card="${roomId}"${openAttr}>
        <summary class="career-card-summary">
          <span class="career-card-summary-label">💼 Resume &amp; Interview Translation Card</span>
          <span class="career-card-summary-meta">
            <span class="career-card-tag">HIGH-SALARY PREP</span>
            <span class="career-card-chevron" aria-hidden="true"></span>
          </span>
        </summary>
        <div class="career-card-body">
          <div class="career-block">
            <div class="career-block-head">
              <h4>Resume Bullet (Copy &amp; Customize)</h4>
              <button type="button" class="btn btn-sm career-copy-btn" data-copy-career-bullet>
                Copy Bullet
              </button>
            </div>
            <blockquote class="career-quote" id="career-bullet">${escapeHtml(card.resumeBullet)}</blockquote>
          </div>
          <div class="career-block">
            <h4>Mock Interview Question</h4>
            <p class="career-question">“${escapeHtml(card.interviewQuestion)}”</p>
            <ul class="career-points">
              ${points}
            </ul>
          </div>
        </div>
      </details>
    `;
  };

  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  async function copyResumeBullet(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        return fallbackCopy(text);
      }
    }
    return fallbackCopy(text);
  }

  window.AgentBox.bindCareerCard = function bindCareerCard(root, room) {
    const details = root && root.querySelector('details.career-card');
    if (!details || !room || !isValidCareerCard(room.careerCard)) return;

    details.addEventListener('toggle', () => {
      openByRoom[room.id] = details.open;
    });

    const btn = details.querySelector('[data-copy-career-bullet]');
    if (!btn) return;

    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const copied = await copyResumeBullet(room.careerCard.resumeBullet);
      if (!copied) return;
      const original = 'Copy Bullet';
      btn.textContent = 'Copied ✓';
      btn.classList.add('is-copied');
      window.clearTimeout(btn._careerCopyTimer);
      btn._careerCopyTimer = window.setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('is-copied');
      }, 1600);
    });
  };
})();
