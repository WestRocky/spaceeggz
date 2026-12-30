# BUILDER-03 eval template

This folder is a free, copy-paste starter for the BUILDER-03 lesson. It does not require a paid API key.

## What the suite checks

`tests/test_agent_evals.py` fails closed when:

- the agent ignores a tool result
- the agent cites a chunk it did not retrieve

A passing local run is practice. It is not hiring evidence.

## Use it

1. Copy this folder into a new GitHub repository.
2. Keep `.github/workflows/builder-03-evals.yml`. Every Action is pinned to a 40-character commit SHA, and the workflow uses `contents: read`.
3. Push to `main` and open the Actions run.
4. Optional: paste that run URL on the BUILDER-03 lesson as a local note. SpaceEggz does not invent a run, and ROOM-00 still unlocks from the server-graded lab.

Recommended before ROOM-00. Not required to unlock.
