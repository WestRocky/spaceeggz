import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05'];

const ROOM_02_CARD = {
  heading: 'Career Translation // Proof of Work',
  resumeBullet:
    'Engineered fail-closed CI/CD evaluation harnesses and OpenTelemetry cost-attribution tracing for tool-using LLM agents, automatically blocking prompt regressions below 95% accuracy and enforcing $0.05/run budget caps.',
  interviewQuestion:
    'How do you prevent a minor system-prompt edit from silently breaking JSON schemas or weakening prompt-injection defenses in production?',
  interviewTalkingPoints: [
    'Maintain a version-controlled golden + adversarial eval suite (25–50+ realistic cases) in Git.',
    'Run deterministic schema checks and injection tests automatically inside GitHub Actions on every pull request.',
    'Configure a fail-closed merge gate (≥ 95% pass rate) so regressions block deployment before reaching users.',
    'Pair CI gates with OpenTelemetry/Langfuse span tracing and workflow_id cost tagging to catch runtime anomalies.'
  ]
};

function loadAgentBox() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/careerCard.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

test('all 6 rooms expose a valid careerCard with 4 talking points', () => {
  const AgentBox = loadAgentBox();
  const rooms = Array.from(AgentBox.DATA.rooms);
  assert.equal(rooms.length, 6);
  assert.deepEqual(rooms.map((room) => room.id), ROOM_IDS);

  for (const room of rooms) {
    assert.equal(AgentBox.isValidCareerCard(room.careerCard), true, `${room.id} careerCard`);
    assert.equal(room.careerCard.interviewTalkingPoints.length, 4);
    assert.equal(typeof room.careerCard.heading, 'string');
    assert.ok(room.careerCard.resumeBullet.length > 40, `${room.id} resume bullet is too short`);
    assert.ok(room.careerCard.interviewQuestion.length > 20, `${room.id} interview question is too short`);
  }
});

test('Room 02 careerCard matches the exact resume bullet and talking points', () => {
  const AgentBox = loadAgentBox();
  const room = AgentBox.DATA.rooms.find((item) => item.id === 'room-02');
  assert.ok(room);
  assert.equal(room.careerCard.heading, ROOM_02_CARD.heading);
  assert.equal(room.careerCard.resumeBullet, ROOM_02_CARD.resumeBullet);
  assert.equal(room.careerCard.interviewQuestion, ROOM_02_CARD.interviewQuestion);
  assert.deepEqual(Array.from(room.careerCard.interviewTalkingPoints), ROOM_02_CARD.interviewTalkingPoints);
});

test('career card markup renders below the room lectures section', () => {
  const AgentBox = loadAgentBox();
  const app = readFileSync('public/js/app.js', 'utf8');
  const workspace = app.slice(app.indexOf('function renderRoomWorkspace'), app.indexOf('VIEW 4:'));
  const videosAt = workspace.indexOf('renderRoomVideosSection');
  const careerAt = workspace.indexOf('renderCareerCard');
  assert.ok(videosAt > -1, 'room workspace should still render lectures');
  assert.ok(careerAt > videosAt, 'career card should render after Recommended Lectures & Talks');

  for (const room of AgentBox.DATA.rooms) {
    const html = AgentBox.renderCareerCard(room);
    assert.match(html, /<details class="career-card"/);
    assert.match(html, /<summary class="career-card-summary">/);
    assert.match(html, /Resume &amp; Interview Translation Card/);
    assert.match(html, /class="career-card-tag">HIGH-SALARY PREP</);
    assert.match(html, /Resume Bullet \(Copy &amp; Customize\)/);
    assert.match(html, /<blockquote class="career-quote"/);
    assert.match(html, new RegExp(escapeHtml(room.careerCard.resumeBullet).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(html, /Mock Interview Question/);
    assert.match(html, /class="career-question"/);
    assert.match(html, /class="career-points"/);
    assert.equal([...html.matchAll(/<li>/g)].length, 4);
  }

  const room02 = AgentBox.DATA.rooms.find((item) => item.id === 'room-02');
  const room02Html = AgentBox.renderCareerCard(room02);
  assert.match(room02Html, /<code>workflow_id<\/code>/);
});

test('Copy Bullet button is wired to the clipboard with fallback and Copied feedback', () => {
  const AgentBox = loadAgentBox();
  const room = AgentBox.DATA.rooms.find((item) => item.id === 'room-02');
  const html = AgentBox.renderCareerCard(room);
  assert.match(html, /data-copy-career-bullet/);
  assert.match(html, />\s*Copy Bullet\s*</);

  const cardJs = readFileSync('public/js/careerCard.js', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(cardJs, /navigator\.clipboard\.writeText/);
  assert.match(cardJs, /document\.execCommand\('copy'\)/);
  assert.match(cardJs, /Copied ✓/);
  assert.match(app, /bindCareerCard/);

  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.career-card \{/);
  assert.match(css, /\.career-card-summary \{/);
  assert.match(css, /\.career-card-tag \{/);
  assert.match(css, /\.career-card-body \{/);
  assert.match(css, /\.career-block h4 \{/);
  assert.match(css, /\.career-quote \{/);
  assert.match(css, /::-webkit-details-marker/);
});
