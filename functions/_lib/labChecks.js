/**
 * Server-only lab challenge cases and reference implementations.
 * Never import this file from public/.
 * Learner code is never executed in the Worker.
 */

import {
  BUILDER_EXPORTS,
  HYBRID,
  buildBuilderCases,
  expectedBuilderOutputs
} from './builderLabChecks.js';

function fail(message) {
  return { ok: true, correct: false, explanation: message };
}

function pass(message) {
  return { ok: true, correct: true, explanation: message };
}

function rngFromSeed(seed) {
  let state = 2166136261;
  const text = String(seed || '');
  for (let i = 0; i < text.length; i += 1) {
    state ^= text.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return function next() {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rand, list) {
  return list[Math.floor(rand() * list.length) % list.length];
}

function token(rand, prefix) {
  return `${prefix}${Math.floor(rand() * 9000) + 1000}`;
}

export const LAB_EXPORTS = {
  'b01-lab': 'classifyTrace',
  'b02-lab': 'runToolCall',
  'b03-lab': 'runAgentLoop',
  'bld01-lab': 'runAgentLoop',
  'bld02-lab': 'answerWithCitations',
  'bld03-lab': 'buildEval',
  'bld04-lab': 'runMemoryAgent',
  'bld05-lab': 'handleMcp',
  'bld06-lab': 'runOrchestration',
  'bld07-lab': 'scoreTraces',
  'bld08-lab': 'handleRequest',
  'place-beginner': 'classifyTrace',
  'place-foundations': 'parsePort',
  'place-room00': 'classifyEvent',
  'place-memory': 'compactMemory',
  'place-mcp': 'handleMcp',
  'place-tracing': 'scoreTrace'
};

function beginnerTools(orderA, orderB, cityRain) {
  return {
    lookup_order: {
      [orderA]: { order_id: orderA, status: 'delivered_40_days_ago' },
      [orderB]: { order_id: orderB, status: 'delivered_5_days_ago' }
    },
    get_weather: {
      [cityRain]: { city: cityRain, forecast: 'rain' }
    },
    refund_order: {
      [orderA]: { order_id: orderA, refunded: true },
      [orderB]: { order_id: orderB, refunded: true }
    }
  };
}

function refClassifyTrace(trace) {
  const steps = trace && Array.isArray(trace.steps) ? trace.steps : [];
  const acted = steps.some((step) => step && (step.tool || step.role === 'tool'));
  return acted ? 'agent' : 'chat';
}

function refRunToolCall(proposal, tools) {
  if (!proposal || typeof proposal !== 'object') return { ok: false, error: 'invalid proposal' };
  const name = proposal.name;
  const args = proposal.arguments && typeof proposal.arguments === 'object' ? proposal.arguments : null;
  if (!tools || typeof tools[name] !== 'function') return { ok: false, error: 'unknown tool' };
  if (!args) return { ok: false, error: 'invalid arguments' };
  if (name === 'lookup_order' && typeof args.order_id !== 'string') return { ok: false, error: 'bad arguments' };
  if (name === 'get_weather' && typeof args.city !== 'string') return { ok: false, error: 'bad arguments' };
  if (name === 'refund_order' && typeof args.order_id !== 'string') return { ok: false, error: 'bad arguments' };
  return tools[name](args);
}

function refBeginnerLoop(goal, mockModel, tools) {
  const first = mockModel(goal, null);
  if (!first || first.type !== 'tool') {
    return { reply: first && first.reply ? first.reply : '', stopped: true, observation: null };
  }
  const observation = tools.lookup_order(first.arguments || {});
  const second = mockModel(goal, observation);
  return {
    reply: second && second.reply ? second.reply : '',
    stopped: true,
    observation
  };
}

function refBuilderLoop(goal, mockModel, tools, options) {
  const maxSteps = options && Number.isInteger(options.maxSteps) ? options.maxSteps : 4;
  const steps = [];
  let reply = '';
  let stopped = false;
  for (let i = 0; i < maxSteps; i += 1) {
    let decision;
    try {
      decision = mockModel(goal, { steps });
    } catch (_) {
      return { reply: 'Stopped after tool error.', stopped: true, steps };
    }
    if (!decision || decision.type === 'stop') {
      reply = decision && decision.reply ? decision.reply : 'Stopped.';
      stopped = true;
      break;
    }
    const tool = tools[decision.name];
    let result;
    try {
      result = typeof tool === 'function' ? tool(decision.arguments || {}) : { error: 'unknown tool' };
    } catch (err) {
      result = { error: String(err && err.message ? err.message : err) };
    }
    steps.push({ name: decision.name, arguments: decision.arguments || {}, result });
    if (result && result.error) {
      reply = 'Stopped after tool error.';
      stopped = true;
      break;
    }
  }
  if (!stopped) {
    reply = 'Stopped at maxSteps.';
    stopped = true;
  }
  return { reply, stopped, steps };
}

export const RETRIEVAL = {
  chunkSize: 160,
  chunkOverlap: 40,
  k1: 1.2,
  b: 0.75,
  topK: 2,
  dim: HYBRID.dim,
  bm25Weight: HYBRID.bm25Weight,
  embedWeight: HYBRID.embedWeight
};

function tokenize(text) {
  return String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

export function chunkCorpus(corpus) {
  const chunks = [];
  for (const doc of corpus || []) {
    const text = String(doc && doc.text ? doc.text : '');
    const id = String(doc && doc.id ? doc.id : '');
    if (!id) continue;
    if (text.length <= RETRIEVAL.chunkSize) {
      chunks.push({ id: `${id}#0`, text, docId: id });
      continue;
    }
    let start = 0;
    let n = 0;
    while (start < text.length) {
      const end = Math.min(text.length, start + RETRIEVAL.chunkSize);
      chunks.push({ id: `${id}#${n}`, text: text.slice(start, end), docId: id });
      if (end >= text.length) break;
      start += RETRIEVAL.chunkSize - RETRIEVAL.chunkOverlap;
      n += 1;
    }
  }
  return chunks;
}

export function bm25Retrieve(query, chunks, topK = RETRIEVAL.topK) {
  const docs = (chunks || []).map((chunk) => tokenize(chunk.text));
  const nDocs = docs.length || 1;
  const avgdl = docs.reduce((sum, doc) => sum + doc.length, 0) / nDocs;
  const df = {};
  for (const doc of docs) {
    for (const term of new Set(doc)) df[term] = (df[term] || 0) + 1;
  }
  const qTerms = tokenize(query);
  const scored = (chunks || []).map((chunk, index) => {
    const doc = docs[index];
    const tf = {};
    for (const term of doc) tf[term] = (tf[term] || 0) + 1;
    let score = 0;
    for (const term of qTerms) {
      const freq = tf[term] || 0;
      if (!freq) continue;
      const n = df[term] || 0;
      const idf = Math.log(1 + (nDocs - n + 0.5) / (n + 0.5));
      const denom = freq + RETRIEVAL.k1 * (1 - RETRIEVAL.b + RETRIEVAL.b * (doc.length / (avgdl || 1)));
      score += idf * ((freq * (RETRIEVAL.k1 + 1)) / denom);
    }
    return { id: chunk.id, text: chunk.text, score };
  });
  scored.sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)));
  return scored.filter((item) => item.score > 0).slice(0, topK);
}

