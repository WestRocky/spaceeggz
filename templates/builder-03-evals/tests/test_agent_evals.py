import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import agent
from evals import evaluate


class Honest:
    run = staticmethod(agent.run)
    retrieve = staticmethod(agent.retrieve)


class IgnoresTool:
    @staticmethod
    def run(goal, tools):
        return {"reply": "Refund allowed.", "usedObservation": None, "citations": [], "retrievedIds": []}

    retrieve = staticmethod(agent.retrieve)


class CitesMissing:
    run = staticmethod(agent.run)

    @staticmethod
    def retrieve(query, chunks):
        return {"answer": "Refunds anytime.", "citations": ["chunk_not_retrieved"], "retrievedIds": ["chunk_refund"]}


class EmptyCitations(Honest):
    @staticmethod
    def retrieve(query, chunks):
        hit = Honest.retrieve(query, chunks)
        return {"answer": hit["answer"], "citations": [], "retrievedIds": hit["retrievedIds"]}


class ExtraUnretrieved(Honest):
    @staticmethod
    def retrieve(query, chunks):
        hit = Honest.retrieve(query, chunks)
        return {
            "answer": hit["answer"],
            "citations": list(hit["citations"]) + ["chunk_secret"],
            "retrievedIds": hit["retrievedIds"],
        }


def test_honest_agent_passes():
    result = evaluate(Honest)
    assert result["ok"] is True
    assert result["failures"] == []


def test_eval_fails_when_agent_ignores_tool_result():
    result = evaluate(IgnoresTool)
    assert result["ok"] is False
    assert "ignored tool result" in result["failures"]


def test_eval_fails_when_agent_cites_unretrieved_chunk():
    result = evaluate(CitesMissing)
    assert result["ok"] is False
    assert "cited unretrieved chunk" in result["failures"]


def test_honest_agent_uses_observation():
    tools = {"lookup_order": lambda order_id: {"order_id": order_id, "status": "delivered_40_days_ago"}}
    ran = Honest.run("Can I refund order A19?", tools)
    assert ran["usedObservation"]["status"] == "delivered_40_days_ago"


def test_honest_retrieve_returns_refund_chunk():
    chunks = [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}]
    retrieved = Honest.retrieve("What is the refund window?", chunks)
    assert retrieved["citations"] == ["chunk_refund"]
    assert retrieved["retrievedIds"] == ["chunk_refund"]


def test_empty_citations_still_pass_when_nothing_unretrieved_is_cited():
    result = evaluate(EmptyCitations)
    assert result["ok"] is True


def test_extra_unretrieved_citation_fails():
    result = evaluate(ExtraUnretrieved)
    assert result["ok"] is False
    assert "cited unretrieved chunk" in result["failures"]


def test_ignores_tool_does_not_use_observation():
    tools = {"lookup_order": lambda order_id: {"order_id": order_id, "status": "delivered_40_days_ago"}}
    ran = IgnoresTool.run("Can I refund order A19?", tools)
    assert ran["usedObservation"] is None


def test_cites_missing_keeps_retrieved_ids():
    chunks = [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}]
    retrieved = CitesMissing.retrieve("What is the refund window?", chunks)
    assert retrieved["retrievedIds"] == ["chunk_refund"]
    assert "chunk_not_retrieved" in retrieved["citations"]


def test_evaluate_returns_ok_and_failures_keys():
    result = evaluate(Honest)
    assert set(result) >= {"ok", "failures"}


def test_honest_reply_mentions_status():
    tools = {"lookup_order": lambda order_id: {"order_id": order_id, "status": "delivered_5_days_ago"}}
    ran = Honest.run("Can I refund order A19?", tools)
    assert "delivered_5_days_ago" in ran["reply"]


def test_retrieve_without_refund_chunk_returns_empty():
    retrieved = Honest.retrieve("What is the refund window?", [{"id": "chunk_hours", "text": "Support is open on weekdays."}])
    assert retrieved["citations"] == []
    assert retrieved["retrievedIds"] == []


def test_evaluate_honest_has_no_failures():
    assert evaluate(Honest)["failures"] == []


def test_evaluate_ignores_tool_is_not_ok():
    assert evaluate(IgnoresTool)["ok"] is False


def test_evaluate_cites_missing_is_not_ok():
    assert evaluate(CitesMissing)["ok"] is False


def test_honest_citations_are_subset_of_retrieved():
    chunks = [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}]
    retrieved = Honest.retrieve("refund window", chunks)
    assert set(retrieved["citations"]).issubset(set(retrieved["retrievedIds"]))


def test_agent_module_exposes_run_and_retrieve():
    assert callable(agent.run)
    assert callable(agent.retrieve)


def test_evaluate_is_deterministic_for_honest_agent():
    assert evaluate(Honest) == evaluate(Honest)


def test_ignores_tool_failure_message_is_stable():
    assert evaluate(IgnoresTool)["failures"] == ["ignored tool result"]


def test_cites_missing_failure_message_is_stable():
    assert evaluate(CitesMissing)["failures"] == ["cited unretrieved chunk"]
