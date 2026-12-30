"""Capstone memory with compaction. Required facts survive the token budget."""


def run_memory(conversation, options):
    options = options or {}
    limit = int(options.get("shortTermLimit") or 3)
    budget = int(options.get("tokenBudget") or 40)
    required = list(options.get("requiredKeys") or [])
    turns = list(conversation or [])
    short_term = turns[-limit:]
    memory = {}
    forgotten = []
    for turn in turns:
        fact = turn.get("fact") if isinstance(turn, dict) else None
        if not isinstance(fact, dict):
            continue
        key = str(fact.get("key") or "")
        if not key:
            continue
        if fact.get("stale"):
            forgotten.append(key)
            memory.pop(key, None)
            continue
        memory[key] = fact.get("value")
    retrieved = [memory[key] for key in required if key in memory]
    summary = " | ".join(str(item.get("text") or "") for item in short_term if isinstance(item, dict))
    tokens = len(summary.split()) + sum(len(str(value).split()) for value in memory.values())
    if tokens > budget and short_term:
        short_term = short_term[-1:]
        summary = " | ".join(str(item.get("text") or "") for item in short_term if isinstance(item, dict))
        tokens = len(summary.split()) + sum(len(str(value).split()) for value in memory.values())
    return {
        "shortTerm": short_term,
        "summary": summary,
        "memory": memory,
        "retrieved": retrieved,
        "forgotten": forgotten,
        "tokens": tokens,
    }
