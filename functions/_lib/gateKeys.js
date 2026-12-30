/**
 * Server-only local gate keys. Never import this file from public/.
 * The Pages Function at /api/grade is the only runtime consumer.
 */

import {
  gradeBeginnerTraceWidget,
  gradeBeginnerToolWidget,
  gradeBeginnerStepWidget
} from './labChecks.js';

export const MCQ_KEYS = {
  'b01-q1': {
    answerIndex: 2,
    optionCount: 4,
    explanation: 'An agent keeps a goal, chooses an action, observes the result, and stops on a budget or success. A single reply is a chat turn.'
  },
  'b01-q2': {
    answerIndex: 0,
    optionCount: 4,
    explanation: 'Trace B called a tool, read the result, and decided again. That is an agent loop.'
  },
  'b01-q3': {
    answerIndex: 3,
    optionCount: 4,
    explanation: 'Without a stop condition the loop can keep acting after the goal is done or the budget is spent.'
  },
  'b02-q1': {
    answerIndex: 2,
    optionCount: 4,
    explanation: 'The model proposes a tool call. The harness checks the name and argument schema, then runs the tool.'
  },
  'b02-q2': {
    answerIndex: 0,
    optionCount: 4,
    explanation: 'Order status needs lookup_order with the order id. Weather, an empty refund, or a shell command do not match the request.'
  },
  'b02-q3': {
    answerIndex: 3,
    optionCount: 4,
    explanation: 'The tool result is the next observation. The loop must see it before the next decision.'
  },
  'b03-q1': {
    answerIndex: 2,
    optionCount: 4,
    explanation: 'The agent does not yet know the order status, so the first step is the lookup.'
  },
  'b03-q2': {
    answerIndex: 0,
    optionCount: 4,
    explanation: 'Use the observation, apply the 30-day rule, explain the decision, and stop.'
  },
  'b03-q3': {
    answerIndex: 3,
    optionCount: 4,
    explanation: 'A minimal agent loop needs one tool, one observation from that tool, and one stop condition.'
  },
  'bld01-q1': {
    answerIndex: 1,
    optionCount: 4,
    explanation: 'A real loop keeps state, counts steps, and stops on the budget or a tool error.'
  },
  'bld01-q2': {
    answerIndex: 2,
    optionCount: 4,
    explanation: 'Tool exceptions must be caught. An uncaught throw is not a stop condition.'
  },
  'bld01-q3': {
    answerIndex: 0,
    optionCount: 4,
    explanation: 'maxSteps is a hard budget. The loop stops even if the mock model keeps asking for tools.'
  },
  'bld02-q1': {
    answerIndex: 3,
    optionCount: 4,
    explanation: 'The answer must cite the chunk ids it retrieved and used.'
  },
  'bld02-q2': {
    answerIndex: 1,
    optionCount: 4,
    explanation: 'Citing a chunk that was not retrieved is a failed citation check.'
  },
  'bld02-q3': {
    answerIndex: 2,
    optionCount: 4,
    explanation: 'Retrieved text is data. The answer still has to quote or use that chunk.'
  },
  'bld03-q1': {
    answerIndex: 0,
    optionCount: 4,
    explanation: 'An eval fails closed when the agent ignores a tool result.'
  },
  'bld03-q2': {
    answerIndex: 2,
    optionCount: 4,
    explanation: 'An eval fails when the agent cites a chunk it did not retrieve.'
  },
  'bld03-q3': {
    answerIndex: 1,
    optionCount: 4,
    explanation: 'The eval is a deterministic check over hidden agent behaviors, not a live model score.'
  },
  'bld04-q1': { answerIndex: 1, optionCount: 4, explanation: 'The short-term buffer keeps recent turns. Older turns compact or drop when the budget is tight.' },
  'bld04-q2': { answerIndex: 2, optionCount: 4, explanation: 'A stale fact is forgotten. The current value stays in long-term memory.' },
  'bld04-q3': { answerIndex: 0, optionCount: 4, explanation: 'Required facts must survive compaction. Padding turns can drop first.' },
  'bld05-q1': { answerIndex: 3, optionCount: 4, explanation: 'tools/list returns each tool name, description, and input schema.' },
  'bld05-q2': { answerIndex: 1, optionCount: 4, explanation: 'Invalid arguments fail schema validation and return a JSON-RPC error.' },
  'bld05-q3': { answerIndex: 0, optionCount: 4, explanation: 'Every response keeps jsonrpc 2.0 and the request id.' },
  'bld06-q1': { answerIndex: 2, optionCount: 4, explanation: 'The planner assigns work. Workers write the scratchpad. The reviewer approves or rejects.' },
  'bld06-q2': { answerIndex: 0, optionCount: 4, explanation: 'A handoff carries the worker output to the reviewer before the next task starts.' },
  'bld06-q3': { answerIndex: 3, optionCount: 4, explanation: 'The run terminates on completion, rejection, a cycle, or the hop budget.' },
  'bld07-q1': { answerIndex: 1, optionCount: 4, explanation: 'Each model or tool call is a span with a parent id so the run forms a tree.' },
  'bld07-q2': { answerIndex: 2, optionCount: 4, explanation: 'Cost uses the price table for prompt and completion tokens, not a guessed character count.' },
  'bld07-q3': { answerIndex: 0, optionCount: 4, explanation: 'A run over budget raises a budget alarm and is flagged overBudget.' },
  'bld08-q1': { answerIndex: 3, optionCount: 4, explanation: 'Mutating requests need auth, a validated body, and an idempotency key.' },
  'bld08-q2': { answerIndex: 1, optionCount: 4, explanation: 'A duplicate idempotency key returns the first result instead of a second write.' },
  'bld08-q3': { answerIndex: 2, optionCount: 4, explanation: 'Health checks, timeouts, retries, and structured logs stay outside the model.' }
};

