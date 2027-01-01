import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

test('public site files do not publish the personal name Westley', () => {
  const hits = [];
  for (const file of walk('public')) {
    const text = readFileSync(file);
    if (text.includes(Buffer.from('Westley')) || /westley/i.test(text.toString('utf8'))) {
      hits.push(file);
    }
  }
  assert.deepEqual(hits, []);
});

test('sitewide JSON-LD keeps Space Eggz LLC and the SpaceEggz brand without a founder Person', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const about = readFileSync('public/about/index.html', 'utf8');
  for (const page of [html, about]) {
    assert.match(page, /"@type": "WebSite"/);
    assert.match(page, /"@type": "Organization"/);
    assert.match(page, /"name": "SpaceEggz"/);
    assert.match(page, /"legalName": "Space Eggz LLC"/);
    assert.match(page, /"brand": "SpaceEggz"/);
    assert.doesNotMatch(page, /"founder"/);
    assert.doesNotMatch(page, /"@type": "Person"/);
  }
});
