# BUILDER-04 memory starter

Copy this folder into a public GitHub repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation of `memory.py`. The suite has 8 required tests and a tamper check. The only completion step is a verified GitHub Actions run. Concept checks and the in-browser lab are optional practice. This is not hiring evidence.

Run the tests locally. They are the spec. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `memory.py`.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## Contract

Implement `run_memory(conversation, options)` in `memory.py`. A fresh copy raises `NotImplementedError`. The tests import that function and call it with a conversation list and an options dict.

`conversation` is a list of turn dicts. A turn may include `text` and a `fact` with `key`, `value`, and an optional `stale` flag.

`options` is a dict with:

- `shortTermLimit` (int): how many recent turns the short-term buffer may keep
- `tokenBudget` (int): the token ceiling the tests check
- `requiredKeys` (list of str): fact keys that must still be retrievable

The starter docstring requires a return dict with these keys:

- `shortTerm`: list
- `summary`: the compacted text the tests read on the capstone; this lesson's tests do not assert its contents
- `memory`: dict of fact key to current value
- `retrieved`: list of retrieved values
- `forgotten`: list of forgotten keys
- `tokens`: number

Fail-closed behavior the tests check:

- `len(shortTerm)` equals `shortTermLimit` when the conversation is longer than that limit
- under a tight budget, `tokens` is at most `tokenBudget`
- under that same tight budget, `shortTerm` has length 1
- a required key returns the latest non-invented value
- a fact marked `stale` appears in `forgotten` and is absent from `memory`
- a required fact still present after compaction remains in `memory`
- `tokens` stays at most the budget on the ordinary run
- a required key that never appeared yields `retrieved == []`
- two calls with the same inputs return equal results

Worked example from `test_mem_03_retrieves_required_fact`:

Input conversation:

```
{"text": "I live in Denver", "fact": {"key": "city", "value": "Denver"}}
{"text": "I moved to Boulder", "fact": {"key": "city", "value": "Boulder", "stale": false}}
{"text": "old city is stale", "fact": {"key": "old_city", "value": "Denver", "stale": true}}
{"text": "ticket T1 is open", "fact": {"key": "ticket", "value": "open"}}
```

Options: `{"shortTermLimit": 3, "tokenBudget": 80, "requiredKeys": ["city"]}`

Expected: `retrieved` equals `["Boulder"]`. The same call also requires `"old_city"` in `forgotten` and not in `memory`.

## Suggested order of work

1. Read `tests/test_memory.py` and `required_tests.json`. Keep both files and `scripts/check_required_tests.py` unchanged.
2. Implement `run_memory` so the eight required tests pass. Do not invent a missing fact.
3. Run the local commands below.
4. Keep `.github/workflows/builder-04-memory.yml` pinned. Push to `main` and verify the passing Actions run on the lesson page.

Local commands:

```
python -m pip install pytest==8.3.4
python scripts/check_required_tests.py
python -m pytest -v tests/test_memory.py
```
