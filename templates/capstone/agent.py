"""Capstone agent: memory, MCP lookup, triad, and tracing with cost."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from memory import run_memory
from tracing import score_trace
from triad import run_triad

ROOT = Path(__file__).resolve().parent
PRICES = {"capstone-mini": {"prompt": 0.15, "completion": 0.60}}


def _mcp_call(key: str) -> dict:
    proc = subprocess.Popen(
        [sys.executable, str(ROOT / "mcp_server.py")],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    assert proc.stdin and proc.stdout

    def rpc(message):
        body = json.dumps(message).encode("utf-8")
        proc.stdin.write(f"Content-Length: {len(body)}\r\n\r\n".encode("utf-8") + body)
        proc.stdin.flush()
        header = b""
        while b"\r\n\r\n" not in header:
            chunk = proc.stdout.read(1)
            if not chunk:
                raise RuntimeError("MCP server closed")
            header += chunk
        length = int(header.decode("utf-8").split(":")[1].strip().split("\r\n")[0])
        payload = proc.stdout.read(length)
        return json.loads(payload.decode("utf-8"))

    try:
        rpc({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
        listed = rpc({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        called = rpc({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {"name": "lookup_fact", "arguments": {"key": key}},
        })
        return {"listed": listed, "called": called}
    finally:
        proc.kill()
        proc.wait(timeout=2)


def run_goal(goal, conversation=None, fact_key="denver"):
    memory = run_memory(
        conversation
        or [
            {"text": "remember the ticket", "fact": {"key": "ticket", "value": "open"}},
            {"text": "padding one two three four five six seven eight nine ten", "fact": {"key": "city", "value": "denver"}},
        ],
        {"shortTermLimit": 2, "tokenBudget": 12, "requiredKeys": ["ticket"]},
    )
    mcp = _mcp_call(fact_key)
    triad = run_triad({
        "maxHops": 4,
        "tasks": [
            {"id": "plan", "kind": "plan", "payload": goal, "dependsOn": []},
            {"id": "work", "kind": "work", "payload": memory["retrieved"][0] if memory["retrieved"] else "missing", "dependsOn": ["plan"]},
        ],
    })
    trace = score_trace({
        "budgetUsd": 1,
        "prices": PRICES,
        "spans": [
            {"id": "root", "parentId": None, "promptTokens": 20, "completionTokens": 10, "model": "capstone-mini"},
            {"id": "tool", "parentId": "root", "promptTokens": 0, "completionTokens": 0},
        ],
    })
    return {
        "ok": triad["status"] == "complete" and bool(memory["retrieved"]) and not trace["missingPrice"],
        "goal": goal,
        "memory": memory,
        "mcp": mcp,
        "triad": {"status": triad["status"], "roles": ["planner", "worker", "reviewer"]},
        "trace": trace,
        "costUsd": trace["costUsd"],
    }
