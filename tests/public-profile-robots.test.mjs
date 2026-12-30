import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/[[path]].js';
import { createMemoryD1, insertUser } from './helpers/d1.mjs';

function assetResponse(pathname) {
  if (pathname === '/404.html') {
    return new Response('<html><head><title>Page not found — SpaceEggz</title></head><body>Page not found</body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' }
    });
  }
  if (pathname === '/index.html') {
    return new Response('<html><head><title>SpaceEggz</title></head><body>shell</body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' }
    });
  }
  return new Response('missing', { status: 404 });
}

function contextFor(path, db) {
  return {
    request: new Request(`https://spaceeggz.com${path}`),
    env: {
      DB: db,
      ASSETS: {
        fetch: async (input) => {
          const href = typeof input === 'string' ? input : (input.url || input.href);
          return assetResponse(new URL(href).pathname);
        }
      }
    },
    next: async () => new Response('next')
  };
}

function insertProfile(db, { handle, published, allowIndex }) {
  db.sqlite.prepare(
    `INSERT INTO public_profiles (user_id, handle, display_name, published, allow_index, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run('user-1', handle, '', published, allowIndex, '2026-12-30T00:00:00.000Z');
}

test('missing public profile returns 404 with noindex', async () => {
  const db = createMemoryD1();
  const res = await onRequest(contextFor('/u/missing-handle', db));
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.match(await res.text(), /<meta name="robots" content="noindex,nofollow">/);
});

test('unpublished public profile returns 404 with noindex', async () => {
  const db = createMemoryD1();
  await insertUser(db);
  insertProfile(db, { handle: 'hidden-handle', published: 0, allowIndex: 0 });
  const res = await onRequest(contextFor('/u/hidden-handle', db));
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.match(await res.text(), /noindex,nofollow/);
});

test('published noindex profile returns 200 with robots enforcement', async () => {
  const db = createMemoryD1();
  await insertUser(db);
  insertProfile(db, { handle: 'quiet-handle', published: 1, allowIndex: 0 });
  const res = await onRequest(contextFor('/u/quiet-handle', db));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  const html = await res.text();
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.match(html, /shell/);
});

test('published indexable profile returns 200 without noindex', async () => {
  const db = createMemoryD1();
  await insertUser(db);
  insertProfile(db, { handle: 'open-handle', published: 1, allowIndex: 1 });
  const res = await onRequest(contextFor('/u/open-handle', db));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('X-Robots-Tag'), null);
  const html = await res.text();
  assert.doesNotMatch(html, /noindex/);
  assert.match(html, /shell/);
});

test('public profile lookup fails closed when D1 throws', async () => {
  const db = {
    prepare() {
      throw new Error('d1 unavailable');
    }
  };
  const res = await onRequest(contextFor('/u/quiet-handle', db));
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.match(await res.text(), /noindex,nofollow/);
});

test('public profile lookup fails closed when D1 is missing', async () => {
  const res = await onRequest(contextFor('/u/quiet-handle', null));
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
});
