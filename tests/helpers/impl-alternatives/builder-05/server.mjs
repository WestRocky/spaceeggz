#!/usr/bin/env node

const TOOL_CATALOG = [
  {
    name: "lookup_fact",
    description: "Look up a stored fact by key.",
    inputSchema: {
      type: "object",
      properties: { key: { type: "string" } },
      required: ["key"]
    }
  },
  {
    name: "add_numbers",
    description: "Add two numbers.",
    inputSchema: {
      type: "object",
      properties: { a: { type: "number" }, b: { type: "number" } },
      required: ["a", "b"]
    }
  }
];

const FACT_TABLE = { denver: "open", boulder: "held" };

function rpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function schemaError(schema, args) {
  if (!args || typeof args !== "object" || Array.isArray(args)) return "arguments must be an object";
  for (const key of schema.required || []) {
    if (!(key in args)) return `missing ${key}`;
  }
  for (const [key, value] of Object.entries(args)) {
    const spec = (schema.properties || {})[key];
    if (!spec) return `unexpected ${key}`;
    if (spec.type === "string" && typeof value !== "string") return `${key} must be a string`;
    if (spec.type === "number" && typeof value !== "number") return `${key} must be a number`;
  }
  return null;
}

export function handleMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    return rpcError(null, -32600, "Invalid Request");
  }
  if (message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(message.id, -32600, "Invalid Request");
  }
  switch (message.method) {
    case "initialize":
      return {
        jsonrpc: "2.0",
        id: message.id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "spaceeggz-builder-05", version: "1.0.0" }
        }
      };
    case "notifications/initialized":
      return null;
    case "tools/list":
      return { jsonrpc: "2.0", id: message.id, result: { tools: TOOL_CATALOG } };
    case "tools/call": {
      const params = message.params && typeof message.params === "object" ? message.params : null;
      if (!params || typeof params.name !== "string") return rpcError(message.id, -32602, "Invalid params");
      const tool = TOOL_CATALOG.find((item) => item.name === params.name);
      if (!tool) return rpcError(message.id, -32601, "Unknown tool");
      const invalid = schemaError(tool.inputSchema, params.arguments);
      if (invalid) return rpcError(message.id, -32602, invalid);
      let payload;
      if (tool.name === "lookup_fact") {
        payload = FACT_TABLE[params.arguments.key]
          ? { key: params.arguments.key, value: FACT_TABLE[params.arguments.key] }
          : { error: "unknown key" };
      } else {
        payload = { sum: params.arguments.a + params.arguments.b };
      }
      return {
        jsonrpc: "2.0",
        id: message.id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload) }],
          isError: Boolean(payload.error)
        }
      };
    }
    default:
      return rpcError(message.id, -32601, "Method not found");
  }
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
        writeMessage(rpcError(null, -32700, "Parse error"));
        continue;
      }
      const response = handleMessage(parsed);
      if (response) writeMessage(response);
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startStdio();
}
