import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from tracing import score_trace

PAYLOAD = {
    "budgetUsd": 0.01,
    "prices": {"small": {"prompt": 0.001, "completion": 0.002}},
    "spans": [
        {"id": "root", "parentId": None, "model": "small", "promptTokens": 100, "completionTokens": 50},
        {"id": "child", "parentId": "root", "model": "small", "promptTokens": 20, "completionTokens": 10},
    ],
}


def test_trace_01_builds_span_tree():
    result = score_trace(PAYLOAD)
    assert result["roots"] == ["root"]
    assert result["spanCount"] == 2


def test_trace_02_counts_tokens():
    assert score_trace(PAYLOAD)["tokens"] == 180


def test_trace_03_prices_model_spans():
    assert score_trace(PAYLOAD)["costUsd"] > 0


def test_trace_04_flags_over_budget():
    payload = dict(PAYLOAD)
    payload["budgetUsd"] = 0.000001
    assert score_trace(payload)["overBudget"] is True


def test_trace_05_under_budget_is_clear():
    payload = dict(PAYLOAD)
    payload["budgetUsd"] = 1
    assert score_trace(payload)["overBudget"] is False


def test_trace_06_missing_price_fails_closed():
    payload = dict(PAYLOAD)
    payload["prices"] = {}
    result = score_trace(payload)
    assert result["missingPrice"] is True
    assert result["overBudget"] is True


def test_trace_07_child_spans_roll_up():
    result = score_trace(PAYLOAD)
    assert result["tokens"] == 180


def test_trace_08_repeat_is_deterministic():
    assert score_trace(PAYLOAD) == score_trace(PAYLOAD)
