import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAB_EXPORTS } from '../functions/_lib/labChecks.js';
import { LAB_SOLUTIONS } from './lab-solutions.mjs';

function dispatchIds(source) {
  return new Set([...source.matchAll(/questionId === '([^']+)'/g)].map((match) => match[1]));
}

test('browser sandbox and workerd harness dispatch every lab and placement ID', () => {
  const sandbox = readFileSync('public/js/labSandbox.js', 'utf8');
  const workerd = readFileSync('tests/workerd-lab-grade.test.mjs', 'utf8');
  const sandboxIds = dispatchIds(sandbox);
  const workerdIds = dispatchIds(workerd);
  const required = new Set([
    ...Object.keys(LAB_EXPORTS),
    ...Object.keys(LAB_SOLUTIONS)
  ]);

  for (const questionId of required) {
    assert.equal(sandboxIds.has(questionId), true, `labSandbox.js is missing dispatch for ${questionId}`);
    assert.equal(workerdIds.has(questionId), true, `workerd-lab-grade.test.mjs is missing dispatch for ${questionId}`);
  }
});
