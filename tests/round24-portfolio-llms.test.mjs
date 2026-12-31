import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pageMeta, publicRoutes } from '../public/js/data/rooms.config.js';

const EXAMPLE_TITLE = 'Example completion record — SpaceEggz';
const EXAMPLE_DESCRIPTION = "Example of the site's own capstone proof run, not a learner, and how optional public SpaceEggz profiles list only server-verified completions.";

function htmlFor(route) {
  return readFileSync(route === '/' ? 'public/index.html' : `public${route}/index.html`, 'utf8');
}

function sitemapLocs() {
  const xml = readFileSync('public/sitemap.xml', 'utf8');
  return [...xml.matchAll(/<loc>https:\/\/spaceeggz\.com([^<]*)<\/loc>/g)].map((match) => match[1] || '/');
}

function llmsSitePaths() {
  const llms = readFileSync('public/llms.txt', 'utf8');
  return [...llms.matchAll(/https:\/\/spaceeggz\.com(\/[^\s)\]·]*)?/g)].map((match) => {
    const path = match[1] || '/';
    return path.replace(/\/+$/, '') || '/';
  });
}

function publicFileFor(route) {
  if (route === '/') return 'public/index.html';
  return `public${route}/index.html`;
}

test('signed-out /portfolio stays indexable and describes the public example record', () => {
  const meta = pageMeta('/portfolio');
  assert.equal(meta.title, EXAMPLE_TITLE);
  assert.equal(meta.description, EXAMPLE_DESCRIPTION);
  assert.doesNotMatch(meta.title, /settings/i);
  assert.doesNotMatch(meta.description, /settings/i);
  assert.match(meta.description, /capstone proof run, not a learner/);
  assert.match(meta.description, /server-verified completions/);

  const html = htmlFor('/portfolio');
  assert.match(html, new RegExp(`<title>${EXAMPLE_TITLE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
  assert.match(html, new RegExp(`<meta name="description" content="${EXAMPLE_DESCRIPTION.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.doesNotMatch(html, /Public portfolio settings/);
  assert.doesNotMatch(html, /<meta name="robots"[^>]*noindex/i);
  assert.match(html, /data-example-completion-record/);
  assert.match(html, /Example: the site's own capstone proof run, not a learner\./);
  assert.match(html, /Verified build, not a certification\./);

  const home = htmlFor('/');
  assert.match(home, /href="\/portfolio"[^>]*>View example completion record/);
});

test('sitemap keeps /portfolio, omits llms.txt and public /u/ profiles', () => {
  const locs = sitemapLocs();
  assert.equal(locs.includes('/portfolio'), true);
  assert.equal(locs.includes('/llms.txt'), false);
  assert.equal(locs.some((loc) => loc === '/u' || loc.startsWith('/u/')), false);
  for (const route of publicRoutes()) {
    const loc = route === '/' ? '/' : route;
    assert.equal(locs.includes(loc), true, `sitemap missing ${loc}`);
  }
  const sitemap = readFileSync('public/sitemap.xml', 'utf8');
  assert.doesNotMatch(sitemap, /llms\.txt/);
  assert.doesNotMatch(sitemap, /\/u\//);
});

test('llms.txt lists only existing public routes and current public sections', () => {
  const llms = readFileSync('public/llms.txt', 'utf8');
  const robots = readFileSync('public/robots.txt', 'utf8');
  const routes = new Set(publicRoutes());
  const paths = [...new Set(llmsSitePaths())];

  assert.match(robots, /https:\/\/spaceeggz\.com\/llms\.txt/);
  assert.equal(paths.includes('/llms.txt'), false);
  assert.equal(paths.some((path) => path === '/u' || path.startsWith('/u/')), false);
  assert.doesNotMatch(llms, /Westley/i);
  assert.doesNotMatch(llms, /issues a certification|SpaceEggz certification|certificate of completion/i);
  assert.match(llms, /not a certification/);

  for (const path of paths) {
    assert.equal(routes.has(path), true, `llms.txt lists unknown route ${path}`);
    assert.equal(existsSync(publicFileFor(path)), true, `llms.txt route ${path} has no prerendered page`);
  }

  for (const path of ['/portfolio', '/privacy', '/terms', '/contact', '/operator/reference', '/about', '/faq']) {
    assert.equal(paths.includes(path), true, `llms.txt missing public section ${path}`);
  }
  assert.match(llms, /Example completion record/);
  assert.match(llms, /Example portfolio/);
});
