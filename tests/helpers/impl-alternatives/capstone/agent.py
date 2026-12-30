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
DEFAULT_TURNS = [
    {"text": "remember the ticket", "fact": {"key": "ticket", "value": "open"}},
    {"text": "padding one two three four five six seven eight nine ten", "fact": {"key": "city", "value": "denver"}},
]


def _read_rpc(proc):
    header = b""
    while b"\r\n\r\n" not in header:
        chunk = proc.stdout.read(1)
        if not chunk:
            raise RuntimeError("MCP server closed")
        header += chunk
    length = int(header.decode("utf-8").split(":")[1].strip().split("\r\n")[0])
    return json.loads(proc.stdout.read(length).decode("utf-8"))


def _write_rpc(proc, message):
    body = json.dumps(message).encode("utf-8")
    proc.stdin.write(f"Content-Length: {len(body)}\r\n\r\n".encode("utf-8") + body)
    proc.stdin.flush()
    return _read_rpc(proc)


def lookup_fact(key):
    proc = subprocess.Popen(
        [sys.executable, str(ROOT / "mcp_server.py")],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        _write_rpc(proc, {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
        listed = _write_rpc(proc, {"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        called = _write_rpc(
            proc,
            {
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {"name": "lookup_fact", "arguments": {"key": key}},
            },
        )
        return {"listed": listed, "called": called}
    finally:
        proc.kill()
        proc.wait(timeout=2)


def run_goal(goal, conversation=None, fact_key="denver"):
    memory = run_memory(
        conversation or DEFAULT_TURNS,
        {"shortTermLimit": 2, "tokenBudget": 12, "requiredKeys": ["ticket"]},
    )
    mcp = lookup_fact(fact_key)
    work_payload = memory["retrieved"][0] if memory.get("retrieved") else "missing"
    triad = run_triad({
        "maxHops": 4,
        "tasks": [
            {"id": "plan", "kind": "plan", "payload": goal, "dependsOn": []},
            {"id": "work", "kind": "work", "payload": work_payload, "dependsOn": ["plan"]},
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
    ok = triad.get("status") == "complete" and bool(memory.get("retrieved")) and not trace.get("missingPrice")
    return {
        "ok": ok,
        "goal": goal,
        "memory": memory,
        "mcp": mcp,
        "triad": {"status": triad["status"], "roles": ["planner", "worker", "reviewer"]},
        "trace": trace,
        "costUsd": trace["costUsd"],
    }
