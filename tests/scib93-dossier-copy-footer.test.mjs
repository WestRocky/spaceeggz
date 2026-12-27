import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Command HQ and Foundations pre-flight notice say Example portfolio instead of Public Dossier', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const foundations = readFileSync('public/js/foundations.js', 'utf8');
  assert.ok(app.includes('Review CI-verified artifacts, live-model benchmarks, and control mappings in the Example portfolio, or work through all 10 fail-closed engineering labs in the Learning Path.'));
  assert.equal(app.includes('control mappings in the Public Dossier'), false);
  assert.ok(foundations.includes('It awards no XP, no badges, and no Example portfolio or Tier 1/Tier 2 attestation.'));
  assert.equal(foundations.includes('no Public Dossier or Tier 1/Tier 2 attestation'), false);
});

test('shared footer splits social/utility, portfolio/legal, and version rows without trailing middots', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');
  const footer = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)[0];

  const social = footer.match(/<div class="site-footer-group site-footer-group-social">([\s\S]*?)<\/div>/);
  const legal = footer.match(/<div class="site-footer-group site-footer-group-legal">([\s\S]*?)<\/div>/);
  assert.ok(social, 'social/utility group exists');
  assert.ok(legal, 'portfolio/legal group exists');
  assert.ok(footer.indexOf(social[0]) < footer.indexOf(legal[0]));

  const socialText = social[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(socialText, 'GitHub X.com YouTube Local state');
  assert.equal(social[1].includes('site-footer-sep'), false, 'social group has no middot separators');

  assert.match(legal[1], /^\s*<a href="#\/operator\/reference">Example portfolio<\/a>/);
  const pairs = [...legal[1].matchAll(/<span class="site-footer-pair"><span class="site-footer-sep" aria-hidden="true">·<\/span> <a href="([^"]+)">([^<]+)<\/a><\/span>/g)];
  assert.deepEqual(pairs.map((m) => [m[1], m[2]]), [
    ['#/privacy', 'Privacy Policy'],
    ['#/terms', 'Terms of Service'],
    ['#/contact', 'Contact & Support']
  ]);
  assert.equal((legal[1].match(/site-footer-sep/g) || []).length, 3);
  assert.equal((footer.match(/site-footer-sep/g) || []).length, 3, 'no separators outside the legal pairs');
  assert.match(footer, /<div class="site-footer-meta mono" data-repo-version>\s*<a href="https:\/\/github\.com\/WestRocky\/spaceeggz"[^>]*>spaceeggz v1\.0\.0<\/a> · MIT License\s*<\/div>/);

  assert.match(css, /\.site-footer-nav \{[^}]*flex-direction: column;/);
  assert.match(css, /\.site-footer-pair \{[^}]*white-space: nowrap;/);
});
