# Space Eggz Cosign Verifier

Small HTTP wrapper around the official `cosign` binary for Space Eggz Tier 2 attestation verification.

Cloudflare Pages Functions cannot execute `cosign`, and this repository never implements custom Sigstore, Fulcio, or Rekor cryptography. Instead, Pages Functions POST the attestation payload and Sigstore bundle to this service, which runs:

```bash
cosign verify-blob \
  --bundle bundle.sigstore.json \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity-regexp '^https://github\.com/WestRocky/spaceeggz-grader/\.github/workflows/grade-submission\.yml@refs/tags/v2\.[0-9]+\.[0-9]+$' \
  attestation.json
```

## Dual-Generation Policy (Fail-Closed)

- **OIDC Issuer (strict for both generations):** `https://token.actions.githubusercontent.com`
- **Open-runner `v2.x` policy (`grader_policy: "v2"`):**
  - Exact tag-pinned workflow regex: `^https://github\.com/WestRocky/spaceeggz-grader/\.github/workflows/grade-submission\.yml@refs/tags/v2\.[0-9]+\.[0-9]+$`
  - Rejects branch refs (`@refs/heads/main`), fork repositories, and non-matching workflow filenames with HTTP `403`.
- **Legacy `v1.0.0` policy (`grader_policy: "v1"`):**
  - Preserves exact pinned identities for archived `v1.0.0` attestations (`blind-grade.yml@refs/heads/main` and `tier2-attest.yml@refs/heads/main`).
  - Rejected with HTTP `403` when `required_policy: "v2"` is requested.

## Endpoints

- `GET /healthz` -> `{ "ok": true, "service": "spaceeggz-cosign-verifier", "policies": ["v1", "v2"] }`
- `POST /verify` (also `POST /`) -> accepts `{ bundle, bundle_sha256, certificate_identity, certificate_oidc_issuer, required_policy, attestation, payload }` and returns:
  - `200`: `{ "verified": true, "grader_policy": "v1" | "v2", "oidc_subject": "...", "certificate_identity": "...", "certificate_oidc_issuer": "https://token.actions.githubusercontent.com", "verified_sha256": "<64-hex>" }`
  - `401`: missing or invalid `Authorization: Bearer <COSIGN_VERIFIER_API_KEY>`
  - `403`: disallowed OIDC issuer, untrusted certificate identity, or policy mismatch
  - `422`: invalid request or failed `cosign verify-blob`

## Deploy

```bash
cd services/cosign-verifier
fly deploy
```
