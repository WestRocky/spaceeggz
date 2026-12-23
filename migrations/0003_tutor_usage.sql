-- Additive Study Bot usage tracking for per-user hourly rate limits.
-- Safe on the existing production database: does not alter users, sessions, progress, or github_connections.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tutor_usage (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tutor_usage_user_created ON tutor_usage(user_id, created_at);
