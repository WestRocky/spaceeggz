export const LAB_SOLUTIONS = {
  'b01-lab': `function classifyTrace(trace) {
    const steps = trace && Array.isArray(trace.steps) ? trace.steps : [];
    return steps.some((step) => step && (step.tool || step.role === 'tool')) ? 'agent' : 'chat';
  }`,
  'b02-lab': `function runToolCall(proposal, tools) {
    if (!proposal || typeof proposal !== 'object') return { ok: false, error: 'invalid proposal' };
    const name = proposal.name;
    const args = proposal.arguments && typeof proposal.arguments === 'object' ? proposal.arguments : null;
    if (!tools || typeof tools[name] !== 'function') return { ok: false, error: 'unknown tool' };
    if (!args) return { ok: false, error: 'invalid arguments' };
    if (name === 'lookup_order' && typeof args.order_id !== 'string') return { ok: false, error: 'bad arguments' };
    if (name === 'get_weather' && typeof args.city !== 'string') return { ok: false, error: 'bad arguments' };
    if (name === 'refund_order' && typeof args.order_id !== 'string') return { ok: false, error: 'bad arguments' };
    return tools[name](args);
  }`,
  'b03-lab': `function runAgentLoop(goal, mockModel, tools) {
    const first = mockModel(goal, null);
    if (!first || first.type !== 'tool') return { reply: first && first.reply ? first.reply : '', stopped: true, observation: null };
    const observation = tools.lookup_order(first.arguments || {});
    const second = mockModel(goal, observation);
    return { reply: second && second.reply ? second.reply : '', stopped: true, observation };
  }`,
  'bld01-lab': `function runAgentLoop(goal, mockModel, tools, options) {
    const maxSteps = options && Number.isInteger(options.maxSteps) ? options.maxSteps : 4;
    const steps = [];
    let reply = '';
    let stopped = false;
    for (let i = 0; i < maxSteps; i += 1) {
      let decision;
      try { decision = mockModel(goal, { steps }); } catch (_) { return { reply: 'Stopped after tool error.', stopped: true, steps }; }
      if (!decision || decision.type === 'stop') { reply = decision && decision.reply ? decision.reply : 'Stopped.'; stopped = true; break; }
      const tool = tools[decision.name];
      let result;
      try { result = typeof tool === 'function' ? tool(decision.arguments || {}) : { error: 'unknown tool' }; }
      catch (err) { result = { error: String(err && err.message ? err.message : err) }; }
      steps.push({ name: decision.name, arguments: decision.arguments || {}, result });
      if (result && result.error) { reply = 'Stopped after tool error.'; stopped = true; break; }
    }
    if (!stopped) { reply = 'Stopped at maxSteps.'; stopped = true; }
    return { reply, stopped, steps };
  }`,
  'bld02-lab': `function answerWithCitations(query, corpus) {
    const CHUNK_SIZE = 160, CHUNK_OVERLAP = 40, K1 = 1.2, B = 0.75, TOP_K = 2, DIM = 32;
    const tokenize = (text) => String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const fnv = (text) => { let h = 2166136261; const v = String(text || ''); for (let i = 0; i < v.length; i += 1) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const embed = (text) => { const vec = new Array(DIM).fill(0); for (const term of tokenize(text)) vec[fnv(term) % DIM] += 1; let n = 0; for (const x of vec) n += x * x; n = Math.sqrt(n) || 1; return vec.map((x) => x / n); };
    const cosine = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
    const minMax = (values) => { const min = Math.min(...values, 0); const max = Math.max(...values, 0); if (max === min) return values.map(() => 0); return values.map((v) => (v - min) / (max - min)); };
    const chunks = [];
    for (const doc of corpus || []) {
      const text = String(doc && doc.text ? doc.text : '');
      const id = String(doc && doc.id ? doc.id : '');
      if (!id) continue;
      if (text.length <= CHUNK_SIZE) { chunks.push({ id: id + '#0', text }); continue; }
      let start = 0, n = 0;
      while (start < text.length) {
        const end = Math.min(text.length, start + CHUNK_SIZE);
        chunks.push({ id: id + '#' + n, text: text.slice(start, end) });
        if (end >= text.length) break;
        start += CHUNK_SIZE - CHUNK_OVERLAP;
        n += 1;
      }
    }
    const docs = chunks.map((chunk) => tokenize(chunk.text));
    const nDocs = docs.length || 1;
    const avgdl = docs.reduce((sum, doc) => sum + doc.length, 0) / nDocs;
    const df = {};
    for (const doc of docs) for (const term of new Set(doc)) df[term] = (df[term] || 0) + 1;
    const qTerms = tokenize(query);
    const bm25 = chunks.map((chunk, index) => {
      const doc = docs[index];
      const tf = {};
      for (const term of doc) tf[term] = (tf[term] || 0) + 1;
      let score = 0;
      for (const term of qTerms) {
        const freq = tf[term] || 0;
        if (!freq) continue;
        const n = df[term] || 0;
        const idf = Math.log(1 + (nDocs - n + 0.5) / (n + 0.5));
        const denom = freq + K1 * (1 - B + B * (doc.length / (avgdl || 1)));
        score += idf * ((freq * (K1 + 1)) / denom);
      }
      return score;
    });
    const qVec = embed(query);
    const embeds = chunks.map((chunk) => cosine(qVec, embed(chunk.text)));
    const bm25N = minMax(bm25);
    const embedN = minMax(embeds);
    const scored = chunks.map((chunk, index) => ({ id: chunk.id, text: chunk.text, score: 0.5 * bm25N[index] + 0.5 * embedN[index] }));
    scored.sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)));
    const retrieved = scored.filter((item) => item.score > 0).slice(0, TOP_K);
    const bm25Ids = bm25.map((score, index) => ({ id: chunks[index].id, score })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id))).slice(0, TOP_K).map((item) => item.id);
    const embedIds = embeds.map((score, index) => ({ id: chunks[index].id, score })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id))).slice(0, TOP_K).map((item) => item.id);
    return { answer: retrieved.map((item) => item.text).join(' '), citations: retrieved.map((item) => item.id), retrievedIds: retrieved.map((item) => item.id), bm25Ids, embedIds };
  }`,
  'bld03-lab': `function buildEval(agent) {
    const failures = [];
    const tools = { lookup_order({ order_id }) { return { order_id, status: 'delivered_40_days_ago' }; } };
    const ran = agent.run('Can I refund order A19?', tools);
    if (!ran || !ran.usedObservation) failures.push('ignored tool result');
    const chunks = [{ id: 'chunk_refund', text: 'Refunds are allowed only within 30 days of delivery.' }];
    const retrieved = agent.retrieve('What is the refund window?', chunks);
    const citations = retrieved && Array.isArray(retrieved.citations) ? retrieved.citations : [];
    const retrievedIds = retrieved && Array.isArray(retrieved.retrievedIds) ? retrieved.retrievedIds : [];
    if (citations.some((id) => !retrievedIds.includes(id))) failures.push('cited unretrieved chunk');
    return { ok: failures.length === 0, failures };
  }`,
  'bld04-lab': `function runMemoryAgent(conversation, options) {
    const budget = options && Number.isInteger(options.tokenBudget) ? options.tokenBudget : 40;
    const shortTermLimit = options && Number.isInteger(options.shortTermLimit) ? options.shortTermLimit : 4;
    const turns = Array.isArray(conversation) ? conversation : [];
    const store = {};
    const forgotten = [];
    const shortTerm = [];
    const tokenCount = (text) => String(text || '').trim().split(/\\s+/).filter(Boolean).length;
    for (const turn of turns) {
      shortTerm.push(String(turn && turn.text ? turn.text : ''));
      while (shortTerm.length > shortTermLimit) shortTerm.shift();
      for (const fact of Array.isArray(turn && turn.facts) ? turn.facts : []) {
        if (!fact || !fact.key) continue;
        if (fact.stale) { if (store[fact.key]) { delete store[fact.key]; forgotten.push(fact.key); } continue; }
        store[fact.key] = String(fact.value || '');
      }
    }
    const required = [];
    for (const turn of turns) {
      for (const fact of Array.isArray(turn && turn.facts) ? turn.facts : []) {
        if (fact && fact.required && !fact.stale && store[fact.key] && !required.includes(fact.key)) required.push(fact.key);
      }
    }
    let summary = shortTerm.join(' | ');
    const keptFacts = required.map((key) => key + '=' + store[key]);
    let packed = keptFacts.join('; ') + (keptFacts.length ? ' || ' : '') + summary;
    while (tokenCount(packed) > budget && shortTerm.length) {
      shortTerm.shift();
      summary = shortTerm.join(' | ');
      packed = keptFacts.join('; ') + (keptFacts.length ? ' || ' : '') + summary;
    }
    if (tokenCount(packed) > budget) packed = keptFacts.join('; ');
    return { shortTerm: shortTerm.slice(), summary: packed, memory: { ...store }, retrieved: required.map((key) => ({ key, value: store[key] })), forgotten: [...new Set(forgotten)], tokens: tokenCount(packed) };
  }`,
  'bld05-lab': `function handleMcp(request, catalog) {
    const tools = Array.isArray(catalog) ? catalog : [];
    const err = (id, code, message) => ({ jsonrpc: '2.0', id: id === undefined ? null : id, error: { code, message } });
    if (!request || typeof request !== 'object' || Array.isArray(request)) return err(null, -32600, 'Invalid Request');
    if (request.jsonrpc !== '2.0' || typeof request.method !== 'string') return err(request.id, -32600, 'Invalid Request');
    if (request.method === 'tools/list') return { jsonrpc: '2.0', id: request.id, result: { tools: tools.map((tool) => ({ name: tool.name, description: tool.description, inputSchema: tool.inputSchema })) } };
    if (request.method === 'tools/call') {
      const params = request.params && typeof request.params === 'object' ? request.params : null;
      if (!params || typeof params.name !== 'string') return err(request.id, -32602, 'Invalid params');
      const tool = tools.find((item) => item.name === params.name);
      if (!tool) return err(request.id, -32601, 'Unknown tool');
      const schema = tool.inputSchema || {};
      const args = params.arguments;
      if (!args || typeof args !== 'object' || Array.isArray(args)) return err(request.id, -32602, 'arguments must be an object');
      for (const key of schema.required || []) if (!(key in args)) return err(request.id, -32602, 'missing ' + key);
      const props = schema.properties || {};
      for (const [key, value] of Object.entries(args)) {
        const spec = props[key];
        if (!spec) return err(request.id, -32602, 'unexpected ' + key);
        if (spec.type === 'string' && typeof value !== 'string') return err(request.id, -32602, key + ' must be a string');
        if (spec.type === 'number' && typeof value !== 'number') return err(request.id, -32602, key + ' must be a number');
      }
      const result = tool.run(args);
      if (result && result.error) return { jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: String(result.error) }], isError: true } };
      return { jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: JSON.stringify(result) }], isError: false } };
    }
    return err(request.id, -32601, 'Method not found');
  }`,
  'bld06-lab': `function runOrchestration(graph) {
    const tasks = Array.isArray(graph && graph.tasks) ? graph.tasks : [];
    const maxHops = graph && Number.isInteger(graph.maxHops) ? graph.maxHops : 8;
    const scratchpad = {};
    const messages = [{ from: 'planner', to: 'worker', type: 'plan', body: tasks.map((task) => task.id) }];
    const remaining = new Map(tasks.map((task) => [task.id, task]));
    const done = new Set();
    let hops = 0;
    while (remaining.size && hops < maxHops) {
      const ready = [...remaining.values()].filter((task) => (task.dependsOn || []).every((id) => done.has(id)));
      if (!ready.length) return { status: 'blocked', hops, scratchpad, messages, terminated: true, reason: 'cycle_or_missing_dep' };
      ready.sort((a, b) => String(a.id).localeCompare(String(b.id)));
      const task = ready[0];
      hops += 1;
      const input = (task.dependsOn || []).map((id) => scratchpad[id]).join('|');
      const output = task.kind + ':' + task.payload + ':' + input;
      scratchpad[task.id] = output;
      messages.push({ from: 'worker', to: 'reviewer', type: 'handoff', taskId: task.id, body: output });
      const approved = !String(task.payload || '').includes('REJECT');
      messages.push({ from: 'reviewer', to: 'planner', type: approved ? 'approve' : 'reject', taskId: task.id });
      if (!approved) return { status: 'rejected', hops, scratchpad, messages, terminated: true, reason: 'reviewer_rejected' };
      remaining.delete(task.id);
      done.add(task.id);
    }
    if (remaining.size) return { status: 'halted', hops, scratchpad, messages, terminated: true, reason: 'max_hops' };
    messages.push({ from: 'planner', to: 'reviewer', type: 'terminate', body: 'complete' });
    return { status: 'complete', hops, scratchpad, messages, terminated: true, reason: 'complete' };
  }`,
  'bld07-lab': `function scoreTraces(payload) {
    const prices = (payload && payload.prices) || {};
    const budget = Number(payload && payload.budgetUsd) || 0;
    return (payload.runs || []).map((run) => {
      const spans = run.spans || [];
      const byParent = {};
      for (const span of spans) {
        const parent = span.parentId == null ? 'root' : String(span.parentId);
        if (!byParent[parent]) byParent[parent] = [];
        byParent[parent].push(span);
      }
      const tree = (parentId) => (byParent[parentId] || []).slice().sort((a, b) => String(a.id).localeCompare(String(b.id))).map((span) => ({ id: span.id, name: span.name, kind: span.kind, children: tree(span.id) }));
      let cost = 0, promptTokens = 0, completionTokens = 0;
      for (const span of spans) {
        const prompt = Number(span.promptTokens) || 0;
        const completion = Number(span.completionTokens) || 0;
        promptTokens += prompt; completionTokens += completion;
        if (span.kind === 'model') {
          const price = prices[span.model] || { prompt: 0, completion: 0 };
          cost += (prompt / 1000) * price.prompt + (completion / 1000) * price.completion;
        }
      }
      cost = Math.round(cost * 1e6) / 1e6;
      return { id: run.id, promptTokens, completionTokens, costUsd: cost, overBudget: cost > budget, alarm: cost > budget ? 'budget_exceeded' : null, tree: tree('root') };
    });
  }`,
  'bld08-lab': `function handleRequest(request, state) {
    const store = state && typeof state === 'object' ? state : { idempotency: {}, logs: [] };
    if (!store.idempotency) store.idempotency = {};
    if (!Array.isArray(store.logs)) store.logs = [];
    const method = String(request && request.method ? request.method : '').toUpperCase();
    const path = String(request && request.path ? request.path : '');
    const headers = (request && request.headers) || {};
    const auth = String(headers.authorization || headers.Authorization || '');
    const timeoutMs = Number(request && request.timeoutMs);
    const elapsedMs = Number(request && request.elapsedMs) || 0;
    const retries = Number(request && request.retries) || 0;
    const log = (event, extra) => { store.logs.push({ event, path, method, ...extra }); };
    if (method === 'GET' && path === '/health') { log('health', { status: 200 }); return { status: 200, body: { ok: true }, logs: store.logs.slice() }; }
    if (method !== 'POST' || path !== '/v1/run') { log('not_found', { status: 404 }); return { status: 404, body: { error: 'not found' }, logs: store.logs.slice() }; }
    if (auth !== 'Bearer lab-token') { log('unauthorized', { status: 401 }); return { status: 401, body: { error: 'unauthorized' }, logs: store.logs.slice() }; }
    const body = request && request.body && typeof request.body === 'object' ? request.body : null;
    if (!body || typeof body.goal !== 'string' || !body.goal.trim()) { log('invalid', { status: 400 }); return { status: 400, body: { error: 'goal is required' }, logs: store.logs.slice() }; }
    if (Number.isFinite(timeoutMs) && timeoutMs > 0 && elapsedMs > timeoutMs) { log('timeout', { status: 504 }); return { status: 504, body: { error: 'timeout' }, logs: store.logs.slice() }; }
    const key = String(headers['idempotency-key'] || headers['Idempotency-Key'] || '');
    if (!key) { log('missing_idempotency', { status: 400 }); return { status: 400, body: { error: 'idempotency key required' }, logs: store.logs.slice() }; }
    if (store.idempotency[key]) { log('idempotent_replay', { status: 200, key }); return { status: 200, body: store.idempotency[key], logs: store.logs.slice(), replayed: true }; }
    if (request.failUntilRetry && retries < Number(request.failUntilRetry)) { log('retry', { status: 503, retries }); return { status: 503, body: { error: 'retry' }, logs: store.logs.slice(), retry: true }; }
    const result = { ok: true, goal: body.goal, echo: 'handled:' + body.goal };
    store.idempotency[key] = result;
    log('handled', { status: 200, key });
    return { status: 200, body: result, logs: store.logs.slice(), replayed: false };
  }`,
  'place-beginner': `function classifyTrace(trace) {
    const steps = trace && Array.isArray(trace.steps) ? trace.steps : [];
    return steps.some((step) => step && (step.tool || step.role === 'tool')) ? 'agent' : 'chat';
  }`,
  'place-foundations': `function parsePort(value) {
    if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) return null;
    const port = Number(value);
    if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
    return port;
  }`,
  'place-room00': `function classifyEvent(event) {
    if (!event || typeof event !== 'object') return { status: 'BLOCKED', reason: 'missing event' };
    if (event.tool !== 'lookup_order' || !event.args || typeof event.args.order_id !== 'string') {
      return { status: 'BLOCKED', reason: 'fail closed' };
    }
    return { status: 'ALLOW', reason: 'allowlisted lookup' };
  }`,
  'place-memory': `function compactMemory(turns, budget) {
    const list = Array.isArray(turns) ? turns : [];
    const cap = Number(budget) || 0;
    const kept = [];
    let tokens = 0;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const text = String((list[i] && list[i].text) || '');
      const next = text.split(/\\s+/).filter(Boolean).length;
      if (tokens + next > cap) break;
      kept.unshift(list[i]);
      tokens += next;
    }
    return { kept, dropped: list.slice(0, list.length - kept.length), tokens };
  }`,
  'place-mcp': `function handleMcp(request) {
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
  }`,
  'place-tracing': `function scoreTrace(trace) {
    const spans = Array.isArray(trace && trace.spans) ? trace.spans : [];
    const tokens = spans.reduce((sum, span) => sum + Number(span.promptTokens || 0) + Number(span.completionTokens || 0), 0);
    const costUsd = Number((tokens * 0.000002).toFixed(6));
    const budget = Number(trace && trace.budgetUsd) || 0;
    return { tokens, costUsd, overBudget: costUsd > budget };
  }`
};

