import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'node:child_process';

test('0002_github_pow.sql is additive and stores GitHub connections', () => {
  const init = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  const github = readFileSync(new URL('../migrations/0002_github_pow.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(init);
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('u1', 'operator@example.com', 'Lab Operator', 'hash', 'salt', 100000, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z');
  db.exec(github);

  const tables = db.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all().map((row) => row.name);
  assert.deepEqual(tables, ['github_connections', 'progress', 'sessions', 'users']);

  db.prepare(
    `INSERT INTO github_connections (
       user_id, github_user_id, github_login, github_avatar_url, installation_id, repo_full_name,
       auto_sync, last_synced_at, last_commit_sha, last_commit_url, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'u1', '4242', 'octocat', 'https://example.com/a.png', '555', 'octocat/spaceeggz-agentbox-portfolio',
    1, null, null, null, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z'
  );

  const user = db.prepare('SELECT email FROM users WHERE id = ?').get('u1');
  const link = db.prepare('SELECT github_login, repo_full_name FROM github_connections WHERE user_id = ?').get('u1');
  assert.equal(user.email, 'operator@example.com');
  assert.equal(link.github_login, 'octocat');
  assert.equal(link.repo_full_name, 'octocat/spaceeggz-agentbox-portfolio');
});

test('0003_tutor_usage.sql is additive and stores Study Bot usage', () => {
  const init = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  const github = readFileSync(new URL('../migrations/0002_github_pow.sql', import.meta.url), 'utf8');
  const tutor = readFileSync(new URL('../migrations/0003_tutor_usage.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(init);
  db.exec(github);
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('u1', 'operator@example.com', 'Lab Operator', 'hash', 'salt', 100000, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z');
  db.exec(tutor);

  const tables = db.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all().map((row) => row.name);
  assert.deepEqual(tables, ['github_connections', 'progress', 'sessions', 'tutor_usage', 'users']);

  db.prepare('INSERT INTO tutor_usage (id, user_id, created_at) VALUES (?, ?, ?)').run(
    't1',
    'u1',
    '2026-12-23T02:00:00.000Z'
  );
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get('u1');
  const usage = db.prepare('SELECT user_id FROM tutor_usage WHERE id = ?').get('t1');
  assert.equal(user.email, 'operator@example.com');
  assert.equal(usage.user_id, 'u1');
});

test('0004_capstone.sql is additive and stores capstone drafts', () => {
  const init = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  const github = readFileSync(new URL('../migrations/0002_github_pow.sql', import.meta.url), 'utf8');
  const tutor = readFileSync(new URL('../migrations/0003_tutor_usage.sql', import.meta.url), 'utf8');
  const capstone = readFileSync(new URL('../migrations/0004_capstone.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(init);
  db.exec(github);
  db.exec(tutor);
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('u1', 'operator@example.com', 'Lab Operator', 'hash', 'salt', 100000, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z');
  db.exec(capstone);

  const tables = db.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all().map((row) => row.name);
  assert.deepEqual(tables, ['capstones', 'github_connections', 'progress', 'sessions', 'tutor_usage', 'users']);

  db.prepare(
    `INSERT INTO capstones (
       user_id, title, domain, problem, target_user, success_criteria, safety_rule,
       data_json, started_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'u1',
    'Inbox & Support Triage Helper',
    'Everyday Ops',
    'Urgent tickets wait too long.',
    'Ops lead',
    'Drafts wait for approval.',
    'Never send without approval.',
    '{"starterId":"inbox-triage"}',
    '2026-12-23T03:00:00.000Z',
    '2026-12-23T03:00:00.000Z'
  );

  const user = db.prepare('SELECT email FROM users WHERE id = ?').get('u1');
  const row = db.prepare('SELECT title, safety_rule, updated_at FROM capstones WHERE user_id = ?').get('u1');
  assert.equal(user.email, 'operator@example.com');
  assert.equal(row.title, 'Inbox & Support Triage Helper');
  assert.equal(row.safety_rule, 'Never send without approval.');
  assert.equal(row.updated_at, '2026-12-23T03:00:00.000Z');
});

test('0005_rate_limit.sql is additive and stores auth attempt timestamps', () => {
  const init = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  const github = readFileSync(new URL('../migrations/0002_github_pow.sql', import.meta.url), 'utf8');
  const tutor = readFileSync(new URL('../migrations/0003_tutor_usage.sql', import.meta.url), 'utf8');
  const capstone = readFileSync(new URL('../migrations/0004_capstone.sql', import.meta.url), 'utf8');
  const rateLimit = readFileSync(new URL('../migrations/0005_rate_limit.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(init);
  db.exec(github);
  db.exec(tutor);
  db.exec(capstone);
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('u1', 'operator@example.com', 'Lab Operator', 'hash', 'salt', 100000, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z');
  db.exec(rateLimit);

  const tables = db.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all().map((row) => row.name);
  assert.deepEqual(tables, ['auth_attempts', 'capstones', 'github_connections', 'progress', 'sessions', 'tutor_usage', 'users']);

  db.prepare('INSERT INTO auth_attempts (key, created_at) VALUES (?, ?)').run('login:local', 1730000000000);
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get('u1');
  const attempt = db.prepare('SELECT key, created_at FROM auth_attempts WHERE key = ?').get('login:local');
  assert.equal(user.email, 'operator@example.com');
  assert.equal(attempt.created_at, 1730000000000);
});

test('0006_tier2_attestations.sql is additive and stores verified grader records', () => {
  const init = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  const github = readFileSync(new URL('../migrations/0002_github_pow.sql', import.meta.url), 'utf8');
  const tutor = readFileSync(new URL('../migrations/0003_tutor_usage.sql', import.meta.url), 'utf8');
  const capstone = readFileSync(new URL('../migrations/0004_capstone.sql', import.meta.url), 'utf8');
  const rateLimit = readFileSync(new URL('../migrations/0005_rate_limit.sql', import.meta.url), 'utf8');
  const tier2 = readFileSync(new URL('../migrations/0006_tier2_attestations.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(init);
  db.exec(github);
  db.exec(tutor);
  db.exec(capstone);
  db.exec(rateLimit);
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, password_iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('u1', 'operator@example.com', 'Lab Operator', 'hash', 'salt', 100000, '2026-12-23T00:00:00.000Z', '2026-12-23T00:00:00.000Z');
  db.exec(tier2);
  db.exec(tier2);

  const tables = db.prepare(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all().map((row) => row.name);
  assert.deepEqual(tables, [
    'auth_attempts',
    'capstones',
    'github_connections',
    'progress',
    'sessions',
    'tier2_attestations',
    'tutor_usage',
    'users'
  ]);

  db.prepare(
    `INSERT INTO tier2_attestations (
       id, user_id, github_login, room_id, candidate_repo, candidate_commit_sha,
       grader_repo, grader_workflow_ref, grader_run_id, grader_run_url, issued_at,
       metrics_json, bundle_sha256, cosign_bundle, oidc_issuer, oidc_subject,
       verification_status, verified_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'att-1',
    'u1',
    'octocat',
    'room-01',
    'octocat/Hello-World',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    'WestRocky/spaceeggz-grader',
    '.github/workflows/tier2-attest.yml',
    '4242',
    'https://github.com/WestRocky/spaceeggz-grader/actions/runs/4242',
    '2026-12-26T00:00:00.000Z',
    '{"tests_total":40,"tests_passed":40,"pass_rate":1,"fnr":0,"fpr":0,"anti_cheat_passed":true}',
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    '{"mock":true}',
    'https://token.actions.githubusercontent.com',
    'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main',
    'external_oidc_attested',
    '2026-12-26T00:00:01.000Z',
    '2026-12-26T00:00:01.000Z'
  );

  const user = db.prepare('SELECT email FROM users WHERE id = ?').get('u1');
  const row = db.prepare('SELECT github_login, room_id, verification_status FROM tier2_attestations WHERE id = ?').get('att-1');
  assert.equal(user.email, 'operator@example.com');
  assert.equal(row.github_login, 'octocat');
  assert.equal(row.room_id, 'room-01');
  assert.equal(row.verification_status, 'external_oidc_attested');
});

test('0005_rate_limit.sql applies cleanly on local D1', () => {
  const result = spawnSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'spaceeggz-agentbox-db', '--local'], {
    encoding: 'utf8'
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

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
