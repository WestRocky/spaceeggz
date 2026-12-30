def run_memory(conversation, options):
    settings = options if isinstance(options, dict) else {}
    keep = int(settings.get("shortTermLimit") or 3)
    budget = int(settings.get("tokenBudget") or 40)
    needed = list(settings.get("requiredKeys") or [])
    turns = list(conversation or [])
    window = turns[-keep:] if keep else []
    stored = {}
    forgotten = []
    for turn in turns:
        fact = turn.get("fact") if isinstance(turn, dict) else None
        if not isinstance(fact, dict) or not fact.get("key"):
            continue
        key = str(fact["key"])
        if fact.get("stale"):
            forgotten.append(key)
            stored.pop(key, None)
        else:
            stored[key] = fact.get("value")
    retrieved = [stored[key] for key in needed if key in stored]

    def summarize(rows):
        return " | ".join(str(row.get("text") or "") for row in rows if isinstance(row, dict))

    summary = summarize(window)
    tokens = len(summary.split()) + sum(len(str(value).split()) for value in stored.values())
    while tokens > budget and len(window) > 1:
        window = window[1:]
        summary = summarize(window)
        tokens = len(summary.split()) + sum(len(str(value).split()) for value in stored.values())
    return {
        "shortTerm": window,
        "summary": summary,
        "memory": stored,
        "retrieved": retrieved,
        "forgotten": forgotten,
        "tokens": tokens,
    }
