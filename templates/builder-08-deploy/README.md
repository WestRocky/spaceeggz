# BUILDER-08 deploy starter

CI builds the digest-pinned container, runs it, and hits health, auth, validation, timeout, and idempotency endpoints. This is a single container; it does not cover secrets management, multiple instances, or rollback. Copy this folder into a public GitHub repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation of `server.mjs`. The only completion step is a verified GitHub Actions run. Concept checks and the in-browser lab are optional practice. This is not hiring evidence.

Run the tests locally. They are the spec. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `server.mjs`.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## Contract

Implement `handleRequest(request, state)` in `server.mjs`. HTTP listen scaffolding stays in place. A fresh copy throws `STARTER: implement handleRequest`. The default `state` is `{ idempotency: {}, logs: [] }`.

`request` is a dict with `method`, `path`, `headers`, optional `body`, and optional `timeoutMs` and `elapsedMs`. Header names in the tests are lowercase, including `authorization` and `idempotency-key`.

The handler returns a dict with `status` (int) and `body` (object). A replayed idempotent call also sets `replayed` to `true`.

The starter docstring requires structured logs on the mutating path. The unit tests do not assert log line contents.

Fail-closed and success behavior the tests check:

- `GET /health` returns status `200` and `body.ok` `true`, with no auth
- `POST /v1/run` with no `authorization` returns status `401`
- `POST /v1/run` with `Authorization: Bearer lab-token` and an empty body returns status `400`
- `POST /v1/run` with auth and a goal but no `idempotency-key` returns status `400`
- `POST /v1/run` with `timeoutMs` 10 and `elapsedMs` 25 returns status `504`
- the first authorized call with idempotency key `k1` returns status `200`; the second call with the same key sets `replayed` to `true`
- the container, when Docker is available, answers `/health` with `200` and rejects unauthenticated `/v1/run` with `401`

Worked example from `health endpoint is open`:

Input: `{ "method": "GET", "path": "/health", "headers": {} }` and state `{ "idempotency": {}, "logs": [] }`

Expected: `status` is `200` and `body.ok` is `true`.

Worked example from `mutating request needs auth`:

Input: `{ "method": "POST", "path": "/v1/run", "headers": {}, "body": { "goal": "x" } }`

Expected: `status` is `401`.

## Suggested order of work

1. Read `tests/server.test.mjs`, the Dockerfile pin, and `required_tests.json`. Keep those files unchanged.
2. Implement `handleRequest` for health, auth, validation, timeout, and idempotency. Keep the digest-pinned base image.
3. Run the local commands below. Docker is required for the container health test when the daemon is available.
4. Keep `.github/workflows/builder-08-deploy.yml` pinned. Push to `main` and verify the passing Actions run on the lesson page.

Local commands:

```
node --test tests/server.test.mjs
docker build -t spaceeggz-builder-08 .
```