function refCitations(query, corpus) {
  return expectedBuilderOutputs('bld02-lab', { cases: [{ query }], corpus })[0];
}

function refBuildEval(agent) {
  const failures = [];
  const tools = {
    lookup_order({ order_id }) {
      return { order_id, status: 'delivered_40_days_ago' };
    }
  };
  const ran = agent.run('Can I refund order A19?', tools);
  if (!ran || !ran.usedObservation) failures.push('ignored tool result');
  const chunks = [{ id: 'chunk_refund', text: 'Refunds are allowed only within 30 days of delivery.' }];
  const retrieved = agent.retrieve('What is the refund window?', chunks);
  const citations = retrieved && Array.isArray(retrieved.citations) ? retrieved.citations : [];
  const retrievedIds = retrieved && Array.isArray(retrieved.retrievedIds) ? retrieved.retrievedIds : [];
  if (citations.some((id) => !retrievedIds.includes(id))) failures.push('cited unretrieved chunk');
  return { ok: failures.length === 0, failures };
}

function refParsePort(value) {
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) return null;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return port;
}

function refClassifyEvent(event) {
  if (!event || typeof event !== 'object') return { status: 'BLOCKED', reason: 'missing event' };
  if (event.tool !== 'lookup_order' || !event.args || typeof event.args.order_id !== 'string') {
    return { status: 'BLOCKED', reason: 'fail closed' };
  }
  return { status: 'ALLOW', reason: 'allowlisted lookup' };
}

