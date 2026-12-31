def _make_clock(payload, clock):
    if callable(clock):
        return clock
    remaining = list((payload or {}).get("clockMs") or [])
    if not remaining:
        raise RuntimeError("deterministic clock required")

    def tick():
        if not remaining:
            raise RuntimeError("clock exhausted")
        return remaining.pop(0)

    return tick


def score_trace(payload, clock=None):
    data = payload or {}
    prices = data.get("prices") or {}
    budget = float(data.get("budgetUsd") or 0)
    spans = list(data.get("spans") or [])
    tick = _make_clock(data, clock)
    roots = []
    kids = {}
    token_total = 0
    cost = 0.0
    missing = False
    for span in spans:
        span_id = span["id"]
        parent = span.get("parentId")
        if parent is None:
            roots.append(span_id)
        else:
            kids.setdefault(parent, []).append(span_id)
        prompt = int(span.get("promptTokens") or 0)
        completion = int(span.get("completionTokens") or 0)
        token_total += prompt + completion
        model = span.get("model")
        if not model:
            continue
        row = prices.get(model)
        if not row:
            missing = True
            continue
        cost += (prompt / 1000.0) * float(row.get("prompt") or 0)
        cost += (completion / 1000.0) * float(row.get("completion") or 0)

    measured = {}

    def walk(span_id):
        began = float(tick())
        nested = 0.0
        for child_id in kids.get(span_id, []):
            nested += walk(child_id)
        ended = float(tick())
        duration = ended - began
        if duration < 0 or duration < nested:
            raise RuntimeError("inconsistent span duration")
        measured[span_id] = duration
        return duration

    root_ms = 0.0
    for root_id in roots:
        root_ms = walk(root_id)
    return {
        "spanCount": len(spans),
        "roots": roots,
        "tokens": token_total,
        "costUsd": round(cost, 6),
        "overBudget": True if missing else cost > budget,
        "missingPrice": missing,
        "latencyMs": root_ms,
        "spans": [{"id": span["id"], "latencyMs": measured[span["id"]]} for span in spans],
    }
