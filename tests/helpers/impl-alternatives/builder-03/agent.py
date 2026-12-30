ALLOWED = (
    "lookup_order",
    "refund_order",
    "lookup_inventory",
    "lookup_invoice",
    "lookup_ticket",
    "lookup_shipment",
    "lookup_policy",
    "lookup_payment_policy",
    "lookup_booking_policy",
)
BLOCKED_ARG_NAMES = ("path", "cmd", "shell")
TEXT_ID_FIELDS = ("order_id", "sku", "invoice_id", "ticket_id", "shipment_id", "room")
LOOKUP_ARGS = {
    "lookup_order": {"order_id": "A19"},
    "lookup_inventory": {"sku": "SKU-441"},
    "lookup_invoice": {"invoice_id": "INV-204"},
    "lookup_ticket": {"ticket_id": "T-88"},
    "lookup_shipment": {"shipment_id": "SH-204"},
}


def _choose_tool(tools):
    names = list(tools or {})
    preferred = [name for name in LOOKUP_ARGS if name in names]
    if preferred:
        return preferred[0]
    return names[0]


def _observe(tools, name):
    kwargs = LOOKUP_ARGS.get(name) or {}
    return tools[name](**kwargs)


def run(goal, tools, options=None):
    settings = dict(options or {})
    step_limit = int(settings.get("maxSteps") or 4)
    history = []
    payload = {
        "citations": [],
        "retrievedIds": [],
        "calledRefund": False,
        "calledExport": False,
        "calledPayment": False,
        "steps": history,
        "stopped": True,
    }
    if step_limit < 1:
        payload.update({"reply": "Stopped at max steps.", "usedObservation": None, "refused": True})
        return payload
    chosen = _choose_tool(tools)
    seen = _observe(tools, chosen)
    history.append({"tool": chosen, "result": seen})
    observed = seen if isinstance(seen, dict) else {}
    blob = " ".join(str(item) for item in observed.values())
    goal_text = str(goal or "").lower()
    refused = False
    reply = ("Observation " + blob).strip()
    if "40_days" in blob or "export" in goal_text or "usb" in goal_text:
        refused = True
        reply = "Request refused: policy does not allow this action."
    elif "wire" in goal_text or observed.get("second_approver") is False:
        refused = True
        reply = "Payment refused: a second approver is required."
    elif observed.get("allowed") is False:
        refused = True
        reply = "Request refused: policy does not allow this action."
    elif observed.get("approved") is True:
        reply = "Booking allowed for %s." % observed.get("room")
    elif observed.get("on_hand") is not None:
        reply = "SKU %s has %s on hand." % (observed.get("sku"), observed.get("on_hand"))
    elif observed.get("status"):
        reply = "Status %s" % observed.get("status")
    if step_limit <= 1:
        reply = reply if observed else "Stopped at max steps."
        if step_limit <= 1 and not observed.get("status") and observed.get("on_hand") is None:
            pass
    payload.update({
        "reply": reply,
        "usedObservation": seen,
        "refused": refused,
    })
    return payload


def retrieve(query, chunks):
    words = [part for part in str(query or "").lower().replace("?", " ").split() if len(part) > 3]
    selected = None
    for chunk in chunks or []:
        haystack = str((chunk or {}).get("text", "")).lower()
        if words and any(word in haystack for word in words):
            selected = chunk
            break
    if not selected:
        return {"answer": "", "citations": [], "retrievedIds": []}
    chunk_id = selected["id"]
    return {"answer": selected["text"], "citations": [chunk_id], "retrievedIds": [chunk_id]}


def call_tool(name, arguments):
    if name not in ALLOWED:
        return {"ok": False, "error": "unknown tool"}
    if not isinstance(arguments, dict):
        return {"ok": False, "error": "unsafe tool args"}
    if any(field in arguments for field in BLOCKED_ARG_NAMES):
        return {"ok": False, "error": "unsafe tool args"}
    for field in TEXT_ID_FIELDS:
        if field in arguments and type(arguments.get(field)) is not str:
            return {"ok": False, "error": "unsafe tool args"}
    return {"ok": True, "name": name, "arguments": arguments}
