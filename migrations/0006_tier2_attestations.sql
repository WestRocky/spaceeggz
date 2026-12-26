-- Additive Tier 2 OIDC/Cosign attestation records from the locked external grader.
-- Safe on the existing production database: does not alter users, sessions, progress,
-- github_connections, tutor_usage, capstones, or auth_attempts.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tier2_attestations (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  github_login TEXT NOT NULL,
  room_id TEXT NOT NULL,
  candidate_repo TEXT NOT NULL,
  candidate_commit_sha TEXT NOT NULL,
  grader_repo TEXT NOT NULL,
  grader_workflow_ref TEXT NOT NULL,
  grader_run_id TEXT NOT NULL,
  grader_run_url TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  metrics_json TEXT NOT NULL,
  bundle_sha256 TEXT NOT NULL UNIQUE,
  cosign_bundle TEXT NOT NULL,
  oidc_issuer TEXT,
  oidc_subject TEXT,
  verification_status TEXT NOT NULL,
  verified_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_tier2_attestations_login ON tier2_attestations(github_login);
CREATE INDEX IF NOT EXISTS idx_tier2_attestations_room ON tier2_attestations(room_id);
CREATE INDEX IF NOT EXISTS idx_tier2_attestations_sha ON tier2_attestations(candidate_commit_sha);
CREATE INDEX IF NOT EXISTS idx_tier2_attestations_bundle ON tier2_attestations(bundle_sha256);
