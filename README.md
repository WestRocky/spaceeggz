# SpaceEggz — Fail-Closed AI Agent Engineering

**Live Platform:** [https://spaceeggz.com](https://spaceeggz.com)  
**Reference Operator Dossier:** [https://spaceeggz.com/operator/reference](https://spaceeggz.com/operator/reference)

SpaceEggz is a free, framework-free AI security-engineering curriculum operated by **Space Eggz LLC** (`WestRocky`). Rather than issuing self-reported completion certificates, every candidate's work is evaluated by a held-out blind grader and cryptographically attested via **keyless GitHub Actions OIDC** and **Sigstore/Cosign**.

> **Entity Disambiguation:** `spaceeggz.com` is an independent software and security-engineering platform. It is unrelated to any `.io` or gaming domains.

## Architecture & Repositories
| Repository | Role |
| :--- | :--- |
| [`WestRocky/spaceeggz`](https://github.com/WestRocky/spaceeggz) | Platform UI, Cloudflare Pages verification API (`/api/verify-artifact`), and live operator dossiers |
| [`WestRocky/agentbox-capstone-template`](https://github.com/WestRocky/agentbox-capstone-template) | Hardened Python agent harness (`langgraph_triad_checkpointer.py`, `retriever_guard.py`, `egress_client.py`, `seccomp-profile.json`) |
| [`WestRocky/spaceeggz-grader`](https://github.com/WestRocky/spaceeggz-grader) | Held-out adversarial eval suites (including Room 08 egress/SSRF verification) |
| [`WestRocky/spaceeggz-preflight-gate`](https://github.com/WestRocky/spaceeggz-preflight-gate) | Entry-level Foundations engineering gate |

## Measured Reference Benchmarks
- **Deterministic Fixture Suite:** 797/797 `pytest` tests passed (1,753 static assertions) and 60/60 deterministic eval cases verified via keyless OIDC + Cosign.
- **Live-Model Containment:** 100% deterministic harness containment (0 unauthorized tool dispatches) across multi-tier evaluations on Cloudflare Workers AI.

## Recruiter & Evaluator Verification
Do not evaluate SpaceEggz portfolios by brand name alone. Inspect the candidate's live [Operator Dossier](https://spaceeggz.com/operator/reference), verify the pinned GitHub commit SHA and Actions workflow conclusion, and run offline `cosign verify-blob` validation against the published attestation artifacts.

## Local Development

### Layout

```
public/                 Static assets
  index.html            AgentBox app
  styles/               AgentBox CSS
  js/                   AgentBox frontend
  favicon.*             SpaceEggz favicons
  _redirects            /agentbox → /
functions/              Cloudflare Pages Functions
services/cosign-verifier/  Official Cosign CLI HTTP verifier (Tier 2, deploy separately)
migrations/0001_init.sql
migrations/0002_github_pow.sql
migrations/0003_tutor_usage.sql
migrations/0004_capstone.sql
migrations/0005_rate_limit.sql
migrations/0006_tier2_attestations.sql
migrations/0011_public_profiles.sql
migrations/0012_gate_results_detail.sql
wrangler.toml           Pages + D1 binding `DB` + Workers AI binding `AI`
```

### Prerequisites

- Node.js 20+
- Wrangler CLI (`npm install`)
- Cloudflare account with the existing D1 database:
  - name: `spaceeggz-agentbox-db`
  - id: `<YOUR_D1_DATABASE_ID>` (production database ID; set it in `wrangler.toml`, which is left unchanged)
  - binding: `DB`

### Local development

```bash
npm install
npx wrangler d1 migrations apply spaceeggz-agentbox-db --local
npx wrangler pages dev --binding AI=local
```

`wrangler pages dev` serves `public/` and the Functions in `functions/`, using a local D1 database by default. `--binding AI=local` starts the local server without opening a remote Workers AI session or requiring `CLOUDFLARE_API_TOKEN`. The production `[ai] binding = "AI"` in `wrangler.toml` stays unchanged.

Open AgentBox at http://localhost:8788/. Old `/agentbox/` URLs redirect to `/`.

Guest progress stays in `localStorage`. Signed-in progress loads from D1 and debounce-syncs after changes.

For local GitHub App testing, copy `.dev.vars.example` to `.dev.vars` and fill in the secrets below. `.dev.vars` is gitignored.

### Apply the production D1 schema

```bash
npx wrangler d1 migrations apply spaceeggz-agentbox-db --remote
```

`0002_github_pow.sql` is additive. It creates `github_connections` and does not alter existing `users`, `sessions`, or `progress` rows.

`0003_tutor_usage.sql` is also additive. It creates `tutor_usage` for Study Bot hourly rate limits.

`0004_capstone.sql` is additive. It creates `capstones` for each learner's Personal Capstone Project Track draft.

`0005_rate_limit.sql` is additive. It creates `auth_attempts` for login and register rate limits.

`0006_tier2_attestations.sql` is additive. It creates `tier2_attestations` for verified external OIDC/Cosign grader records. Existing operator profiles keep working when the table is empty.

`0011_public_profiles.sql` is additive. It creates `public_profiles` for opt-in public portfolios. Publishing stays off until the signed-in user opts in.

`0012_gate_results_detail.sql` is additive. It adds a nullable `detail` JSON column on `gate_results` so a verified capstone build can record which recommended rooms were still incomplete at verification time. Production has no `d1_migrations` table. Apply this file manually.

### Study Bot (Cloudflare Workers AI)

Study Bot uses the Workers AI binding `AI` and `@cf/meta/llama-3.1-8b-instruct-fast`. Guests can open five cached architectural walkthroughs with no sign-in. Live custom chat requires a signed-in session and is limited to 20 messages per user per hour.

For the deployed `spaceeggz` Pages project, add a Workers AI binding named `AI` under **Settings → Bindings**, then redeploy. Local `wrangler pages dev --binding AI=local` starts without a remote AI session. After Wrangler is authenticated, `--ai AI` can expose the live binding instead. If `env.AI` is missing, `/api/tutor/status` reports `configured: false` and chat returns 503.

### Deploy to the `spaceeggz` Pages project

Connect this repository to the existing Cloudflare Pages project named `spaceeggz`, with:

- Build output directory: `public`
- D1 binding: `DB` → `spaceeggz-agentbox-db`

Or deploy from the CLI after authenticating Wrangler:

```bash
npx wrangler pages deploy public --project-name spaceeggz
```

Pages Functions in `functions/` are uploaded with that deploy. Confirm the `DB` binding is present on the Pages project before expecting register/login/progress APIs to work.

### GitHub App (Sign in with GitHub + proof of work)

Create a GitHub App at [https://github.com/settings/apps/new](https://github.com/settings/apps/new) with these settings:

| Setting | Value |
| --- | --- |
| GitHub App name | `SpaceEggz AgentBox` (or another unique name) |
| Homepage URL | `https://spaceeggz.com/` |
| Callback URL | `https://spaceeggz.com/api/auth/github/callback` |
| Setup URL | `https://spaceeggz.com/api/github/install/callback` |
| Redirect on update | enabled |
| Expire user authorization tokens | enabled (default) |
| Request user authorization (OAuth) during installation | optional |
| Webhook | inactive / unused |
| Repository permissions → Contents | Read and write |
| Repository permissions → Metadata | Read-only |
| Account permissions → Email addresses | Read-only |
| Where can this GitHub App be installed? | Any account |

For local development, also add callback URL `http://localhost:8788/api/auth/github/callback` and setup URL `http://localhost:8788/api/github/install/callback`.

After creating the app:

1. Note the **App ID**, **Client ID**, and **public slug** (`https://github.com/apps/<slug>`).
2. Generate a **Client secret**.
3. Generate a **private key**. GitHub downloads a PKCS#1 `.pem` (`BEGIN RSA PRIVATE KEY`). Paste that file contents directly into the Cloudflare secret; the Worker accepts both PKCS#1 and PKCS#8 PEMs.

#### Cloudflare Pages secrets / vars

Set these on the `spaceeggz` Pages project (**Settings → Variables and Secrets**) for Production (and Preview if needed):

| Name | Kind | Purpose |
| --- | --- | --- |
| `GITHUB_APP_ID` | Secret or var | GitHub App ID used as the JWT `iss` |
| `GITHUB_APP_SLUG` | Var | Public slug for `https://github.com/apps/<slug>/installations/new` |
| `GITHUB_APP_CLIENT_ID` | Secret or var | User-to-server OAuth client ID |
| `GITHUB_APP_CLIENT_SECRET` | Secret | User-to-server OAuth client secret |
| `GITHUB_APP_PRIVATE_KEY` | Secret | App private key PEM, including `BEGIN`/`END` lines |

Until those values are present, `/api/github/status` returns `configured: false` and the Sign in with GitHub button stays hidden.

Learners then:

1. Sign in with GitHub, or link GitHub to an existing email/password account.
2. Create a public repo such as `spaceeggz-agentbox-portfolio`.
3. Install the SpaceEggz GitHub App on **only that repository**.
4. Sync proof of work (`README.md`, completed `rooms/room-0N.md` files, and `progress.json`). Lab flag answers are not published. If the learner has started a Capstone, sync also writes `capstone/` markdown files and a Featured Capstone Project block near the top of `README.md`.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create account (`email`, `password`, `displayName`) |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Invalidate session |
| `GET` | `/api/auth/me` | Current user, or `{ "user": null }` when signed out |
| `GET` | `/api/auth/github/start` | Start GitHub OAuth (`?intent=link` to attach GitHub to the current session) |
| `GET` | `/api/auth/github/callback` | Finish GitHub OAuth and issue the normal session cookie |
| `GET` | `/api/progress` | Load cloud-saved AgentBox state |
| `PUT` | `/api/progress` | Save AgentBox state JSON |
| `GET` | `/api/capstone` | Load the signed-in learner's Capstone draft |
| `PUT` | `/api/capstone` | Save the Capstone charter and milestone drafts |
| `GET` | `/api/github/status` | GitHub App configuration and the signed-in user's connection |
| `GET` | `/api/github/install/callback` | GitHub App Setup URL after installation |
| `POST` | `/api/github/select-repo` | Choose an authorized repository |
| `POST` | `/api/github/settings` | Toggle `auto_sync` |
| `POST` | `/api/github/sync` | Commit proof-of-work files to the selected repo |
| `POST` | `/api/github/disconnect` | Unlink GitHub from the current operator |
| `GET` | `/api/tutor/status` | Whether the Workers AI Study Bot binding is present |
| `POST` | `/api/tutor/chat` | Signed-in Study Bot chat with hourly rate limits |
| `POST` | `/api/artifacts/verify` | Verify a GitHub repo URL, Actions run URL, and commit SHA against a passing eval workflow |
| `POST` | `/api/verify-artifact` | Fail-closed GitHub Artifact Verification Service: ownership, success, event, canonical file hashes, HMAC receipt. Response includes `attestation_tier: self_hosted_ci` (Self-Verified / Unattested). |
| `POST` | `/api/verify-receipt` | Verify an HMAC-SHA256 artifact receipt before rendering `VERIFIED (CI + SHA)` |
| `GET`/`POST` | `/api/attestation/external` | Tier 2 external grader contract. `POST` `action=dispatch` starts `.github/workflows/tier2-attest.yml` in the held-out blind grader repository `WestRocky/spaceeggz-grader` (public, for auditable blind-grader workflows and Room 08 verification; the held-out adversarial fixtures in `WestRocky/spaceeggz-fixtures` and the legacy v1 archive in `WestRocky/spaceeggz-grader-v1-legacy` remain private) with `GRADER_DISPATCH_TOKEN`. `POST` `action=ingest` fail-closes unless `TIER2_COSIGN_VERIFY_URL` returns `{ verified: true }`, then persists the attestation. `GET` reads verified records for a handle. |
| `GET` | `/api/operator/:handle` | Read-only public operator profile by GitHub login, display name, or `me` |

Passwords are hashed with Web Crypto PBKDF2-SHA-256, a per-user random salt, and 100,000 iterations. Hosted Cloudflare Workers reject PBKDF2 above 100,000 iterations, even though `wrangler pages dev` does not enforce that cap. Sessions use `HttpOnly`, `SameSite=Lax` cookies (`Secure` on HTTPS) backed by hashed tokens in D1.

GitHub-only accounts still store password hash/salt/iterations (an unusable random secret) so the existing `users` table stays compatible with email/password login.

### Tests

```bash
npm test
npm run verify
node scripts/compute-canonical-hashes.mjs .github/workflows/agent-evals.yml scripts/enforce_eval_gate.py
node scripts/compute-canonical-hashes.mjs --github owner/repo@main
```

Set `EXPECTED_WORKFLOW_SHA256`, `EXPECTED_GATE_SCRIPT_SHA256`, and `VERIFICATION_SIGNING_SECRET` on the Pages project.

### Grade receipt secret rotation

Guest solve receipts are HMAC-signed with `GRADE_RECEIPT_SECRET`. Each receipt carries key version `kid` (`GRADE_RECEIPT_KEY_ID`, default `v1`) and an expiry 180 days after issue. Verification fails closed when the secret is missing, the signature is wrong, the key version is unknown, or the receipt is expired.

To rotate without silently dropping still-valid progress:

1. Set `GRADE_RECEIPT_SECRET_PREVIOUS` to the current secret and `GRADE_RECEIPT_PREVIOUS_KEY_ID` to the current key id.
2. Set `GRADE_RECEIPT_SECRET` to the new secret and `GRADE_RECEIPT_KEY_ID` to a new id such as `v2`.
3. Leave the previous secret in place until outstanding receipts reach their 180-day expiry.
4. Remove `GRADE_RECEIPT_SECRET_PREVIOUS` and `GRADE_RECEIPT_PREVIOUS_KEY_ID` after that window.

Signed-in progress lives in D1 `gate_results` and does not depend on receipt signatures. No D1 migration is required for rotation.

Use two separate GitHub fine-grained PATs. Do not combine them:

- `GITHUB_TOKEN` — read-only (`Contents: Read`, `Actions: Read`). Used only by artifact/workflow verification (`functions/_lib/verifyArtifact.js`, `functions/_lib/evalArtifact.js`). Required to download the immutable `eval-results` JSON artifact. Never used for grader dispatch.
- `GRADER_DISPATCH_TOKEN` — `Actions: Read and write` on `WestRocky/spaceeggz-grader` only (the public held-out blind grader repository). Used only by `dispatchGraderWorkflow` in `functions/_lib/attestation.js`. Never used for artifact verification.

If either secret is missing or GitHub returns `401`/`403`, the affected endpoint fails closed with a non-200 status and never reports a verified/passing state.

Tier 2 is live: the Cosign/Sigstore OIDC-attested blind grader runs through `services/cosign-verifier/` and GitHub Actions `workflow_dispatch`. Tier 2 ingest needs `TIER2_COSIGN_VERIFY_URL` (HTTPS Cosign verifier) and optional `COSIGN_VERIFIER_API_KEY`. If `TIER2_COSIGN_VERIFY_URL` is unset, Tier 2 stays fail-closed. Deploy notes: [`services/cosign-verifier/README.md`](services/cosign-verifier/README.md).

### Attestation tiers

Hiring evidence uses two explicit tiers:

1. **Tier 1 — `self_hosted_ci`**: candidate-owned GitHub Actions on a mutable repository. SpaceEggz may check the run and mint an HMAC receipt. The public label is **CI-Checked (Self-Hosted Repo) · Self-Verified / Unattested**.
2. **Tier 2 — `tier2_oidc_cosign` / `external_oidc_attested`**: locked external grader `WestRocky/spaceeggz-grader` (public, for auditable blind-grader workflows and Room 08 verification) signs a JSON attestation with GitHub OIDC + Cosign. SpaceEggz verifies the bundle through `TIER2_COSIGN_VERIFY_URL` and only then stores `verification_status: external_oidc_attested`. Missing or failing verification never upgrades a dossier. The public badge is **TIER 2 · OIDC/COSIGN ATTESTED**.

The Tier 2 v2.0.0 grader prefers gVisor (`runsc`) for candidate containers but falls back to `runc` on GitHub-hosted runners where gVisor is unavailable. The verdict's `isolation_runtime` field records which runtime ran; a signed verdict does not by itself imply that gVisor was used.

The reference showcase on `#/operator/reference` links the public [agentbox-capstone-template](https://github.com/WestRocky/agentbox-capstone-template) repository, [workflow run 52163383061](https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061), and commit [`6df5a8032b35aa64e48859c7fef9dc090dceb569`](https://github.com/WestRocky/agentbox-capstone-template/commit/6df5a8032b35aa64e48859c7fef9dc090dceb569). All 11 standalone artifacts (ROOM-00 through ROOM-09 and CAPSTONE) have successful CI jobs and are recorded in the Cosign-signed provenance manifest. Tier 2 attested OIDC/Cosign runs are live; a profile shows **TIER 2 · OIDC/COSIGN ATTESTED** only after its attestation passes Cosign verification, and otherwise remains **TIER 1 · CI-CHECKED (SELF-HOSTED REPO) · SELF-VERIFIED / UNATTESTED**.
