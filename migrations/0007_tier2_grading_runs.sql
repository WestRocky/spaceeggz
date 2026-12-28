-- Additive Tier 2 v2.0.0 authenticated blind-grading dispatch runs.
-- Safe on the existing production database: does not alter existing tables.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tier2_grading_runs (
  dispatch_id         TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL,
  github_login        TEXT NOT NULL,
  candidate_repo      TEXT NOT NULL,
  candidate_sha       TEXT NOT NULL,
  grader_tag          TEXT NOT NULL,
  status              TEXT NOT NULL CHECK (status IN ('queued', 'attested', 'failed', 'rejected')),
  github_run_id       TEXT,
  fixture_pack_sha256 TEXT,
  verdict_sha256      TEXT,
  verdict_json        TEXT,
  sigstore_bundle     TEXT,
  error_code          TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  UNIQUE(user_id, candidate_repo, candidate_sha, grader_tag)
);

CREATE INDEX IF NOT EXISTS idx_tier2_runs_user_created
  ON tier2_grading_runs(user_id, created_at DESC);
