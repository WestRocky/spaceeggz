# BUILDER-05 MCP server starter

This folder is a free Node stdio MCP starter. CI spawns the server and runs JSON-RPC conformance tests for initialize, tools/list, tools/call, input validation errors, and unknown methods.

Copy this folder into a public GitHub repository. The template is a starter you complete. A fresh copy fails the required tests. Completion requires your own passing implementation of `server.mjs`. The only completion step is a verified GitHub Actions run. Concept checks and the in-browser lab are optional practice. This is not hiring evidence.

Run the tests locally. They are the spec. Keep the test files, `required_tests.json`, and tamper-check scripts unmodified. Do not add extra Python or JavaScript helper modules. Notes belong in `docs/`.

Verification allows the starter files, plus `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, and notes under `docs/` whose names end in `.md`, `.png`, `.jpg`, `.svg`, or `.txt`. Extra files fail verification with a 422, including `conftest.py`, `pytest.ini`, `pyproject.toml`, `setup.cfg`, `tox.ini`, `sitecustomize.py`, `usercustomize.py`, `.npmrc`, files ending in `.pth`, helper modules, extra `package.json` files, `node_modules`, `.pytest_cache`, symlinks, and submodules. Put all implementation in the starter's existing implementation file `server.mjs`.

The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.

## Contract

Implement `handleMessage(message)` in `server.mjs`. The file already frames stdio with `Content-Length` headers. A fresh copy throws `STARTER: implement handleMessage`. The tests spawn `node server.mjs` and speak JSON-RPC 2.0 over stdin and stdout.

`message` is one parsed JSON-RPC object with `jsonrpc`, `id`, `method`, and optional `params`.

The handler returns one JSON-RPC response object. Successful calls use `result`. Failures use `error` with a numeric `code`.

Methods and results the tests check:

- `initialize`: `result.serverInfo.name` equals `spaceeggz-builder-05`
- `tools/list`: `result.tools` has length 2, and `tools[0].name` is `lookup_fact`
- `tools/call` for `add_numbers` with `{ "a": 2, "b": 3 }`: `result.isError` is `false`, and `result.content[0].text` matches `"sum":5`
- `tools/call` for `lookup_fact` with `{ "key": "denver" }`: `result.content[0].text` matches `denver`
- the process stays up for a second call after `tools/list`

Fail-closed behavior the tests check:

- `add_numbers` with `{ "a": "2", "b": 3 }` returns `error.code` `-32602`
- unknown method `nope` returns `error.code` `-32601`
- `tools/call` for tool `missing` returns `error.code` `-32601`
- a thrown handler error is turned into JSON-RPC `-32603` by the existing stdio scaffolding

Worked example from the `tools/call runs add_numbers` test:

Input:

```
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"add_numbers","arguments":{"a":2,"b":3}}}
```

Expected: `result.isError` is `false`, and `result.content[0].text` contains `"sum":5`.

## Suggested order of work

1. Read `tests/server.test.mjs` and `required_tests.json`. Keep the framing helpers, tests, and tamper check unchanged.
2. Implement `handleMessage` for initialize, tools/list, tools/call, validation, and unknown methods or tools.
3. Run the local command below. The tests spawn the stdio server; they do not import a separate HTTP port.
4. Keep `.github/workflows/builder-05-mcp.yml` pinned. Push to `main` and verify the passing Actions run on the lesson page.

Local command:

```
node --test tests/server.test.mjs
```
