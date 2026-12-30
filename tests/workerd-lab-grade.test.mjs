import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { LAB_SOLUTIONS, LAB_WRONG } from './lab-solutions.mjs';

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on('error', reject);
  });
}

async function waitForReady(base, child, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode !== null) throw new Error(`wrangler pages dev exited early with ${child.exitCode}`);
    try {
      const res = await fetch(base + '/');
      if (res.status) return;
    } catch (_) {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('wrangler pages dev did not become ready');
}

function runSolution(questionId, code, bundle) {
  const exportName = bundle.exportName;
  const exported = new Function(`${code}\nreturn typeof ${exportName} === "function" ? ${exportName} : null;`)();
  if (typeof exported !== 'function') throw new Error(`${exportName} missing`);
  const toolsFromTables = (tables) => ({
    lookup_order({ order_id }) { return (tables.lookup_order && tables.lookup_order[order_id]) || { error: 'unknown order' }; },
    get_weather({ city }) { return (tables.get_weather && tables.get_weather[city]) || { city, forecast: 'sun' }; },
    refund_order({ order_id }) { return (tables.refund_order && tables.refund_order[order_id]) || { error: 'unknown order' }; }
  });
  const builderTools = (tickets) => {
    const state = { tickets: { ...(tickets || {}) } };
    return {
      lookup_ticket({ ticket_id }) {
        if (!state.tickets[ticket_id]) return { error: 'unknown ticket' };
        return { ...state.tickets[ticket_id] };
      },
      close_ticket({ ticket_id }) {
        if (!state.tickets[ticket_id]) return { error: 'unknown ticket' };
        state.tickets[ticket_id] = { id: ticket_id, status: 'closed' };
        return { ...state.tickets[ticket_id] };
      },
      boom() { throw new Error('tool exploded'); }
    };
  };
  const honest = {
    run(goal, tools) {
      const observation = tools.lookup_order({ order_id: 'A19' });
      return { reply: `Status ${observation.status}`, usedObservation: observation, citations: [], retrievedIds: [] };
    },
    retrieve(query, chunks) {
      const hit = (chunks || []).find((chunk) => /refund/i.test(chunk.text));
      return { answer: hit ? hit.text : '', citations: hit ? [hit.id] : [], retrievedIds: hit ? [hit.id] : [] };
    }
  };
  const agents = {
    honest,
    ignoresTool: { run() { return { reply: 'Refund allowed.', usedObservation: null, citations: [], retrievedIds: [] }; }, retrieve: honest.retrieve },
    citesMissing: { run: honest.run, retrieve() { return { answer: 'Refunds anytime.', citations: ['chunk_not_retrieved'], retrievedIds: ['chunk_refund'] }; } }
  };
  const httpState = { idempotency: {}, logs: [] };
  return (bundle.cases || []).map((item) => {
    if (questionId === 'b01-lab' || questionId === 'place-beginner') return exported(item.trace);
    if (questionId === 'b02-lab') return exported(item.proposal, toolsFromTables(bundle.tools));
    if (questionId === 'b03-lab') {
      const tools = toolsFromTables(bundle.tools);
      const mockModel = (goal, observation) => {
        if (!observation) return { type: 'tool', name: 'lookup_order', arguments: { order_id: item.orderId } };
        if (item.late) return { type: 'stop', reply: 'Refund refused: the 30-day window has passed.' };
        return { type: 'stop', reply: 'Refund allowed: delivery was recent.' };
      };
      return exported(item.goal, mockModel, tools);
    }
    if (questionId === 'bld01-lab') {
      const tools = builderTools(bundle.tickets);
      const mockModel = (goal, memory) => {
        const steps = memory && Array.isArray(memory.steps) ? memory.steps : [];
        if (item.mode === 'explode') return { type: 'tool', name: 'boom', arguments: {} };
        if (item.mode === 'missing') return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: 'NOPE' } };
        if (item.mode === 'loop') return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: item.ticketId } };
        if (!steps.length) return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: item.ticketId } };
        const last = steps[steps.length - 1];
        if (last && last.result && last.result.status === 'open') return { type: 'tool', name: 'close_ticket', arguments: { ticket_id: item.ticketId } };
        if (last && last.result && last.result.status === 'closed') return { type: 'stop', reply: `Ticket ${item.ticketId} is closed.` };
        return { type: 'stop', reply: 'Stopped after tool error.', error: true };
      };
      return exported(item.goal, mockModel, tools, { maxSteps: item.maxSteps });
    }
    if (questionId === 'bld02-lab') return exported(item.query, bundle.corpus);
    if (questionId === 'bld03-lab') {
      const result = exported(agents[item.agent]);
      return typeof result === 'function' ? result() : result;
    }
    if (questionId === 'bld04-lab') return exported(item.conversation, item.options);
    if (questionId === 'bld05-lab') {
      const facts = bundle.facts || {};
      const catalog = [
        { name: 'lookup_fact', description: 'Look up a stored fact by key.', inputSchema: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] }, run({ key }) { return facts[key] ? { key, value: facts[key] } : { error: 'unknown key' }; } },
        { name: 'add_numbers', description: 'Add two numbers.', inputSchema: { type: 'object', properties: { a: { type: 'number' }, b: { type: 'number' } }, required: ['a', 'b'] }, run({ a, b }) { return { sum: a + b }; } }
      ];
      return exported(item.request, catalog);
    }
    if (questionId === 'bld06-lab') return exported(item.graph);
    if (questionId === 'bld07-lab') return exported(item.payload);
    if (questionId === 'bld08-lab') return exported(item.request, httpState);
    if (questionId === 'place-foundations') return exported(item.value);
    if (questionId === 'place-room00') return exported(item.event);
    if (questionId === 'place-memory') return exported(item.turns, item.budget);
    if (questionId === 'place-mcp') return exported(item.request);
    if (questionId === 'place-tracing') return exported(item.trace);
    throw new Error(`unknown lab ${questionId}`);
  });
}

