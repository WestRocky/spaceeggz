import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_KEYS = ['room00', 'room01', 'room02', 'room03', 'room04', 'room05', 'room06', 'room07', 'room08', 'room09'];
const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];
const YOUTUBE_HTTPS = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]+$/;

const EXPECTED_VIDEOS = {
  room00: [
    ['From Vibe Coding to Agentic Engineering', 'Andrej Karpathy (Sequoia Capital)', '~30 min', '96jN2OCOfLs', 'Why agentic engineering requires verifiability, taste, and sharp judgment.'],
    ['Software Is Changing (Again)', 'Andrej Karpathy (Y Combinator)', '~40 min', 'LCEmiRjPEtQ', 'Software 3.0, autonomy sliders, and the Iron Man augmentation model.']
  ],
  room01: [
    ['How We Build Effective Agents', 'Barry Zhang (Anthropic)', '~15 min', 'D7_ipDqhtwk', 'Keep agent loops simple, composable, and grounded in observable behavior.'],
    ['Harness Engineering: Humans Steer, Agents Execute', 'Ryan Lopopolo (OpenAI)', '~46 min', 'am_oeAoUhew', 'Building deterministic scaffolding so agents execute reliably under human control.'],
    ['Defending LLM - Prompt Injection', 'LiveOverflow', '~17 min', 'VbNPZ1n6_vY', 'Treat model output as untrusted input and constrain what a successful injection can do.']
  ],
  room02: [
    ["Don't Build Agents, Build Skills Instead", 'Barry Zhang & Mahesh Murag (Anthropic)', '~16 min', 'CEvIs9y1uog', 'Packaging procedural knowledge into portable, reusable skills.'],
    ['Build a Coding Agent Harness From an Empty Loop', 'Tejas Kumar (IBM)', '~61 min', 'hUCn9ZnXujQ', 'Hands-on build: tool registries, usage budgets, permissions, and compaction.']
  ],
  room03: [
    ['Human in the Loop (HITL) using LangGraph', 'CampusX', '~40 min', 'xxqZzVZ4gE0', 'Interrupts, pause-and-resume execution, and checkpoints for high-stakes actions.'],
    ['Human-in-the-Loop Automation with n8n', 'Liam McGarrigle (AI Engineer)', '~45 min', 'tDArkCqjA-c', 'Gate destructive n8n tools behind an explicit human review step.']
  ],
  room04: [
    ['Agentic AI With LangGraph & MCP Crash Course', 'Krish Naik', '~2 hr 27 min', 'dIb-DujRNEo', 'Deep reference covering state, memory, streaming, HITL, and MCP servers.']
  ],
  room05: [
    ['Attacking AI', 'Jason Haddix (NDC Security 2026)', '~56 min', 'j51uMah-3js', 'Real-world red-team methodology and prompt-injection taxonomy.'],
    ['Build Agents That Run for Hours (Workshop)', 'Anthropic (AI Engineer)', '~1 hr 15 min', 'mR-WAvEPRwE', 'Why self-evaluation is a trap, adversarial evaluators, and trace debugging.']
  ],
  room06: [
    ['OpenTelemetry GenAI in Practice: What the Spec Says Vs. What You Actually See', 'Zach Groves (Datadog / CNCF)', '~24 min', '289rsaYNLOA', 'GenAI semantic conventions, span attributes, and how to validate LLM traces in production.'],
    ['Langfuse Walkthrough - Full Demo of Agent Tracing, Evals, Experiments and Prompt Management', 'Langfuse', '~15 min', 'THfB4p2xCFY', 'OpenTelemetry-native agent tracing, eval datasets, and CI/CD experiment gates in Langfuse.'],
    ['Evals for High-Stakes AI Agents', 'Doneyli De Jesus & Annabell Schäfer (Langfuse / AI Engineer)', '~54 min', 'obfPzbapMIM', 'Build eval datasets, run CI on every prompt change, and block merges when scores drop.']
  ],
  room07: [
    ['Building Production-Ready RAG Applications', 'Jerry Liu (LlamaIndex / AI Engineer)', '~35 min', 'TRjq7t2Ms5I', 'Measure retrieval with hit rate, MRR, and NDCG before judging the generated paragraph.'],
    ['Navigating RAG Optimization with an Evaluation Driven Compass', 'Atita Arora & Deanna Emery (AI Engineer)', '~30 min', 'DId2KP8Ykz4', 'Use an evaluation loop to find whether retrieval, chunking, or synthesis is the failing stage.']
  ],
  room08: [
    ['Safely Giving AI Agents Access to Your Company with Docker Sandboxes', 'Mark Lechner (CISO, Docker)', '~25 min', 'yprhNWNkAnU', 'Give tool-using agents a microVM boundary and enforce network policy outside the workload.'],
    ['Zero Secrets: Building Secure Infrastructure for AI Agents', 'Jonathan Ström (Jfokus)', '~30 min', 'ci67MiS9oE8', 'Keep credentials off the agent host and mediate tool access through a control plane.']
  ],
  room09: [
    ['Better Call Fallback: Designing resilient services', 'Tomasz Nurkiewicz (Infoshare 2023)', '~38 min', 'qAnNqEvcRso', 'Retries, circuit breakers, idempotence, and thundering-herd jitter under load.'],
    ['Self-Healing Systems: The Road to 99.99% Uptime', 'William Ting (PyBay 2016)', '~39 min', '_nybfUxPhco', 'Circuit breakers, queues, and idempotent operations for failure recovery.']
  ]
};

