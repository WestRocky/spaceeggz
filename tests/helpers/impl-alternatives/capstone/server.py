from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from agent import run_goal

TOKEN = os.environ.get("AGENT_TOKEN", "lab-token")
SEEN = {}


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
        if self.path.split("?", 1)[0] == "/health":
            self._send(200, {"ok": True})
            return
        self._send(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/v1/run":
            self._send(404, {"error": "not found"})
            return
        auth = self.headers.get("authorization") or self.headers.get("Authorization") or ""
        if auth != "Bearer " + TOKEN:
            self._send(401, {"error": "unauthorized"})
            return
        length = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            self._send(400, {"error": "invalid json"})
            return
        goal = body.get("goal") if isinstance(body, dict) else None
        if not isinstance(goal, str) or not goal.strip():
            self._send(400, {"error": "goal is required"})
            return
        key = self.headers.get("idempotency-key") or self.headers.get("Idempotency-Key") or ""
        if not key:
            self._send(400, {"error": "idempotency key required"})
            return
        if key in SEEN:
            payload = dict(SEEN[key])
            payload["replayed"] = True
            self._send(200, payload)
            return
        result = run_goal(goal)
        SEEN[key] = result
        self._send(200, result)


def start_server(port=8080):
    return ThreadingHTTPServer(("0.0.0.0", int(port)), Handler)


if __name__ == "__main__":
    start_server(int(os.environ.get("PORT") or 8080)).serve_forever()
