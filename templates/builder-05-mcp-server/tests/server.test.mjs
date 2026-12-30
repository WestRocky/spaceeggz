import test from "node:test";
import assert from "node:assert/strict";
import { handleMessage } from "../server.mjs";

test("tools/list returns the two drill tools", () => {
  const result = handleMessage({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.equal(result.result.tools.length, 2);
  assert.equal(result.result.tools[0].name, "lookup_fact");
});

test("tools/call validates schema and runs add_numbers", () => {
  const ok = handleMessage({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "add_numbers", arguments: { a: 2, b: 3 } }
  });
  assert.equal(ok.result.isError, false);
  assert.match(ok.result.content[0].text, /"sum":5/);
  const bad = handleMessage({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "add_numbers", arguments: { a: "2", b: 3 } }
  });
  assert.equal(bad.error.code, -32602);
});

test("unknown methods and tools fail closed", () => {
  assert.equal(handleMessage({ jsonrpc: "2.0", id: 4, method: "nope" }).error.code, -32601);
  assert.equal(
    handleMessage({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "missing", arguments: {} } }).error.code,
    -32601
  );
});
