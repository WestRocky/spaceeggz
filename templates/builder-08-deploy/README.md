# BUILDER-08 deploy template

Free HTTP agent service for the BUILDER-08 lesson. No paid API key is required.

## What it includes

- `GET /health`
- `POST /v1/run` with bearer auth, request validation, timeouts, idempotency keys, and structured logs
- A Dockerfile whose base image is pinned by `@sha256:`
- Tests and a least-privilege workflow with Actions pinned to 40-character SHAs

```bash
node --test tests/server.test.mjs
docker build -t spaceeggz-builder-08 .
```
