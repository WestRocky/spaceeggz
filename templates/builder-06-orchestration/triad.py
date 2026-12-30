"""STARTER: BUILDER-06 planner / worker / reviewer triad.

ROOM-04 attacks this same system: same roles, same message schema, same names.
A fresh copy of this file fails the required tests. Completion requires your
own passing implementation.
"""

ROLES = ("planner", "worker", "reviewer")
MESSAGE_TYPES = ("plan", "handoff", "approve", "reject", "terminate")


def run_triad(graph):
    """Run the planner, worker, and reviewer graph until it terminates.

    Contract: planner assigns ready tasks, worker writes the scratchpad,
    reviewer approves or rejects, and the run stops on complete, reject, cycle,
    or max hops. Return status, hops, scratchpad, messages, terminated, reason.
    """
    raise NotImplementedError("STARTER: implement run_triad")
