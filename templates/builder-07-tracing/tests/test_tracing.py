import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from tracing import score_trace

PAYLOAD = {
    "budgetUsd": 0.01,
    "prices": {"small": {"prompt": 0.001, "completion": 0.002}},
    "clockMs": [0, 2, 7, 12],
    "spans": [
        {"id": "root", "parentId": None, "model": "small", "promptTokens": 100, "completionTokens": 50},
        {"id": "child", "parentId": "root", "model": "small", "promptTokens": 20, "completionTokens": 10},
    ],
}


class SequenceClock:
    """Deterministic injected clock. Tests must not use wall-clock time."""

    def __init__(self, ticks):
        self._ticks = list(ticks)
        self._index = 0

    def __call__(self):
        if self._index >= len(self._ticks):
            raise AssertionError("injected clock exhausted")
        value = self._ticks[self._index]
        self._index += 1
        return value


def _span_latency(result, span_id):
    spans = result.get("spans")
    assert isinstance(spans, list), "score_trace must return a spans list with latencyMs"
    match = next((row for row in spans if isinstance(row, dict) and row.get("id") == span_id), None)
    assert match is not None, f"missing span {span_id}"
    latency = match.get("latencyMs")
    assert isinstance(latency, (int, float)) and not isinstance(latency, bool), f"{span_id} latencyMs must be a number"
    assert latency >= 0, f"{span_id} latencyMs must be non-negative"
    return float(latency)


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


def test_trace_09_spans_report_latency():
    clock = SequenceClock([0, 2, 7, 12])
    result = score_trace(PAYLOAD, clock=clock)
    root_latency = _span_latency(result, "root")
    child_latency = _span_latency(result, "child")
    assert root_latency == 12
    assert child_latency == 5
    assert result.get("latencyMs") == root_latency


def test_trace_10_root_latency_covers_children():
    clock = SequenceClock([10, 12, 18, 25])
    result = score_trace(PAYLOAD, clock=clock)
    root_latency = _span_latency(result, "root")
    child_latency = _span_latency(result, "child")
    assert root_latency >= child_latency
    assert root_latency == 15
    assert child_latency == 6
