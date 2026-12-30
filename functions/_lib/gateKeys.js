/**
 * Server-only local gate keys. Never import this file from public/.
 * The Pages Function at /api/grade is the only runtime consumer.
 */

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
  }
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

  return { ok: false, error: 'Unknown question.' };
}

export function gradedQuestionIds() {
  return [...Object.keys(MCQ_KEYS), ...Object.keys(DIGEST_KEYS)];
}
