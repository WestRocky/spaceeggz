"""STARTER: capstone HTTP service. Implement the /v1/run contract.

GET /health scaffolding stays in place so the container can start. A fresh copy
of this file fails the required tests. Completion requires your own passing
implementation.
"""

from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TOKEN = os.environ.get("AGENT_TOKEN", "lab-token")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _send(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self._send(200, {"ok": True})
            return
        self._send(404, {"error": "not found"})

    def do_POST(self):
        """POST /v1/run must require auth, a goal, and an idempotency key.

        Contract: unauthenticated mutating requests return 401. A valid run
        combines memory, MCP, triad, and cost. Duplicate idempotency keys replay.
        """
        raise NotImplementedError("STARTER: implement POST /v1/run")


def start_server(port=8080):
    server = ThreadingHTTPServer(("0.0.0.0", int(port)), Handler)
    return server


if __name__ == "__main__":
    start_server(int(os.environ.get("PORT") or 8080)).serve_forever()
