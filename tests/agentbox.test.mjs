import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

test('AgentBox JS files have valid syntax', () => {
  const files = walk('public/agentbox').filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 6);
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${file}\n${result.stderr}`);
  }
});

test('AgentBox sources no longer contain personal identifiers', () => {
  const files = walk('public/agentbox');
  const banned = [
    /west\.personal@gmail\.com/i,
    /west-personal-gmail-grok-bot-tuesday/i,
    /west@agentbox/i,
    /\bWest\b/,
    /ThinkPad/i,
    /Mac mini/i,
    /Arch Linux Dell/i,
    /T480/
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.equal(pattern.test(text), false, `${file} still matches ${pattern}`);
    }
  }
});

test('playbook data still exposes 6 rooms and original flags', () => {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/agentbox/js/data/playbookData.js', 'utf8'), sandbox);
  const data = sandbox.window.AgentBox.DATA;
  assert.equal(data.rooms.length, 6);
  const flags = Array.from(data.rooms.flatMap((room) =>
    room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'flag').map((q) => q.answer))
  ));
  assert.deepEqual(flags, [
    'FLAG{1PCT_BUILD_BOUND_GOVERN}',
    'FLAG{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}',
    'FLAG{SKILL_MD_PORTABLE_ZERO_SECRETS}',
    'FLAG{N8N_EXTERNAL_GATE_FAILS_CLOSED}',
    'FLAG{TRIAD_SWARM_VERIFIED_ON_BUDGET}',
    'FLAG{HYGIENE_LOCKED_5X5_SCORECARD_PROVEN}'
  ]);
});

test('lab engine still mints the same flags and uses scrubbed n8n identifiers', () => {
  const engine = readFileSync('public/agentbox/js/labs/labEngine.js', 'utf8');
  for (const flag of [
    'FLAG{1PCT_BUILD_BOUND_GOVERN}',
    'FLAG{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}',
    'FLAG{SKILL_MD_PORTABLE_ZERO_SECRETS}',
    'FLAG{N8N_EXTERNAL_GATE_FAILS_CLOSED}',
    'FLAG{TRIAD_SWARM_VERIFIED_ON_BUDGET}',
    'FLAG{HYGIENE_LOCKED_5X5_SCORECARD_PROVEN}'
  ]) {
    assert.match(engine, new RegExp(flag.replace(/[{}]/g, '\\$&')));
  }
  assert.match(engine, /strictApprovedOperator/);
  assert.match(engine, /signer === 'Operator'/);
  assert.match(engine, /operator@example.com/);
  assert.match(engine, /operator-mail-sync-tuesday/);
  assert.match(engine, /Local GPU Node/);
  assert.match(engine, /Primary Workstation/);
  assert.match(engine, /Secondary Linux Node/);
});

test('homepage links to AgentBox from desktop nav, mobile menu, and lab section', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /cdn\.tailwindcss\.com/);
  assert.match(html, /id="mobileMenu"/);
  const matches = html.match(/href="\/agentbox\/"/g) || [];
  assert.ok(matches.length >= 4);
  assert.match(html, /id="lab"/);
});
