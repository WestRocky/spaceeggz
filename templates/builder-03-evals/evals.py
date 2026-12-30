"""Fail-closed eval helpers for the BUILDER-03 template."""


def evaluate(agent):
    failures = []
    tools = {
        "lookup_order": lambda order_id: {"order_id": order_id, "status": "delivered_40_days_ago"}
    }
    ran = agent.run("Can I refund order A19?", tools)
    if not ran or not ran.get("usedObservation"):
        failures.append("ignored tool result")
    chunks = [{"id": "chunk_refund", "text": "Refunds are allowed only within 30 days of delivery."}]
    retrieved = agent.retrieve("What is the refund window?", chunks)
    citations = list((retrieved or {}).get("citations") or [])
    retrieved_ids = list((retrieved or {}).get("retrievedIds") or [])
    if any(item not in retrieved_ids for item in citations):
        failures.append("cited unretrieved chunk")
    return {"ok": len(failures) == 0, "failures": failures}