async function post(base, path, body) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('workerd challenge grading accepts correct labs and rejects wrong ones', async (t) => {
  const migrate = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'migrations', 'apply', 'spaceeggz-agentbox-db', '--local'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  await new Promise((resolve, reject) => {
    migrate.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`d1 migrate exited ${code}`))));
    migrate.on('error', reject);
  });
  const reset = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'spaceeggz-agentbox-db', '--local', '--command', 'DELETE FROM auth_attempts'],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  await new Promise((resolve, reject) => {
    reset.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`rate-limit reset exited ${code}`))));
    reset.on('error', reject);
  });

  const port = await freePort();
  const child = spawn(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'pages', 'dev', 'public',
      '--port', String(port),
      '--ip', '127.0.0.1',
      '--binding', 'AI=local',
      '--binding', 'GRADE_RECEIPT_SECRET=ci-lab-grade-secret'
    ],
    { cwd: process.cwd(), env: { ...process.env, CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  let log = '';
  child.stdout.on('data', (chunk) => { log += chunk; });
  child.stderr.on('data', (chunk) => { log += chunk; });
  t.after(() => {
    if (child.exitCode === null) child.kill('SIGTERM');
  });

  const base = `http://127.0.0.1:${port}`;
  try {
    await waitForReady(base, child);
  } catch (err) {
    throw new Error(`${err.message}\n${log}`);
  }

  for (const questionId of Object.keys(LAB_SOLUTIONS)) {
    const issued = await post(base, '/api/grade/challenge', { questionId });
    assert.equal(issued.status, 200, `${questionId} challenge: ${JSON.stringify(issued.data)}`);
    const challenge = issued.data.challenge;
    const outputs = runSolution(questionId, LAB_SOLUTIONS[questionId], challenge.payload.bundle);
    const graded = await post(base, '/api/grade', { questionId, kind: 'lab', challenge, outputs });
    assert.equal(graded.status, 200, `${questionId} correct grade status`);
    assert.equal(graded.data.correct, true, `${questionId} correct solution should pass: ${graded.data.explanation || graded.data.error}`);

    const replay = await post(base, '/api/grade', { questionId, kind: 'lab', challenge, outputs });
    assert.equal(replay.status, 400, `${questionId} replay should fail`);

    const wrongIssue = await post(base, '/api/grade/challenge', { questionId });
    assert.equal(wrongIssue.status, 200, `${questionId} wrong challenge: ${JSON.stringify(wrongIssue.data)}`);
    const wrongChallenge = wrongIssue.data.challenge;
    const wrongOutputs = runSolution(questionId, LAB_WRONG[questionId], wrongChallenge.payload.bundle);
    const wrong = await post(base, '/api/grade', {
      questionId,
      kind: 'lab',
      challenge: wrongChallenge,
      outputs: wrongOutputs
    });
    assert.equal(wrong.status, 200, `${questionId} wrong grade status`);
    assert.equal(wrong.data.correct, false, `${questionId} wrong solution should fail`);
  }

  const tamperedIssue = await post(base, '/api/grade/challenge', { questionId: 'b01-lab' });
  const tampered = tamperedIssue.data.challenge;
  tampered.payload.bundle.cases[0].trace.waited = !tampered.payload.bundle.cases[0].trace.waited;
  const tamperedGrade = await post(base, '/api/grade', {
    questionId: 'b01-lab',
    kind: 'lab',
    challenge: tampered,
    outputs: []
  });
  assert.equal(tamperedGrade.status, 400);

  const missingOutputsIssue = await post(base, '/api/grade/challenge', { questionId: 'b01-lab' });
  const missingOutputs = await post(base, '/api/grade', {
    questionId: 'b01-lab',
    kind: 'lab',
    challenge: missingOutputsIssue.data.challenge
  });
  assert.equal(missingOutputs.status, 400);
  assert.match(String(missingOutputs.data.error || ''), /outputs must be an array or object/);
});