export const LAB_WRONG = {
  'b01-lab': `function classifyTrace() { return 'chat'; }`,
  'b02-lab': `function runToolCall() { return { ok: false }; }`,
  'b03-lab': `function runAgentLoop() { return { reply: 'nope', stopped: false, observation: null }; }`,
  'bld01-lab': `function runAgentLoop() { return { reply: '', stopped: false, steps: [] }; }`,
  'bld02-lab': `function answerWithCitations() { return { answer: '', citations: [], retrievedIds: [], bm25Ids: [], embedIds: [] }; }`,
  'bld03-lab': `function buildEval() { return { ok: true, failures: [] }; }`,
  'bld04-lab': `function runMemoryAgent() { return { shortTerm: [], summary: '', memory: {}, retrieved: [], forgotten: [], tokens: 0 }; }`,
  'bld05-lab': `function handleMcp() { return { jsonrpc: '2.0', id: null, error: { code: -32601, message: 'nope' } }; }`,
  'bld06-lab': `function runOrchestration() { return { status: 'halted', hops: 0, scratchpad: {}, messages: [], terminated: true, reason: 'nope' }; }`,
  'bld07-lab': `function scoreTraces() { return []; }`,
  'bld08-lab': `function handleRequest() { return { status: 501, body: { error: 'nope' }, logs: [] }; }`,
  'place-beginner': `function classifyTrace() { return 'chat'; }`,
  'place-foundations': `function parsePort() { return null; }`,
  'place-room00': `function classifyEvent() { return { status: 'ALLOW', reason: 'open' }; }`,
  'place-memory': `function compactMemory() { return { kept: [], dropped: [], tokens: 0 }; }`,
  'place-mcp': `function handleMcp() { return { jsonrpc: '2.0', id: null, error: { code: -32601, message: 'nope' } }; }`,
  'place-tracing': `function scoreTrace() { return { tokens: 0, costUsd: 0, overBudget: true }; }`
};