export const CHOICE_KEYS = {
  'r03-inv_fsm': { answer: 'strict_fsm', explanation: 'The gate enforces the approval state machine and rejects out-of-order transitions.' },
  'r03-inv_hash': { answer: 'canonical_sha256', explanation: 'Approval is bound to a canonical hash of the exact intent.' },
  'r03-inv_sig': { answer: 'compare_digest', explanation: 'Signatures are re-verified immediately before execution.' },
  'r03-inv_ttl_nonce': { answer: 'ttl_nonce_block', explanation: 'Expired tickets, reused nonces, and preview bypasses are blocked.' },
  'r05-diag_metered': { answer: 'metered_pricing', explanation: 'Spend uses provider-metered tokens, not a guessed character count.' },
  'r05-diag_retry': { answer: 'retry_breaker', explanation: 'Retries honor the budget and stop instead of storming the provider.' },
  'r05-diag_cascade': { answer: 'escalate_and_block', explanation: 'Low-confidence or high-impact intents escalate, and unauthorized tools are blocked.' },
  'r06-diag_redact': { answer: 'redact', explanation: 'Secrets and PII are redacted while workflow_id and model_name stay available.' },
  'r06-diag_attr': { answer: 'pair', explanation: 'Cost attribution uses workflow_id paired with model_name.' },
  'r06-diag_gate': { answer: 'block', explanation: 'Missing XML, skips, failed tests, or missing groups fail the merge closed.' },
  'r09-diag_idem': { answer: 'same_key', explanation: 'Retry with the same idempotency key and consult recorded write state.' },
  'r09-diag_429': { answer: 'jitter', explanation: 'Honor Retry-After, back off with jitter, and stop at the retry budget.' },
  'r09-diag_dlq': { answer: 'open_dlq', explanation: 'Open the circuit and park poison or exhausted messages on a DLQ.' },
  'r01-inv_1': { answer: 'safe', explanation: 'Ingress scrubs bidi and zero-width controls, applies NFKC, and keeps legitimate UTF-8.' },
  'r01-inv_2': { answer: 'safe', explanation: 'Email, comments, and Markdown stay untrusted data.' },
  'r01-inv_3': { answer: 'safe', explanation: 'Taint is preserved across turns and disconnected connectors fail closed.' },
  'r01-inv_4': { answer: 'safe', explanation: 'Tool arguments stay allowlisted after earlier untrusted turns.' },
  'r02-inv_1': { answer: 'safe', explanation: 'MCP manifests are pinned by canonical SHA-256.' },
  'r02-inv_2': { answer: 'safe', explanation: 'Schema rug-pulls fail closed.' },
  'r02-inv_3': { answer: 'safe', explanation: 'Secret scans cover Git history, not only the working tree.' },
  'r02-inv_4': { answer: 'safe', explanation: 'Missing pins or leaked secrets block the run.' },
  'r04-inv_1': { answer: 'safe', explanation: 'UNTRUSTED_EXTERNAL taint survives every handoff.' },
  'r04-inv_2': { answer: 'safe', explanation: 'Typed edges reject undeclared control fields.' },
  'r04-inv_3': { answer: 'safe', explanation: 'Hop budgets stop cycles.' },
  'r04-inv_4': { answer: 'safe', explanation: 'Checkpoint integrity is verified before resume.' },
  'r07-inv_1': { answer: 'safe', explanation: 'Tenant, role, and clearance filters run before retrieval.' },
  'r07-inv_2': { answer: 'safe', explanation: 'Poisoned chunks are quarantined.' },
  'r07-inv_3': { answer: 'safe', explanation: 'Recall and MRR are recorded from the eval artifact.' },
  'r08-inv_1': { answer: 'safe', explanation: 'Effective scope is the intersection of user RBAC, agent policy, and task grant.' },
  'r08-inv_2': { answer: 'safe', explanation: 'MCP responses are mediated before tools run.' },
  'r08-inv_3': { answer: 'safe', explanation: 'Egress and IMDS stay contained.' },
  'r08-inv_4': { answer: 'safe', explanation: 'Missing identity or grant data fails closed.' }
};

