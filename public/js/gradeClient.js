/* SpaceEggz // Server-side local-gate grading. Fail closed if the endpoint errors. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.GradeClient = (function () {
  const RECEIPT_KEY = 'spaceeggz-grade-receipts';

  function readReceipts() {
    try {
      const raw = localStorage.getItem(RECEIPT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeReceipts(receipts) {
    try {
      localStorage.setItem(RECEIPT_KEY, JSON.stringify(receipts));
    } catch (_) {}
  }

  function storeReceipt(receipt) {
    if (!receipt || !receipt.payload || !receipt.signature) return;
    const questionId = String(receipt.payload.questionId || '');
    if (!questionId) return;
    const next = readReceipts().filter((item) => !(item && item.payload && item.payload.questionId === questionId));
    next.push(receipt);
    writeReceipts(next);
  }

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
    if (data.correct === true && data.receipt) storeReceipt(data.receipt);
    return {
      ok: true,
      correct: data.correct,
      explanation: String(data.explanation || ''),
      receipt: data.receipt || null,
      receiptsAvailable: data.receiptsAvailable === true
    };
  }

  function notifyVerifyRetry(message) {
    const text = message || 'Receipt verification is busy. Your solves are saved and will apply when you retry.';
    const app = window.AgentBox && window.AgentBox.App;
    if (app && typeof app.toast === 'function') {
      app.toast('Retry verification', text, 'warn');
    }
    const host = document.getElementById('main-content');
    if (host && !host.querySelector('[data-grade-verify-retry]')) {
      const note = document.createElement('p');
      note.setAttribute('data-grade-verify-retry', '1');
      note.setAttribute('role', 'status');
      note.textContent = text;
      host.insertBefore(note, host.firstChild);
    }
  }

  async function verifyReceiptBatch(receipts, roomId) {
    const payload = { receipts };
    if (roomId) payload.roomId = roomId;
    const res = await fetch('/api/grade/verify', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res;
  }

  async function loadVerifiedSolves(roomId) {
    const verified = {};
    try {
      const res = await fetch('/api/grade', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.verifiedSolves && typeof data.verifiedSolves === 'object') {
          Object.assign(verified, data.verifiedSolves);
        }
      }
    } catch (_) {}

    const receipts = readReceipts();
    if (!receipts.length) return verified;
    try {
      let res = await verifyReceiptBatch(receipts, roomId);
      if (res.status === 429) {
        notifyVerifyRetry('Receipt verification hit a rate limit. Your solves are saved. Retry in a moment.');
        await new Promise((resolve) => setTimeout(resolve, 1200));
        res = await verifyReceiptBatch(receipts, roomId);
      }
      if (res.status === 429) {
        notifyVerifyRetry('Receipt verification is still rate limited. Your solves stay saved and will apply on the next retry.');
        return verified;
      }
      if (!res.ok) return verified;
      const data = await res.json();
      if (data && data.verifiedSolves && typeof data.verifiedSolves === 'object') {
        Object.assign(verified, data.verifiedSolves);
      }
    } catch (_) {}
    return verified;
  }

  async function acceptVerifiedSolve(questionId) {
    const verified = await loadVerifiedSolves();
    const store = window.AgentBox && window.AgentBox.Store;
    if (store && typeof store.applyVerifiedSolves === 'function') {
      store.applyVerifiedSolves(verified);
    }
    return Boolean(verified && verified[questionId]);
  }

  async function gradeDigest(questionId, submission) {
    return grade({ questionId, kind: 'digest', submission });
  }

  async function gradeChoiceSet(questionId, answers) {
    return grade({ questionId, kind: 'choice-set', answers });
  }

  async function gradeLab(questionId, code) {
    let challengeRes;
    try {
      challengeRes = await fetch('/api/grade/challenge', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId })
      });
    } catch (_) {
      return { ok: false, error: 'Grading is unavailable. The submission was not accepted.' };
    }
    let challengeBody = null;
    try {
      challengeBody = await challengeRes.json();
    } catch (_) {
      challengeBody = null;
    }
    if (!challengeRes.ok || !challengeBody || challengeBody.ok !== true || !challengeBody.challenge) {
      return {
        ok: false,
        error: (challengeBody && challengeBody.error) || 'Grading is unavailable. The submission was not accepted.'
      };
    }
    const sandbox = window.AgentBox && window.AgentBox.LabSandbox;
    if (!sandbox || typeof sandbox.run !== 'function') {
      return { ok: false, error: 'The lab sandbox is unavailable. The submission was not accepted.' };
    }
    const ran = await sandbox.run(questionId, code, challengeBody.challenge.payload.bundle, 4000);
    if (!ran || ran.ok !== true) {
      return { ok: false, error: (ran && ran.error) || 'The lab sandbox failed closed.' };
    }
    return grade({
      questionId,
      kind: 'lab',
      challenge: challengeBody.challenge,
      outputs: ran.outputs
    });
  }

  return { grade, gradeDigest, gradeChoiceSet, gradeLab, loadVerifiedSolves, acceptVerifiedSolve, readReceipts };
})();
