"""Deterministic BUILDER-07 tracing and cost tracker."""


def score_trace(payload):
    prices = (payload or {}).get("prices") or {}
    budget = float((payload or {}).get("budgetUsd") or 0)
    spans = list((payload or {}).get("spans") or [])
    children = {}
    for span in spans:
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
    return {
        "spanCount": len(spans),
        "roots": [span["id"] for span in children.get("__root__", [])],
        "tokens": tokens,
        "costUsd": round(cost, 6),
        "overBudget": True if missing_price else cost > budget,
        "missingPrice": missing_price,
    }
