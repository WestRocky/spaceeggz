CREATE TABLE IF NOT EXISTS auth_attempts (
  key TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts ON auth_attempts (key, created_at);
