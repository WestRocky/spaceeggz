import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import {
  rooms,
  curriculumHours,
  curriculumLabel,
  pageMeta,
  publicRoutes
} from '../public/js/data/rooms.config.js';

function loadLabs() {
  const sandbox = { window: { AgentBox: {} }, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/labs/labEngine.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.Labs;
}

function loadPlaybook() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

test('beginner labs stay interactive and hide answers until submit or hint', () => {
  const Labs = loadLabs();
  const agent = Labs.render('beginner-agent-loop');
  const tools = Labs.render('beginner-tool-call');
  const steps = Labs.render('beginner-step-loop');

  assert.match(agent, /data-beginner-trace="traceA"/);
  assert.match(agent, /data-beginner-trace="traceB"/);
  assert.match(agent, /Submit classification/);
  assert.doesNotMatch(agent, /Mark Trace A as a chat turn/);
  assert.doesNotMatch(agent, /Mark Trace A as a chat turn/);
  assert.doesNotMatch(agent, /Trace A is a chat turn/);

  assert.match(tools, /data-beginner-tool="order"/);
  assert.match(tools, /Submit matches/);
  assert.doesNotMatch(tools, /The matching proposal is/);
  assert.doesNotMatch(tools, /lookup_order\(\{ order_id: "A19" \}\)/);

  assert.match(steps, /data-beginner-move="up"/);
  assert.match(steps, /Submit order/);
  assert.doesNotMatch(steps, /Correct\. Look up order A19/);
  const first = steps.indexOf('Reply with the decision and stop');
  const lookup = steps.indexOf('Look up order A19');
  assert.ok(first >= 0 && lookup >= 0 && first < lookup, 'step lab must not start in the solved order');
});

test('beginner disclaimer and career template copy is room-specific', () => {
  const phase = readFileSync('public/js/roomPhase.js', 'utf8');
  assert.match(phase, /room\.disclaimer/);
  const data = loadPlaybook();
  const one = data.rooms.find((room) => room.id === 'beginner-01');
  const two = data.rooms.find((room) => room.id === 'beginner-02');
  const three = data.rooms.find((room) => room.id === 'beginner-03');
  assert.match(one.careerCard.resumeBullet, /chat turns versus agent loops/);
  assert.match(two.careerCard.resumeBullet, /typed tool call/);
  assert.match(three.careerCard.resumeBullet, /three-step agent loop/);
  assert.notEqual(one.careerCard.resumeBullet, two.careerCard.resumeBullet);
  assert.equal(rooms.find((room) => room.id === 'beginner-02').disclaimer.includes('tool calling'), true);
  assert.equal(rooms.find((room) => room.id === 'beginner-03').disclaimer.includes('multi-step agent loop'), true);
  assert.equal(one.durationLabel, '15m brief · 20–30m practice');
  assert.doesNotMatch(JSON.stringify(one.tasks), /Cosign/);
  assert.doesNotMatch(JSON.stringify(two.tasks), /Cosign/);
});

test('Study Bot guest demos match the live registry and drop legacy Room 05 names', () => {
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const room05 = rooms.find((room) => room.id === 'room-05');
  const room06 = rooms.find((room) => room.id === 'room-06');
  assert.equal(room05.title, 'Metered Model Routing & Cost Governance');
  assert.match(bot, /src\/metered_router\.py/);
  assert.match(bot, /artifacts\/eval_telemetry\.json/);
  assert.doesNotMatch(bot, /scorecard-5x5/);
  assert.doesNotMatch(bot, /TokenBudgetCircuitBreaker/);
  assert.doesNotMatch(bot, /Pre-Flight Drills/);
  assert.match(bot, /room-06-otel-observability/);
  assert.match(bot, /src\/observability_gate\.py/);
  assert.match(html, /data-study-preview="room-06-otel-observability"/);
  assert.match(html, /Room 05: Metered routing retry-storm and spend-cap blowout/);
  assert.equal(room06.title, 'Observability & CI/CD Eval Gates');
  assert.match(bot, /heldQuery/);
  assert.match(bot, /linkifyStudyText/);
});

test('per-route titles and canonicals are generated from the registry', () => {
  for (const route of publicRoutes()) {
    const meta = pageMeta(route);
    assert.ok(meta, route);
    const file = route === '/' ? 'public/index.html' : `public${route}/index.html`;
    assert.equal(existsSync(file), true, file);
    const html = readFileSync(file, 'utf8');
    const escapedTitle = meta.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    assert.match(html, new RegExp(`<title>${escapedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(html, new RegExp(`rel="canonical" href="${meta.canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.match(html, /property="og:image" content="https:\/\/spaceeggz.com\/og-card.png"/);
  }
  const home = readFileSync('public/index.html', 'utf8');
  assert.match(home, /"courseWorkload": "PT74H"/);
  assert.equal(curriculumHours().productionTotalHours[0], 74);
  assert.equal(curriculumHours().productionTotalHours[1], 93);
  assert.match(curriculumLabel(), /3 Beginner Lessons/);
});

test('sitemap lists every public registry route including rooms, pow, and legal pages', () => {
  const sitemap = readFileSync('public/sitemap.xml', 'utf8');
  for (const route of publicRoutes()) {
    const loc = `https://spaceeggz.com${route === '/' ? '/' : route}`;
    assert.match(sitemap, new RegExp(`<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>`));
    assert.match(sitemap, /<lastmod>/);
  }
  assert.match(sitemap, /\/field-manual/);
  assert.match(sitemap, /\/room\/09\/pow/);
  assert.match(sitemap, /\/privacy/);
  assert.match(sitemap, /\/terms/);
  assert.match(sitemap, /\/contact/);
});
