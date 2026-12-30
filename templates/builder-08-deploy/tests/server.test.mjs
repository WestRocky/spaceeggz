import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../server.mjs";

test("health check is open", () => {
  const result = handleRequest({ method: "GET", path: "/health", headers: {} }, { idempotency: {}, logs: [] });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
});

test("mutating requests need auth, a goal, and an idempotency key", () => {
  const state = { idempotency: {}, logs: [] };
  assert.equal(handleRequest({ method: "POST", path: "/v1/run", headers: {}, body: { goal: "x" } }, state).status, 401);
  assert.equal(
    handleRequest({ method: "POST", path: "/v1/run", headers: { authorization: "Bearer lab-token" }, body: {} }, state).status,
    400
  );
  const first = handleRequest(
    {
      method: "POST",
      path: "/v1/run",
      headers: { authorization: "Bearer lab-token", "idempotency-key": "k1" },
      body: { goal: "close-ticket" }
    },
    state
  );
  const second = handleRequest(
    {
      method: "POST",
      path: "/v1/run",
      headers: { authorization: "Bearer lab-token", "idempotency-key": "k1" },
      body: { goal: "close-ticket" }
    },
    state
  );
  assert.equal(first.status, 200);
  assert.equal(second.replayed, true);
});