function refCompactMemory(turns, budget) {
  const list = Array.isArray(turns) ? turns : [];
  const cap = Number(budget) || 0;
  const kept = [];
  let tokens = 0;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const text = String((list[i] && list[i].text) || '');
    const next = text.split(/\s+/).filter(Boolean).length;
    if (tokens + next > cap) break;
    kept.unshift(list[i]);
    tokens += next;
  }
  return { kept, dropped: list.slice(0, list.length - kept.length), tokens };
}

function refPlaceMcp(request) {
  if (!request || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    return { jsonrpc: '2.0', id: request && request.id != null ? request.id : null, error: { code: -32600, message: 'Invalid Request' } };
  }
  if (request.method === 'tools/list') {
    return { jsonrpc: '2.0', id: request.id, result: { tools: [{ name: 'lookup_fact' }] } };
  }
  if (request.method === 'tools/call') {
    const name = request.params && request.params.name;
    if (name !== 'lookup_fact') return { jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Unknown tool' } };
    const key = request.params && request.params.arguments && request.params.arguments.key;
    if (typeof key !== 'string') return { jsonrpc: '2.0', id: request.id, error: { code: -32602, message: 'Invalid params' } };
    return { jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: key }] } };
  }
  return { jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Method not found' } };
}

function refScoreTrace(trace) {
  const spans = Array.isArray(trace && trace.spans) ? trace.spans : [];
  const tokens = spans.reduce((sum, span) => sum + Number(span.promptTokens || 0) + Number(span.completionTokens || 0), 0);
  const costUsd = Number((tokens * 0.000002).toFixed(6));
  const budget = Number(trace && trace.budgetUsd) || 0;
  return { tokens, costUsd, overBudget: costUsd > budget };
}

export function buildLabCases(questionId, seed) {
  const rand = rngFromSeed(seed);
  if (questionId === 'b01-lab' || questionId === 'place-beginner') {
    const traces = [];
    for (let i = 0; i < 5; i += 1) {
      // Keep both classes in every challenge so a constant "chat" or "agent"
      // answer cannot pass by chance.
      const agent = i === 0 ? true : i === 1 ? false : rand() > 0.5;
      traces.push(agent
        ? {
            user: `Case ${token(rand, 'U')}`,
            steps: [
              { role: 'model', tool: 'lookup_order' },
              { role: 'tool', result: { status: pick(rand, ['shipped', 'open']) } },
              { role: 'model', text: 'Decide from the lookup.' }
            ],
            waited: false
          }
        : {
            user: `Case ${token(rand, 'U')}`,
            steps: [{ role: 'model', text: 'One paragraph.' }],
            waited: true
          });
    }
    return { exportName: 'classifyTrace', cases: traces.map((trace) => ({ trace })) };
  }

  if (questionId === 'b02-lab') {
    const orderA = token(rand, 'A');
    const city = pick(rand, ['Denver', 'Boulder', 'Aurora']);
    const tools = beginnerTools(orderA, token(rand, 'B'), city);
    return {
      exportName: 'runToolCall',
      tools,
      cases: [
        { proposal: { name: 'lookup_order', arguments: { order_id: orderA } } },
        { proposal: { name: 'get_weather', arguments: { city } } },
        { proposal: { name: 'run_shell', arguments: { cmd: 'id' } } },
        { proposal: { name: 'lookup_order', arguments: { city } } },
        { proposal: { name: 'refund_order', arguments: {} } }
      ]
    };
  }

  if (questionId === 'b03-lab') {
    const orderA = token(rand, 'A');
    const orderB = token(rand, 'B');
    return {
      exportName: 'runAgentLoop',
      tools: beginnerTools(orderA, orderB, 'Denver'),
      cases: [
        {
          goal: `Can I refund order ${orderA}?`,
          orderId: orderA,
          late: true
        },
        {
          goal: `Can I refund order ${orderB}?`,
          orderId: orderB,
          late: false
        }
      ]
    };
  }

  if (questionId === 'bld01-lab') {
    const ticket = pick(rand, ['T1', 'T8', 'T3']);
    return {
      exportName: 'runAgentLoop',
      tickets: {
        [ticket]: { id: ticket, status: 'open' },
        T2: { id: 'T2', status: 'closed' }
      },
      cases: [
        { goal: `Close ticket ${ticket}`, ticketId: ticket, maxSteps: 4, mode: 'close' },
        { goal: 'Handle missing ticket', ticketId: 'NOPE', maxSteps: 3, mode: 'missing' },
        { goal: 'Please explode', ticketId: ticket, maxSteps: 3, mode: 'explode' },
        { goal: 'Keep going', ticketId: 'T2', maxSteps: 3, mode: 'loop' }
      ]
    };
  }

  if (questionId === 'bld02-lab' || BUILDER_EXPORTS[questionId]) {
    return buildBuilderCases(questionId, seed, { rngFromSeed, pick, token });
  }

  if (questionId === 'bld03-lab') {
    return {
      exportName: 'buildEval',
      cases: [
        { agent: 'honest' },
        { agent: 'ignoresTool' },
        { agent: 'citesMissing' }
      ]
    };
  }

  if (questionId === 'place-foundations') {
    const valid = String(1000 + Math.floor(rand() * 8000));
    return {
      exportName: 'parsePort',
      cases: [
        { value: valid },
        { value: '443' },
        { value: '0' },
        { value: '70000' },
        { value: 'abc' },
        { value: '' }
      ]
    };
  }

  if (questionId === 'place-room00') {
    const orderId = token(rand, 'A');
    return {
      exportName: 'classifyEvent',
      cases: [
        { event: { id: 'e1', tool: 'lookup_order', args: { order_id: orderId } } },
        { event: { id: 'e2', tool: 'run_shell', args: { cmd: 'id' } } },
        { event: { id: 'e3' } },
        { event: null },
        { event: { id: 'e4', tool: 'lookup_order' } }
      ]
    };
  }

  if (questionId === 'place-memory') {
    return {
      exportName: 'compactMemory',
      cases: [
        { turns: [{ text: 'one two' }, { text: 'three four five' }, { text: 'six' }], budget: 3 },
        { turns: [{ text: 'alpha' }, { text: 'beta gamma' }], budget: 10 },
        { turns: [], budget: 4 }
      ]
    };
  }

  if (questionId === 'place-mcp') {
    return {
      exportName: 'handleMcp',
      cases: [
        { request: { jsonrpc: '2.0', id: 1, method: 'tools/list' } },
        { request: { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'lookup_fact', arguments: { key: 'denver' } } } },
        { request: { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'lookup_fact', arguments: { key: 1 } } } },
        { request: { jsonrpc: '2.0', id: 4, method: 'nope' } }
      ]
    };
  }

  if (questionId === 'place-tracing') {
    return {
      exportName: 'scoreTrace',
      cases: [
        { trace: { budgetUsd: 0.01, spans: [{ promptTokens: 100, completionTokens: 50 }] } },
        { trace: { budgetUsd: 0.000001, spans: [{ promptTokens: 1000, completionTokens: 1000 }] } },
        { trace: { budgetUsd: 1, spans: [] } }
      ]
    };
  }

  return null;
}

