import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

const TEXT_EXTS = new Set(['.html', '.js', '.css', '.md', '.svg', '.json', '.txt', '.mjs']);

test('shipped site files and functions contain no TryHackMe or HackTheBox branding', () => {
  const files = [...walk('public'), ...walk('functions')].filter((file) => TEXT_EXTS.has(extname(file)));
  assert.ok(files.length > 0);

  const banned = [
    /tryhackme/i,
    /hackthebox/i,
    /try hack me/i,
    /hack the box/i,
    /\bthm\b/i,
    /\bhtb\b/i
  ];

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.equal(pattern.test(text), false, `${file} still matches ${pattern}`);
    }
  }
});