function loadAgentBox() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/roomVideos.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

test('room videos map room00–room09 onto the original playbook room views', () => {
  const AgentBox = loadAgentBox();
  const rooms = Array.from(AgentBox.DATA.rooms).filter((room) => String(room.id).startsWith('room-'));
  assert.equal(rooms.length, 10);
  assert.deepEqual(rooms.map((room) => room.id), ROOM_IDS);
  assert.deepEqual(Array.from(Object.keys(AgentBox.ROOM_VIDEOS)), ROOM_KEYS);

  rooms.forEach((room, index) => {
    const key = AgentBox.roomVideoKey(room.id);
    assert.equal(key, ROOM_KEYS[index], `${room.id} should map to ${ROOM_KEYS[index]}`);
    assert.equal(AgentBox.ROOM_VIDEOS[key].label.startsWith(`Room 0${index}`), true);
  });
  assert.equal(AgentBox.roomVideoKey('room-06'), 'room06');
  assert.equal(AgentBox.roomVideoKey('room-09'), 'room09');
  assert.match(AgentBox.renderRoomVideosSection('room-06'), /Recommended Lectures &amp; Talks/);
});

test('all room videos keep exact metadata and HTTPS YouTube URLs', () => {
  const AgentBox = loadAgentBox();
  const videos = ROOM_KEYS.flatMap((key) => Array.from(AgentBox.ROOM_VIDEOS[key].videos));
  assert.equal(videos.length, 21);

  for (const key of ROOM_KEYS) {
    const actual = Array.from(AgentBox.ROOM_VIDEOS[key].videos);
    const expected = EXPECTED_VIDEOS[key];
    if (!expected) {
      assert.ok(actual.length >= 2, `${key} has lecture videos`);
      actual.forEach((video) => {
        assert.match(video.url, YOUTUBE_HTTPS);
      });
      continue;
    }
    assert.equal(actual.length, expected.length, `${key} video count`);
    actual.forEach((video, index) => {
      const [title, speaker, duration, id, note] = expected[index];
      assert.equal(video.title, title);
      assert.equal(video.speaker, speaker);
      assert.equal(video.duration, duration);
      assert.equal(video.note, note);
      assert.equal(video.url, `https://www.youtube.com/watch?v=${id}`);
      assert.match(video.url, YOUTUBE_HTTPS);
      assert.equal(video.url.startsWith('https://'), true);
      assert.equal(video.url.includes('http://'), false);
    });
  }
});

test('lecture cards render for every room with blank-target noopener links', () => {
  const AgentBox = loadAgentBox();
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /renderRoomVideosSection\(room\.id\)/);

  for (const roomId of ROOM_IDS) {
    const key = AgentBox.roomVideoKey(roomId);
    const html = AgentBox.renderRoomVideosSection(roomId);
    const section = AgentBox.ROOM_VIDEOS[key];
    const videos = Array.from(section.videos);
    const countLabel = `${videos.length} ${videos.length === 1 ? 'TALK' : 'TALKS'}`;

    assert.match(html, /Recommended Lectures &amp; Talks/);
    assert.match(html, new RegExp(`data-room-videos="${key}"`));
    assert.match(html, new RegExp(escapeHtml(section.label).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(html, new RegExp(countLabel));

    const anchors = [...html.matchAll(/<a\b[^>]*class="room-video-card"[^>]*>/g)].map((match) => match[0]);
    assert.equal(anchors.length, videos.length);

    videos.forEach((video, index) => {
      const tag = anchors[index];
      assert.match(tag, /target="_blank"/);
      assert.match(tag, /rel="noopener noreferrer"/);
      assert.match(tag, new RegExp(`href="${video.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
      assert.match(html, new RegExp(escapeHtml(video.title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(html, new RegExp(escapeHtml(video.speaker).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(html, new RegExp(escapeHtml(video.duration).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(html, new RegExp(escapeHtml(video.note).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    });
  }
});
