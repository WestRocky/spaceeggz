import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';
import {
  TUTOR_MODEL,
  TUTOR_RATE_LIMIT,
  buildTutorMessages,
  countRecentTutorUsage,
  extractTutorReply,
  recordTutorUsage,
  scrubTutorReply,
  validateTutorChat
} from '../../_lib/tutor.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Sign in to use Study Bot.', 401);

    if (!env.AI) return error('Study Bot is not enabled in this environment yet.', 503);

    const body = await readJson(request, 32_768);
    const checked = validateTutorChat(body);
    if (!checked.ok) return error(checked.error, 400);

    const used = await countRecentTutorUsage(env.DB, user.id);
    if (used >= TUTOR_RATE_LIMIT) {
      return error('Study Bot limit reached. Please try again in a little while.', 429);
    }

    const result = await env.AI.run(TUTOR_MODEL, {
      messages: buildTutorMessages(checked),
      max_tokens: 450
    });
    const reply = scrubTutorReply(extractTutorReply(result));
    if (!reply) return error('Study Bot could not generate a reply. Please try again.', 502);

    await recordTutorUsage(env.DB, user.id);

    return json({ reply });
  } catch (err) {
    console.error('tutor chat failed', err);
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to reach Study Bot.' : err.message, status);
  }
}
