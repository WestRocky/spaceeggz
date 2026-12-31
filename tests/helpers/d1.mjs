import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { sha256Hex } from '../../functions/_lib/crypto.js';

export function createMemoryD1({ detailColumn = true } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../../migrations/0001_init.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0002_github_pow.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0003_tutor_usage.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0004_capstone.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0005_rate_limit.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0006_tier2_attestations.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0007_tier2_grading_runs.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0008_password_reset.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0009_gate_results.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0010_grade_challenges.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0011_public_profiles.sql', import.meta.url), 'utf8'));
  if (detailColumn) {
    db.exec(readFileSync(new URL('../../migrations/0012_gate_results_detail.sql', import.meta.url), 'utf8'));
  }

  function wrap(sql, params = []) {
    return {
      bind(...next) {
        return wrap(sql, next);
      },
      async first() {
        return db.prepare(sql).get(...params) || null;
      },
      async run() {
        const result = db.prepare(sql).run(...params);
        return { success: true, meta: result };
      },
      async all() {
        return { results: db.prepare(sql).all(...params) };
      }
    };
  }

  return {
    sqlite: db,
    prepare(sql) {
      return wrap(sql);
    }
  };
}

export async function insertUser(d1, overrides = {}) {
  const now = '2026-12-23T00:00:00.000Z';
  const user = {
    id: overrides.id || 'user-1',
    email: overrides.email || 'operator@example.com',
    displayName: overrides.displayName || 'Lab Operator',
    passwordHash: overrides.passwordHash || 'hash',
    passwordSalt: overrides.passwordSalt || 'salt',
    passwordIterations: overrides.passwordIterations || 100000
  };
  d1.sqlite.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(user.id, user.email, user.displayName, user.passwordHash, user.passwordSalt, user.passwordIterations, now, now);
  return user;
}

export async function insertSession(d1, userId, token = 'session-token') {
  const tokenHash = await sha256Hex(token);
  d1.sqlite.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(`sess-${userId}`, userId, tokenHash, '2026-12-23T00:00:00.000Z', '2099-01-01T00:00:00.000Z');
  return token;
}

export function insertGithubConnection(d1, row) {
  const now = '2026-12-23T00:00:00.000Z';
  d1.sqlite.prepare(
    `INSERT INTO github_connections (
       user_id, github_user_id, github_login, github_avatar_url,
       installation_id, repo_full_name, auto_sync, last_synced_at, last_commit_sha, last_commit_url,
       created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.user_id,
    row.github_user_id,
    row.github_login,
    row.github_avatar_url || null,
    row.installation_id || null,
    row.repo_full_name || null,
    row.auto_sync ? 1 : 0,
    row.last_synced_at || null,
    row.last_commit_sha || null,
    row.last_commit_url || null,
    now,
    now
  );
}

export function githubEnv(privateKeyPem) {
  return {
    GITHUB_APP_ID: '12345',
    GITHUB_APP_SLUG: 'spaceeggz-agentbox',
    GITHUB_APP_CLIENT_ID: 'Iv1.client',
    GITHUB_APP_CLIENT_SECRET: 'secret',
    GITHUB_APP_PRIVATE_KEY: privateKeyPem
  };
}
