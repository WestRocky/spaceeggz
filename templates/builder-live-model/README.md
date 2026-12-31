# BUILDER-LIVE optional live-model starter

This folder is a free optional starter for BUILDER-LIVE. It does not require a paid API key, a hosted model API, or any secret. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation.

This optional extra is not BUILDER-09. It does not change BUILDER-01 through BUILDER-08, the Builder finish rule, room locks, or the capstone.

## What a verified run proves

A verified run proves that your agent called this specific small open model in your public GitHub Actions run and passed the required tests. It is not a frontier model, not a hosted service, and not a certificate. Control Mapping Targets only — not a certification.

The pinned model is `qwen2.5:0.5b-instruct` at manifest digest `a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67`. The model license is Apache License 2.0, which permits this CI use. The pinned runtime is Ollama `0.40.26`. The workflow downloads `ollama-linux-amd64.tar.zst` and checks SHA-256 `af4d3fd9162092b20626fcf1c28903d45fffe4b32a58a10343121467122a802d` before extract. It then fetches the model manifest and blobs and fails closed on any digest mismatch.

## What the suite checks

The harness starts a logging proxy in front of the local Ollama server. Your agent must call that proxy. The required tests check:

- the proxy recorded real chat calls
- each recorded response names `qwen2.5:0.5b-instruct`
- requests use temperature `0` and seed `1`
- a lookup task includes a random tool token that did not exist before the run
- a second item id does the same
- an unknown tool is not executed
- `maxSteps` stops the loop
- a later model call includes the tool result
- `model-evidence.json` records the pinned tag, digest, runtime version, and call count

The tests check structure and tool-call correctness. They do not require exact free-text replies, because a small model is not a deterministic mock. Hardcoding a reply cannot supply the random tool token. Skipping the model leaves the proxy log empty.

Retry policy: the workflow and the tests do not retry a failed case. A failure fails the run. Re-run the workflow if you want another attempt.

Keep the test files, `required_tests.json`, `scripts/check_required_tests.py`, `scripts/model_proxy.py`, and the workflow unmodified. Do not add extra Python helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `agent.py`.

`required_tests.json` pins those 8 test IDs. `scripts/check_required_tests.py` fails CI if any required test is deleted, skipped, or renamed.

The pinned workflow `.github/workflows/builder-live-model.yml` is unchanged. Every Action is pinned to a 40-character commit SHA, and the workflow uses `contents: read`. The workflow takes no secrets and no `workflow_dispatch` inputs.

A passing local run is practice. It is not hiring evidence.

## Use it

1. Copy this folder into a new public GitHub repository.
2. Implement `agent.py`. Keep `.github/workflows/builder-live-model.yml`.
3. Push to `main` and open the Actions run.
4. Paste that run URL on the BUILDER-LIVE lesson and verify it. SpaceEggz checks the public repo, workflow path, success conclusion, recent run, required test IDs, the JUnit artifact, the evidence artifact, the pinned model digest, the exact test count, and that the implementation is not the shipped starter or a known reference. Missing or invalid `GITHUB_TOKEN` fails closed.

This optional extra completes only after that verified run. It is not required to finish the Builder track. ROOM-00 stays reachable without it.
