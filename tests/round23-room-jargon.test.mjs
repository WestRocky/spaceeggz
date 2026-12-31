import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  roomTask3PlainLabel,
  room03HitlGloss,
  room01NfkcGloss,
  room01BidiGloss,
  room07RecallAt3Gloss,
  room07MrrGloss,
  room08NhiGloss,
  room08SeccompGloss,
  room08ImdsGloss,
  roomJargonGlossFor
} from '../public/js/data/rooms.config.js';
import { loadRoomPageCopy } from './helpers/load-room-page-copy.mjs';

const {
  room02RugPullGloss,
  room05Status429Gloss,
  room05RetryAfterGloss,
  room05FrontierGloss,
  roomPageJargonGlossFor
} = loadRoomPageCopy();

const ROOM_IDS = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09'];

const GLOSSES = [
  { route: '/room/03', glosses: [room03HitlGloss] },
  { route: '/room/01', glosses: [room01NfkcGloss, room01BidiGloss] },
  { route: '/room/02', glosses: [room02RugPullGloss] },
  { route: '/room/05', glosses: [room05Status429Gloss, room05RetryAfterGloss, room05FrontierGloss] },
  { route: '/room/07', glosses: [room07RecallAt3Gloss, room07MrrGloss] },
  { route: '/room/08', glosses: [room08NhiGloss, room08SeccompGloss, room08ImdsGloss] }
];

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let from = 0;
  while (from <= haystack.length) {
    const index = haystack.indexOf(needle, from);
    if (index === -1) break;
    count += 1;
    from = index + needle.length;
  }
  return count;
}

function loadPlaybook() {
  const sandbox = { window: { AgentBox: {} }, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

test('room jargon glosses are accurate and appear once in prerendered HTML', () => {
  assert.equal(room03HitlGloss, 'HITL (human-in-the-loop) means a person must approve the action before it runs.');
  assert.match(room01NfkcGloss, /Unicode Normalization Form KC/);
  assert.match(room01NfkcGloss, /compatibility composition/);
  assert.doesNotMatch(room01NfkcGloss, /folds look-alike characters into a standard form/);
  assert.match(room01BidiGloss, /bidirectional text controls/);
  assert.match(room07RecallAt3Gloss, /top 3/);
  assert.match(room07MrrGloss, /mean reciprocal rank/);
  assert.match(room08NhiGloss, /non-human identity/);
  assert.match(room08NhiGloss, /workload identity and service credentials/);
  assert.match(room08SeccompGloss, /Linux kernel filter/);
  assert.match(room08SeccompGloss, /system calls/);
  assert.match(room08ImdsGloss, /instance metadata service/);
  assert.match(room08ImdsGloss, /hand out credentials/);
  assert.match(room02RugPullGloss, /reviewed MCP tool spec after approval/);
  assert.match(room02RugPullGloss, /schema, a default, a description, or the server version/);
  assert.match(room05Status429Gloss, /HTTP status for too many requests/);
  assert.match(room05RetryAfterGloss, /how long to wait/);
  assert.match(room05FrontierGloss, /frontier-reasoning/);
  assert.match(room05FrontierGloss, /small-fast/);

  for (const { route, glosses } of GLOSSES) {
    const page = decode(htmlFor(route));
    const glossAt = page.indexOf('data-room-jargon-gloss');
    assert.ok(glossAt >= 0, `${route} is missing the jargon gloss`);
    for (const gloss of glosses) {
      assert.equal(countOccurrences(page, gloss), 1, `${route} prerender count for ${gloss}`);
      assert.ok(page.indexOf(gloss) > page.indexOf('<h1>'), `${route} gloss must follow the title`);
    }
    const roomId = `room-${route.slice(-2)}`;
    const combined = roomJargonGlossFor(roomId) || roomPageJargonGlossFor(roomId);
    assert.equal(countOccurrences(page, combined), 1);
  }

  assert.equal(countOccurrences(decode(htmlFor('/room/00')), room03HitlGloss), 0);
  assert.equal(countOccurrences(decode(htmlFor('/room/02')), room01NfkcGloss), 0);
});

test('security room Task 3 labels are plain and keep the CI attestation gate', () => {
  assert.equal(roomTask3PlainLabel, 'Task 3: submit your GitHub Actions run URL');
  const playbook = loadPlaybook();
  for (const n of ROOM_IDS) {
    const room = playbook.rooms.find((item) => item.id === `room-${n}`);
    assert.equal(room.tasks[2].title, roomTask3PlainLabel, `room-${n} playbook title`);
    assert.equal(room.tasks[2].id, `r${n}-t3`);
    assert.equal(room.tasks[2].questions[0].id, `r${n}-t3-pow`);
    const page = decode(htmlFor(`/room/${n}`));
    assert.equal(countOccurrences(page, roomTask3PlainLabel), 1, `room-${n} prerender label`);
    assert.match(page, /CI attestation gate/);
    assert.doesNotMatch(page, /Task 3: CI-Gated Proof of Work/);
    const labelAt = page.indexOf(roomTask3PlainLabel);
    const gateAt = page.indexOf('CI attestation gate', labelAt);
    assert.ok(labelAt >= 0 && gateAt > labelAt, `room-${n} keeps the CI attestation gate after the Task 3 label`);
  }
});

test('JS-on room renderer and labs use the same glosses and Task 3 labels', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /roomPageJargonGlossHtml|roomJargonGlossHtml/);
  for (const n of ROOM_IDS) {
    const lab = readFileSync(`public/js/room${n}Lab.js`, 'utf8');
    assert.match(lab, /Task 3: submit your GitHub Actions run URL/);
    assert.doesNotMatch(lab, /<h3>Task 3: CI-Gated Proof of Work/);
  }
});
