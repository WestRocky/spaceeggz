-- Additive Capstone project storage for the Personal Capstone Project Track.
-- Safe on the existing production database: does not alter users, sessions, progress,
-- github_connections, or tutor_usage.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS capstones (
  user_id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  domain TEXT NOT NULL DEFAULT '',
  problem TEXT NOT NULL DEFAULT '',
  target_user TEXT NOT NULL DEFAULT '',
  success_criteria TEXT NOT NULL DEFAULT '',
  safety_rule TEXT NOT NULL DEFAULT '',
  data_json TEXT NOT NULL,
  started_at TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_capstones_updated_at ON capstones(updated_at);
