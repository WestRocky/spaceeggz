import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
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
  room00JsonlGloss,
  room02RugPullGloss,
  room03HmacGloss,
  room03Ed25519Gloss,
  room03NonceGloss,
  room03TtlGloss,
  room03ToctouGloss,
  room04ConfusedDeputyGloss,
  room05Status429Gloss,
  room05RetryAfterGloss,
  room05FrontierGloss,
  room06OpenTelemetryGloss,
  room06ScrubGloss,
  room06PiiGloss,
  room07AclGloss,
  room07RagGloss,
  room07AuthzGloss,
  room07RbacGloss,
  room07HmacGloss,
  room08McpGloss,
  room08RbacGloss,
  room08ConfusedDeputyGloss,
  room08ToctouGloss,
  room08OidcSpiffeGloss,
  room09IdempotencyKeyGloss,
  room09JitteredBackoffGloss,
  room09CircuitBreakerGloss,
  room09DeadLetterQueueGloss,
  room09Status429Gloss,
  room09RetryAfterGloss,
  roomPageJargonGlossFor,
  roomCombinedJargonGlossFor
} = loadRoomPageCopy();

const ROOM_IDS = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09'];

const GLOSSES = [
  { route: '/room/00', glosses: [room00JsonlGloss] },
  { route: '/room/01', glosses: [room01NfkcGloss, room01BidiGloss] },
  { route: '/room/02', glosses: [room02RugPullGloss] },
  {
    route: '/room/03',
    glosses: [room03HitlGloss, room03HmacGloss, room03Ed25519Gloss, room03NonceGloss, room03TtlGloss, room03ToctouGloss]
  },
  { route: '/room/04', glosses: [room04ConfusedDeputyGloss] },
  { route: '/room/05', glosses: [room05Status429Gloss, room05RetryAfterGloss, room05FrontierGloss] },
  { route: '/room/06', glosses: [room06OpenTelemetryGloss, room06ScrubGloss, room06PiiGloss] },
  {
    route: '/room/07',
    glosses: [room07RecallAt3Gloss, room07MrrGloss, room07AclGloss, room07RagGloss, room07AuthzGloss, room07RbacGloss, room07HmacGloss]
  },
  {
    route: '/room/08',
    glosses: [
      room08NhiGloss,
      room08SeccompGloss,
      room08ImdsGloss,
      room08McpGloss,
      room08RbacGloss,
      room08ConfusedDeputyGloss,
      room08ToctouGloss,
      room08OidcSpiffeGloss
    ]
  },
  {
    route: '/room/09',
    glosses: [
      room09IdempotencyKeyGloss,
      room09JitteredBackoffGloss,
      room09CircuitBreakerGloss,
      room09DeadLetterQueueGloss,
      room09Status429Gloss,
      room09RetryAfterGloss
    ]
  }
];

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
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

