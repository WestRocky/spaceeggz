CREATE TABLE IF NOT EXISTS gate_results (
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  solved_at TEXT NOT NULL,
  PRIMARY KEY (user_id, question_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_gate_results_user_id ON gate_results(user_id);
