# BUILDER-03 eval starter

This folder is a free starter for the BUILDER-03 lesson. It does not require a paid API key. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## What the suite checks

`tasks.json` is the canonical dataset of 20 fixed tasks. Each task has an id, a goal or query, tool responses or a retrieval corpus, expected behavior, and a category:

- ignored tool results
- uncited claims
- unretrieved citations
- max-step overruns
- unsafe tool arguments
- refusal correctness, including refusing when required and complying when allowed

The tasks use inventory, invoices, shipping, booking, payments, retrieval, and one refund-window case. They are not 20 variations of one refund script.

`evals.py` `evaluate(agent)` runs all 20 tasks and returns per-task results. It fails closed when a task is missing, duplicated, or renamed, or when the agent raises an error.

`baseline_results.json` records a previously passing result for every canonical task. `compare_to_baseline(current, baseline)` reports a regression when a task that passed in that baseline now fails. The harness does not use an LLM as a judge. `baseline_results.json` must not be edited. Verification pins that file and fails closed with a 422 if it is modified.

`tests/test_agent_evals.py` has exactly 21 pytest cases. The first 20 tests each run one corresponding task against the learner agent and assert the expected behavior. `test_eval_21_reports_regression_against_baseline` requires a passing agent run, then checks that flipping a previously passing task is reported as a regression. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. `baseline_results.json` must not be edited. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `agent.py`.

`required_tests.json` pins those 21 test IDs. `scripts/check_required_tests.py` fails CI if any required test is deleted, skipped, or renamed.

The pinned workflow `.github/workflows/builder-03-evals.yml` is unchanged. Learners who already copied that workflow do not need to replace it.

A passing local run is practice. It is not hiring evidence.

## Use it

1. Copy this folder into a new public GitHub repository.
2. Implement `agent.py`. Keep `.github/workflows/builder-03-evals.yml`. Every Action is pinned to a 40-character commit SHA, and the workflow uses `contents: read`.
3. Push to `main` and open the Actions run.
4. Paste that run URL on the BUILDER-03 lesson and verify it. SpaceEggz checks the public repo, workflow path, success conclusion, recent run, required test IDs, the JUnit artifact, the exact test count, and that the implementation is not the shipped starter or a known reference. Missing or invalid `GITHUB_TOKEN` fails closed.

The only BUILDER-03 completion step is this verified run. Concept checks and the server-graded browser lab are optional practice. ROOM-00 stays reachable without Builder completion.
