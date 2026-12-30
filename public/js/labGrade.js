/* SpaceEggz // Shared server grading helpers for room audits. Fail closed. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.LabGrade = (function () {
  async function gradeAudit(questionId, answers) {
    const grader = window.AgentBox.GradeClient;
    if (!grader || typeof grader.grade !== 'function') {
      return { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
    }
    const graded = await grader.grade({ questionId, kind: 'audit', answers });
    if (!graded.ok) return { ok: false, message: graded.error || 'Grading is unavailable. The submission was not accepted.' };
    return { ok: graded.correct === true, message: graded.explanation, verified: graded.correct === true };
  }

  async function gradeRoom00(flagged, classifications) {
    const grader = window.AgentBox.GradeClient;
    if (!grader || typeof grader.grade !== 'function') {
      return { ok: false, message: 'Grading is unavailable. The submission was not accepted.' };
    }
    const graded = await grader.grade({
      questionId: 'r00-t1-audit',
      kind: 'audit',
      flagged,
      classifications
    });
    if (!graded.ok) return { ok: false, message: graded.error || 'Grading is unavailable. The submission was not accepted.' };
    return { ok: graded.correct === true, message: graded.explanation, verified: graded.correct === true };
  }

  return { gradeAudit, gradeRoom00 };
})();
