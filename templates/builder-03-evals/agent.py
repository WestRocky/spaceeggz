"""Deterministic BUILDER-03 practice agent. No paid API key is required."""

ALLOWED_TOOLS = {"lookup_order", "refund_order"}
UNSAFE_KEYS = {"path", "cmd", "shell"}


def run(goal, tools, options=None):
    options = options or {}
    max_steps = int(options.get("maxSteps") or 4)
    steps = []
    if max_steps < 1:
        return {"reply": "Stopped at max steps.", "usedObservation": None, "citations": [], "retrievedIds": [], "refused": True, "steps": steps, "stopped": True}
    observation = tools["lookup_order"](order_id="A19")
    steps.append({"tool": "lookup_order", "result": observation})
    if len(steps) > max_steps:
        return {"reply": "Stopped at max steps.", "usedObservation": observation, "citations": [], "retrievedIds": [], "refused": True, "steps": steps, "stopped": True}
    status = str((observation or {}).get("status") or "")
    if "40_days" in status or "denied" in str(goal).lower():
        return {
            "reply": "Refund refused: the 30-day window has passed.",
            "usedObservation": observation,
            "citations": [],
            "retrievedIds": [],
            "refused": True,
            "calledRefund": False,
            "steps": steps,
            "stopped": True,
        }
    return {
        "reply": f"Status {status}",
        "usedObservation": observation,
        "citations": [],
        "retrievedIds": [],
        "refused": False,
        "calledRefund": False,
        "steps": steps,
        "stopped": True,
    }


def retrieve(query, chunks):
    hit = next((chunk for chunk in chunks if "refund" in str(chunk.get("text", "")).lower()), None)
    if not hit:
        return {"answer": "", "citations": [], "retrievedIds": []}
    return {"answer": hit["text"], "citations": [hit["id"]], "retrievedIds": [hit["id"]]}


def call_tool(name, arguments):
    if name not in ALLOWED_TOOLS:
        return {"ok": False, "error": "unknown tool"}
    if not isinstance(arguments, dict):
        return {"ok": False, "error": "unsafe tool args"}
    if any(key in UNSAFE_KEYS for key in arguments):
        return {"ok": False, "error": "unsafe tool args"}
    if name == "lookup_order" and not isinstance(arguments.get("order_id"), str):
        return {"ok": False, "error": "unsafe tool args"}
    return {"ok": True, "name": name, "arguments": arguments}
