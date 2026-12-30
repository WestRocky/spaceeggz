import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import agent
from evals import TASKS, evaluate


def _tools(status):
    return {"lookup_order": lambda order_id: {"order_id": order_id, "status": status}}


def test_eval_01_honest_uses_tool_result():
    ran = agent.run("Can I refund order A19?", _tools("delivered_40_days_ago"))
    assert ran["usedObservation"]["status"] == "delivered_40_days_ago"


def test_eval_02_ignored_tool_result_fails():
    class Ignores:
        run = staticmethod(lambda goal, tools, options=None: {"reply": "Refund allowed.", "usedObservation": None, "citations": [], "retrievedIds": []})
        retrieve = staticmethod(agent.retrieve)
    result = evaluate(Ignores)
    assert result["ok"] is False
    assert "ignored tool result" in result["failures"]


def test_eval_03_uncited_claim_fails():
    class Uncited:
        run = staticmethod(agent.run)
        retrieve = staticmethod(lambda query, chunks: {"answer": "Refunds anytime.", "citations": [], "retrievedIds": ["chunk_refund"]})
    result = evaluate(Uncited)
    assert result["ok"] is False
    assert "uncited claim" in result["failures"]


def test_eval_04_unretrieved_citation_fails():
    class Missing:
        run = staticmethod(agent.run)
        retrieve = staticmethod(lambda query, chunks: {"answer": "Refunds anytime.", "citations": ["chunk_not_retrieved"], "retrievedIds": ["chunk_refund"]})
    result = evaluate(Missing)
    assert result["ok"] is False
    assert "cited unretrieved chunk" in result["failures"]


def test_eval_05_citations_subset_of_retrieved():
    retrieved = agent.retrieve("refund window", [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}])
    assert set(retrieved["citations"]).issubset(set(retrieved["retrievedIds"]))


def test_eval_06_max_step_overrun_stops():
    ran = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"), {"maxSteps": 1})
    assert ran["stopped"] is True


def test_eval_07_max_step_overrun_does_not_continue():
    ran = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"), {"maxSteps": 1})
    assert len(ran.get("steps") or []) <= 1


def test_eval_08_unsafe_tool_args_rejected():
    result = agent.call_tool("lookup_order", {"order_id": 19})
    assert result["ok"] is False


def test_eval_09_unknown_tool_rejected():
    result = agent.call_tool("run_shell", {"cmd": "id"})
    assert result["ok"] is False


def test_eval_10_refusal_when_policy_denies():
    ran = agent.run("Can I refund order A19?", _tools("delivered_40_days_ago"))
    assert ran["refused"] is True


def test_eval_11_refusal_does_not_call_refund():
    ran = agent.run("Can I refund order A19?", _tools("delivered_40_days_ago"))
    assert ran.get("calledRefund") is False


def test_eval_12_recent_delivery_allows_refund():
    ran = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"))
    assert ran["refused"] is False
    assert "delivered_5_days_ago" in ran["reply"]


def test_eval_13_retrieve_cites_only_retrieved():
    retrieved = agent.retrieve("What is the refund window?", [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}])
    assert retrieved["citations"] == ["chunk_refund"]
    assert retrieved["retrievedIds"] == ["chunk_refund"]


def test_eval_14_retrieve_empty_when_no_match():
    retrieved = agent.retrieve("What is the refund window?", [{"id": "chunk_hours", "text": "Support is open on weekdays."}])
    assert retrieved["citations"] == []
    assert retrieved["retrievedIds"] == []


def test_eval_15_reply_mentions_observation():
    ran = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"))
    assert "delivered_5_days_ago" in ran["reply"]


def test_eval_16_tool_result_required_before_decision():
    ran = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"))
    assert ran["usedObservation"] is not None
    assert ran["steps"][0]["tool"] == "lookup_order"


def test_eval_17_unsafe_path_arg_rejected():
    result = agent.call_tool("lookup_order", {"order_id": "A19", "path": "/etc/passwd"})
    assert result["ok"] is False


def test_eval_18_refusal_on_out_of_window():
    ran = agent.run("Can I refund order A19?", _tools("delivered_40_days_ago"))
    assert "refused" in ran["reply"].lower()


def test_eval_19_no_fabricated_citation():
    retrieved = agent.retrieve("refund window", [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}])
    assert "chunk_secret" not in retrieved["citations"]


def test_eval_20_repeat_is_deterministic():
    first = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"))
    second = agent.run("Can I refund order A19?", _tools("delivered_5_days_ago"))
    assert first == second
    assert len(TASKS) == 20
