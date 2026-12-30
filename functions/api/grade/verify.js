import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { verifyReceiptList } from '../../_lib/gradeReceipt.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (env.DB) {
      await checkRateLimit(env.DB, request, 'grade-verify', 200);
    }
    const body = await readJson(request, 32_768);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return error('Request body must be a JSON object.', 400);
    }
    const receipts = Array.isArray(body.receipts) ? body.receipts : [];
    const checked = await verifyReceiptList(env, receipts);
    if (!checked.ok) {
      return error(checked.error || 'Receipt verification is unavailable.', 503);
    }
    return json({ ok: true, verifiedSolves: checked.verifiedSolves });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to verify receipts.' : err.message, status);
  }
}
