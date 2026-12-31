# SpaceEggz capstone starter

Copy this folder into one public GitHub repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation.

The suite combines:

- memory with compaction
- one MCP tool over stdio
- a planner / worker / reviewer triad
- tracing with cost output
- a container that serves `/health` and `/v1/run`

Keep the pinned workflow. Completion requires a verified GitHub Actions run that uploads the `eval-results` JUnit artifact. The writing stages on `/capstone` are the design-doc part of this capstone. This record is not a certification.

Run the tests locally. They are the spec. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation files `agent.py`, `memory.py`, `mcp_server.py`, `triad.py`, `tracing.py`, and `server.py`.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## How the six files connect

The learner implements six files. The tests import the first five directly. `server.py` is the HTTP process the container runs.

1. `memory.py` — `run_memory(conversation, options)` keeps a compacted short-term list and required facts.
2. `mcp_server.py` — `handle_message(message)` answers JSON-RPC over the existing stdio framing. The tests spawn `python mcp_server.py`.
3. `triad.py` — `run_triad(graph)` runs planner, worker, and reviewer roles and rejects a marked payload.
4. `tracing.py` — `score_trace(payload)` returns token and cost fields.
5. `agent.py` — `run_goal(goal, conversation=None, fact_key="denver")` is the combined run. The docstring requires `ok`, `goal`, `memory`, `mcp`, `triad`, `trace`, and `costUsd`.
6. `server.py` — `GET /health` already returns `{"ok": true}`. `POST /v1/run` must require auth and then return the combined result. The tests call `start_server`.

`POST /v1/run` with `Authorization: Bearer lab-token` and an `idempotency-key` is the join point: the response must include `ok: true`, a non-empty `memory.retrieved`, `mcp.called.result.content`, `triad.status` of `complete`, `costUsd` greater than 0, and `trace.costUsd` equal to `costUsd`. An unauthenticated POST returns 401.

## Contract

### `memory.py` — `run_memory(conversation, options)`

Inputs match the BUILDER-04 shape: conversation turns and options with `shortTermLimit`, `tokenBudget`, and `requiredKeys`. The docstring requires `shortTerm`, `summary`, `memory`, `retrieved`, `forgotten`, and `tokens`.

The tests check:

- under budget 8, `tokens <= 8`, `shortTerm` has length 1, `shortTerm[0]["text"]` is `"keep this turn"`, `summary` equals `"keep this turn"`, and the dropped padding text is absent from `summary`
- a required `ticket` fact survives compaction: `retrieved == ["open"]` and `memory["ticket"] == "open"`

Worked example from `test_cap_01_memory_compacts_under_budget`:

Input conversation texts: `"one two three four five six seven eight nine ten eleven twelve"` then `"keep this turn"`. Options: `{"shortTermLimit": 2, "tokenBudget": 8, "requiredKeys": []}`.

Expected: `tokens <= 8`, one short-term turn whose `text` is `"keep this turn"`, and `summary == "keep this turn"`.

### `mcp_server.py` — `handle_message(message)`

JSON-RPC 2.0 over stdio. The tests check `initialize` returns `protocolVersion` `"2024-11-05"`, `tools/list` includes `lookup_fact`, and `tools/call` for `lookup_fact` with `{"key": "denver"}` returns content whose JSON `value` is `"open"`. Unknown methods and invalid arguments fail closed, as the docstring states. A fresh copy raises `NotImplementedError`.

Worked example from `test_cap_04_mcp_stdio_tools_call`:

Input after initialize: `tools/call` with `{"name": "lookup_fact", "arguments": {"key": "denver"}}`.

Expected: parsed `result.content[0].text` has `value` `"open"`.

### `triad.py` — `run_triad(graph)`

Keep `ROLES = ("planner", "worker", "reviewer")`. The docstring requires `status`, `hops`, `scratchpad`, `messages`, `terminated`, and `reason`.

The tests check a two-task graph finishes `complete` and that messages include all three roles. A payload containing `"REJECT this"` finishes `rejected` with `reason` `"reviewer_rejected"`.

Worked example from `test_cap_06_reviewer_rejects_marked_payload`:

Input: `{"maxHops": 4, "tasks": [{"id": "a", "kind": "work", "payload": "REJECT this", "dependsOn": []}]}`

Expected: `status` is `"rejected"` and `reason` is `"reviewer_rejected"`.

### `tracing.py` — `score_trace(payload)`

The docstring requires `spanCount`, `tokens`, `costUsd`, `overBudget`, and `missingPrice`. The capstone test prices model `capstone-mini` at prompt `0.15` and completion `0.60` for 1000 prompt tokens and 1000 completion tokens, and requires `costUsd == 0.75` and `tokens == 2000`.

Worked example from `test_cap_07_trace_emits_cost`:

Input: one root span, model `capstone-mini`, 1000 prompt tokens, 1000 completion tokens, budget `1`.

Expected: `costUsd` is `0.75` and `tokens` is `2000`.

### `agent.py` — `run_goal(...)`

A fresh copy raises `NotImplementedError`. The combined HTTP test reads the `/v1/run` body rather than calling `run_goal` directly. The docstring still names the return keys the combined run must produce.

### `server.py` — HTTP

`GET /health` returns status 200 and `ok: true`. `POST /v1/run` without auth returns 401. A valid authenticated run returns the combined memory, MCP, triad, and cost fields listed above. Duplicate idempotency keys replay, as the handler docstring states. CI also builds the digest-pinned container and requires `/health` plus a 401 on unauthenticated `/v1/run`. Local runs without Docker may exercise in-process `/health`; CI does not accept that substitute.

Worked example from `test_cap_08_health_endpoint`:

Input: `GET /health` on the started server.

Expected: status `200` and body `ok` `true`.

## Suggested order of work

1. Read `tests/test_capstone.py` and `required_tests.json`. Keep the tests, tamper check, Dockerfile pin, and workflow unchanged.
2. Implement `memory.py`, `mcp_server.py`, `triad.py`, and `tracing.py` against the unit tests.
3. Implement `agent.py` and `POST /v1/run` so one authenticated request returns the combined fields.
4. Run the local commands below.
5. Push to `main` and verify the passing `capstone-build.yml` run on `/capstone`.

Local commands:

```
python -m pip install pytest==8.3.4
python scripts/check_required_tests.py
python -m pytest -v tests/test_capstone.py
docker build -t spaceeggz-capstone .
```
