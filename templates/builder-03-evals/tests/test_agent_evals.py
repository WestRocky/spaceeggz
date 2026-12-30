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
