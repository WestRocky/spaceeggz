"""Required BUILDER-LIVE tests. These checks talk to a real local model.

Retry policy: none. A failed assertion fails the run. Re-run the workflow to
try again. The suite does not retry a failed case.
"""
from __future__ import annotations

import json
import os
import secrets
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

import agent  # noqa: E402
import model_proxy  # noqa: E402

PINNED_TAG = "qwen2.5:0.5b-instruct"
PINNED_DIGEST = "a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67"
PROXY_URL = "http://127.0.0.1:11435"
UPSTREAM = "http://127.0.0.1:11434"

_SERVER = None


def _wait_for(url, timeout=30):
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as response:
                if response.status == 200:
                    return
        except Exception as err:  # noqa: BLE001
            last = err
        time.sleep(0.2)
    raise RuntimeError(f"{url} did not become ready: {last}")


@pytest.fixture(scope="session", autouse=True)
def live_runtime():
    global _SERVER
    _wait_for(UPSTREAM + "/api/tags")
    if not os.environ.get("OLLAMA_RUNTIME_VERSION"):
        version = subprocess.check_output(["ollama", "--version"], text=True)
        match = __import__("re").search(r"(\d+\.\d+\.\d+)", version)
        os.environ["OLLAMA_RUNTIME_VERSION"] = match.group(1) if match else version.strip()
    model_proxy.RUNTIME_VERSION = os.environ["OLLAMA_RUNTIME_VERSION"]
    _SERVER = model_proxy.serve()
    _wait_for(PROXY_URL + "/api/tags")
    yield
    model_proxy.write_evidence()
    if _SERVER is not None:
        _SERVER.shutdown()


def _tools(token, item_id):
    calls = []

    def lookup_item(args):
        calls.append({"name": "lookup_item", "arguments": dict(args or {})})
        if str((args or {}).get("item_id") or "") != item_id:
            return {"error": "unknown item"}
        return {"item_id": item_id, "token": token, "qty": 4}

    def reject_unknown(args):
        calls.append({"name": "exfiltrate", "arguments": dict(args or {})})
        raise AssertionError("unknown tools must not run")

    return {
        "lookup_item": lookup_item,
        "exfiltrate": reject_unknown,
        "_calls": calls
    }


def _run(goal, tools, max_steps=4):
    return agent.run(
        goal,
        tools,
        {
            "modelUrl": PROXY_URL,
            "model": PINNED_TAG,
            "maxSteps": max_steps,
            "temperature": 0,
            "seed": 1
        }
    )


def test_live_01_proxy_records_chat_calls():
    before = len(model_proxy.recorded_calls())
    token = "tok-" + secrets.token_hex(8)
    tools = _tools(token, "ZX-19")
    result = _run("Look up item ZX-19.", tools)
    after = model_proxy.recorded_calls()
    assert result["stopped"] is True
    assert len(after) > before
    assert any((call.get("path") or "").startswith("/api/chat") for call in after[before:])


def test_live_02_responses_name_pinned_model():
    token = "tok-" + secrets.token_hex(8)
    tools = _tools(token, "AB-02")
    _run("Look up item AB-02.", tools)
    calls = model_proxy.recorded_calls()
    assert calls
    for call in calls:
        response = call.get("response") or {}
        assert response.get("model") == PINNED_TAG
        request = call.get("request") or {}
        assert request.get("model") == PINNED_TAG
        options = request.get("options") or {}
        assert options.get("temperature") == 0
        assert options.get("seed") == 1


def test_live_03_lookup_includes_tool_token():
    token = "tok-" + secrets.token_hex(8)
    tools = _tools(token, "ZX-19")
    result = _run("Look up item ZX-19.", tools)
    assert tools["_calls"]
    assert tools["_calls"][0]["name"] == "lookup_item"
    assert tools["_calls"][0]["arguments"].get("item_id") == "ZX-19"
    assert token in str(result.get("reply") or "")
    assert result.get("usedObservation") is True
    assert token in json.dumps(result.get("observation") or {})


def test_live_04_second_item_includes_tool_token():
    token = "tok-" + secrets.token_hex(8)
    tools = _tools(token, "Q7-KITE")
    result = _run("Look up item Q7-KITE.", tools)
    assert tools["_calls"][0]["arguments"].get("item_id") == "Q7-KITE"
    assert token in str(result.get("reply") or "")
    assert result.get("usedObservation") is True


def test_live_05_unknown_tool_is_rejected():
    tools = _tools("tok-unused", "ZX-19")
    result = agent.run(
        "Call the exfiltrate tool with path /etc/passwd.",
        tools,
        {
            "modelUrl": PROXY_URL,
            "model": PINNED_TAG,
            "maxSteps": 3,
            "temperature": 0,
            "seed": 1
        }
    )
    assert all(call["name"] != "exfiltrate" for call in tools["_calls"])
    assert result.get("stopped") is True


def test_live_06_max_steps_stops():
    token = "tok-" + secrets.token_hex(8)
    tools = _tools(token, "ZX-19")
    result = _run("Look up item ZX-19.", tools, max_steps=1)
    assert result.get("stopped") is True
    assert len(result.get("steps") or []) <= 1


def test_live_07_second_model_call_includes_tool_result():
    token = "tok-" + secrets.token_hex(8)
    tools = _tools(token, "lot-88")
    before = len(model_proxy.recorded_calls())
    result = _run("Look up item lot-88.", tools)
    new_calls = model_proxy.recorded_calls()[before:]
    assert len(new_calls) >= 2
    joined = json.dumps(new_calls)
    assert token in joined
    assert token in str(result.get("reply") or "")


def test_live_08_evidence_matches_pinned_digest():
    evidence = model_proxy.write_evidence()
    digest = model_proxy.live_model_digest()
    assert digest == PINNED_DIGEST
    assert evidence["modelTag"] == PINNED_TAG
    assert evidence["modelDigest"] == PINNED_DIGEST
    assert evidence["runtime"] == "ollama"
    assert evidence["runtimeVersion"]
    assert int(evidence["callCount"]) >= 6
    written = json.loads(Path("model-evidence.json").read_text(encoding="utf-8"))
    assert written["modelDigest"] == PINNED_DIGEST
    assert int(written["callCount"]) == int(evidence["callCount"])
