def score_trace(payload):
    data = payload or {}
    prices = data.get("prices") or {}
    budget = float(data.get("budgetUsd") or 0)
    spans = list(data.get("spans") or [])
    roots = []
    token_total = 0
    cost = 0.0
    missing = False
    for span in spans:
        if span.get("parentId") is None:
            roots.append(span["id"])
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
    return {
        "spanCount": len(spans),
        "roots": roots,
        "tokens": token_total,
        "costUsd": round(cost, 6),
        "overBudget": True if missing else cost > budget,
        "missingPrice": missing,
    }
