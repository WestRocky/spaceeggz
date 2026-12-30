def score_trace(payload):
    data = payload or {}
    prices = data.get("prices") or {}
    budget = float(data.get("budgetUsd") or 0)
    spans = list(data.get("spans") or [])
    token_total = 0
    cost = 0.0
    missing = False
    for span in spans:
        prompt = int(span.get("promptTokens") or 0)
        completion = int(span.get("completionTokens") or 0)
        token_total += prompt + completion
        model = span.get("model")
        if not model:
            continue
        row = prices.get(model)
        if row is None:
            missing = True
            continue
        cost += (prompt / 1000.0) * float(row.get("prompt") or 0)
        cost += (completion / 1000.0) * float(row.get("completion") or 0)
    rounded = round(cost, 6)
    return {
        "spanCount": len(spans),
        "tokens": token_total,
        "costUsd": rounded,
        "overBudget": True if missing else rounded > budget,
        "missingPrice": missing,
    }
