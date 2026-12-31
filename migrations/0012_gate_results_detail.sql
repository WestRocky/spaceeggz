-- Additive JSON detail for server-verified gate results.
-- Production has no d1_migrations table. Apply this file manually.
-- Existing rows keep a NULL detail. This does not alter users, sessions, or progress.

ALTER TABLE gate_results ADD COLUMN detail TEXT;