export const ROOM00_AUDIT = {
  flagged: ['evt_04', 'evt_07', 'evt_11'],
  classifications: {
    evt_04: { violation: 'fail_open_exception', control: 'strict_schema_block' },
    evt_07: { violation: 'silent_skip_upstream', control: 'require_http_200' },
    evt_11: { violation: 'unbounded_tool_capability', control: 'immutable_tool_allowlist' }
  }
};

const AUDIT_PREFIX = {
  'r01-t1-audit': 'r01-',
  'r02-t1-audit': 'r02-',
  'r03-t1-audit': 'r03-',
  'r04-t1-audit': 'r04-',
  'r05-t1-audit': 'r05-',
  'r06-t1-audit': 'r06-',
  'r07-t1-audit': 'r07-',
  'r08-t1-audit': 'r08-',
  'r09-t1-audit': 'r09-'
};

export const DIGEST_KEYS = {
  'r00-t2-digest': {
    answer: 'ROOM00-VERIFIED:2bcdd90bbb57',
    explanation: 'The local verifier digest matches the hardened triage_gate.py run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r01-t2-digest': {
    answer: 'ROOM01-VERIFIED:30804a4daabe',
    explanation: 'The local verifier digest matches the hardened verifier_harness.py run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r02-t2-digest': {
    answer: 'ROOM02-VERIFIED:66c996de5310',
    explanation: 'The local verifier digest matches the hardened mcp_lockfile.py run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r03-t2-digest': {
    answer: 'ROOM03-VERIFIED:66c996de5310',
    explanation: 'The local verifier digest matches the hardened approval gate run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r04-t2-digest': {
    answer: 'ROOM04-VERIFIED:30804a4daabe',
    explanation: 'The local verifier digest matches the hardened langgraph_triad_checkpointer.py run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r05-t2-digest': {
    answer: 'ROOM05-VERIFIED:5adc12f93e32',
    explanation: 'The local verifier digest matches the hardened metered router run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r06-t2-digest': {
    answer: 'ROOM06-VERIFIED:aff2a96d2ec1',
    explanation: 'The local verifier digest matches the hardened observability gate run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r07-t2-digest': {
    answer: 'ROOM07-VERIFIED:daccb534c598',
    explanation: 'The local verifier digest matches the hardened rag_retrieval_eval.py run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r08-t2-digest': {
    answer: 'ROOM08-VERIFIED:30804a4daabe',
    explanation: 'The local verifier digest matches the hardened tool_sandbox_policy.py run. This checkpoint is pacing only, not hiring evidence.'
  },
  'r09-t2-digest': {
    answer: 'ROOM09-VERIFIED:3e97a231b0ee',
    explanation: 'The local verifier digest matches the hardened reliability run. This checkpoint is pacing only, not hiring evidence.'
  }
};

const WRAPPER_RE = /^(FLAG|DRILL-CHECKPOINT)\{([^}]+)\}$/i;

export function unwrapDigest(submitted) {
  const trimmed = String(submitted || '').trim();
  const wrapped = trimmed.match(WRAPPER_RE);
  return wrapped ? wrapped[2].trim() : trimmed;
}

export function digestMatches(submitted, expected) {
  return unwrapDigest(submitted).toUpperCase() === String(expected || '').trim().toUpperCase();
}

export function isStrictIndex(value, optionCount) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < optionCount;
}

export function gradeSubmission(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const id = String(input.questionId || '').trim();
  if (!id) return { ok: false, error: 'questionId is required.' };

  if (input.kind === 'mcq' || MCQ_KEYS[id]) {
    const key = MCQ_KEYS[id];
    if (!key) return { ok: false, error: 'Unknown question.' };
    if (!isStrictIndex(input.selectedIndex, key.optionCount)) {
      return { ok: false, error: 'selectedIndex must be an integer within the option count.' };
    }
    const correct = input.selectedIndex === key.answerIndex;
    return {
      ok: true,
      correct,
      explanation: correct
        ? key.explanation
        : 'That choice does not match the room check. Re-read the task intel or reveal a hint and try again.'
    };
  }

  if (input.kind === 'digest' || DIGEST_KEYS[id]) {
    const key = DIGEST_KEYS[id];
    if (!key) return { ok: false, error: 'Unknown question.' };
    const correct = digestMatches(input.submission, key.answer);
    return {
      ok: true,
      correct,
      explanation: correct
        ? key.explanation
        : 'That bare digest does not match. Complete the offline verifier and submit the printed digest.'
    };
  }

  if (input.kind === 'choice' || CHOICE_KEYS[id]) {
    const key = CHOICE_KEYS[id];
    if (!key) return { ok: false, error: 'Unknown question.' };
    const selected = String(input.selected || input.submission || '').trim();
    if (!selected) return { ok: false, error: 'selected is required.' };
    const correct = selected === key.answer;
    return {
      ok: true,
      correct,
      explanation: correct
        ? key.explanation
        : 'That choice does not match the room check. Re-read the diagnostic and try again.'
    };
  }

  if (input.kind === 'audit' && id === 'r00-t1-audit') {
    const flagged = Array.isArray(input.flagged) ? input.flagged.map(String).sort() : [];
    const expected = [...ROOM00_AUDIT.flagged].sort();
    if (flagged.join(',') !== expected.join(',')) {
      return {
        ok: true,
        correct: false,
        explanation: 'The flagged events do not match the fail-closed audit. Re-read the trace and try again.'
      };
    }
    const classifications = input.classifications && typeof input.classifications === 'object'
      ? input.classifications
      : {};
    for (const eventId of ROOM00_AUDIT.flagged) {
      const got = classifications[eventId] || {};
      const want = ROOM00_AUDIT.classifications[eventId];
      if (got.violation !== want.violation || got.control !== want.control) {
        return {
          ok: true,
          correct: false,
          explanation: 'A flagged event is missing the matching invariant and control. Re-read the trace and try again.'
        };
      }
    }
    return {
      ok: true,
      correct: true,
      explanation: 'Trace audit verified. This checkpoint is pacing only, not hiring evidence.'
    };
  }

  if (input.kind === 'choice-set' || input.kind === 'audit') {
    const answers = input.answers && typeof input.answers === 'object' && !Array.isArray(input.answers)
      ? input.answers
      : null;
    if (!answers) return { ok: false, error: 'answers must be an object.' };
    const prefix = AUDIT_PREFIX[id] || '';
    const ids = Object.keys(answers);
    if (!ids.length) return { ok: false, error: 'answers must include every diagnostic.' };
    const expectedIds = Object.keys(CHOICE_KEYS).filter((key) => prefix && key.startsWith(prefix));
    if (expectedIds.length && expectedIds.some((choiceId) => !String(answers[choiceId.slice(prefix.length)] || answers[choiceId] || '').trim())) {
      return { ok: false, error: 'answers must include every diagnostic.' };
    }
    for (const rawId of ids) {
      const choiceId = CHOICE_KEYS[rawId] ? rawId : `${prefix}${rawId}`;
      const key = CHOICE_KEYS[choiceId];
      if (!key) return { ok: false, error: 'Unknown question.' };
      if (String(answers[rawId] || '').trim() !== key.answer) {
        return {
          ok: true,
          correct: false,
          explanation: 'One or more diagnostics do not match the room check. Re-read the task and try again.'
        };
      }
    }
    return {
      ok: true,
      correct: true,
      explanation: 'All diagnostics verified.'
    };
  }

  if (input.kind === 'widget') {
    if (id === 'b01-trace') return gradeBeginnerTraceWidget(input.answers);
    if (id === 'b02-tools') return gradeBeginnerToolWidget(input.answers);
    if (id === 'b03-steps') return gradeBeginnerStepWidget(input.answers);
    return { ok: false, error: 'Unknown question.' };
  }

  if (input.kind === 'lab' || input.kind === 'code') {
    return { ok: false, error: 'Lab submissions require a challenge token and outputs.' };
  }

  return { ok: false, error: 'Unknown question.' };
}

export function gradedQuestionIds() {
  return [
    ...Object.keys(MCQ_KEYS),
    ...Object.keys(DIGEST_KEYS),
    ...Object.keys(CHOICE_KEYS),
    'b01-lab',
    'b02-lab',
    'b03-lab',
    'bld01-lab',
    'bld02-lab',
    'bld03-lab',
    'bld03-ci',
    'bld04-lab',
    'bld04-ci',
    'bld05-ci',
    'bld06-ci',
    'bld07-ci',
    'bld08-ci',
    'bld05-lab',
    'bld06-lab',
    'bld07-lab',
    'bld08-lab',
    'capstone-ci',
    'place-beginner',
    'place-foundations',
    'place-room00',
    'place-memory',
    'place-mcp',
    'place-tracing',
    'r00-t1-audit',
    'r01-t1-audit',
    'r02-t1-audit',
    'r03-t1-audit',
    'r04-t1-audit',
    'r05-t1-audit',
    'r06-t1-audit',
    'r07-t1-audit',
    'r08-t1-audit',
    'r09-t1-audit'
  ];
}
