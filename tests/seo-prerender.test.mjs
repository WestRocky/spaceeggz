import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { publicRoutes } from '../public/js/data/rooms.config.js';
import { onRequest } from '../functions/[[path]].js';

function htmlFor(route) {
  return readFileSync(route === '/' ? 'public/index.html' : `public${route}/index.html`, 'utf8');
}

function decode(value) {
  return String(value || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function attr(html, pattern) {
  const match = html.match(pattern);
  return match ? decode(match[1]) : '';
}

function sitemapLocs() {
  const xml = readFileSync('public/sitemap.xml', 'utf8');
  return [...xml.matchAll(/<loc>(https:\/\/spaceeggz\.com[^<]*)<\/loc>/g)].map((match) => match[1]);
}

function publicFileFor(route) {
  return route === '/' ? 'public/index.html' : `public${route}/index.html`;
}

test('every prerendered public route has a unique title, short description, and self canonical', () => {
  const titles = new Map();
  for (const route of publicRoutes()) {
    const file = publicFileFor(route);
    assert.equal(existsSync(file), true, file);
    const html = htmlFor(route);
    const title = attr(html, /<title>([^<]*)<\/title>/);
    const description = attr(html, /<meta name="description" content="([^"]*)"/);
    const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
    const ogTitle = attr(html, /<meta property="og:title" content="([^"]*)"/);
    const ogDescription = attr(html, /<meta property="og:description" content="([^"]*)"/);
    const ogUrl = attr(html, /<meta property="og:url" content="([^"]*)"/);
    const twitterTitle = attr(html, /<meta name="twitter:title" content="([^"]*)"/);
    const twitterDescription = attr(html, /<meta name="twitter:description" content="([^"]*)"/);
    const expectedCanonical = route === '/' ? 'https://spaceeggz.com/' : `https://spaceeggz.com${route}`;

    assert.ok(title, `${route} missing title`);
    assert.equal(titles.has(title), false, `${route} duplicate title ${title} also used by ${titles.get(title)}`);
    titles.set(title, route);
    assert.ok(description, `${route} missing description`);
    assert.ok(description.length <= 160, `${route} description is ${description.length} chars`);
    assert.equal(canonical, expectedCanonical, route);
    assert.equal(ogTitle, title, route);
    assert.equal(ogDescription, description, route);
    assert.equal(ogUrl, expectedCanonical, route);
    assert.equal(twitterTitle, title, route);
    assert.equal(twitterDescription, description, route);
    assert.doesNotMatch(html, /<meta name="robots"[^>]*noindex/i, `${route} should stay indexable`);
  }
});

test('sitemap URLs equal prerendered indexable public routes', () => {
  const xml = readFileSync('public/sitemap.xml', 'utf8');
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.doesNotMatch(xml, /#\//);
  const locs = sitemapLocs();
  const expected = publicRoutes().map((route) => (route === '/' ? 'https://spaceeggz.com/' : `https://spaceeggz.com${route}`));
  assert.deepEqual(locs, expected);
  for (const loc of locs) {
    assert.equal(loc.startsWith('https://spaceeggz.com'), true, loc);
    assert.equal(loc.includes('#'), false, loc);
    assert.equal(loc.endsWith('/') && loc !== 'https://spaceeggz.com/', false, loc);
    const route = loc === 'https://spaceeggz.com/' ? '/' : loc.slice('https://spaceeggz.com'.length);
    assert.equal(existsSync(publicFileFor(route)), true, loc);
  }
  for (const block of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    assert.match(block[1], /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  }
  const robots = readFileSync('public/robots.txt', 'utf8');
  assert.match(robots, /Sitemap:\s*https:\/\/spaceeggz.com\/sitemap.xml/);
});

test('homepage JSON-LD is valid and anchors the SpaceEggz entity', () => {
  const html = htmlFor('/');
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, 'missing JSON-LD');
  const data = JSON.parse(match[1]);
  const graph = data['@graph'];
  const website = graph.find((node) => node['@type'] === 'WebSite');
  const org = graph.find((node) => node['@type'] === 'Organization');
  assert.equal(website.name, 'SpaceEggz');
  assert.equal(website.url, 'https://spaceeggz.com/');
  assert.equal(org.name, 'SpaceEggz');
  assert.equal(org.legalName, 'Space Eggz LLC');
  assert.equal(org.url, 'https://spaceeggz.com/');
  assert.deepEqual(org.sameAs, [
    'https://github.com/WestRocky/spaceeggz',
    'https://x.com/west7lol',
    'https://www.youtube.com/@SpaceEggz-west7lol'
  ]);
  assert.equal(JSON.stringify(data).includes('Westley'), false);
  assert.equal(graph.some((node) => node['@type'] === 'Person'), false);
});

function assetResponse(pathname) {
  const file = pathname === '/' ? 'public/index.html' : `public${pathname}`;
  const indexFile = pathname.endsWith('.html') || pathname.includes('.')
    ? file
    : `public${pathname === '/' ? '/index.html' : `${pathname}/index.html`}`;
  const target = existsSync(file) && !pathname.endsWith('/') ? file : indexFile;
  if (!existsSync(target)) return new Response('missing', { status: 404 });
  const body = readFileSync(target);
  const type = target.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream';
  return new Response(body, { status: 200, headers: { 'content-type': type } });
}

function contextFor(path) {
  return {
    request: new Request(`https://spaceeggz.com${path}`),
    env: {
      ASSETS: {
        fetch: async (input) => {
          const href = typeof input === 'string' ? input : (input.url || input.href);
          return assetResponse(new URL(href, 'https://spaceeggz.com').pathname);
        }
      }
    },
    next: async () => new Response('next')
  };
}

test('Pages Function serves route-specific raw HTML and fail-closed redirects', async () => {
  for (const route of ['/', '/start-here', '/faq']) {
    const res = await onRequest(contextFor(route));
    assert.equal(res.status, 200, route);
    const html = await res.text();
    const expectedCanonical = route === '/' ? 'https://spaceeggz.com/' : `https://spaceeggz.com${route}`;
    assert.match(html, new RegExp(`rel="canonical" href="${expectedCanonical}"`));
    const description = attr(html, /<meta name="description" content="([^"]*)"/);
    assert.ok(description.length <= 160, route);
  }

  const start = await (await onRequest(contextFor('/start-here'))).text();
  const faq = await (await onRequest(contextFor('/faq'))).text();
  const home = await (await onRequest(contextFor('/'))).text();
  assert.match(start, /<title>Start Here — SpaceEggz<\/title>/);
  assert.match(faq, /<title>FAQ — SpaceEggz<\/title>/);
  assert.match(home, /<title>SpaceEggz — learn to build AI agents, then attack what you built<\/title>/);
  assert.notEqual(
    attr(start, /<title>([^<]*)<\/title>/),
    attr(faq, /<title>([^<]*)<\/title>/)
  );

  const slash = await onRequest(contextFor('/faq/'));
  assert.equal(slash.status, 301);
  assert.equal(new URL(slash.headers.get('location')).pathname, '/faq');

  const alias = await onRequest(contextFor('/rooms'));
  assert.equal(alias.status, 301);
  assert.equal(new URL(alias.headers.get('location')).pathname, '/learning-path');

  const missing = await onRequest(contextFor('/not-a-real-route'));
  assert.equal(missing.status, 404);
});
