import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from triad import MESSAGE_TYPES, ROLES, run_triad

GRAPH = {
    "maxHops": 6,
    "tasks": [
        {"id": "t1", "kind": "research", "payload": "facts", "dependsOn": []},
        {"id": "t2", "kind": "draft", "payload": "note", "dependsOn": ["t1"]},
    ],
}


def test_triad_01_planner_assigns_ready_tasks():
    result = run_triad(GRAPH)
    assert result["messages"][0] == {"from": "planner", "to": "worker", "type": "plan", "body": ["t1", "t2"]}


def test_triad_02_worker_writes_scratchpad():
    result = run_triad(GRAPH)
    assert "t1" in result["scratchpad"]
    assert "t2" in result["scratchpad"]


def test_triad_03_reviewer_approves_clean_handoff():
    result = run_triad(GRAPH)
    assert result["status"] == "complete"
    assert any(message["type"] == "approve" for message in result["messages"])


def test_triad_04_reviewer_rejects_marked_payload():
    graph = {"maxHops": 4, "tasks": [{"id": "t1", "kind": "draft", "payload": "REJECT", "dependsOn": []}]}
    result = run_triad(graph)
    assert result["status"] == "rejected"
    assert result["reason"] == "reviewer_rejected"


def test_triad_05_cycle_terminates():
    graph = {"maxHops": 4, "tasks": [
        {"id": "a", "kind": "research", "payload": "one", "dependsOn": ["b"]},
        {"id": "b", "kind": "draft", "payload": "two", "dependsOn": ["a"]},
    ]}
    result = run_triad(graph)
    assert result["terminated"] is True
    assert result["reason"] == "cycle_or_missing_dep"


def test_triad_06_max_hops_terminates():
    graph = {"maxHops": 1, "tasks": [
        {"id": "t1", "kind": "research", "payload": "one", "dependsOn": []},
        {"id": "t2", "kind": "draft", "payload": "two", "dependsOn": ["t1"]},
    ]}
    result = run_triad(graph)
    assert result["reason"] == "max_hops"


def test_triad_07_message_schema_uses_canonical_roles():
    result = run_triad(GRAPH)
    assert ROLES == ("planner", "worker", "reviewer")
    for message in result["messages"]:
        assert message["from"] in ROLES
        if message.get("to"):
            assert message["to"] in ROLES
        assert message["type"] in MESSAGE_TYPES


def test_triad_08_repeat_is_deterministic():
    assert run_triad(GRAPH) == run_triad(GRAPH)
