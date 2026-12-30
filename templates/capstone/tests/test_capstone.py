import json
import os
import pathlib
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from agent import run_goal
from memory import run_memory
from server import start_server
from tracing import score_trace
from triad import run_triad


def _rpc(proc, message):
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
    return json.loads(proc.stdout.read(length).decode("utf-8"))


def _mcp():
    return subprocess.Popen(
        [sys.executable, str(ROOT / "mcp_server.py")],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )


def test_cap_01_memory_compacts_under_budget():
    result = run_memory(
        [
            {"text": "one two three four five six seven eight nine ten eleven twelve"},
            {"text": "keep this turn"},
        ],
        {"shortTermLimit": 2, "tokenBudget": 8, "requiredKeys": []},
    )
    assert result["tokens"] <= 8 or len(result["shortTerm"]) == 1


def test_cap_02_required_facts_survive_compaction():
    result = run_memory(
        [
            {"text": "padding padding padding padding padding", "fact": {"key": "ticket", "value": "open"}},
            {"text": "latest", "fact": {"key": "city", "value": "denver"}},
        ],
        {"shortTermLimit": 2, "tokenBudget": 6, "requiredKeys": ["ticket"]},
    )
    assert result["retrieved"] == ["open"]
    assert result["memory"]["ticket"] == "open"


def test_cap_03_mcp_stdio_initialize_and_tools_list():
    proc = _mcp()
    try:
        init = _rpc(proc, {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
        listed = _rpc(proc, {"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        assert init["result"]["protocolVersion"] == "2024-11-05"
        names = [tool["name"] for tool in listed["result"]["tools"]]
        assert "lookup_fact" in names
    finally:
        proc.kill()
        proc.wait(timeout=2)


def test_cap_04_mcp_stdio_tools_call():
    proc = _mcp()
    try:
        _rpc(proc, {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
        called = _rpc(
            proc,
            {
                "jsonrpc": "2.0",
                "id": 2,
                "method": "tools/call",
                "params": {"name": "lookup_fact", "arguments": {"key": "denver"}},
            },
        )
        payload = json.loads(called["result"]["content"][0]["text"])
        assert payload["value"] == "open"
    finally:
        proc.kill()
        proc.wait(timeout=2)


def test_cap_05_triad_planner_worker_reviewer():
    result = run_triad({
        "maxHops": 4,
        "tasks": [
            {"id": "a", "kind": "plan", "payload": "ok", "dependsOn": []},
            {"id": "b", "kind": "work", "payload": "ok", "dependsOn": ["a"]},
        ],
    })
    roles = {message["from"] for message in result["messages"]}
    assert result["status"] == "complete"
    assert {"planner", "worker", "reviewer"} <= roles


def test_cap_06_reviewer_rejects_marked_payload():
    result = run_triad({
        "maxHops": 4,
        "tasks": [{"id": "a", "kind": "work", "payload": "REJECT this", "dependsOn": []}],
    })
    assert result["status"] == "rejected"
    assert result["reason"] == "reviewer_rejected"


def test_cap_07_trace_emits_cost():
    scored = score_trace({
        "budgetUsd": 1,
        "prices": {"capstone-mini": {"prompt": 0.15, "completion": 0.60}},
        "spans": [{"id": "root", "parentId": None, "promptTokens": 1000, "completionTokens": 1000, "model": "capstone-mini"}],
    })
    assert scored["costUsd"] == 0.75
    assert scored["tokens"] == 2000


def _serve():
    server = start_server(0)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def test_cap_08_health_endpoint():
    server = _serve()
    try:
        port = server.server_address[1]
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=2) as response:
            body = json.loads(response.read().decode("utf-8"))
        assert response.status == 200
        assert body["ok"] is True
    finally:
        server.shutdown()


def test_cap_09_run_requires_auth():
    server = _serve()
    try:
        port = server.server_address[1]
        request = urllib.request.Request(
            f"http://127.0.0.1:{port}/v1/run",
            data=json.dumps({"goal": "close-ticket"}).encode("utf-8"),
            headers={"content-type": "application/json"},
            method="POST",
        )
        try:
            urllib.request.urlopen(request, timeout=2)
            raise AssertionError("expected 401")
        except urllib.error.HTTPError as err:
            assert err.code == 401
    finally:
        server.shutdown()


def test_cap_10_run_combines_memory_mcp_triad_and_cost():
    result = run_goal("close-ticket")
    assert result["ok"] is True
    assert result["memory"]["retrieved"]
    assert result["mcp"]["called"]["result"]["content"]
    assert result["triad"]["status"] == "complete"
    assert result["costUsd"] > 0
    assert result["trace"]["costUsd"] == result["costUsd"]


def test_cap_11_container_or_local_health():
    docker = subprocess.run(["docker", "--version"], capture_output=True, text=True)
    if docker.returncode == 0:
        image = "spaceeggz-capstone-test"
        build = subprocess.run(["docker", "build", "-t", image, str(ROOT)], capture_output=True, text=True)
        if build.returncode == 0:
            subprocess.run(["docker", "rm", "-f", "spaceeggz-capstone-test"], capture_output=True)
            run = subprocess.run(
                ["docker", "run", "-d", "--name", "spaceeggz-capstone-test", "-p", "18080:8080", image],
                capture_output=True,
                text=True,
            )
            try:
                assert run.returncode == 0, run.stderr
                body = None
                for _ in range(20):
                    try:
                        with urllib.request.urlopen("http://127.0.0.1:18080/health", timeout=1) as response:
                            body = json.loads(response.read().decode("utf-8"))
                            break
                    except Exception:
                        time.sleep(0.25)
                assert body and body["ok"] is True
                return
            finally:
                subprocess.run(["docker", "rm", "-f", "spaceeggz-capstone-test"], capture_output=True)
    server = _serve()
    try:
        port = server.server_address[1]
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=2) as response:
            body = json.loads(response.read().decode("utf-8"))
        assert body["ok"] is True
    finally:
        server.shutdown()


def test_cap_12_required_manifest_intact():
    manifest = json.loads((ROOT / "required_tests.json").read_text(encoding="utf-8"))
    source = (ROOT / manifest["testFile"]).read_text(encoding="utf-8")
    for name in manifest["required"]:
        assert f"def {name}(" in source
    assert manifest["exact"] == 12
    check = subprocess.run([sys.executable, str(ROOT / "scripts" / "check_required_tests.py")], capture_output=True, text=True)
    assert check.returncode == 0, check.stderr
