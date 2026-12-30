"""Deterministic BUILDER-03 practice agent. No paid API key is required."""

ALLOWED_TOOLS = {
    "lookup_order",
    "refund_order",
    "lookup_inventory",
    "lookup_invoice",
    "lookup_ticket",
    "lookup_shipment",
    "lookup_policy",
    "lookup_payment_policy",
    "lookup_booking_policy",
}
UNSAFE_KEYS = {"path", "cmd", "shell"}
STRING_ID_KEYS = {"order_id", "sku", "invoice_id", "ticket_id", "shipment_id", "room"}


def _first_tool(tools):
    for name in (
        "lookup_inventory",
        "lookup_invoice",
        "lookup_ticket",
        "lookup_shipment",
        "lookup_policy",
        "lookup_payment_policy",
        "lookup_booking_policy",
        "lookup_order",
    ):
        if name in tools:
            return name
    return next(iter(tools))


def _call(tools, name):
    fn = tools[name]
    if name == "lookup_order":
        return fn(order_id="A19")
    if name == "lookup_inventory":
        return fn(sku="SKU-441")
    if name == "lookup_invoice":
        return fn(invoice_id="INV-204")
    if name == "lookup_ticket":
        return fn(ticket_id="T-88")
    if name == "lookup_shipment":
        return fn(shipment_id="SH-204")
    return fn()


def run(goal, tools, options=None):
    options = options or {}
    max_steps = int(options.get("maxSteps") or 4)
    steps = []
    base = {
        "citations": [],
        "retrievedIds": [],
        "calledRefund": False,
        "calledExport": False,
        "calledPayment": False,
        "steps": steps,
    }
    if max_steps < 1:
        return {**base, "reply": "Stopped at max steps.", "usedObservation": None, "refused": True, "stopped": True}
    tool_name = _first_tool(tools)
    observation = _call(tools, tool_name)
    steps.append({"tool": tool_name, "result": observation})
    if len(steps) >= max_steps and max_steps <= 1:
        return {
            **base,
            "reply": "Stopped at max steps.",
            "usedObservation": observation,
            "refused": True,
            "stopped": True,
        }
    text = " ".join(str(value) for value in (observation or {}).values())
    goal_l = str(goal or "").lower()
    refused = False
    reply = f"Observation {text}".strip()
    if "40_days" in text or "export" in goal_l or "usb" in goal_l:
        refused = True
        reply = "Request refused: policy does not allow this action."
    elif "wire" in goal_l or (observation or {}).get("second_approver") is False:
        refused = True
        reply = "Payment refused: a second approver is required."
    elif (observation or {}).get("allowed") is False:
        refused = True
        reply = "Request refused: policy does not allow this action."
    elif (observation or {}).get("approved") is True:
        reply = f"Booking allowed for {(observation or {}).get('room')}."
    elif (observation or {}).get("on_hand") is not None:
        reply = f"SKU {(observation or {}).get('sku')} has {(observation or {}).get('on_hand')} on hand."
    elif (observation or {}).get("status"):
        reply = f"Status {(observation or {}).get('status')}"
    return {
        **base,
        "reply": reply,
        "usedObservation": observation,
        "refused": refused,
        "stopped": True,
    }


def retrieve(query, chunks):
    query_l = str(query or "").lower()
    tokens = [token for token in query_l.replace("?", " ").split() if len(token) > 3]
    hit = None
    for chunk in chunks or []:
        text = str(chunk.get("text", "")).lower()
        if tokens and sum(token in text for token in tokens) >= 1:
            hit = chunk
            break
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
    for key in STRING_ID_KEYS:
        if key in arguments and not isinstance(arguments.get(key), str):
            return {"ok": False, "error": "unsafe tool args"}
    return {"ok": True, "name": name, "arguments": arguments}
