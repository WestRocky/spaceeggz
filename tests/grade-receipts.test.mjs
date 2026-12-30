import test from 'node:test';
import assert from 'node:assert/strict';
import { mintReceipt, verifyReceipt, verifyReceiptList } from '../functions/_lib/gradeReceipt.js';
import { MCQ_KEYS } from '../functions/_lib/gateKeys.js';

const grade = await import('../functions/api/grade.js');
const verify = await import('../functions/api/grade/verify.js');

function jsonRequest(path, body) {
  return new Request(`https://spaceeggz.com${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://spaceeggz.com',
      'CF-Connecting-IP': '203.0.113.81'
    },
    body: JSON.stringify(body)
  });
}

test('guest receipts mint only when the secret is present and reject forgeries', async () => {
  const env = { GRADE_RECEIPT_SECRET: 'local-test-receipt-secret' };
  const receipt = await mintReceipt(env, 'b01-q1');
  assert.equal(receipt.payload.questionId, 'b01-q1');
  assert.equal(receipt.payload.v, 2);
  assert.equal(receipt.payload.kid, 'v1');
  assert.equal(typeof receipt.payload.exp, 'string');
  const ok = await verifyReceipt(env, receipt);
  assert.equal(ok.ok, true);

  const forged = await verifyReceipt(env, { ...receipt, signature: 'ab'.repeat(32) });
  assert.equal(forged.ok, false);

  const missingSecret = await verifyReceiptList({}, [receipt]);
  assert.equal(missingSecret.ok, false);
  assert.deepEqual(missingSecret.verifiedSolves, {});

  const future = {
    payload: { ...receipt.payload, iat: new Date(Date.now() + 10 * 60 * 1000).toISOString() },
    signature: receipt.signature
  };
  const futureCheck = await verifyReceipt(env, future);
  assert.equal(futureCheck.ok, false);
});

test('grade returns a receipt when the secret is set and omits it when the secret is missing', async () => {
  const right = await grade.onRequestPost({
    request: jsonRequest('/api/grade', {
      questionId: 'b01-q1',
      kind: 'mcq',
      selectedIndex: MCQ_KEYS['b01-q1'].answerIndex
    }),
    env: { GRADE_RECEIPT_SECRET: 'local-test-receipt-secret' }
  });
  const body = await right.json();
  assert.equal(body.correct, true);
  assert.equal(typeof body.receipt.signature, 'string');

  const verified = await verify.onRequestPost({
    request: jsonRequest('/api/grade/verify', { receipts: [body.receipt] }),
    env: { GRADE_RECEIPT_SECRET: 'local-test-receipt-secret' }
  });
  assert.equal(verified.status, 200);
  assert.equal((await verified.json()).verifiedSolves['b01-q1'], true);

  const noSecret = await grade.onRequestPost({
    request: jsonRequest('/api/grade', {
      questionId: 'b01-q1',
      kind: 'mcq',
      selectedIndex: MCQ_KEYS['b01-q1'].answerIndex
    }),
    env: {}
  });
  const noSecretBody = await noSecret.json();
  assert.equal(noSecretBody.correct, true);
  assert.equal(noSecretBody.receipt, undefined);

  const closed = await verify.onRequestPost({
    request: jsonRequest('/api/grade/verify', { receipts: [body.receipt] }),
    env: {}
  });
  assert.equal(closed.status, 503);
});

test('lab submissions without array or object outputs return 400', async () => {
  const env = { GRADE_RECEIPT_SECRET: 'local-test-receipt-secret' };
  for (const outputs of [undefined, null, 'nope', 3, true]) {
    const payload = {
      questionId: 'b01-lab',
      kind: 'lab',
      challenge: { payload: {}, signature: '00' }
    };
    if (outputs !== undefined) payload.outputs = outputs;
    const res = await grade.onRequestPost({
      request: jsonRequest('/api/grade', payload),
      env
    });
    assert.equal(res.status, 400, `outputs ${JSON.stringify(outputs)} should be 400`);
    const body = await res.json();
    assert.match(String(body.error || ''), /outputs must be an array or object/);
  }
});

test('verify accepts a batch of receipts in one request', async () => {
  const env = { GRADE_RECEIPT_SECRET: 'local-test-receipt-secret' };
  const first = await mintReceipt(env, 'b01-q1');
  const second = await mintReceipt(env, 'r00-t2-digest');
  const verified = await verify.onRequestPost({
    request: jsonRequest('/api/grade/verify', { receipts: [first, second], roomId: 'beginner-01' }),
    env
  });
  assert.equal(verified.status, 200);
  const body = await verified.json();
  assert.equal(body.verifiedSolves['b01-q1'], true);
  assert.equal(body.verifiedSolves['r00-t2-digest'], true);
});

test('receipts expire and a previous key still verifies during rotation', async () => {
  const env = { GRADE_RECEIPT_SECRET: 'local-test-receipt-secret', GRADE_RECEIPT_KEY_ID: 'v1' };
  const receipt = await mintReceipt(env, 'b01-q1');
  const expired = {
    payload: { ...receipt.payload, exp: new Date(Date.now() - 1000).toISOString() },
    signature: receipt.signature
  };
  assert.equal((await verifyReceipt(env, expired)).ok, false);

  const rotated = {
    GRADE_RECEIPT_SECRET: 'rotated-receipt-secret',
    GRADE_RECEIPT_KEY_ID: 'v2',
    GRADE_RECEIPT_SECRET_PREVIOUS: 'local-test-receipt-secret',
    GRADE_RECEIPT_PREVIOUS_KEY_ID: 'v1'
  };
  const stillValid = await verifyReceipt(rotated, receipt);
  assert.equal(stillValid.ok, true);
  const fresh = await mintReceipt(rotated, 'b01-q1');
  assert.equal(fresh.payload.kid, 'v2');
  assert.equal((await verifyReceipt(rotated, fresh)).ok, true);
  assert.equal((await verifyReceipt({ GRADE_RECEIPT_SECRET: 'rotated-receipt-secret', GRADE_RECEIPT_KEY_ID: 'v2' }, receipt)).ok, false);
});
