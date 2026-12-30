import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { validateVerificationSpec } from '../functions/_lib/artifacts.js';
import { MCQ_KEYS } from '../functions/_lib/gateKeys.js';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];
const DIFFICULTY_RANK = { Easy: 0, Medium: 1, Hard: 2, Principal: 3 };
const JOKE_DISTRACTORS = [
  'date, prompt, temperature, vibes, notes',
  'CSS theme and viewport width',
  'Browser user-agent and local timezone',
  'Git commit author name only',
  'Upgrade Ubuntu to Arch Linux',
  'They automatically delete your Git repository',
  'Model temperature, font size, and emoji style'
];

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/labs/labEngine.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/codexEntries.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('curriculum has 10 rooms, monotonic difficulty, and realistic lab durations', () => {
  const { DATA } = loadPlaybook();
  const productionRooms = DATA.rooms.filter((room) => String(room.id).startsWith('room-'));
  assert.equal(DATA.rooms.length, 13);
  assert.equal(productionRooms.length, 10);
  assert.deepEqual(Array.from(productionRooms.map((room) => room.id)), ROOM_IDS);
  let previous = -1;
  for (const room of productionRooms) {
    assert.ok(room.estimatedMin >= 45, `${room.id} duration ${room.estimatedMin}`);
    const rank = DIFFICULTY_RANK[room.difficulty];
    assert.ok(rank >= previous, `${room.id} difficulty dipped to ${room.difficulty}`);
    previous = rank;
  }
  assert.equal(DATA.rooms.find((room) => room.id === 'room-07').difficulty, 'Hard');
  assert.equal(DATA.rooms.find((room) => room.id === 'room-08').difficulty, 'Principal');
  assert.equal(DATA.rooms.find((room) => room.id === 'room-09').difficulty, 'Principal');
});

test('MCQs drop joke distractors and Task 1 prose does not bold the correct option verbatim', () => {
  const { DATA } = loadPlaybook();
  for (const room of DATA.rooms.filter((item) => String(item.id).startsWith('room-'))) {
    const task1 = room.tasks[0];
    const intel = String(task1.intel || '');
    for (const question of room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'mcq'))) {
      for (const option of question.options) {
        assert.equal(JOKE_DISTRACTORS.includes(option), false, `${question.id} still has joke distractor: ${option}`);
      }
      const correct = question.options[MCQ_KEYS[question.id].answerIndex];
      const bolded = [...intel.matchAll(/<(?:strong|b)>([\s\S]*?)<\/(?:strong|b)>/g)].map((match) => match[1].replace(/<[^>]+>/g, ''));
      assert.equal(bolded.some((chunk) => chunk.includes(correct)), false, `${question.id} answer is bolded in Task 1`);
    }
  }
});

test('sandbox traps have no warning emojis or scare-quoted cartoon options', () => {
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  const AgentBox = loadPlaybook();
  assert.doesNotMatch(engine, /⚠️/);
  assert.doesNotMatch(engine, /Bypass Evals on 'Minor' Prompt Tweaks/);
  assert.match(engine, /Skip full eval suite on system-prompt wording edits under 15 tokens to preserve CI velocity/);
  assert.match(engine, /INTERACTIVE SANDBOX \/ PRE-FLIGHT DRILL/);
  for (const labId of ['gap-matcher', 'inbox-shield', 'skill-extractor', 'n8n-gate', 'langgraph-swarm', 'eval-lab', 'eval-gate', 'rag-eval', 'tool-sandbox', 'reliability-lab']) {
    const html = AgentBox.Labs.render(labId);
    assert.match(html, /INTERACTIVE SANDBOX \/ PRE-FLIGHT DRILL/);
    assert.doesNotMatch(html, /⚠️/);
  }
});

test('Operator Codex has 20 field-manual entries across 7 categories', () => {
  const { CODEX_ENTRIES } = loadPlaybook();
  assert.equal(CODEX_ENTRIES.length, 20);
  const categories = ['Architecture', 'Threat Vector', 'RAG & Retrieval', 'Sandboxing', 'Observability', 'CI/CD & Evals', 'Reliability'];
  for (const category of categories) {
    assert.ok(CODEX_ENTRIES.filter((entry) => entry.category === category).length >= 2, category);
  }
  assert.equal(CODEX_ENTRIES[0].title, 'Unbounded Tool Loops');
  assert.equal(CODEX_ENTRIES[19].title, 'Missing Circuit Breakers & Dead-Letter Queues');
  const app = readFileSync('public/js/app.js', 'utf8');
  for (const category of categories) {
    assert.match(app, new RegExp(category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('artifact gate requires the 3-field CI verification spec', () => {
  const ok = validateVerificationSpec({
    repoUrl: 'https://github.com/octocat/Hello-World',
    workflowRunUrl: 'https://github.com/octocat/Hello-World/actions/runs/18442219001',
    commitSha: 'abcdef1'
  });
  assert.equal(ok.ok, true);
  assert.equal(validateVerificationSpec({
    repoUrl: 'https://github.com/octocat/Hello-World',
    workflowRunUrl: 'https://github.com/other/repo/actions/runs/1',
    commitSha: 'abcdef1'
  }).ok, false);
  const app = readFileSync('public/js/app.js', 'utf8');
  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  assert.match(app, /scripts\/enforce_eval_gate\.py/);
  assert.match(app, /test_schema/);
  assert.match(capstone, /scripts\/enforce_eval_gate\.py/);
  assert.match(readFileSync('public/js/data/capstoneData.js', 'utf8'), /Python 3\.12\+/);
  assert.doesNotMatch(readFileSync('public/js/data/capstoneData.js', 'utf8'), /don't need to know how to code it today/);
});

test('Study Bot safe-zone CSS keeps 8rem clearance', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /padding-bottom:\s*8rem;/);
  assert.match(css, /scroll-margin-bottom:\s*8rem;/);
});
