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

test('public assets do not ship answerIndex or digest answer keys', () => {
  const files = walk('public');
  const hits = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (text.includes('answerIndex')) hits.push(`${file}: answerIndex`);
    if (/ROOM\d\d-VERIFIED:/.test(text)) hits.push(`${file}: ROOM digest literal`);
    if (text.includes('EXPECTED_DIGEST')) hits.push(`${file}: EXPECTED_DIGEST`);
  }
  assert.deepEqual(hits, []);
});
