import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test('public sources contain no DRILL, Pillar, or Grok Bot study-plan copy', () => {
  const hits = [];
  for (const file of walk(path.join(ROOT, 'public'))) {
    const text = fs.readFileSync(file, 'utf8');
    for (const needle of ['DRILL ', 'Pillar ', 'Grok Bot']) {
      if (text.includes(needle)) hits.push(path.relative(ROOT, file) + ': ' + needle);
    }
  }
  assert.deepEqual(hits, []);
});

test('DRILL-CHECKPOINT tokens remain intact', () => {
  const playbook = fs.readFileSync(path.join(ROOT, 'public/js/data/playbookData.js'), 'utf8');
  assert.match(playbook, /ROOM01-VERIFIED:[0-9a-f]{12}/);
  assert.match(playbook, /ROOM04-VERIFIED:[0-9a-f]{12}/);
  const engine = fs.readFileSync(path.join(ROOT, 'public/js/labs/labEngine.js'), 'utf8');
  assert.match(engine, /DRILL-CHECKPOINT/);
});
