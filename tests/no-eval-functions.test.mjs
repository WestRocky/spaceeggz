import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

test('functions/ does not use eval or new Function', () => {
  const hits = [];
  for (const file of walk('functions')) {
    const text = readFileSync(file, 'utf8');
    if (/\bnew Function\b/.test(text)) hits.push(`${file}: new Function`);
    if (/\beval\s*\(/.test(text)) hits.push(`${file}: eval(`);
  }
  assert.deepEqual(hits, []);
});
