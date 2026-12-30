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
    conversation = [
        {"text": "one two three four five six seven eight nine ten eleven twelve"},
        {"text": "keep this turn"},
    ]
    result = run_memory(
        conversation,
        {"shortTermLimit": 2, "tokenBudget": 8, "requiredKeys": []},
    )
    assert result["tokens"] <= 8
    assert len(result["shortTerm"]) == 1
    assert result["shortTerm"][0]["text"] == "keep this turn"
    assert result["summary"] == "keep this turn"
    assert "one two three" not in result["summary"]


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
    server = _serve()
    try:
        port = server.server_address[1]
        unauth = urllib.request.Request(
            f"http://127.0.0.1:{port}/v1/run",
            data=json.dumps({"goal": "close-ticket"}).encode("utf-8"),
            headers={"content-type": "application/json", "idempotency-key": "cap10-unauth"},
            method="POST",
        )
        try:
            urllib.request.urlopen(unauth, timeout=4)
            raise AssertionError("expected 401")
        except urllib.error.HTTPError as err:
            assert err.code == 401
        request = urllib.request.Request(
            f"http://127.0.0.1:{port}/v1/run",
            data=json.dumps({"goal": "close-ticket"}).encode("utf-8"),
            headers={
                "content-type": "application/json",
                "authorization": "Bearer lab-token",
                "idempotency-key": "cap10-auth",
            },
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=8) as response:
            result = json.loads(response.read().decode("utf-8"))
        assert response.status == 200
        assert result["ok"] is True
        assert result["memory"]["retrieved"]
        assert result["mcp"]["called"]["result"]["content"]
        assert result["triad"]["status"] == "complete"
        assert result["costUsd"] > 0
        assert result["trace"]["costUsd"] == result["costUsd"]
    finally:
        server.shutdown()


def _health_ok(url):
    with urllib.request.urlopen(url, timeout=2) as response:
        body = json.loads(response.read().decode("utf-8"))
    return response.status == 200 and body.get("ok") is True


def _container_health():
    in_ci = os.environ.get("CI", "").strip().lower() in {"1", "true", "yes"}
    if in_ci:
        try:
            if _health_ok("http://127.0.0.1:8080/health"):
                return True
        except Exception:
            pass
    docker = subprocess.run(["docker", "info"], capture_output=True, text=True)
    if docker.returncode != 0:
        return False
    image = "spaceeggz-capstone-test"
    build = subprocess.run(["docker", "build", "-t", image, str(ROOT)], capture_output=True, text=True)
    if build.returncode != 0:
        return False
    subprocess.run(["docker", "rm", "-f", "spaceeggz-capstone-test"], capture_output=True)
    run = subprocess.run(
        ["docker", "run", "-d", "--name", "spaceeggz-capstone-test", "-p", "18080:8080", image],
        capture_output=True,
        text=True,
    )
    try:
        if run.returncode != 0:
            return False
        for _ in range(20):
            try:
                if _health_ok("http://127.0.0.1:18080/health"):
                    return True
            except Exception:
                time.sleep(0.25)
        return False
    finally:
        subprocess.run(["docker", "rm", "-f", "spaceeggz-capstone-test"], capture_output=True)


def test_cap_11_container_or_local_health():
    if _container_health():
        return
    in_ci = os.environ.get("CI", "").strip().lower() in {"1", "true", "yes"}
    if in_ci:
        raise AssertionError("CI requires a running capstone container; in-process /health is not accepted")
    # Local skip-free mode: developers without Docker still exercise /health in process.
    server = _serve()
    try:
        port = server.server_address[1]
        assert _health_ok(f"http://127.0.0.1:{port}/health")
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
