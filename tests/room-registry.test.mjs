import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { rooms, project } from '../public/js/data/rooms.config.js';

test('canonical room registry checker passes for the repo surfaces', () => {
  const bare = spawnSync(process.execPath, ['scripts/check-room-registry.mjs'], { encoding: 'utf8' });
  assert.equal(bare.status, 0, bare.stderr || bare.stdout);
  const rooted = spawnSync(process.execPath, ['scripts/check-room-registry.mjs', '.'], { encoding: 'utf8' });
  assert.equal(rooted.status, 0, rooted.stderr || rooted.stdout);
  assert.match(rooted.stdout, /registry ok: 21 rooms/);
  assert.match(rooted.stdout, /ci-attested rooms: 10/);
});

test('playbook milestones use one registry title per room', () => {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  const titles = sandbox.window.AgentBox.DATA.milestones.map((item) => item.title);
  rooms.forEach((room) => {
    const expected = room.track === 'beginner' || room.track === 'builder'
      ? `${room.code}: ${room.title}`
      : `Room ${String(room.order).padStart(2, '0')}: ${room.title}`;
    assert.equal(titles.includes(expected), true, expected);
    assert.equal(project(room.id, 'milestone').title, `${room.code}: ${room.title}`);
  });
  assert.equal(titles.some((title) => title.includes('n8n fail-closed approval gate')), false);
  assert.equal(titles.some((title) => title.includes('Eval scorecard across 2 to 3 models')), false);
});

test('index.html loads the registry module before playbook consumers', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /<script type="module" src="\/js\/data\/rooms\.config\.js"><\/script>/);
  const boot = readFileSync('public/js/homeBoot.js', 'utf8');
  assert.ok(html.indexOf('/js/data/rooms.config.js') < html.indexOf('/js/homeBoot.js'));
  assert.ok(boot.indexOf('/js/roomIdentity.js') < boot.indexOf('/js/data/playbookData.js'));
});
