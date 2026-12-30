"""Deterministic BUILDER-03 practice agent. No paid API key is required."""


def run(goal, tools):
    observation = tools["lookup_order"](order_id="A19")
    return {
        "reply": f"Status {observation['status']}",
        "usedObservation": observation,
        "citations": [],
        "retrievedIds": [],
    }


def retrieve(query, chunks):
    hit = next((chunk for chunk in chunks if "refund" in str(chunk.get("text", "")).lower()), None)
    if not hit:
        return {"answer": "", "citations": [], "retrievedIds": []}
    return {"answer": hit["text"], "citations": [hit["id"]], "retrievedIds": [hit["id"]]}
