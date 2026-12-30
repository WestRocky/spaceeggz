/* SpaceEggz // Browser sandbox for lab challenge-response grading. */
window.AgentBox = window.AgentBox || {};

window.AgentBox.LabSandbox = (function () {
  const WORKER_SOURCE = `
    function toolsFromTables(tables) {
      const src = tables || {};
      return {
        lookup_order({ order_id }) { return (src.lookup_order && src.lookup_order[order_id]) || { error: 'unknown order' }; },
        get_weather({ city }) { return (src.get_weather && src.get_weather[city]) || { city, forecast: 'sun' }; },
        refund_order({ order_id }) { return (src.refund_order && src.refund_order[order_id]) || { error: 'unknown order' }; }
      };
    }
    function builderTools(tickets) {
      const state = { tickets: Object.assign({}, tickets || {}) };
      return {
        lookup_ticket({ ticket_id }) {
          if (!state.tickets[ticket_id]) return { error: 'unknown ticket' };
          return Object.assign({}, state.tickets[ticket_id]);
        },
        close_ticket({ ticket_id }) {
          if (!state.tickets[ticket_id]) return { error: 'unknown ticket' };
          state.tickets[ticket_id] = { id: ticket_id, status: 'closed' };
          return Object.assign({}, state.tickets[ticket_id]);
        },
        boom() { throw new Error('tool exploded'); }
      };
    }
    function agents() {
      const honest = {
        run(goal, tools) {
          const observation = tools.lookup_order({ order_id: 'A19' });
          return { reply: 'Status ' + observation.status, usedObservation: observation, citations: [], retrievedIds: [] };
        },
        retrieve(query, chunks) {
          const hit = (chunks || []).find((chunk) => /refund/i.test(chunk.text));
          return { answer: hit ? hit.text : '', citations: hit ? [hit.id] : [], retrievedIds: hit ? [hit.id] : [] };
        }
      };
      return {
        honest,
        ignoresTool: { run() { return { reply: 'Refund allowed.', usedObservation: null, citations: [], retrievedIds: [] }; }, retrieve: honest.retrieve },
        citesMissing: { run: honest.run, retrieve() { return { answer: 'Refunds anytime.', citations: ['chunk_not_retrieved'], retrievedIds: ['chunk_refund'] }; } }
      };
    }
    self.onmessage = (event) => {
      const data = event.data || {};
      try {
        const factory = new Function(String(data.code || '') + '\\nreturn typeof ' + data.exportName + ' === "function" ? ' + data.exportName + ' : null;');
        const exported = factory();
        if (typeof exported !== 'function') throw new Error(data.exportName + ' is not defined');
        const bundle = data.bundle || {};
        const outputs = (bundle.cases || []).map((item) => {
          if (data.questionId === 'b01-lab' || data.questionId === 'place-beginner') return exported(item.trace);
          if (data.questionId === 'b02-lab') return exported(item.proposal, toolsFromTables(bundle.tools));
          if (data.questionId === 'b03-lab') {
            const tools = toolsFromTables(bundle.tools);
            const mockModel = (goal, observation) => {
              if (!observation) return { type: 'tool', name: 'lookup_order', arguments: { order_id: item.orderId } };
              if (item.late) return { type: 'stop', reply: 'Refund refused: the 30-day window has passed.' };
              return { type: 'stop', reply: 'Refund allowed: delivery was recent.' };
            };
            return exported(item.goal, mockModel, tools);
          }
          if (data.questionId === 'bld01-lab') {
            const tools = builderTools(bundle.tickets);
            const mockModel = (goal, memory) => {
              const steps = memory && Array.isArray(memory.steps) ? memory.steps : [];
              if (item.mode === 'explode') return { type: 'tool', name: 'boom', arguments: {} };
              if (item.mode === 'missing') return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: 'NOPE' } };
              if (item.mode === 'loop') return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: item.ticketId } };
              if (!steps.length) return { type: 'tool', name: 'lookup_ticket', arguments: { ticket_id: item.ticketId } };
              const last = steps[steps.length - 1];
              if (last && last.result && last.result.status === 'open') return { type: 'tool', name: 'close_ticket', arguments: { ticket_id: item.ticketId } };
              if (last && last.result && last.result.status === 'closed') return { type: 'stop', reply: 'Ticket ' + item.ticketId + ' is closed.' };
              return { type: 'stop', reply: 'Stopped after tool error.', error: true };
            };
            return exported(item.goal, mockModel, tools, { maxSteps: item.maxSteps });
          }
          if (data.questionId === 'bld02-lab') return exported(item.query, bundle.corpus);
          if (data.questionId === 'bld03-lab') {
            const result = exported(agents()[item.agent]);
            return typeof result === 'function' ? result() : result;
          }
          if (data.questionId === 'bld04-lab') return exported(item.conversation, item.options);
          if (data.questionId === 'bld05-lab') {
            const facts = bundle.facts || {};
            const catalog = [
              {
                name: 'lookup_fact',
                description: 'Look up a stored fact by key.',
                inputSchema: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] },
                run({ key }) { return facts[key] ? { key, value: facts[key] } : { error: 'unknown key' }; }
              },
              {
                name: 'add_numbers',
                description: 'Add two numbers.',
                inputSchema: { type: 'object', properties: { a: { type: 'number' }, b: { type: 'number' } }, required: ['a', 'b'] },
                run({ a, b }) { return { sum: a + b }; }
              }
            ];
            return exported(item.request, catalog);
          }
          if (data.questionId === 'bld06-lab') return exported(item.graph);
          if (data.questionId === 'bld07-lab') return exported(item.payload);
          if (data.questionId === 'bld08-lab') {
            if (!self._httpState) self._httpState = { idempotency: {}, logs: [] };
            return exported(item.request, self._httpState);
          }
          if (data.questionId === 'place-foundations') return exported(item.value);
          if (data.questionId === 'place-room00') return exported(item.event);
          if (data.questionId === 'place-memory') return exported(item.turns, item.budget);
          if (data.questionId === 'place-mcp') return exported(item.request);
          if (data.questionId === 'place-tracing') return exported(item.trace);
          throw new Error('Unknown lab');
        });
        self.postMessage({ ok: true, outputs });
      } catch (err) {
        self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    };
  `;

  function run(questionId, code, bundle, timeoutMs) {
    return new Promise((resolve) => {
      const blob = new Blob([WORKER_SOURCE], { type: 'text/javascript' });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      const timer = setTimeout(() => {
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({ ok: false, error: 'The lab timed out in the sandbox.' });
      }, timeoutMs || 2000);
      worker.onmessage = (event) => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve(event.data || { ok: false, error: 'The sandbox returned no result.' });
      };
      worker.onerror = () => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({ ok: false, error: 'The lab sandbox failed closed.' });
      };
      worker.postMessage({
        questionId,
        code,
        exportName: bundle && bundle.exportName,
        bundle
      });
    });
  }

  return { run };
})();
