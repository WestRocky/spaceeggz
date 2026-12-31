"""STARTER: BUILDER-LIVE agent. Implement the contract below.

A fresh copy of this file fails the required tests. Completion requires your
own passing implementation. The harness talks to a real small open model
through MODEL_PROXY_URL. No paid API key is required.
"""

ALLOWED_TOOLS = {"lookup_item"}


def run(goal, tools, options=None):
    """Run one goal against the live model proxy and the provided tools.

    Contract: call the model through options["modelUrl"], honor tool calls,
    reject unknown tools, honor options["maxSteps"], and return reply,
    usedObservation, stopped, steps, and observation.
    """
    raise NotImplementedError("STARTER: implement run")
