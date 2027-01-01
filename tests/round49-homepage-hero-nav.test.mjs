import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homepageSeo, homepageValueLine } from '../public/js/data/rooms.config.js';

const HERO_H1 = 'Free. Learn to build AI agents, then attack what you built.';
const OLD_H1 = 'Learn to build AI agents, then attack them.';
const OLD_VALUE_LEAD = 'Free. Learn to build AI agents, then attack what you built.';
const NAV_MANUAL = 'Manual';
const EXAMPLE_SENTENCE = 'No public example run is published yet';
const CERT_LINE = 'Control Mapping Targets only — not a certification';

function htmlFor(route) {
  return readFileSync(route === '/' ? 'public/index.html' : `public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function textOf(html) {
  return decode(String(html || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let from = 0;
  while (from <= haystack.length) {
    const index = haystack.indexOf(needle, from);
    if (index === -1) break;
    count += 1;
    from = index + needle.length;
  }
  return count;
}

test('FAQ already states SpaceEggz is free, so the hero may say Free', () => {
  const faq = decode(htmlFor('/faq'));
  assert.match(faq, /Is SpaceEggz free\?/);
  assert.match(faq, /Yes\. The rooms on spaceeggz\.com are free to use/);
});

test('homepage hero keeps one tagline, the BEGINNER-01 CTA, and matching SEO titles', () => {
  const seo = homepageSeo();
  const index = decode(htmlFor('/'));
  const main = index.slice(index.indexOf('<main'), index.indexOf('</main>'));
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.equal(seo.h1, HERO_H1);
  assert.equal(seo.title, 'SpaceEggz — learn to build AI agents, then attack what you built');
  assert.match(index, /<title>SpaceEggz — learn to build AI agents, then attack what you built<\/title>/);
  assert.match(index, /property="og:title" content="SpaceEggz — learn to build AI agents, then attack what you built"/);
  assert.match(index, /name="twitter:title" content="SpaceEggz — learn to build AI agents, then attack what you built"/);
  assert.equal(countOccurrences(main, `<h1>${HERO_H1}</h1>`), 1);
  assert.equal(main.includes(OLD_H1), false);
  assert.equal(homepageValueLine.startsWith(OLD_VALUE_LEAD), false);
  assert.equal(countOccurrences(textOf(main), HERO_H1), 1);
  assert.equal(countOccurrences(textOf(main), homepageValueLine), 1);
  assert.match(main, /data-homepage-start-line>Start with BEGINNER-01\./);
  assert.match(main, /<a class="btn btn-primary" href="\/beginner\/01"[^>]*>Enter BEGINNER-01 →<\/a>/);
  assert.equal(app.includes(`<h1>${HERO_H1}</h1>`), true);
  assert.equal(app.includes(OLD_H1), false);
  assert.equal(app.includes(homepageValueLine), true);
  assert.match(index, /<span class="brand-sub">SpaceEggz<\/span>/);
  assert.equal(index.includes('1% OPS'), false);
  assert.match(index, /aria-label="Home"/);
  assert.match(index, />\s*<span class="nav-icon">◈<\/span> Home/);
});

test('primary nav uses Home and Manual, and the Manual page H1/title match the nav', () => {
  const index = htmlFor('/');
  const nav = index.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)[0];
  assert.match(nav, /data-view="dashboard"[^>]*aria-label="Home"/);
  assert.match(nav, /data-view="codex"[^>]*aria-label="Manual"[^>]*>\s*<span class="nav-icon">★<\/span> Manual/);
  assert.equal(nav.includes('Command HQ'), false);
  assert.equal(nav.includes('Field Manual'), false);
  assert.equal(countOccurrences(nav, '> Manual'), 1);
  const manual = htmlFor('/field-manual');
  assert.match(manual, /<title>Manual — SpaceEggz<\/title>/);
  assert.match(manual, /<h1>Manual<\/h1>/);
  assert.match(manual, /rel="canonical" href="https:\/\/spaceeggz.com\/field-manual"/);
  assert.equal(htmlFor('/faq').includes('aria-label="Manual"'), true);
  assert.match(readFileSync('public/js/app.js', 'utf8'), /<h1>Manual<\/h1>/);
  assert.match(readFileSync('public/terms/index.html', 'utf8'), /Space Eggz LLC \(Colorado, USA\)/);
});

test('homepage JS budget shrinks, example-run counts, certification line, and public name guard stay unchanged', () => {
  const home = ['/js/data/rooms.config.js', '/js/homeBoot.js', '/js/modals.js', '/js/auth.js'];
  const bytes = home.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(bytes, 119881);
  assert.ok(bytes < 120000, `homepage JS is ${bytes} bytes`);
  const boot = readFileSync('public/js/homeBoot.js', 'utf8');
  const eagerBlock = boot.slice(boot.indexOf('HOME_SCRIPTS'), boot.indexOf('const loaded'));
  const eager = [...eagerBlock.matchAll(/src: '([^']+)'/g)].map((match) => match[1]);
  const afterBoot = bytes + eager.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(afterBoot, 419654);
  assert.ok(afterBoot < 420000, `homepage JS after boot is ${afterBoot} bytes`);
  assert.equal(countOccurrences(htmlFor('/builder/03'), EXAMPLE_SENTENCE), 1);
  assert.equal(countOccurrences(htmlFor('/builder/live'), EXAMPLE_SENTENCE), 1);
  assert.match(htmlFor('/capstone'), new RegExp(CERT_LINE));
  assert.equal(readFileSync('public/js/data/rooms.config.js', 'utf8').includes('Westley'), false);
});
