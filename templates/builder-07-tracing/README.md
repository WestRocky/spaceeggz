# BUILDER-07 tracing starter

Copy this folder into a public GitHub repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation of `tracing.py`. The suite has 8 required tests and a tamper check. The only completion step is a verified GitHub Actions run. Concept checks and the in-browser lab are optional practice. This is not hiring evidence.

Run the tests locally. They are the spec. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `tracing.py`.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## Contract

Implement `score_trace(payload)` in `tracing.py`. A fresh copy raises `NotImplementedError`.

`payload` is a dict with:

- `budgetUsd` (number)
- `prices`: dict of model name to `{ "prompt": number, "completion": number }`
- `spans`: list of dicts with `id`, `parentId` (`null` on a root), `model`, `promptTokens`, and `completionTokens`

The starter docstring requires a return dict with `spanCount`, `roots`, `tokens`, `costUsd`, `overBudget`, and `missingPrice`.

Fail-closed and accounting behavior the tests check:

- `roots` equals `["root"]` and `spanCount` equals `2` on the two-span fixture
- `tokens` equals `180` on that fixture, including the child span
- `costUsd` is greater than `0` when prices exist
- a tiny `budgetUsd` sets `overBudget` to `True`
- a large `budgetUsd` sets `overBudget` to `False`
- empty `prices` sets `missingPrice` to `True` and `overBudget` to `True`
- two calls with the same payload return equal results

Worked example from `test_trace_01_builds_span_tree` and `test_trace_02_counts_tokens`:

Input:

```
{
  "budgetUsd": 0.01,
  "prices": {"small": {"prompt": 0.001, "completion": 0.002}},
  "spans": [
    {"id": "root", "parentId": null, "model": "small", "promptTokens": 100, "completionTokens": 50},
    {"id": "child", "parentId": "root", "model": "small", "promptTokens": 20, "completionTokens": 10}
  ]
}
```

Expected: `roots` equals `["root"]`, `spanCount` equals `2`, and `tokens` equals `180`.

## Suggested order of work

1. Read `tests/test_tracing.py` and `required_tests.json`. Keep those files and the tamper check unchanged.
2. Implement `score_trace` so the span tree, token total, priced cost, budget flag, and missing-price fail-closed path match the tests.
3. Run the local commands below.
4. Keep `.github/workflows/builder-07-tracing.yml` pinned. Push to `main` and verify the passing Actions run on the lesson page.

Local commands:

```
python -m pip install pytest==8.3.4
python scripts/check_required_tests.py
python -m pytest -v tests/test_tracing.py
```
