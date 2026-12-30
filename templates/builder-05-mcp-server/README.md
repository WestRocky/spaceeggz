# BUILDER-05 MCP server template

Free Node stdio MCP server for the BUILDER-05 lesson. No paid API key is required.

## Run

```bash
node server.mjs
node --test tests/server.test.mjs
```

The server speaks JSON-RPC 2.0 over stdio with `Content-Length` frames. It implements `tools/list` and `tools/call`, validates input schemas, and returns JSON-RPC errors.

Copy this folder into a public repository and keep `.github/workflows/builder-05-mcp.yml`. Every Action is pinned to a 40-character commit SHA, and the workflow uses `contents: read`.
