import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  lessonTrackSequence,
  nextTrackItem,
  trackNextFooterHtml,
  changedFilesRecordSentence
} from '../public/js/data/rooms.config.js';
import { onRequest } from '../functions/[[path]].js';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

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

function contextFor(path) {
  return {
    request: new Request(`https://spaceeggz.com${path}`),
    env: {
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

test('canonical lesson track sequence is Beginner, Foundations, Builder, Intermediate, Mastery, Capstone', () => {
  const sequence = lessonTrackSequence();
  assert.deepEqual(sequence.map((item) => item.code), [
    'BEGINNER-01',
    'BEGINNER-02',
    'BEGINNER-03',
    'FOUNDATIONS',
    'BUILDER-01',
    'BUILDER-02',
    'BUILDER-03',
    'BUILDER-04',
    'BUILDER-05',
    'BUILDER-06',
    'BUILDER-07',
    'BUILDER-08',
    'ROOM-00',
    'ROOM-01',
    'ROOM-02',
    'ROOM-03',
    'ROOM-04',
    'ROOM-05',
    'ROOM-06',
    'ROOM-07',
    'ROOM-08',
    'ROOM-09',
    'CAPSTONE'
  ]);
});

test('every lesson and room prerender ends with the registry next link and keeps the learning-path link', () => {
  const sequence = lessonTrackSequence();
  for (let i = 0; i < sequence.length; i += 1) {
    const item = sequence[i];
    const html = htmlFor(item.route);
    const decoded = decode(html);
    const next = nextTrackItem(item.route);
    const footer = trackNextFooterHtml(item.route);
    assert.equal(html.includes(footer), true, `${item.route} is missing registry next footer`);
    if (item.route !== '/foundations') {
      assert.match(html, /href="\/learning-path"/, `${item.route} lost the learning-path link`);
    } else {
      const builderButtons = html.match(/Continue to Builder →/g) || [];
      assert.equal(builderButtons.length, 1, 'Foundations prerender must show Continue to Builder exactly once');
    }
    const nextLinks = html.match(/data-track-next/g) || [];
    assert.equal(nextLinks.length, 1, `${item.route} must prerender exactly one data-track-next link`);
    if (!next) {
      assert.match(decoded, /This is the last item in the track/);
      assert.equal(item.code, 'CAPSTONE');
      continue;
    }
    const expected = `Next: ${next.code} — ${next.title}`;
    assert.equal(decoded.includes(expected), true, `${item.route} next link should be ${expected}`);
    assert.match(html, new RegExp(`data-track-next[\\s\\S]*href="${next.route.replace('/', '\\/')}"`));
    const pathBtn = html.lastIndexOf(item.route === '/foundations' ? 'Continue to Builder' : 'Open the learning path');
    const nextAt = html.indexOf('data-track-next');
    assert.ok(pathBtn >= 0 && nextAt > pathBtn, `${item.route} next link must follow the existing end-of-page link`);
  }
});

test('auth alias routes 302 to the homepage auth query and stay noindex', async () => {
  const cases = [
    ['/login', '/?auth=login'],
    ['/signin', '/?auth=login'],
    ['/sign-in', '/?auth=login'],
    ['/signup', '/?auth=signup'],
    ['/register', '/?auth=signup'],
    ['/account', '/?auth=account'],
    ['/login/', '/?auth=login'],
    ['/account/', '/?auth=account']
  ];
  for (const [path, location] of cases) {
    const res = await onRequest(contextFor(path));
    assert.equal(res.status, 302, `${path} expected 302`);
    assert.equal(new URL(res.headers.get('location'), 'https://spaceeggz.com').pathname + new URL(res.headers.get('location'), 'https://spaceeggz.com').search, location);
    assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
  }
});

test('auth client opens the existing modal or account panel from the auth query', () => {
  const auth = readFileSync('public/js/auth.js', 'utf8');
  assert.match(auth, /maybeOpenAuthFromQuery/);
  assert.match(auth, /openModal\('register'\)/);
  assert.match(auth, /openModal\('login'\)/);
  assert.match(auth, /openAccountPanel/);
  assert.match(auth, /auth === 'account'/);
  assert.doesNotMatch(auth, /\/api\/auth\/signup/);
});

test('capstone and builder verified-record copy uses the emitted changed-files strings', () => {
  assert.match(changedFilesRecordSentence, /Files changed from the starter: …/);
  assert.match(changedFilesRecordSentence, /Changed files not recorded/);
  const capstone = decode(htmlFor('/capstone'));
  assert.equal(capstone.includes(changedFilesRecordSentence), true);
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    const html = decode(htmlFor(`/builder/${n}`));
    assert.equal(html.includes(changedFilesRecordSentence), true, `BUILDER-${n} missing changed-files sentence`);
  }
});

test('placement prerender says it recommends a starting point and does not unlock a room', () => {
  const html = htmlFor('/placement');
  assert.match(html, /This recommends a starting point\. It does not unlock a room\./);
  const site = readFileSync('public/js/sitePages.js', 'utf8');
  assert.match(site, /This recommends a starting point\. It does not unlock a room\./);
  assert.doesNotMatch(site, /unlockRoom|markQuestionSolved/);
});
