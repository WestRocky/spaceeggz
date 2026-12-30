CREATE TABLE IF NOT EXISTS grade_challenges (
  nonce TEXT PRIMARY KEY,
  question_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_grade_challenges_expires_at ON grade_challenges(expires_at);
