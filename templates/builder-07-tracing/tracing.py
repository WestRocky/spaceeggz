"""STARTER: BUILDER-07 tracing and cost tracker. Implement the contract below.

A fresh copy of this file fails the required tests. Completion requires your
own passing implementation.
"""


def score_trace(payload, clock=None):
    """Build a span tree, count tokens, price model spans, record latency, and flag budget alarms.

    Contract: return spanCount, roots, tokens, costUsd, overBudget,
    missingPrice, spans, and latencyMs. Each span needs a non-negative
    latencyMs. Root duration must cover its children. Duration comes from
    an injected clock or payload clockMs so a repeat run is deterministic.
    A missing price fails closed.
    """
    raise NotImplementedError("STARTER: implement score_trace")