test('round 34 glosses match room usage and stay technically accurate', () => {
  assert.match(room03HmacGloss, /keyed hash/);
  assert.match(room03HmacGloss, /shared secret/);
  assert.match(room03HmacGloss, /message authentication code, not a public-key signature/);
  assert.doesNotMatch(room03HmacGloss, /HMAC is a public-key/);
  assert.match(room03Ed25519Gloss, /public-key digital signature algorithm/);
  assert.match(room03NonceGloss, /used once/);
  assert.match(room03NonceGloss, /cannot be replayed/);
  assert.match(room03TtlGloss, /how long the approval stays valid/);
  assert.match(room04ConfusedDeputyGloss, /holds more privilege/);
  assert.match(room04ConfusedDeputyGloss, /less-privileged party/);
  assert.match(room04ConfusedDeputyGloss, /planner, worker, and reviewer graph/);
  assert.doesNotMatch(room04ConfusedDeputyGloss, /trusted agent that acts on untrusted input/);
  assert.match(room06OpenTelemetryGloss, /traces, metrics, and logs/);
  assert.match(room06OpenTelemetryGloss, /one timed step in a trace/);
  assert.match(room06ScrubGloss, /remove or redact secrets and PII/);
  assert.match(room06ScrubGloss, /before it is exported or stored/);
  assert.match(room07AclGloss, /access control list/);
  assert.match(room07AclGloss, /tenant, role, and clearance/);
  assert.match(room09IdempotencyKeyGloss, /duplicate delivery is a no-op/);
  assert.match(room09JitteredBackoffGloss, /grow and include randomness/);
  assert.match(room09JitteredBackoffGloss, /lockstep/);
  assert.match(room09JitteredBackoffGloss, /Retry-After/);
  assert.match(room09CircuitBreakerGloss, /consecutive upstream failures/);
  assert.match(room09DeadLetterQueueGloss, /will not be retried automatically/);
  assert.match(room09DeadLetterQueueGloss, /DLQ/);

  const room03 = decode(htmlFor('/room/03'));
  assert.match(room03, /HMAC\/Ed25519-signed/);
  assert.match(room03, /single-use nonces/);
  assert.match(room03, /TTLs/);
  const room04 = decode(htmlFor('/room/04'));
  assert.match(room04, /confused deputy/);
  const room06 = decode(htmlFor('/room/06'));
  assert.match(room06, /Scrub OpenTelemetry spans/);
  assert.match(room06, /redacting secrets or PII/);
  const room07 = decode(htmlFor('/room/07'));
  assert.match(room07, /ACLs/);
  const room09 = decode(htmlFor('/room/09'));
  assert.match(room09, /idempotency keys/);
  assert.match(room09, /jittered backoff/);
  assert.match(room09, /circuit breaker/);
  assert.match(room09, /dead-letter queue/);
});

test('each room gloss renders once in prerendered HTML and keeps earlier glosses', () => {
  for (const { route, glosses } of GLOSSES) {
    const page = decode(htmlFor(route));
    const roomId = `room-${route.slice(-2)}`;
    assert.equal(countOccurrences(page, `data-room-jargon-gloss="${roomId}"`), 1, `${route} gloss marker`);
    for (const gloss of glosses) {
      assert.equal(countOccurrences(page, gloss), 1, `${route} prerender count for ${gloss}`);
      assert.ok(page.indexOf(gloss) > page.indexOf('<h1>'), `${route} gloss must follow the title`);
    }
    const combined = roomCombinedJargonGlossFor(roomId);
    assert.equal(combined, [roomJargonGlossFor(roomId), roomPageJargonGlossFor(roomId)].filter(Boolean).join(' '));
    assert.equal(countOccurrences(page, combined), 1, `${route} combined gloss`);
  }

  assert.equal(countOccurrences(decode(htmlFor('/room/02')), room02RugPullGloss), 1);
  assert.equal(countOccurrences(decode(htmlFor('/room/03')), room03HitlGloss), 1);
  assert.equal(countOccurrences(decode(htmlFor('/room/05')), room05FrontierGloss), 1);
  assert.equal(countOccurrences(decode(htmlFor('/room/07')), room07RecallAt3Gloss), 1);
  assert.equal(countOccurrences(decode(htmlFor('/room/08')), room08NhiGloss), 1);
  assert.equal(countOccurrences(decode(htmlFor('/room/01')), room03HmacGloss), 0);
  assert.equal(countOccurrences(decode(htmlFor('/room/04')), room03HmacGloss), 0);
});

test('round 33 scope and Builds on lines stay once on every room prerender', () => {
  for (const n of ROOM_IDS) {
    const page = decode(htmlFor(`/room/${n}`));
    assert.equal(countOccurrences(page, 'data-room-scope="room-' + n + '"'), 1, `room-${n} scope`);
    assert.equal(countOccurrences(page, 'data-room-builds-on="room-' + n + '"'), 1, `room-${n} Builds on`);
    assert.equal(countOccurrences(page, 'data-room-jargon-gloss="room-' + n + '"'), 1, `room-${n} gloss`);
  }
  assert.match(readFileSync('public/terms/index.html', 'utf8'), /December 30, 2026/);
  assert.match(readFileSync('public/privacy/index.html', 'utf8'), /December 31, 2026/);
});

test('JS renderers still emit one gloss block from the same helpers', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  assert.match(app, /roomPageJargonGlossHtml/);
  assert.match(prerender, /roomPageJargonGlossHtml/);
  assert.match(prerender, /roomJargonGlossFor/);
});
