const FLAG_RE = /(?:FLAG|DRILL-CHECKPOINT)\{[^}]+\}/gi;
const MAX_MESSAGE_CHARS = 3500;
const MAX_HISTORY_TURNS = 6;
const MAX_CONTEXT_CHARS = 160;
const MAX_RUBRIC_CHARS = 900;
export const TUTOR_RATE_LIMIT = 20;
export const TUTOR_RATE_WINDOW_MS = 60 * 60 * 1000;
export const TUTOR_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';

function clip(value, max) {
  return String(value || '').trim().slice(0, max);
}

export function extractTutorReply(result) {
  if (!result) return '';
  if (typeof result === 'string') return result.trim();
  if (typeof result.response === 'string') return result.response.trim();
  const choice = Array.isArray(result.choices) ? result.choices[0] : null;
  if (choice && typeof choice.message?.content === 'string') return choice.message.content.trim();
  if (choice && typeof choice.text === 'string') return choice.text.trim();
  return '';
}

export function scrubTutorReply(text) {
  return String(text || '').replace(FLAG_RE, '[flag withheld]').trim();
}

export function validateTutorChat(body) {
  const message = clip(body?.message, MAX_MESSAGE_CHARS + 1);
  if (!message) return { ok: false, error: 'Please enter a question for Study Bot.' };
  if (String(body?.message || '').trim().length > MAX_MESSAGE_CHARS) {
    return { ok: false, error: 'Please keep Study Bot questions under 3,500 characters.' };
  }

  const historyIn = Array.isArray(body?.history) ? body.history : [];
  if (historyIn.length > MAX_HISTORY_TURNS) {
    return { ok: false, error: 'Study Bot only keeps the last 6 conversation turns.' };
  }

  const history = [];
  for (const turn of historyIn) {
    const role = turn?.role === 'assistant' ? 'assistant' : turn?.role === 'user' ? 'user' : '';
    const content = clip(turn?.content, MAX_MESSAGE_CHARS);
    if (!role || !content) {
      return { ok: false, error: 'Study Bot history must include user or assistant messages.' };
    }
    history.push({ role, content });
  }

  return {
    ok: true,
    message,
    history,
    roomId: clip(body?.roomId, 40),
    roomTitle: clip(body?.roomTitle, MAX_CONTEXT_CHARS),
    taskTitle: clip(body?.taskTitle, MAX_CONTEXT_CHARS),
    rubric: clip(body?.rubric, MAX_RUBRIC_CHARS)
  };
}

export function buildTutorMessages(input) {
  const contextBits = [];
  if (input.roomId) contextBits.push(`Room id: ${input.roomId}`);
  if (input.roomTitle) contextBits.push(`Room: ${input.roomTitle}`);
  if (input.taskTitle) contextBits.push(`Current task: ${input.taskTitle}`);
  if (input.rubric) contextBits.push(`Room rubric: ${input.rubric}`);

  const system = [
    'You are the SpaceEggz AgentBox Study Bot, a friendly beginner-focused tutor.',
    'Explain concepts in plain English and adapt to the learner\'s current room or task when that context is provided.',
    'Never reveal raw flag strings, FLAG{...} values, DRILL-CHECKPOINT{...} values, or direct lab answers.',
    'Give guided hints and teach the underlying concept instead of solving the check for them.',
    'If asked for a flag or exact answer, refuse politely and offer a hint.',
    'In SpaceEggz AgentBox, GitHub Proof of Work means connecting a single portfolio repository via the SpaceEggz GitHub App so completed rooms and Personal Capstone milestones are committed to the learner\'s own GitHub repo as verifiable portfolio evidence, without leaking secret flag answers.',
    'Learners can start from https://github.com/WestRocky/agentbox-capstone-template.',
    contextBits.length ? `Current learner context: ${contextBits.join(' | ')}` : 'Current learner context: General Study Help.'
  ].join(' ');

  return [
    { role: 'system', content: system },
    ...input.history,
    { role: 'user', content: input.message }
  ];
}

export async function countRecentTutorUsage(db, userId, now = Date.now()) {
  const since = new Date(now - TUTOR_RATE_WINDOW_MS).toISOString();
  const row = await db
    .prepare('SELECT COUNT(*) AS count FROM tutor_usage WHERE user_id = ? AND created_at > ?')
    .bind(userId, since)
    .first();
  return Number(row?.count || 0);
}

export async function recordTutorUsage(db, userId, now = new Date()) {
  await db
    .prepare('INSERT INTO tutor_usage (id, user_id, created_at) VALUES (?, ?, ?)')
    .bind(crypto.randomUUID(), userId, now.toISOString())
    .run();
}
