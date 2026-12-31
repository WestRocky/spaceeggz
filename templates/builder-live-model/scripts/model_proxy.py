"""Logging proxy in front of the local Ollama server.

The learner agent must call this proxy. Direct calls to the model server are
not recorded and fail the required tests. The proxy writes model-evidence.json
from the live /api/tags digest and the recorded call count.
"""
from __future__ import annotations

import json
import os
import threading
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

UPSTREAM = os.environ.get("OLLAMA_HOST_URL", "http://127.0.0.1:11434").rstrip("/")
PROXY_HOST = os.environ.get("MODEL_PROXY_HOST", "127.0.0.1")
PROXY_PORT = int(os.environ.get("MODEL_PROXY_PORT", "11435"))
LOG_PATH = Path(os.environ.get("MODEL_PROXY_LOG", "model-proxy-log.json"))
EVIDENCE_PATH = Path(os.environ.get("MODEL_EVIDENCE_PATH", "model-evidence.json"))
PINNED_TAG = "qwen2.5:0.5b-instruct"
PINNED_DIGEST = "a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67"
RUNTIME_VERSION = os.environ.get("OLLAMA_RUNTIME_VERSION", "")

_lock = threading.Lock()
_calls = []


def _read_log():
    if not LOG_PATH.exists():
        return []
    try:
        data = json.loads(LOG_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    return data if isinstance(data, list) else []


def _write_log(calls):
    LOG_PATH.write_text(json.dumps(calls, indent=2) + "\n", encoding="utf-8")


def recorded_calls():
    with _lock:
        if _calls:
            return list(_calls)
        return _read_log()


def live_model_digest():
    with urllib.request.urlopen(UPSTREAM + "/api/tags", timeout=10) as response:
        payload = json.loads(response.read().decode("utf-8"))
    for item in payload.get("models") or []:
        name = str(item.get("name") or item.get("model") or "")
        if name == PINNED_TAG or name.startswith(PINNED_TAG):
            return str(item.get("digest") or "")
    return ""


def write_evidence():
    calls = recorded_calls()
    digest = live_model_digest()
    evidence = {
        "modelTag": PINNED_TAG,
        "modelDigest": digest,
        "runtime": "ollama",
        "runtimeVersion": RUNTIME_VERSION,
        "callCount": len(calls),
        "pinnedDigest": PINNED_DIGEST
    }
    EVIDENCE_PATH.write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
    return evidence


class ProxyHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _forward(self):
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else b""
        request = urllib.request.Request(
            UPSTREAM + self.path,
            data=body if self.command != "GET" else None,
            method=self.command,
            headers={"Content-Type": self.headers.get("Content-Type") or "application/json"}
        )
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                payload = response.read()
                status = response.status
                content_type = response.headers.get("Content-Type") or "application/json"
        except urllib.error.HTTPError as err:
            payload = err.read()
            status = err.code
            content_type = err.headers.get("Content-Type") or "application/json"
        except Exception as err:
            payload = json.dumps({"error": str(err)}).encode("utf-8")
            status = 502
            content_type = "application/json"

        if self.path.startswith("/api/chat") or self.path.startswith("/v1/chat/completions"):
            request_json = None
            response_json = None
            try:
                request_json = json.loads(body.decode("utf-8") or "null")
            except json.JSONDecodeError:
                request_json = None
            try:
                response_json = json.loads(payload.decode("utf-8") or "null")
            except json.JSONDecodeError:
                response_json = None
            entry = {
                "path": self.path,
                "status": status,
                "request": request_json,
                "response": response_json
            }
            with _lock:
                _calls.append(entry)
                _write_log(_calls)

        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        self._forward()

    def do_POST(self):
        self._forward()


def serve():
    LOG_PATH.write_text("[]\n", encoding="utf-8")
    server = ThreadingHTTPServer((PROXY_HOST, PROXY_PORT), ProxyHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


if __name__ == "__main__":
    serve()
    threading.Event().wait()