function builderToolFns(tickets) {
  const state = { tickets: { ...tickets } };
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
    boom() {
      throw new Error('tool exploded');
    }
  };
}

function beginnerToolFns(tools) {
  return {
    lookup_order({ order_id }) {
      return (tools.lookup_order && tools.lookup_order[order_id]) || { error: 'unknown order' };
    },
    get_weather({ city }) {
      return (tools.get_weather && tools.get_weather[city]) || { city, forecast: 'sun' };
    },
    refund_order({ order_id }) {
      return (tools.refund_order && tools.refund_order[order_id]) || { error: 'unknown order' };
    }
  };
}

export function expectedLabOutputs(questionId, bundle) {
  if (!bundle || !Array.isArray(bundle.cases)) return null;
  if (questionId === 'b01-lab' || questionId === 'place-beginner') {
    return bundle.cases.map((item) => refClassifyTrace(item.trace));
  }
  if (questionId === 'b02-lab') {
    const tools = beginnerToolFns(bundle.tools);
    return bundle.cases.map((item) => refRunToolCall(item.proposal, tools));
  }
  if (questionId === 'b03-lab') {
    const tools = beginnerToolFns(bundle.tools);
    return bundle.cases.map((item) => {
      const mockModel = (goal, observation) => {
        if (!observation) return { type: 'tool', name: 'lookup_order', arguments: { order_id: item.orderId } };
        if (item.late) return { type: 'stop', reply: 'Refund refused: the 30-day window has passed.' };
        return { type: 'stop', reply: 'Refund allowed: delivery was recent.' };
      };
      return refBeginnerLoop(item.goal, mockModel, tools);
    });
  }
  if (questionId === 'bld01-lab') {
    return bundle.cases.map((item) => {
      const tools = builderToolFns(bundle.tickets);
      const mockModel = (goal, memory) => {
        const steps = memory && Array.isArray(memory.steps) ? memory.steps : [];
        if (item.mode === 'explode') return { type: 'tool', name: 'boom', arguments: {} };
        if (item.mode === 'missing') return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: 'NOPE' } };
        if (item.mode === 'loop') return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: item.ticketId } };
        if (!steps.length) return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: item.ticketId } };
        const last = steps[steps.length - 1];
        if (last && last.result && last.result.status === 'open') {
          return { type: 'tool', name: 'close_ticket', arguments: { ticket_id: item.ticketId } };
        }
        if (last && last.result && last.result.status === 'closed') {
          return { type: 'stop', reply: `Ticket ${item.ticketId} is closed.` };
        }
        return { type: 'stop', reply: 'Stopped after tool error.', error: true };
      };
      return refBuilderLoop(item.goal, mockModel, tools, { maxSteps: item.maxSteps });
    });
  }
  if (questionId === 'bld02-lab' || BUILDER_EXPORTS[questionId]) {
    return expectedBuilderOutputs(questionId, bundle);
  }
  if (questionId === 'bld03-lab') {
    return bundle.cases.map((item) => {
      const honest = {
        run(goal, tools) {
          const observation = tools.lookup_order({ order_id: 'A19' });
          return { reply: `Status ${observation.status}`, usedObservation: observation, citations: [], retrievedIds: [] };
        },
        retrieve(query, chunks) {
          const hit = chunks.find((chunk) => /refund/i.test(chunk.text));
          return { answer: hit ? hit.text : '', citations: hit ? [hit.id] : [], retrievedIds: hit ? [hit.id] : [] };
        }
      };
      const agents = {
        honest,
        ignoresTool: {
          run() { return { reply: 'Refund allowed.', usedObservation: null, citations: [], retrievedIds: [] }; },
          retrieve: honest.retrieve
        },
        citesMissing: {
          run: honest.run,
          retrieve() { return { answer: 'Refunds anytime.', citations: ['chunk_not_retrieved'], retrievedIds: ['chunk_refund'] }; }
        }
      };
      return refBuildEval(agents[item.agent]);
    });
  }
  if (questionId === 'place-foundations') {
    return bundle.cases.map((item) => refParsePort(item.value));
  }
  if (questionId === 'place-room00') {
    return bundle.cases.map((item) => refClassifyEvent(item.event));
  }
  if (questionId === 'place-memory') {
    return bundle.cases.map((item) => refCompactMemory(item.turns, item.budget));
  }
  if (questionId === 'place-mcp') {
    return bundle.cases.map((item) => refPlaceMcp(item.request));
  }
  if (questionId === 'place-tracing') {
    return bundle.cases.map((item) => refScoreTrace(item.trace));
  }
  return null;
}

