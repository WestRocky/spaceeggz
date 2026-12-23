import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_NUMS = ['00', '01', '02', '03', '04', '05', '06'];

const EXPECTED_SCENES = {
  '00': [
    ['🚶', 'The 99% (Tourists)', 'Stand outside the restaurant asking how to boil water, then walk away without ever serving a meal.'],
    ['👨‍🍳', 'The 1% (Operators)', 'Hire a kitchen crew, write strict recipes, and ship real dinner every single week.'],
    ['🛡️', 'Room 00 Protocol', 'Stop chatting with AI about cooking. Set a weekly rhythm—and never let food leave without your taste-test.']
  ],
  '01': [
    ['🥬', 'The Threat: Prompt Injection', 'A prankster hides a sticky note inside a lettuce crate ordering free steaks. Without a harness, the cook obeys.'],
    ['📋', 'The Harness', 'Give the cook a laminated order ticket (JSON schema), a budget cap, and a rule to halt if the fridge is empty (BLOCKED).'],
    ['🔍', 'Data != Commands', 'Two-layer checks verify every plate. Sticky notes from strangers are treated as data—never as orders.']
  ],
  '02': [
    ['📝', 'Rule of Two', "Don't re-explain the same job from scratch. Once a dish works twice, turn it into a reusable recipe card (SKILL.md)."],
    ['🔒', 'Secret Hygiene', 'Scrub alarm codes and personal details out of your notes before sharing—keep keys in a locked vault.'],
    ['⏭️', 'Skip if Unchanged', "If no new orders came in since last time, don't turn on the stove. Save tokens and noise."]
  ],
  '03': [
    ['⚠️', 'The Fail-Open Trap', "If your walkie-talkie dies, a fail-open kitchen says 'The boss didn't say no!' and issues a $10,000 refund anyway."],
    ['🔐', 'Fail-Closed Lock', "Strip the AI of the checkbook. Put a deterministic code lock on the register that stops unless it hears 'approved'."],
    ['🔌', 'Chaos Test', 'Unplug the phone line on purpose. Prove nothing leaves the kitchen until the approval channel is restored.']
  ],
  '04': [
    ['🧑‍🤝‍🧑', 'The Kitchen Brigade', 'Split the rush into three roles: Researcher (ingredients), Builder (cooking), and Verifier (plating inspection).'],
    ['📊', 'Shared State Board', 'A central whiteboard keeps all three synced with strict handoff rules so nobody invents facts.'],
    ['⏱️', 'Loop Prevention', "Set hard retry and spend timers so two confused cooks don't endlessly re-cook the same steak."]
  ],
  '05': [
    ['🏠', 'Local vs. Cloud', 'Prep private data locally on your own countertop (Ollama). Save the pricey commercial oven (frontier cloud) for complex dishes.'],
    ['🚪', 'Lock the Back Door', 'Bind local services to localhost/private LAN and isolate messy internet scraping inside a throwaway sandbox.'],
    ['📈', '5×5 Scorecard', 'Grade every model across 5 tasks × 5 runs so you know exactly who is fast, cheap, and reliable.']
  ],
  '06': [
    ['💥', 'The Silent Regression', "A well-meaning manager tweaks one 'friendly' word on the menu—and suddenly the kitchen breaks allergy rules."],
    ['📹', 'Tracing & Cost Tags', 'Install X-ray cameras (OpenTelemetry) over every stove and price-tag every onion by workflow_id.'],
    ['🤖', 'CI/CD Merge Gate', 'An automated inspector runs 25+ taste tests on every change and blocks any update scoring under 95%.']
  ]
};

function createFakeTimers() {
  let nextId = 1;
  const intervals = new Map();
  const timeouts = new Map();
  return {
    setInterval(fn, ms) {
      const id = nextId++;
      intervals.set(id, { fn, ms });
      return id;
    },
    clearInterval(id) {
      intervals.delete(id);
    },
    setTimeout(fn, ms) {
      const id = nextId++;
      timeouts.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timeouts.delete(id);
    },
    flushTimeouts() {
      const pending = [...timeouts.entries()];
      timeouts.clear();
      pending.forEach(([, timer]) => timer.fn());
    },
    tickIntervals(ms) {
      for (const timer of intervals.values()) {
        const steps = Math.max(1, Math.round(ms / timer.ms));
        for (let i = 0; i < steps; i++) timer.fn();
      }
    },
    activeCount() {
      return intervals.size + timeouts.size;
    },
    intervalCount() {
      return intervals.size;
    }
  };
}

