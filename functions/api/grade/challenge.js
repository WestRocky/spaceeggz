import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { mintChallenge } from '../../_lib/labChallenge.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (env.DB) {
      await checkRateLimit(env.DB, request, 'grade-challenge', 80);
    }
    const body = await readJson(request, 4_096);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return error('Request body must be a JSON object.', 400);
    }
    const questionId = String(body.questionId || '').trim();
    if (!questionId) return error('questionId is required.', 400);
    const minted = await mintChallenge(env, questionId);
    if (!minted.ok) return error(minted.error, minted.status || 400);
    return json({ ok: true, challenge: minted.challenge });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to issue a lab challenge.' : err.message, status);
  }
}
