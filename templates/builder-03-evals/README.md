# BUILDER-03 eval template

This folder is a free, copy-paste starter for the BUILDER-03 lesson. It does not require a paid API key.

## What the suite checks

`tests/test_agent_evals.py` has exactly 20 fixed evaluation tasks. The suite fails closed when:

- the agent ignores a tool result
- the agent makes an uncited claim
- the agent cites a chunk it did not retrieve
- the agent overruns max steps
- the agent accepts unsafe tool args
- the agent refuses incorrectly

`required_tests.json` pins those 20 test IDs. `scripts/check_required_tests.py` fails CI if any required test is deleted, skipped, or renamed.

A passing local run is practice. It is not hiring evidence.

## Use it

1. Copy this folder into a new public GitHub repository.
2. Keep `.github/workflows/builder-03-evals.yml`. Every Action is pinned to a 40-character commit SHA, and the workflow uses `contents: read`.
3. Push to `main` and open the Actions run.
4. Paste that run URL on the BUILDER-03 lesson and verify it. SpaceEggz checks the public repo, workflow path, success conclusion, recent run, required test IDs, and the exact test count. Missing or invalid `GITHUB_TOKEN` fails closed.

BUILDER-03 completion requires this verified run. ROOM-00 stays reachable without Builder completion.
