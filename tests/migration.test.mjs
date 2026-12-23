import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

test('0001_init.sql creates users, sessions, and progress tables', () => {
  const sql = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(sql);

  const tables = db.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all().map((row) => row.name);

  assert.deepEqual(tables, ['progress', 'sessions', 'users']);

  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('u1', 'operator@example.com', 'Lab Operator', 'hash', 'salt', 210000, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z');

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run('s1', 'u1', 'tokenhash', '2026-12-23T00:00:00.000Z', '2026-12-30T00:00:00.000Z');

  db.prepare(
    `INSERT INTO progress (user_id, state_json, updated_at) VALUES (?, ?, ?)`
  ).run('u1', '{"xp":10}', '2026-12-23T00:00:00.000Z');

  const user = db.prepare('SELECT email FROM users WHERE id = ?').get('u1');
  const progress = db.prepare('SELECT state_json FROM progress WHERE user_id = ?').get('u1');
  assert.equal(user.email, 'operator@example.com');
  assert.equal(progress.state_json, '{"xp":10}');
});
