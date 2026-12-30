"""STARTER: capstone MCP stdio server. Implement handle_message.

JSON-RPC framing below is scaffolding. A fresh copy of this file fails the
required tests. Completion requires your own passing implementation.
"""

from __future__ import annotations

import json
import sys


def handle_message(message):
    """Handle one JSON-RPC 2.0 MCP message.

    Contract: support initialize, tools/list, and tools/call for lookup_fact.
    Reject unknown methods and invalid arguments. Fail closed.
    """
    raise NotImplementedError("STARTER: implement handle_message")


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
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}}
    raw = stream.read(length)
    try:
        return json.loads(raw.decode("utf-8"))
    except json.JSONDecodeError:
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}}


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
        try:
            response = handle_message(parsed)
        except NotImplementedError as err:
            response = {
                "jsonrpc": "2.0",
                "id": parsed.get("id") if isinstance(parsed, dict) else None,
                "error": {"code": -32603, "message": str(err)},
            }
        if response:
            write_message(response)


if __name__ == "__main__":
    main()
