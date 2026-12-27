import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryD1, insertGithubConnection, insertSession, insertUser } from './helpers/d1.mjs';
import { onRequestDelete } from '../functions/api/account.js';
import { onRequestGet as me } from '../functions/api/auth/me.js';

function addBatch(d1) {
  d1.batchCalls = 0;
  const prepare = d1.prepare.bind(d1);
  d1.prepare = (sql) => {
    const wrap = (stmt) => {
      const bind = stmt.bind.bind(stmt);
      stmt.bind = (...args) => wrap(bind(...args));
      return stmt;
    };
    return wrap(prepare(sql));
  };
  d1.batch = async (statements) => {
    d1.batchCalls += 1;
    d1.sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      d1.sqlite.exec('COMMIT');
      return results;
    } catch (err) {
      d1.sqlite.exec('ROLLBACK');
      throw err;
    }
  };
}

function insertGeneric(d1, table, values) {
  const cols = d1.sqlite.prepare('PRAGMA table_info(' + table + ')').all();
  const row = {};
  for (const c of cols) {
    if (Object.hasOwn(values, c.name)) row[c.name] = values[c.name];
    else if (c.notnull && c.dflt_value == null) row[c.name] = c.type === 'INTEGER' ? 0 : 'x';
  }
  const keys = Object.keys(row);
  d1.sqlite.prepare('INSERT INTO ' + table + ' (' + keys.join(',') + ') VALUES (' + keys.map(() => '?').join(',') + ')')
    .run(...keys.map((k) => row[k]));
}

async function fixture() {
  const d1 = createMemoryD1();
  addBatch(d1);
  for (const n of [1, 2]) {
    const id = 'user-' + n;
    await insertUser(d1, { id, email: id + '@example.com' });
    await insertSession(d1, id, 'token-' + n);
    insertGithubConnection(d1, { user_id: id, github_user_id: String(n), github_login: 'login-' + n });
    insertGeneric(d1, 'progress', { user_id: id, state_json: '{}' });
    insertGeneric(d1, 'tutor_usage', { id: 'tutor-' + n, user_id: id });
    insertGeneric(d1, 'capstones', { user_id: id, data_json: '{}' });
    insertGeneric(d1, 'tier2_attestations', { id: 'att-' + n, user_id: id, github_login: 'login-' + n, bundle_sha256: 'bundle-' + n });
    insertGeneric(d1, 'tier2_attestations', { id: 'att-unlinked-' + n, user_id: null, github_login: 'LOGIN-' + n, bundle_sha256: 'unlinked-' + n });
  }
  insertGeneric(d1, 'sessions', {
    id: 'second-session', user_id: 'user-1', token_hash: 'second-hash',
    created_at: '2026-12-23T00:00:00.000Z', expires_at: '2099-01-01T00:00:00.000Z'
  });
  return d1;
}

function request(token, { origin = 'https://spaceeggz.com', url = 'https://spaceeggz.com/api/account', body } = {}) {
  const headers = { Origin: origin, 'Content-Type': 'application/json' };
  if (token) headers.Cookie = 'spaceeggz_session=' + token;
  return new Request(url, { method: 'DELETE', headers, ...(body ? { body: JSON.stringify(body) } : {}) });
}

const tables = ['users', 'sessions', 'progress', 'github_connections', 'tutor_usage', 'capstones', 'tier2_attestations'];
function snapshot(d1) {
  return Object.fromEntries(tables.map((t) => [t, d1.sqlite.prepare('SELECT * FROM ' + t).all()]));
}

test('DELETE /api/account rejects missing, invalid, malformed, and expired sessions', async () => {
  const d1 = await fixture();
  d1.sqlite.prepare("UPDATE sessions SET expires_at = '2020-01-01T00:00:00.000Z' WHERE id = 'sess-user-2'").run();
  for (const token of [null, 'invalid', '%E0%A4%A', 'token-2']) {
    const res = await onRequestDelete({ request: request(token), env: { DB: d1 } });
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('Set-Cookie'), null);
  }
  assert.equal(d1.batchCalls, 0);
  assert.equal(d1.sqlite.prepare('SELECT COUNT(*) AS n FROM users').get().n, 2);
});

test('DELETE /api/account rejects cross-origin requests', async () => {
  const d1 = await fixture();
  const res = await onRequestDelete({ request: request('token-1', { origin: 'https://evil.example' }), env: { DB: d1 } });
  assert.equal(res.status, 403);
  assert.equal(d1.batchCalls, 0);
  assert.equal(d1.sqlite.prepare('SELECT COUNT(*) AS n FROM users').get().n, 2);
});

test('DELETE /api/account atomically deletes only the signed-in user and clears the cookie', async () => {
  const d1 = await fixture();
  const before = snapshot(d1);
  const res = await onRequestDelete({
    request: request('token-1', { body: { user_id: 'user-2' } }),
    env: { DB: d1 }
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, deleted: true });
  assert.equal(d1.batchCalls, 1);
  const cookie = res.headers.get('Set-Cookie');
  assert.match(cookie, /^spaceeggz_session=;/);
  assert.match(cookie, /Max-Age=0/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /Path=\//);

  const after = snapshot(d1);
  for (const table of tables) {
    const key = table === 'users' ? 'id' : 'user_id';
    assert.equal(after[table].filter((r) => r[key] === 'user-1').length, 0, table);
    assert.deepEqual(
      after[table].filter((r) => r[key] === 'user-2'),
      before[table].filter((r) => r[key] === 'user-2'),
      table
    );
  }
  assert.deepEqual(after.tier2_attestations.map((r) => r.id).sort(), ['att-2', 'att-unlinked-2']);

  const old = await me({ request: new Request('https://spaceeggz.com/api/auth/me', { headers: { Cookie: 'spaceeggz_session=token-1' } }), env: { DB: d1 } });
  assert.equal((await old.json()).user || null, null);
  const again = await onRequestDelete({ request: request('token-1'), env: { DB: d1 } });
  assert.equal(again.status, 401);
});

test('DELETE /api/account removes user rows even when foreign keys are disabled', async () => {
  const d1 = await fixture();
  d1.sqlite.exec('PRAGMA foreign_keys = OFF');
  const res = await onRequestDelete({
    request: request('token-1', { url: 'http://127.0.0.1:8788/api/account', origin: 'http://127.0.0.1:8788' }),
    env: { DB: d1 }
  });
  assert.equal(res.status, 200);
  assert.doesNotMatch(res.headers.get('Set-Cookie'), /Secure/);
  const after = snapshot(d1);
  for (const table of tables) {
    const key = table === 'users' ? 'id' : 'user_id';
    assert.equal(after[table].filter((r) => r[key] === 'user-1').length, 0, table);
  }
});

test('DELETE /api/account rolls back all changes and keeps the cookie when deletion fails', async () => {
  const d1 = await fixture();
  d1.sqlite.exec("CREATE TRIGGER fail_delete BEFORE DELETE ON users BEGIN SELECT RAISE(ABORT, 'failure'); END;");
  const before = snapshot(d1);
  const res = await onRequestDelete({ request: request('token-1'), env: { DB: d1 } });
  assert.equal(res.status, 500);
  assert.equal(res.headers.get('Set-Cookie'), null);
  assert.deepEqual(snapshot(d1), before);
});
