import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

test('public hosts exactly one 32-hex IndexNow key file whose content equals its stem', () => {
  const files = readdirSync('public').filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
  assert.equal(files.length, 1, `expected exactly one 32-hex IndexNow key file, found ${files.join(', ') || 'none'}`);
  const name = files[0];
  const stem = name.slice(0, -4);
  const body = readFileSync(join('public', name), 'utf8');
  assert.equal(body === stem || body === `${stem}\n`, true, 'key file content must equal the filename stem');
  const sitemap = readFileSync('public/sitemap.xml', 'utf8');
  assert.equal(sitemap.includes(name), false, 'sitemap must not list the IndexNow key file');
  assert.equal([...sitemap.matchAll(/<loc>/g)].length, 51);
});

test('indexnow workflow is dispatch-only, least-privilege, and uses no actions', () => {
  const yaml = readFileSync('.github/workflows/indexnow.yml', 'utf8');
  assert.match(yaml, /^permissions:\s*\{\}\s*$/m);
  assert.equal(/^\s*uses:/m.test(yaml), false);
  assert.match(yaml, /group:\s*indexnow-production/);
  assert.match(yaml, /cancel-in-progress:\s*true/);
  assert.match(yaml, /^on:\s*\n\s*workflow_dispatch:\s*$/m);
  assert.equal(/^\s*push:/m.test(yaml), false);
  assert.equal(/sleep\s+90/.test(yaml), false);
  assert.match(yaml, /INDEXNOW_KEY:\s*\$\{\{\s*secrets\.INDEXNOW_KEY\s*\}\}/);
});
