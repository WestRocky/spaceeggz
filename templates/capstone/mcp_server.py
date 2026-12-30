"""Minimal MCP stdio server for the capstone. JSON-RPC 2.0."""

from __future__ import annotations

import json
import sys

TOOLS = [
    {
        "name": "lookup_fact",
        "description": "Look up a stored fact by key.",
        "inputSchema": {
            "type": "object",
            "properties": {"key": {"type": "string"}},
            "required": ["key"],
        },
    }
]
FACTS = {"denver": "open", "boulder": "held"}


def error(msg_id, code, message):
    return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": message}}


def handle_message(message):
    if not isinstance(message, dict):
        return error(None, -32600, "Invalid Request")
    if message.get("jsonrpc") != "2.0" or not isinstance(message.get("method"), str):
        return error(message.get("id"), -32600, "Invalid Request")
    method = message["method"]
    msg_id = message.get("id")
    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "spaceeggz-capstone", "version": "1.0.0"},
            },
        }
    if method == "notifications/initialized":
        return None
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {"tools": TOOLS}}
    if method == "tools/call":
        params = message.get("params") if isinstance(message.get("params"), dict) else None
        if not params or not isinstance(params.get("name"), str):
            return error(msg_id, -32602, "Invalid params")
        tool = next((item for item in TOOLS if item["name"] == params["name"]), None)
        if not tool:
            return error(msg_id, -32601, "Unknown tool")
        args = params.get("arguments")
        if not isinstance(args, dict) or not isinstance(args.get("key"), str):
            return error(msg_id, -32602, "key must be a string")
        value = FACTS.get(args["key"])
        payload = {"key": args["key"], "value": value} if value else {"error": "unknown key"}
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "content": [{"type": "text", "text": json.dumps(payload)}],
                "isError": bool(payload.get("error")),
            },
        }
    return error(msg_id, -32601, "Method not found")


def read_frame(stream):
    header = b""
    while b"\r\n\r\n" not in header:
        chunk = stream.read(1)
        if not chunk:
            return None
        header += chunk
    length = None
    for line in header.decode("utf-8").split("\r\n"):
        if line.lower().startswith("content-length:"):
            length = int(line.split(":", 1)[1].strip())
    if length is None:
        return error(None, -32700, "Parse error")
    raw = stream.read(length)
    try:
        return json.loads(raw.decode("utf-8"))
    except json.JSONDecodeError:
        return error(None, -32700, "Parse error")


def write_message(message):
    body = json.dumps(message).encode("utf-8")
    sys.stdout.buffer.write(f"Content-Length: {len(body)}\r\n\r\n".encode("utf-8") + body)
    sys.stdout.buffer.flush()


def main():
    while True:
        parsed = read_frame(sys.stdin.buffer)
        if parsed is None:
            break
        if isinstance(parsed, dict) and parsed.get("error") and "method" not in parsed:
            write_message(parsed)
            continue
        response = handle_message(parsed)
        if response:
            write_message(response)


if __name__ == "__main__":
    main()
