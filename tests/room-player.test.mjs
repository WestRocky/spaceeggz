import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_NUMS = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09'];

function loadPrimerModule() {
  const sandbox = { window: { AgentBox: {} } };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/roomPrimers.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('all 10 rooms keep the Orientation accordion, Simple Mental Model, and Field Glossary without the animated explainer', () => {
  const AgentBox = loadPrimerModule();
  assert.equal(AgentBox.ROOM_PLAYER_SCENES, undefined);
  assert.equal(AgentBox.initRoomPlayers, undefined);
  assert.equal(AgentBox.cleanupRoomPlayers, undefined);

  for (const roomNum of ROOM_NUMS) {
    const html = AgentBox.renderRoomPrimer(`room-${roomNum}`);
    assert.match(html, /<details class="room-primer">/);
    assert.match(html, roomNum === '00' ? /Mental Model &amp; Glossary/ : /Orientation &amp; Analogy/);
    assert.match(html, roomNum === '00' ? /Core Engineering Invariant/ : /Simple Mental Model/);
    assert.match(html, /Field Glossary/);
    assert.equal(html.includes('ab-player'), false, `room ${roomNum} omits .ab-player`);
    assert.equal(html.includes(`EXPLAINER // ROOM ${roomNum}`), false, `room ${roomNum} omits explainer header`);
    assert.equal(html.includes('AUTO-LOOP'), false, `room ${roomNum} omits AUTO-LOOP footer`);
    assert.equal(/SCENE\s+\d+\s*\/\s*\d+/.test(html), false, `room ${roomNum} omits scene counter`);
    assert.equal(html.includes('class="ab-prev"'), false);
    assert.equal(html.includes('class="ab-toggle"'), false);
    assert.equal(html.includes('class="ab-next"'), false);

    const bodyAt = html.indexOf('class="room-primer-body"');
    const modelAt = roomNum === '00' ? html.indexOf('Core Engineering Invariant') : html.indexOf('Simple Mental Model');
    const glossaryAt = html.indexOf('Field Glossary');
    assert.ok(bodyAt >= 0 && modelAt > bodyAt, `room ${roomNum} Simple Mental Model sits in the primer body`);
    assert.ok(glossaryAt > modelAt, `room ${roomNum} Field Glossary follows Simple Mental Model`);
  }
});

test('room render path no longer mounts or initializes the explainer player', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const primers = readFileSync('public/js/data/roomPrimers.js', 'utf8');
  assert.match(app, /renderRoomPrimer\(room\.id\)/);
  assert.equal(app.includes('initRoomPlayers'), false);
  assert.equal(app.includes('cleanupRoomPlayers'), false);
  assert.equal(primers.includes('ab-player'), false);
  assert.equal(primers.includes('ROOM_PLAYER_SCENES'), false);
  assert.equal(primers.includes('setInterval'), false);
  assert.equal(primers.includes('clearInterval'), false);
});

test('explainer player CSS is fully removed while primer accordion spacing stays intact', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.equal(css.includes('ANIMATED ROOM EXPLAINER PLAYER'), false);
  assert.equal(css.includes('.ab-player'), false);
  assert.equal(css.includes('.ab-stage'), false);
  assert.equal(css.includes('.ab-controls'), false);
  assert.equal(css.includes('@keyframes ab-float'), false);
  assert.match(css, /\/\* === AGENTBOX \/\/ ROOM PRIMER ACCORDION === \*\//);
  assert.match(css, /\.room-primer-body\s*\{/);
  assert.match(css, /\.room-primer-body > :first-child\s*\{[^}]*margin-top:\s*0;/s);
});
