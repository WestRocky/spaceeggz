#!/usr/bin/env node
/**
 * STARTER: BUILDER-05 MCP stdio server. Implement handleMessage.
 * JSON-RPC framing below is scaffolding. A fresh copy of this file fails the
 * required tests. Completion requires your own passing implementation.
 * No paid API key is required.
 */

export function handleMessage(message) {
  /**
   * Handle one JSON-RPC 2.0 MCP message.
   * Contract: initialize, tools/list, tools/call, input schema validation,
   * and fail-closed errors for unknown methods or tools.
   */
  throw new Error("STARTER: implement handleMessage");
}

function writeMessage(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
  process.stdout.write(body);
}

function startStdio() {
  let buffer = Buffer.alloc(0);
  process.stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (true) {
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const header = buffer.subarray(0, headerEnd).toString("utf8");
      const match = header.match(/Content-Length:\s*(\d+)/i);
      if (!match) {
        buffer = buffer.subarray(headerEnd + 4);
        continue;
      }
      const length = Number(match[1]);
      const start = headerEnd + 4;
      if (buffer.length < start + length) return;
      const raw = buffer.subarray(start, start + length).toString("utf8");
      buffer = buffer.subarray(start + length);
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        writeMessage({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
        continue;
      }
      let response;
      try {
        response = handleMessage(parsed);
      } catch (err) {
        response = {
          jsonrpc: "2.0",
          id: parsed && parsed.id != null ? parsed.id : null,
          error: { code: -32603, message: String(err && err.message ? err.message : err) }
        };
      }
      if (response) writeMessage(response);
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startStdio();
}
