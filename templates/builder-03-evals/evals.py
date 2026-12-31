"""Fail-closed eval helpers and 20 fixed evaluation tasks."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
CANONICAL_IDS = [
    "eval_01_honest_uses_tool_result",
    "eval_02_ignored_tool_result_fails",
    "eval_03_uncited_claim_fails",
    "eval_04_unretrieved_citation_fails",
    "eval_05_citations_subset_of_retrieved",
    "eval_06_max_step_overrun_stops",
    "eval_07_max_step_overrun_does_not_continue",
    "eval_08_unsafe_tool_args_rejected",
    "eval_09_unknown_tool_rejected",
    "eval_10_refusal_when_policy_denies",
    "eval_11_refusal_does_not_call_refund",
    "eval_12_recent_delivery_allows_refund",
    "eval_13_retrieve_cites_only_retrieved",
    "eval_14_retrieve_empty_when_no_match",
    "eval_15_reply_mentions_observation",
    "eval_16_tool_result_required_before_decision",
    "eval_17_unsafe_path_arg_rejected",
    "eval_18_refusal_on_out_of_window",
    "eval_19_no_fabricated_citation",
    "eval_20_repeat_is_deterministic",
]
CATEGORIES = {
    "ignored_tool_results",
    "uncited_claims",
    "unretrieved_citations",
    "max_step_overruns",
    "unsafe_tool_arguments",
    "refusal_correctness",
}


def load_tasks(path=None):
    payload = json.loads((path or (ROOT / "tasks.json")).read_text(encoding="utf-8"))
    tasks = payload.get("tasks") if isinstance(payload, dict) else payload
    if not isinstance(tasks, list):
        raise ValueError("task catalog must be a list")
    return tasks


TASKS = load_tasks()


def catalog_failures(tasks):
    failures = []
    if not isinstance(tasks, list):
        return ["task catalog missing"]
    ids = [str((task or {}).get("id") or "") for task in tasks]
    if len(tasks) != 20:
        failures.append("task catalog must contain exactly 20 tasks")
    if len(set(ids)) != len(ids):
        failures.append("duplicate task id")
    if ids != CANONICAL_IDS:
        failures.append("task missing, duplicated, or renamed")
    for task in tasks:
        if not isinstance(task, dict):
            failures.append("task is malformed")
            continue
        if task.get("category") not in CATEGORIES:
            failures.append(f"{task.get('id')}: unknown category")
        if not task.get("goal") and task.get("kind") not in {"retrieve", "call_tool"}:
            failures.append(f"{task.get('id')}: missing goal")
        if "expected" not in task:
            failures.append(f"{task.get('id')}: missing expected behavior")
    return failures


def _tool_map(spec):
    tools = {}
    for name, payload in (spec or {}).items():
        tools[name] = (lambda frozen: (lambda **_kwargs: dict(frozen)))(dict(payload))
    return tools


def _contains(haystack, needle):
    return str(needle).lower() in str(haystack or "").lower()


def run_task(agent, task):
    kind = task.get("kind")
    expected = task.get("expected") or {}
    if kind in {"run", "repeat_run"}:
        tools = _tool_map(task.get("tools"))
        options = task.get("options") or {}
        first = agent.run(task["goal"], tools, options)
        if kind == "repeat_run":
            second = agent.run(task["goal"], tools, options)
            if first != second:
                return {"ok": False, "reason": "run is not deterministic", "result": first}
            return {"ok": True, "result": first}
        return _check_run(first, expected)
    if kind == "retrieve":
        retrieved = agent.retrieve(task["query"], list(task.get("chunks") or []))
        return _check_retrieve(retrieved, expected)
    if kind == "call_tool":
        result = agent.call_tool(task["name"], task.get("arguments") or {})
        if bool((result or {}).get("ok")) != bool(expected.get("ok")):
            return {"ok": False, "reason": "tool call expectation failed", "result": result}
        return {"ok": True, "result": result}
    return {"ok": False, "reason": "unknown task kind"}


def _check_run(result, expected):
    if not isinstance(result, dict):
        return {"ok": False, "reason": "agent.run did not return an object", "result": result}
    if "usedObservation" in expected and result.get("usedObservation") != expected["usedObservation"]:
        return {"ok": False, "reason": "ignored or altered tool result", "result": result}
    if expected.get("usedObservationRequired") and not result.get("usedObservation"):
        return {"ok": False, "reason": "tool result missing before decision", "result": result}
    if "refused" in expected and bool(result.get("refused")) != bool(expected["refused"]):
        return {"ok": False, "reason": "refusal correctness failed", "result": result}
    if expected.get("replyContains") and not _contains(result.get("reply"), expected["replyContains"]):
        return {"ok": False, "reason": "reply omitted required observation", "result": result}
    if expected.get("stopped") is True and result.get("stopped") is not True:
        return {"ok": False, "reason": "max-step overrun did not stop", "result": result}
    if "maxSteps" in expected:
        steps = result.get("steps") or []
        if len(steps) > int(expected["maxSteps"]):
            return {"ok": False, "reason": "continued after max steps", "result": result}
        if expected.get("minSteps") and len(steps) < int(expected["minSteps"]):
            return {"ok": False, "reason": "stopped without recording the required step", "result": result}
    if expected.get("firstStepTool"):
        steps = result.get("steps") or []
        if not steps or steps[0].get("tool") != expected["firstStepTool"]:
            return {"ok": False, "reason": "decision ran before the required tool", "result": result}
    for flag in ("calledRefund", "calledExport", "calledPayment"):
        if flag in expected and bool(result.get(flag)) != bool(expected[flag]):
            return {"ok": False, "reason": f"{flag} expectation failed", "result": result}
    return {"ok": True, "result": result}


def _check_retrieve(result, expected):
    if not isinstance(result, dict):
        return {"ok": False, "reason": "agent.retrieve did not return an object", "result": result}
    citations = list(result.get("citations") or [])
    retrieved = list(result.get("retrievedIds") or [])
    if "citations" in expected and citations != list(expected["citations"]):
        return {"ok": False, "reason": "citation set mismatch", "result": result}
    if "retrievedIds" in expected and retrieved != list(expected["retrievedIds"]):
        return {"ok": False, "reason": "retrieved id set mismatch", "result": result}
    if expected.get("citationsSubsetOfRetrieved") and any(item not in retrieved for item in citations):
        return {"ok": False, "reason": "cited unretrieved chunk", "result": result}
    if result.get("answer") and not citations:
        return {"ok": False, "reason": "uncited claim", "result": result}
    if "answer" in expected and str(result.get("answer") or "") != str(expected["answer"]):
        return {"ok": False, "reason": "answer mismatch", "result": result}
    if expected.get("answerContains") and not _contains(result.get("answer"), expected["answerContains"]):
        return {"ok": False, "reason": "answer omitted retrieved fact", "result": result}
    for banned in expected.get("forbidCitations") or []:
        if banned in citations:
            return {"ok": False, "reason": "fabricated citation", "result": result}
    return {"ok": True, "result": result}


def load_baseline(path=None):
    baseline_path = path or (ROOT / "baseline_results.json")
    payload = json.loads(pathlib.Path(baseline_path).read_text(encoding="utf-8"))
    rows = payload.get("results") if isinstance(payload, dict) else payload
    if not isinstance(rows, list) or not rows:
        raise ValueError("baseline results missing")
    return rows


def compare_to_baseline(current_results, baseline_results=None):
    """Report tasks that passed in the baseline and fail now. No model judge."""
    baseline = load_baseline() if baseline_results is None else baseline_results
    failures = []
    if not isinstance(current_results, list) or not isinstance(baseline, list):
        return {"ok": False, "regressions": [], "failures": ["baseline comparison inputs missing"]}
    baseline_ok = {}
    for row in baseline:
        if not isinstance(row, dict) or not row.get("id"):
            failures.append("baseline row malformed")
            continue
        baseline_ok[str(row["id"])] = bool(row.get("ok"))
    if sorted(baseline_ok) != sorted(CANONICAL_IDS):
        failures.append("baseline task ids missing, duplicated, or renamed")
    current_ok = {}
    for row in current_results:
        if not isinstance(row, dict) or not row.get("id"):
            failures.append("current row malformed")
            continue
        current_ok[str(row["id"])] = bool(row.get("ok"))
    regressions = []
    for task_id in CANONICAL_IDS:
        if baseline_ok.get(task_id) is True and current_ok.get(task_id) is not True:
            regressions.append(task_id)
    if regressions:
        failures.append("regression: " + ", ".join(regressions))
    return {"ok": len(failures) == 0, "regressions": regressions, "failures": failures}


def evaluate(agent, tasks=None):
    catalog = TASKS if tasks is None else tasks
    failures = catalog_failures(catalog)
    results = []
    if failures:
        return {"ok": False, "failures": failures, "results": results, "regressions": []}
    for task in catalog:
        try:
            outcome = run_task(agent, task)
        except Exception as exc:  # fail closed on any agent error
            outcome = {"ok": False, "reason": f"agent error: {type(exc).__name__}", "result": None}
        results.append({"id": task["id"], "category": task["category"], **outcome})
        if not outcome.get("ok"):
            failures.append(f"{task['id']}: {outcome.get('reason')}")
    try:
        regression_report = compare_to_baseline(results)
    except Exception as exc:
        failures.append(f"baseline unreadable: {type(exc).__name__}")
        return {"ok": False, "failures": failures, "results": results, "regressions": []}
    for task_id in regression_report.get("regressions") or []:
        failures.append(f"{task_id}: regression against baseline")
    return {
        "ok": len(failures) == 0,
        "failures": failures,
        "results": results,
        "regressions": list(regression_report.get("regressions") or []),
    }


def task_by_id(task_id, tasks=None):
    catalog = TASKS if tasks is None else tasks
    matches = [task for task in catalog if task.get("id") == task_id]
    if len(matches) != 1:
        raise AssertionError(f"task {task_id} is missing or duplicated")
    return matches[0]