function createClassList(el) {
  const set = new Set();
  return {
    add(name) { set.add(name); el.className = [...set].join(' '); },
    remove(name) { set.delete(name); el.className = [...set].join(' '); },
    contains(name) { return set.has(name); },
    toggle(name, force) {
      if (force === true) set.add(name);
      else if (force === false) set.delete(name);
      else if (set.has(name)) set.delete(name);
      else set.add(name);
      el.className = [...set].join(' ');
    }
  };
}

function createNode(tag, attrs = {}) {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    attributes: { ...attrs },
    dataset: {},
    style: {},
    className: attrs.class || '',
    textContent: '',
    listeners: {},
    parentNode: null,
    isConnected: true,
    getAttribute(name) {
      if (name === 'data-room') return this.dataset.room || this.attributes['data-room'] || null;
      return this.attributes[name] ?? null;
    },
    setAttribute(name, value) {
      this.attributes[name] = String(value);
      if (name === 'data-room') this.dataset.room = String(value);
    },
    addEventListener(type, fn) {
      this.listeners[type] = this.listeners[type] || [];
      this.listeners[type].push(fn);
    },
    click() {
      (this.listeners.click || []).forEach((fn) => fn({ preventDefault() {} }));
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const matches = [];
      const visit = (node) => {
        if (matchesSelector(node, selector)) matches.push(node);
        node.children.forEach(visit);
      };
      this.children.forEach(visit);
      return matches;
    }
  };
  el.classList = createClassList(el);
  if (attrs.class) attrs.class.split(/\s+/).forEach((name) => el.classList.add(name));
  if (attrs['data-room']) el.dataset.room = attrs['data-room'];
  return el;
}

function matchesSelector(node, selector) {
  if (selector.startsWith('.')) {
    return node.classList.contains(selector.slice(1));
  }
  return node.tagName === selector.toUpperCase();
}

function append(parent, child) {
  child.parentNode = parent;
  parent.children.push(child);
  return child;
}

function buildPlayer(roomNum, firstIcon) {
  const player = createNode('div', { class: 'ab-player', 'data-room': roomNum });
  const stage = append(player, createNode('div', { class: 'ab-stage' }));
  append(stage, createNode('span', { class: 'ab-badge' })).textContent = `EXPLAINER // ROOM ${roomNum}`;
  append(stage, createNode('span', { class: 'ab-step-counter' })).textContent = 'SCENE 1 / 3';
  const scene = append(stage, createNode('div', { class: 'ab-scene' }));
  append(scene, createNode('div', { class: 'ab-icon' })).textContent = firstIcon;
  append(scene, createNode('p', { class: 'ab-title' }));
  append(scene, createNode('p', { class: 'ab-caption' }));
  const track = append(player, createNode('div', { class: 'ab-progress-track' }));
  append(track, createNode('div', { class: 'ab-progress-fill' }));
  const controls = append(player, createNode('div', { class: 'ab-controls' }));
  const buttons = append(controls, createNode('div'));
  append(buttons, createNode('button', { class: 'ab-prev' })).textContent = '‹ Prev';
  append(buttons, createNode('button', { class: 'ab-toggle' })).textContent = '❚❚ Pause';
  append(buttons, createNode('button', { class: 'ab-next' })).textContent = 'Next ›';
  return player;
}

