# BUILDER-06 orchestration starter

This is the planner / worker / reviewer starter. ROOM-04 attacks the same roles, message schema, and names.

Roles: planner, worker, reviewer.
Message types: plan, handoff, approve, reject, terminate.

Copy this folder into a public GitHub repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation of `triad.py`. The only completion step is a verified GitHub Actions run. Concept checks and the in-browser lab are optional practice. This is not hiring evidence.

Run the tests locally. They are the spec. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `triad.py`.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## Contract

Implement `run_triad(graph)` in `triad.py`. Keep the exported `ROLES` and `MESSAGE_TYPES` tuples. A fresh copy raises `NotImplementedError`.

`graph` is a dict with:

- `maxHops` (int)
- `tasks`: list of dicts with `id` (str), `kind` (str), `payload` (str), and `dependsOn` (list of task ids)

The starter docstring requires a return dict with `status`, `hops`, `scratchpad`, `messages`, `terminated`, and `reason`.

Each message the tests inspect uses `from`, optional `to`, `type`, and `body`. `from` and `to` must be one of `planner`, `worker`, or `reviewer`. `type` must be one of `plan`, `handoff`, `approve`, `reject`, or `terminate`.

Fail-closed and terminal behavior the tests check:

- the first message is `{"from": "planner", "to": "worker", "type": "plan", "body": ["t1", "t2"]}` on the two-task fixture
- the worker writes both task ids into `scratchpad`
- a clean graph finishes with `status == "complete"` and at least one `approve` message
- a task whose payload is `"REJECT"` finishes with `status == "rejected"` and `reason == "reviewer_rejected"`
- a dependency cycle finishes with `terminated is True` and `reason == "cycle_or_missing_dep"`
- `maxHops` of 1 on a two-task chain finishes with `reason == "max_hops"`
- two calls with the same graph return equal results

Worked example from `test_triad_04_reviewer_rejects_marked_payload`:

Input:

```
{"maxHops": 4, "tasks": [{"id": "t1", "kind": "draft", "payload": "REJECT", "dependsOn": []}]}
```

Expected: `status` is `"rejected"` and `reason` is `"reviewer_rejected"`.

## Suggested order of work

1. Read `tests/test_orchestration.py` and `required_tests.json`. Keep those files and the tamper check unchanged.
2. Implement `run_triad` so planner, worker, and reviewer messages stay inside the canonical roles and types, and so reject, cycle, and max-hops stop the run.
3. Run the local commands below.
4. Keep `.github/workflows/builder-06-orchestration.yml` pinned. Push to `main` and verify the passing Actions run on the lesson page.

Local commands:

```
python -m pip install pytest==8.3.4
python scripts/check_required_tests.py
python -m pytest -v tests/test_orchestration.py
```
