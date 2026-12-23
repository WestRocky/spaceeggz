-- Additive GitHub identity + App installation for AgentBox proof-of-work sync.
-- Safe on the existing production database: does not alter users, sessions, or progress.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS github_connections (
  user_id TEXT PRIMARY KEY,
  github_user_id TEXT NOT NULL UNIQUE,
  github_login TEXT NOT NULL,
  github_avatar_url TEXT,
  installation_id TEXT,
  repo_full_name TEXT,
  auto_sync INTEGER NOT NULL DEFAULT 0,
  last_synced_at TEXT,
  last_commit_sha TEXT,
  last_commit_url TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_github_connections_login ON github_connections(github_login);
CREATE INDEX IF NOT EXISTS idx_github_connections_installation ON github_connections(installation_id);
