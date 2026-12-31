"""Deterministic BUILDER-07 tracing and cost tracker."""


def _resolve_clock(payload, clock):
    if clock is not None:
        if not callable(clock):
            raise ValueError("clock must be callable")
        return clock
    ticks = list((payload or {}).get("clockMs") or [])
    if not ticks:
        raise ValueError("missing deterministic clock")
    cursor = {"index": 0}

    def now_ms():
        if cursor["index"] >= len(ticks):
            raise ValueError("clock exhausted")
        value = ticks[cursor["index"]]
        cursor["index"] += 1
        return value

    return now_ms


def score_trace(payload, clock=None):
    data = payload or {}
    prices = data.get("prices") or {}
    budget = float(data.get("budgetUsd") or 0)
    spans = list(data.get("spans") or [])
    now_ms = _resolve_clock(data, clock)
    children = {}
    by_id = {}
    for span in spans:
        span_id = str(span.get("id"))
        by_id[span_id] = span
        parent = "__root__" if span.get("parentId") is None else str(span.get("parentId"))
        children.setdefault(parent, []).append(span)
    tokens = 0
    cost = 0.0
    missing_price = False
    for span in spans:
        prompt = int(span.get("promptTokens") or 0)
        completion = int(span.get("completionTokens") or 0)
        tokens += prompt + completion
        model = span.get("model")
        if model:
            row = prices.get(model)
            if not row:
                missing_price = True
            else:
                cost += (prompt / 1000.0) * float(row.get("prompt") or 0)
                cost += (completion / 1000.0) * float(row.get("completion") or 0)

    latencies = {}

    def visit(span_id):
        start = float(now_ms())
        child_sum = 0.0
        for child in children.get(span_id, []):
            child_sum += visit(str(child.get("id")))
        end = float(now_ms())
        latency = end - start
        if latency < 0:
            raise ValueError("negative latency")
        if latency + 1e-9 < child_sum:
            raise ValueError("parent latency shorter than children")
        latencies[span_id] = latency
        return latency

    roots = [span["id"] for span in children.get("__root__", [])]
    root_latency = 0.0
    for root_id in roots:
        root_latency = visit(str(root_id))
    span_rows = [{"id": span["id"], "latencyMs": latencies[str(span["id"])]} for span in spans]
    return {
        "spanCount": len(spans),
        "roots": roots,
        "tokens": tokens,
        "costUsd": round(cost, 6),
        "overBudget": True if missing_price else cost > budget,
        "missingPrice": missing_price,
        "latencyMs": root_latency,
        "spans": span_rows,
    }
