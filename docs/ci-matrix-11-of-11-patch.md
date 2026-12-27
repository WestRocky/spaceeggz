# Standalone 11/11 CI Matrix and Provenance Ingestion

This document describes the drop-in workflow for `WestRocky/agentbox-capstone-template`.
The implementation is proposed in https://github.com/WestRocky/agentbox-capstone-template/pull/14.

## Current evidence

The frontend records five verified standalone artifacts from the successful `main`
[run 52021324455](https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52021324455)
at commit `01a0f3c4c353b1052e535ab9426ba8a86e9aaabd`: ROOM-01, ROOM-03, ROOM-05,
ROOM-09, and CAPSTONE. ROOM-00, ROOM-02, ROOM-04, ROOM-06, ROOM-07, and ROOM-08
remain **Matrix Spec Ready · Awaiting Run**. Pull request runs are never promoted
to verified `main` provenance.

`public/js/data/provenanceManifest.js` is the single source for `#/command-hq` and
`#/operator/reference`. Shared totals use the capstone full suite because the room
suites overlap. Existing rows display the signed SHA-256 of their JUnit XML.
New standalone rows display the SHA-256 of the canonical mapping of both artifact
files. Pending rows have null counts, job IDs, and digests.

## Install the workflow

Apply the complete patch to a clean checkout of `WestRocky/agentbox-capstone-template`
at `01a0f3c4c353b1052e535ab9426ba8a86e9aaabd`:

```sh
git apply /path/to/spaceeggz/scripts/ci_reference/agentbox-capstone-template.patch
```

The workflow itself is also stored in `scripts/ci_reference/eval-verify.yml`.
The patch includes the workflow, per-room gates, aggregation scripts, and reference
tests.

The matrix contains `room-00` through `room-09` and `capstone`. Each job has only
`permissions: contents: read`, runs its room-specific pytest suite, and calls
`scripts/enforce_eval_gate.py --room <id>`. The gate rejects empty suites, failures,
skips, and stub assertions, and writes `artifacts/<id>/junit.xml` and
`artifacts/<id>/eval_summary.json`.

`aggregate-provenance` depends on `room-matrix` and the full-suite `eval` job.
`sign-provenance` depends on successful aggregation. GitHub Actions grants
permissions to jobs rather than individual steps, so signing is isolated in a
separate job with `id-token: write`; that job does not execute test code.
All actions are pinned to immutable 40-character commit SHAs.

## Manifest schema

The signed `provenance_manifest.json` uses schema version `2.0.0` and contains:

| Field | Meaning |
| --- | --- |
| `repository`, `commit_sha` | Repository and exact commit evaluated |
| `workflow_path`, `workflow_ref` | Workflow path and Git ref |
| `workflow_run_id`, `workflow_run_attempt` | Actual GitHub Actions run and attempt |
| `provenance_tier` | `self_hosted_oidc_cosign` |
| `subjects.room_matrix_artifacts` | Exactly 11 entries keyed by room ID |
| `totals` | Artifact count and capstone full-suite test and assertion totals |

Each room entry contains `artifact_name`, `sha256`, `files`, `tests`, `passed`,
`skipped`, and `assertions`. `files` maps `junit.xml` and `eval_summary.json` to
objects containing `path`, `sha256`, and `bytes`. The room digest is SHA-256 over
the UTF-8 JSON encoding of `files`, with recursively sorted keys and no whitespace.
The detached keyless signature is `provenance_manifest.sigstore.json`.

## Ingest a successful main run

After the capstone change is merged and its `main` workflow succeeds, download the
actual artifacts and GitHub API responses. Set `RUN_ID` to that actual run ID.

```sh
gh run download "$RUN_ID" -R WestRocky/agentbox-capstone-template -D /tmp/provenance
gh api "repos/WestRocky/agentbox-capstone-template/actions/runs/$RUN_ID" > /tmp/provenance-run.json
gh api "repos/WestRocky/agentbox-capstone-template/actions/runs/$RUN_ID/jobs?per_page=100" > /tmp/provenance-jobs.json

node scripts/ingest-provenance-manifest.mjs \
  --manifest /tmp/provenance/cosign-oidc-provenance/provenance_manifest.json \
  --bundle /tmp/provenance/cosign-oidc-provenance/provenance_manifest.sigstore.json \
  --run /tmp/provenance-run.json \
  --jobs /tmp/provenance-jobs.json \
  --artifacts-dir /tmp/provenance
```

The ingestion script verifies the signature with Cosign, pinning:

- `--certificate-identity "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main"`
- `--certificate-oidc-issuer "https://token.actions.githubusercontent.com"`

It then checks the successful `main` run, every job URL, all artifact digests,
JUnit results, and evaluation summaries before writing any output. It updates
`public/js/data/provenanceManifest.js`, `public/data/provenance_manifest.json`, and
`public/data/provenance_manifest.sigstore.json`. Add `--check` to compare without
writing. `--cosign <path>` selects a Cosign executable, and `--root <path>` selects
another SpaceEggz checkout. The same inputs produce identical output.

The script also supports the signed legacy `1.0.0` manifest from run 52021324455,
preserving that run's recorded assertion counts only when the commit and artifact
digests match. Rooms absent from a legacy manifest remain pending.

## Independent verification

```sh
cosign verify-blob \
  --bundle provenance_manifest.sigstore.json \
  --certificate-identity "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  provenance_manifest.json
```

This signature establishes build provenance for a self-maintained reference
pipeline. It does not establish independent external learner grading.
