-- Opt-in public portfolios. Default unpublished. No email is stored here.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS public_profiles (
  user_id TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  display_name TEXT,
  published INTEGER NOT NULL DEFAULT 0,
  allow_index INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_public_profiles_handle ON public_profiles(handle);
