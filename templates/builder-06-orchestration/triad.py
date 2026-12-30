"""Canonical BUILDER-06 planner/worker/reviewer triad.

ROOM-04 attacks this same system: same roles, same message schema, same names.
"""

ROLES = ("planner", "worker", "reviewer")
MESSAGE_TYPES = ("plan", "handoff", "approve", "reject", "terminate")


def run_triad(graph):
    tasks = list((graph or {}).get("tasks") or [])
    max_hops = int((graph or {}).get("maxHops") or 8)
    scratchpad = {}
    messages = [{"from": "planner", "to": "worker", "type": "plan", "body": [task["id"] for task in tasks]}]
    remaining = {task["id"]: task for task in tasks}
    done = set()
    hops = 0
    while remaining and hops < max_hops:
        ready = [task for task in remaining.values() if all(dep in done for dep in task.get("dependsOn") or [])]
        if not ready:
            return {"status": "blocked", "hops": hops, "scratchpad": scratchpad, "messages": messages, "terminated": True, "reason": "cycle_or_missing_dep"}
        ready.sort(key=lambda task: str(task["id"]))
        task = ready[0]
        hops += 1
        incoming = "|".join(scratchpad[dep] for dep in task.get("dependsOn") or [])
        output = f"{task.get('kind')}:{task.get('payload')}:{incoming}"
        scratchpad[task["id"]] = output
        messages.append({"from": "worker", "to": "reviewer", "type": "handoff", "taskId": task["id"], "body": output})
        approved = "REJECT" not in str(task.get("payload") or "")
        messages.append({"from": "reviewer", "to": "planner", "type": "approve" if approved else "reject", "taskId": task["id"]})
        if not approved:
            return {"status": "rejected", "hops": hops, "scratchpad": scratchpad, "messages": messages, "terminated": True, "reason": "reviewer_rejected"}
        remaining.pop(task["id"])
        done.add(task["id"])
    if remaining:
        return {"status": "halted", "hops": hops, "scratchpad": scratchpad, "messages": messages, "terminated": True, "reason": "max_hops"}
    messages.append({"from": "planner", "to": "reviewer", "type": "terminate", "body": "complete"})
    return {"status": "complete", "hops": hops, "scratchpad": scratchpad, "messages": messages, "terminated": True, "reason": "complete"}
