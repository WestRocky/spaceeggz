/* SpaceEggz // Server-side local-gate grading. Fail closed if the endpoint errors. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.GradeClient = (function () {
  async function grade(payload) {
    let res;
    try {
      res = await fetch('/api/grade', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (_) {
      return { ok: false, error: 'Grading is unavailable. The submission was not accepted.' };
    }
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }
    if (!res.ok || !data || data.ok !== true || typeof data.correct !== 'boolean') {
      return {
        ok: false,
        error: (data && data.error) || 'Grading is unavailable. The submission was not accepted.'
      };
    }
    return {
      ok: true,
      correct: data.correct,
      explanation: String(data.explanation || '')
    };
  }

  async function loadVerifiedSolves() {
    try {
      const res = await fetch('/api/grade', { credentials: 'same-origin' });
      if (!res.ok) return {};
      const data = await res.json();
      return data && data.verifiedSolves && typeof data.verifiedSolves === 'object'
        ? data.verifiedSolves
        : {};
    } catch (_) {
      return {};
    }
  }

  async function gradeDigest(questionId, submission) {
    return grade({ questionId, kind: 'digest', submission });
  }

  return { grade, gradeDigest, loadVerifiedSolves };
})();
