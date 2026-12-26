# Space Eggz Cosign verifier

Minimal HTTP wrapper around the **official** `cosign` CLI (`v2.4.1`). Cloudflare Pages calls this service; it does **not** implement Sigstore, Fulcio, or Rekor cryptography.

`TIER2_COSIGN_VERIFY_URL` stays **unset** in Cloudflare Pages until this container is deployed. While it is unset, Tier 2 ingest remains fail-closed and `#/operator/reference` stays labeled Tier 1 / not live.

## Verification flags

Every `POST /verify` (and `POST /`) writes the attestation payload and Sigstore bundle to a temporary directory, then runs:

```bash
cosign verify-blob \
  --bundle <bundlePath> \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity-regexp '^https://github\.com/WestRocky/spaceeggz-grader/\.github/workflows/.*$' \
  <payloadPath>
```

The process uses `execFile` (never a shell). Any non-zero exit, timeout, missing binary, identity mismatch, or tampered bundle returns `{ "verified": false, "reason": "..." }` with HTTP 422. Only a `cosign verify-blob` exit of `0` returns HTTP 200 `{ "verified": true }`.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | no | Listen port. Default `8080`. |
| `COSIGN_BIN` | no | Path to the official Cosign binary. Default `cosign`. |
| `COSIGN_VERIFIER_API_KEY` | recommended | If set, `POST` requires `Authorization: Bearer <key>`. Compared with `crypto.timingSafeEqual`. |
| `COSIGN_TIMEOUT_MS` | no | `cosign verify-blob` timeout. Default `15000`. |

## Local run

```bash
cd services/cosign-verifier
docker build -t spaceeggz-cosign-verifier .
docker run --rm -p 8080:8080 \
  -e COSIGN_VERIFIER_API_KEY='replace-me' \
  spaceeggz-cosign-verifier
curl -sS http://127.0.0.1:8080/healthz
```

## Deploy: Fly.io

```bash
cd services/cosign-verifier
fly apps create spaceeggz-cosign-verifier
fly secrets set COSIGN_VERIFIER_API_KEY='replace-me'
fly deploy
```

Verifier URL: `https://spaceeggz-cosign-verifier.fly.dev/verify`

## Deploy: Google Cloud Run

```bash
cd services/cosign-verifier
gcloud run deploy spaceeggz-cosign-verifier \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars COSIGN_VERIFIER_API_KEY='replace-me'
```

Prefer Secret Manager for the API key in production. `--allow-unauthenticated` is acceptable only because the shared-secret header is required when `COSIGN_VERIFIER_API_KEY` is set.

## Cloudflare Pages env vars (after deploy)

Leave these unset until the container is live:

| Pages variable | Value |
| --- | --- |
| `TIER2_COSIGN_VERIFY_URL` | `https://<app>.fly.dev/verify` or the Cloud Run `/verify` URL |
| `COSIGN_VERIFIER_API_KEY` | Same shared secret configured on the container |

Do **not** set `TIER2_COSIGN_VERIFY_URL` before the verifier is reachable over HTTPS. Missing URL keeps Tier 2 fail-closed (`503`, `live: false`).
