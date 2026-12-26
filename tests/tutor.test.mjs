import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryD1, insertSession, insertUser } from './helpers/d1.mjs';
import { buildTutorMessages, countRecentTutorUsage, extractTutorReply, scrubTutorReply } from '../functions/_lib/tutor.js';

const status = await import('../functions/api/tutor/status.js');
const chat = await import('../functions/api/tutor/chat.js');

function jsonRequest(url, body, cookie) {
  return new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: new URL(url).origin,
      ...(cookie ? { Cookie: `spaceeggz_session=${cookie}` } : {})
    },
    body: JSON.stringify(body)
  });
}

test('tutor status reports configured from the AI binding', async () => {
  const missing = await status.onRequestGet({ env: {} });
  assert.equal(missing.status, 200);
  assert.deepEqual(await missing.json(), { configured: false });

  const present = await status.onRequestGet({ env: { AI: { run: async () => ({}) } } });
  assert.equal(present.status, 200);
  assert.deepEqual(await present.json(), { configured: true });
});

test('tutor chat requires a signed-in session', async () => {
  const res = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'Hello' }),
    env: { DB: createMemoryD1(), AI: { run: async () => ({ response: 'nope' }) } }
  });
  assert.equal(res.status, 401);
});

test('tutor chat validates empty and oversized messages', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  const token = await insertSession(d1, 'user-1');
  const env = { DB: d1, AI: { run: async () => ({ response: 'ok' }) } };

  const empty = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: '   ' }, token),
    env
  });
  assert.equal(empty.status, 400);

  const oversized = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'x'.repeat(3501) }, token),
    env
  });
  assert.equal(oversized.status, 400);
});

test('tutor chat returns 503 when Workers AI is not bound', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  const token = await insertSession(d1, 'user-1');
  const res = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'Explain this room simply' }, token),
    env: { DB: d1 }
  });
  const data = await res.json();
  assert.equal(res.status, 503);
  assert.equal(data.error, 'Study Bot is not enabled in this environment yet.');
});

test('tutor chat returns a mocked Workers AI reply and accepts OpenAI-shaped output', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  const token = await insertSession(d1, 'user-1');
  let seen;
  const env = {
    DB: d1,
    AI: {
      async run(model, input) {
        seen = { model, input };
        return { choices: [{ message: { content: 'A harness is a safety wrapper around a model.' } }] };
      }
    }
  };

  const res = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', {
      message: 'Explain this room simply',
      history: [{ role: 'user', content: 'Hi' }, { role: 'assistant', content: 'Hello' }],
      roomId: 'room-00',
      roomTitle: 'The 1% Protocol',
      taskTitle: 'Task 1'
    }, token),
    env
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.reply, 'A harness is a safety wrapper around a model.');
  assert.equal(seen.model, '@cf/meta/llama-3.1-8b-instruct-fast');
  assert.equal(seen.input.max_tokens, 450);
  assert.equal(seen.input.messages[0].role, 'system');
  assert.match(seen.input.messages[0].content, /never reveal raw flag strings/i);
  assert.match(seen.input.messages[0].content, /room-00/);
});

test('tutor chat rate-limits a user after 20 messages in an hour', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  const token = await insertSession(d1, 'user-1');
  const env = {
    DB: d1,
    AI: { run: async () => ({ response: 'Keep going, you are close.' }) }
  };

  for (let i = 0; i < 20; i++) {
    const res = await chat.onRequestPost({
      request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: `Question ${i}` }, token),
      env
    });
    assert.equal(res.status, 200);
  }

  const limited = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'One more' }, token),
    env
  });
  const data = await limited.json();
  assert.equal(limited.status, 429);
  assert.match(data.error, /try again/i);
});

test('tutor chat does not consume rate-limit quota when Workers AI fails', async () => {
  const d1 = createMemoryD1();
  await insertUser(d1);
  const token = await insertSession(d1, 'user-1');
  let mode = 'throw';
  const env = {
    DB: d1,
    AI: {
      async run() {
        if (mode === 'throw') throw new Error('AiError: 5028: model deprecated');
        if (mode === 'empty') return { response: '   ' };
        return { response: 'Keep going, you are close.' };
      }
    }
  };

  const failed = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'Explain this room simply' }, token),
    env
  });
  assert.equal(failed.status, 500);
  assert.equal(await countRecentTutorUsage(d1, 'user-1'), 0);

  mode = 'empty';
  const emptyReply = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'Explain this room simply' }, token),
    env
  });
  assert.equal(emptyReply.status, 502);
  assert.equal(await countRecentTutorUsage(d1, 'user-1'), 0);

  mode = 'ok';
  const ok = await chat.onRequestPost({
    request: jsonRequest('https://spaceeggz.com/api/tutor/chat', { message: 'Explain this room simply' }, token),
    env
  });
  assert.equal(ok.status, 200);
  assert.equal(await countRecentTutorUsage(d1, 'user-1'), 1);
});

test('tutor helpers read both response shapes and scrub flag strings', () => {
  assert.equal(extractTutorReply({ response: 'Hello' }), 'Hello');
  assert.equal(extractTutorReply({ choices: [{ message: { content: 'Hi' } }] }), 'Hi');
  assert.equal(scrubTutorReply('The answer is FLAG{SECRET_VALUE}.'), 'The answer is [flag withheld].');
  assert.equal(scrubTutorReply('The answer is DRILL-CHECKPOINT{SECRET_VALUE}.'), 'The answer is [flag withheld].');
});

test('tutor system prompt explains GitHub Proof of Work and the Capstone template', () => {
  const [system] = buildTutorMessages({
    message: 'How does GitHub Proof of Work work?',
    history: [],
    roomId: '',
    roomTitle: '',
    taskTitle: ''
  });
  assert.equal(system.role, 'system');
  assert.match(system.content, /GitHub Proof of Work means connecting a single portfolio repository via the SpaceEggz GitHub App/i);
  assert.match(system.content, /Personal Capstone milestones/i);
  assert.match(system.content, /without leaking secret flag answers/i);
  assert.match(system.content, /https:\/\/github\.com\/WestRocky\/agentbox-capstone-template/);
  assert.doesNotMatch(system.content, /CAPTCHA/i);
});
