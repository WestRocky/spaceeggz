import { assertSameOrigin, error, json, readJson } from '../_lib/http.js';
import { gradeSubmission, gradedQuestionIds } from '../_lib/gateKeys.js';
import { consumeChallenge, isLabQuestion } from '../_lib/labChallenge.js';
import { gradeLabOutputs } from '../_lib/labChecks.js';
import { mintReceipt, receiptSecret } from '../_lib/gradeReceipt.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { getUserFromRequest } from '../_lib/session.js';

async function recordVerifiedSolve(env, request, questionId) {
  if (!env.DB) return;
  const user = await getUserFromRequest(env.DB, request);
  if (!user) return;
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO gate_results (user_id, question_id, solved_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET solved_at = excluded.solved_at`
  )
    .bind(user.id, questionId, now)
    .run();
}

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return json({ verifiedSolves: {}, receiptsAvailable: Boolean(receiptSecret(env)) });
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return json({ verifiedSolves: {}, receiptsAvailable: Boolean(receiptSecret(env)) });
    const rows = await env.DB.prepare(
      'SELECT question_id FROM gate_results WHERE user_id = ?'
    )
      .bind(user.id)
      .all();
    const verifiedSolves = {};
    for (const row of rows.results || []) {
      if (row && row.question_id) verifiedSolves[row.question_id] = true;
    }
    return json({ verifiedSolves, receiptsAvailable: Boolean(receiptSecret(env)) });
  } catch {
    return error('Unable to load verified results.', 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (env.DB) {
      await checkRateLimit(env.DB, request, 'grade', 200);
    }
    const body = await readJson(request, 16_384);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return error('Request body must be a JSON object.', 400);
    }
    const questionId = String(body.questionId || '').trim();
    let graded;
    if (body.kind === 'lab' || body.kind === 'code' || isLabQuestion(questionId)) {
      if (!receiptSecret(env)) return error('Lab challenges are unavailable.', 503);
      if (body.outputs == null || typeof body.outputs !== 'object') {
        return error('outputs must be an array or object.', 400);
      }
      const consumed = await consumeChallenge(env, questionId, body.challenge);
      if (!consumed.ok) return error(consumed.error, consumed.status || 400);
      graded = gradeLabOutputs(questionId, consumed.bundle, body.outputs);
    } else {
      graded = gradeSubmission(body);
    }
    if (!graded.ok) return error(graded.error, 400);

    if (graded.correct) {
      try {
        await recordVerifiedSolve(env, request, questionId);
      } catch {
        return error('Unable to record the verified result.', 500);
      }
    }

    const payload = {
      ok: true,
      correct: graded.correct,
      explanation: graded.explanation,
      receiptsAvailable: Boolean(receiptSecret(env))
    };

    if (graded.correct) {
      const receipt = await mintReceipt(env, questionId);
      if (receipt) payload.receipt = receipt;
    }

    return json(payload);
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to grade the submission.' : err.message, status);
  }
}

export { gradedQuestionIds };
