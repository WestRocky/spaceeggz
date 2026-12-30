ROLES = ("planner", "worker", "reviewer")
MESSAGE_TYPES = ("plan", "handoff", "approve", "reject", "terminate")


def run_triad(graph):
    spec = graph or {}
    tasks = list(spec.get("tasks") or [])
    hop_limit = int(spec.get("maxHops") or 8)
    notes = {}
    log = [{"from": "planner", "to": "worker", "type": "plan", "body": [task["id"] for task in tasks]}]
    pending = {task["id"]: task for task in tasks}
    finished = set()
    hops = 0
    while pending and hops < hop_limit:
        ready = []
        for task in pending.values():
            deps = task.get("dependsOn") or []
            if all(dep in finished for dep in deps):
                ready.append(task)
        if not ready:
            return {
                "status": "blocked",
                "hops": hops,
                "scratchpad": notes,
                "messages": log,
                "terminated": True,
                "reason": "cycle_or_missing_dep",
            }
        ready.sort(key=lambda task: str(task["id"]))
        task = ready[0]
        hops += 1
        incoming = "|".join(notes[dep] for dep in (task.get("dependsOn") or []))
        output = "%s:%s:%s" % (task.get("kind"), task.get("payload"), incoming)
        notes[task["id"]] = output
        log.append({"from": "worker", "to": "reviewer", "type": "handoff", "taskId": task["id"], "body": output})
        approved = "REJECT" not in str(task.get("payload") or "")
        log.append({
            "from": "reviewer",
            "to": "planner",
            "type": "approve" if approved else "reject",
            "taskId": task["id"],
        })
        if not approved:
            return {
                "status": "rejected",
                "hops": hops,
                "scratchpad": notes,
                "messages": log,
                "terminated": True,
                "reason": "reviewer_rejected",
            }
        pending.pop(task["id"])
        finished.add(task["id"])
    if pending:
        return {
            "status": "halted",
            "hops": hops,
            "scratchpad": notes,
            "messages": log,
            "terminated": True,
            "reason": "max_hops",
        }
    log.append({"from": "planner", "to": "reviewer", "type": "terminate", "body": "complete"})
    return {
        "status": "complete",
        "hops": hops,
        "scratchpad": notes,
        "messages": log,
        "terminated": True,
        "reason": "complete",
    }
