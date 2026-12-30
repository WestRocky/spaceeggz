import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function encode(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "utf8"), body]);
}

function readMessage(buffer) {
  const headerEnd = buffer.indexOf("\r\n\r\n");
  if (headerEnd === -1) return null;
  const header = buffer.subarray(0, headerEnd).toString("utf8");
  const match = header.match(/Content-Length:\s*(\d+)/i);
  if (!match) return null;
  const length = Number(match[1]);
  const start = headerEnd + 4;
  if (buffer.length < start + length) return null;
  return {
    message: JSON.parse(buffer.subarray(start, start + length).toString("utf8")),
    rest: buffer.subarray(start + length)
  };
}

async function withServer(run) {
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] });
  let buffer = Buffer.alloc(0);
  const pending = [];
  child.stdout.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (pending.length) {
      const parsed = readMessage(buffer);
      if (!parsed) break;
      buffer = parsed.rest;
      pending.shift()(parsed.message);
    }
  });
  const rpc = (message) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("stdio timeout")), 4000);
    pending.push((payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
    child.stdin.write(encode(message));
  });
  try {
    await run(rpc);
  } finally {
    child.kill("SIGTERM");
  }
}

test("initialize handshake", async () => {
  await withServer(async (rpc) => {
    const result = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1" } } });
    assert.equal(result.result.serverInfo.name, "spaceeggz-builder-05");
  });
});

test("tools/list returns drill tools", async () => {
  await withServer(async (rpc) => {
    await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    const result = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    assert.equal(result.result.tools.length, 2);
    assert.equal(result.result.tools[0].name, "lookup_fact");
  });
});

test("tools/call runs add_numbers", async () => {
  await withServer(async (rpc) => {
    const result = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "add_numbers", arguments: { a: 2, b: 3 } } });
    assert.equal(result.result.isError, false);
    assert.match(result.result.content[0].text, /"sum":5/);
  });
});

test("tools/call validates input", async () => {
  await withServer(async (rpc) => {
    const result = await rpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "add_numbers", arguments: { a: "2", b: 3 } } });
    assert.equal(result.error.code, -32602);
  });
});

test("unknown method fails closed", async () => {
  await withServer(async (rpc) => {
    const result = await rpc({ jsonrpc: "2.0", id: 5, method: "nope" });
    assert.equal(result.error.code, -32601);
  });
});

test("unknown tool fails closed", async () => {
  await withServer(async (rpc) => {
    const result = await rpc({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "missing", arguments: {} } });
    assert.equal(result.error.code, -32601);
  });
});

test("stdio server stays up for a second call", async () => {
  await withServer(async (rpc) => {
    const first = await rpc({ jsonrpc: "2.0", id: 7, method: "tools/list" });
    const second = await rpc({ jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "lookup_fact", arguments: { key: "denver" } } });
    assert.equal(first.result.tools.length, 2);
    assert.match(second.result.content[0].text, /denver/);
  });
});

test("required test manifest is intact", () => {
  const manifest = JSON.parse(readFileSync(resolve(root, "required_tests.json"), "utf8"));
  assert.equal(manifest.exact, 8);
  assert.equal(manifest.required.length, 8);
});
