import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('public/index.html renders a global footer with the four exact href values', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /<footer class="site-footer"/);
  assert.match(html, /href="https:\/\/github\.com\/WestRocky"/);
  assert.match(html, /href="https:\/\/x\.com\/west7lol"/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/@SpaceEggz-west7lol"/);
  assert.match(html, /href="#\/operator\/reference"/);

  const footer = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/);
  assert.ok(footer, 'global footer is present in index.html');
  assert.match(footer[0], /href="https:\/\/github\.com\/WestRocky"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.match(footer[0], /href="https:\/\/x\.com\/west7lol"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.match(footer[0], /href="https:\/\/www\.youtube\.com\/@SpaceEggz-west7lol"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.match(footer[0], /href="#\/operator\/reference"/);
});