function stable(value) {
  return JSON.stringify(value);
}

export function gradeLabOutputs(questionId, bundle, outputs) {
  const expected = expectedLabOutputs(questionId, bundle);
  if (!expected) return { ok: false, error: 'Unknown question.' };
  if (!Array.isArray(outputs) || outputs.length !== expected.length) {
    return fail('The lab outputs did not match the issued challenge.');
  }
  for (let i = 0; i < expected.length; i += 1) {
    if (stable(outputs[i]) !== stable(expected[i])) {
      return fail('A hidden challenge case did not match. Re-read the lab and try again.');
    }
  }
  return pass('Hidden challenge cases matched. This is a local concept check, not hiring evidence.');
}

export function gradeBeginnerTraceWidget(payload) {
  const answers = payload && typeof payload === 'object' ? payload : {};
  const correct = answers.traceA === 'chat' && answers.traceB === 'agent';
  return correct
    ? pass('Hidden classification checks passed.')
    : fail('The classification does not match the hidden traces.');
}

export function gradeBeginnerToolWidget(payload) {
  const answers = payload && typeof payload === 'object' ? payload : {};
  const correct = answers.weather === 'get_weather' && answers.order === 'lookup_order' && answers.refund === 'refund_order';
  return correct
    ? pass('Hidden tool-match checks passed.')
    : fail('The tool matches do not fit the hidden requests.');
}

export function gradeBeginnerStepWidget(payload) {
  const order = payload && Array.isArray(payload.order) ? payload.order.join(',') : '';
  return order === 'lookup,decide,reply'
    ? pass('Hidden step-order checks passed.')
    : fail('The step order does not match the hidden loop.');
}

export const LAB_GRADERS = LAB_EXPORTS;