function loadPlayerModule(timers) {
  const sandbox = {
    window: { AgentBox: {} },
    setInterval: timers.setInterval,
    clearInterval: timers.clearInterval,
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/roomPrimers.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('all 7 rooms expose exactly 3 explainer scenes with the specified icons, titles, and captions', () => {
  const timers = createFakeTimers();
  const AgentBox = loadPlayerModule(timers);
  assert.deepEqual(Object.keys(AgentBox.ROOM_PLAYER_SCENES), ROOM_NUMS);

  for (const roomNum of ROOM_NUMS) {
    const scenes = Array.from(AgentBox.ROOM_PLAYER_SCENES[roomNum]);
    const expected = EXPECTED_SCENES[roomNum];
    assert.equal(scenes.length, 3, `room ${roomNum} scene count`);
    scenes.forEach((scene, index) => {
      assert.equal(scene.icon, expected[index][0]);
      assert.equal(scene.title, expected[index][1]);
      assert.equal(scene.caption, expected[index][2]);
    });

    const html = AgentBox.renderRoomPrimer(`room-${roomNum}`);
    const bodyAt = html.indexOf('class="room-primer-body"');
    const playerAt = html.indexOf(`class="ab-player" data-room="${roomNum}"`);
    const modelAt = html.indexOf('Simple Mental Model');
    assert.ok(bodyAt >= 0 && playerAt > bodyAt, `room ${roomNum} player is inside primer body`);
    assert.ok(modelAt > playerAt, `room ${roomNum} player sits above Simple Mental Model`);
    assert.match(html, new RegExp(`EXPLAINER // ROOM ${roomNum}`));
    assert.match(html, /SCENE 1 \/ 3/);
    assert.match(html, /AUTO-LOOP \/\/ 4\.5s/);
    assert.match(html, /class="ab-prev"/);
    assert.match(html, /class="ab-toggle"/);
    assert.match(html, /class="ab-next"/);
    assert.match(html, new RegExp(expected[0][0]));
  }
});

test('explainer Next/Prev/Pause-Play controls update scene, counter, and playback state', () => {
  const timers = createFakeTimers();
  const AgentBox = loadPlayerModule(timers);
  const root = createNode('div');
  const player = append(root, buildPlayer('00', '🚶'));

  AgentBox.initRoomPlayers(root);
  assert.equal(player.querySelector('.ab-title').textContent, 'The 99% (Tourists)');
  assert.equal(player.querySelector('.ab-step-counter').textContent, 'SCENE 1 / 3');
  assert.equal(player.querySelector('.ab-toggle').textContent, '❚❚ Pause');
  assert.equal(timers.intervalCount() > 0, true);

  player.querySelector('.ab-next').click();
  timers.flushTimeouts();
  assert.equal(player.querySelector('.ab-icon').textContent, '👨‍🍳');
  assert.equal(player.querySelector('.ab-title').textContent, 'The 1% (Operators)');
  assert.equal(player.querySelector('.ab-caption').textContent, EXPECTED_SCENES['00'][1][2]);
  assert.equal(player.querySelector('.ab-step-counter').textContent, 'SCENE 2 / 3');

  player.querySelector('.ab-next').click();
  timers.flushTimeouts();
  assert.equal(player.querySelector('.ab-step-counter').textContent, 'SCENE 3 / 3');
  player.querySelector('.ab-next').click();
  timers.flushTimeouts();
  assert.equal(player.querySelector('.ab-step-counter').textContent, 'SCENE 1 / 3');

  player.querySelector('.ab-prev').click();
  timers.flushTimeouts();
  assert.equal(player.querySelector('.ab-title').textContent, 'Room 00 Protocol');
  assert.equal(player.querySelector('.ab-step-counter').textContent, 'SCENE 3 / 3');

  player.querySelector('.ab-toggle').click();
  assert.equal(player.querySelector('.ab-toggle').textContent, '▶ Play');
  const pausedTitle = player.querySelector('.ab-title').textContent;
  timers.tickIntervals(4500);
  timers.flushTimeouts();
  assert.equal(player.querySelector('.ab-title').textContent, pausedTitle);

  player.querySelector('.ab-toggle').click();
  assert.equal(player.querySelector('.ab-toggle').textContent, '❚❚ Pause');
  timers.tickIntervals(4500);
  timers.flushTimeouts();
  assert.equal(player.querySelector('.ab-step-counter').textContent, 'SCENE 1 / 3');
});

test('re-init cleans up previous explainer timers so room switches never leak intervals', () => {
  const timers = createFakeTimers();
  const AgentBox = loadPlayerModule(timers);
  const firstRoot = createNode('div');
  append(firstRoot, buildPlayer('00', '🚶'));
  AgentBox.initRoomPlayers(firstRoot);
  const firstCount = timers.activeCount();
  assert.equal(firstCount > 0, true);

  const secondRoot = createNode('div');
  append(secondRoot, buildPlayer('06', '💥'));
  AgentBox.initRoomPlayers(secondRoot);
  assert.equal(timers.activeCount(), firstCount);
  assert.equal(secondRoot.querySelector('.ab-title').textContent, 'The Silent Regression');

  AgentBox.initRoomPlayers(createNode('div'));
  assert.equal(timers.activeCount(), 0);

  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /initRoomPlayers\(main\)/);
});

test('explainer CSS keeps a flexible stage height for mobile captions', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\/\* === AGENTBOX \/\/ ANIMATED ROOM EXPLAINER PLAYER === \*\//);
  assert.match(css, /\.ab-stage\s*\{[^}]*min-height:\s*210px;/s);
  assert.match(css, /\.ab-stage\s*\{[^}]*height:\s*auto;/s);
  assert.match(css, /@media \(max-width: 430px\)[\s\S]*\.ab-stage\s*\{[^}]*height:\s*auto;/);
});
