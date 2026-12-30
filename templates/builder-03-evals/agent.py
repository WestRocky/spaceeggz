"""STARTER: BUILDER-03 practice agent. Implement the contract below.

A fresh copy of this file fails the required tests. Completion requires your
own passing implementation. No paid API key is required.
"""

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


def run(goal, tools, options=None):
    """Run one goal with the provided tools.

    Contract: call tools, use the observation, honor maxSteps, refuse when
    policy denies, and return reply, usedObservation, refused, stopped, steps.
    """
    raise NotImplementedError("STARTER: implement run")


def retrieve(query, chunks):
    """Retrieve matching chunks and cite only retrieved ids.

    Contract: return answer, citations, and retrievedIds. Do not cite a chunk
    that was not retrieved. Do not invent citations.
    """
    raise NotImplementedError("STARTER: implement retrieve")


def call_tool(name, arguments):
    """Validate and run one tool call.

    Contract: reject unknown tools and unsafe arguments. Return ok true only
    for an allowed tool with safe arguments.
    """
    raise NotImplementedError("STARTER: implement call_tool")
