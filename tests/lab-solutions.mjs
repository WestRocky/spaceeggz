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
  'bld02-lab': `function answerWithCitations(query, chunks) {
    const q = String(query || '').toLowerCase();
    const retrieved = (chunks || []).filter((chunk) => {
      const text = String(chunk.text || '').toLowerCase();
      if (q.includes('refund')) return text.includes('refund');
      if (q.includes('support') || q.includes('open')) return text.includes('support');
      if (q.includes('shipping')) return text.includes('shipping');
      return false;
    });
    const hit = retrieved[0];
    return { answer: hit ? hit.text : '', citations: hit ? [hit.id] : [], retrievedIds: retrieved.map((chunk) => chunk.id) };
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
  }`
};

export const LAB_WRONG = {
  'b01-lab': `function classifyTrace() { return 'chat'; }`,
  'b02-lab': `function runToolCall() { return { ok: false }; }`,
  'b03-lab': `function runAgentLoop() { return { reply: 'nope', stopped: false, observation: null }; }`,
  'bld01-lab': `function runAgentLoop() { return { reply: '', stopped: false, steps: [] }; }`,
  'bld02-lab': `function answerWithCitations() { return { answer: '', citations: [], retrievedIds: [] }; }`,
  'bld03-lab': `function buildEval() { return { ok: true, failures: [] }; }`,
  'place-beginner': `function classifyTrace() { return 'chat'; }`,
  'place-foundations': `function parsePort() { return null; }`,
  'place-room00': `function classifyEvent() { return { status: 'ALLOW', reason: 'open' }; }`
};
