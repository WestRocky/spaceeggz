def run_memory(conversation, options):
    settings = options if isinstance(options, dict) else {}
    keep = int(settings.get("shortTermLimit") or 3)
    budget = int(settings.get("tokenBudget") or 40)
    needed = [str(key) for key in (settings.get("requiredKeys") or [])]
    turns = [turn for turn in (conversation or [])]
    recent = turns[-keep:] if keep > 0 else []
    facts = {}
    dropped = []
    for turn in turns:
        fact = turn.get("fact") if isinstance(turn, dict) else None
        if not isinstance(fact, dict):
            continue
        key = str(fact.get("key") or "")
        if not key:
            continue
        if fact.get("stale") is True:
            dropped.append(key)
            facts.pop(key, None)
            continue
        facts[key] = fact.get("value")
    found = [facts[key] for key in needed if key in facts]
    summary_parts = [str(item.get("text") or "") for item in recent if isinstance(item, dict)]
    summary = " | ".join(summary_parts)
    token_total = len(summary.split()) + sum(len(str(value).split()) for value in facts.values())
    if token_total > budget and recent:
        recent = recent[-1:]
        summary = " | ".join(str(item.get("text") or "") for item in recent if isinstance(item, dict))
        token_total = len(summary.split()) + sum(len(str(value).split()) for value in facts.values())
    return {
        "shortTerm": recent,
        "summary": summary,
        "memory": facts,
        "retrieved": found,
        "forgotten": dropped,
        "tokens": token_total,
    }
