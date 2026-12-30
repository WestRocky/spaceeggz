import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/labs/labEngine.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('ROOM-06 data matches Production Ops schema, quizzes, flag, YAML asset, and careerCard', () => {
  const AgentBox = loadPlaybook();
  const rooms = Array.from(AgentBox.DATA.rooms);
  const room = rooms.find((item) => item.id === 'room-06');
  assert.ok(room, 'ROOM-06 is present');
  assert.equal(rooms[rooms.length - 1].id, 'room-09');
  assert.equal(rooms.find((item) => item.id === 'room-06').id, 'room-06');
  assert.equal(room.code, 'ROOM-06');
  assert.equal(room.slug, 'production-evals-observability');
  assert.equal(room.difficulty, 'Hard');
  assert.equal(room.drill, 'MODULE 06');
  assert.equal(room.due, undefined);
  assert.equal(room.dueDate, undefined);
  assert.equal(room.title, 'Observability & CI/CD Eval Gates');
  assert.equal(room.subtitle, 'Scrub OpenTelemetry spans in src/observability_gate.py, attribute workflow_id/model_name cost, and fail CI on eval regressions via artifacts/eval_summary.json.');
  assert.equal(room.codename, 'Production Ops');
  assert.equal(room.pacing, 'Production Ops');
  assert.equal(room.totalXp, 360);
  assert.equal(room.labId, 'eval-gate');
  assert.equal(room.labTitle, 'ROOM-06 // Observability & CI/CD Eval Gate');

  const task1 = room.tasks[0];
  assert.equal(task1.title, 'Task 1: Traces, Cost Attribution & Regression Gates');
  assert.equal(task1.xp, 80);
  assert.match(task1.intel, /Setting a hard-stop budget prevents runaway bills/);
  assert.match(task1.intel, /Instrument Every Span/);
  assert.match(task1.intel, /Cost-Per-Task Attribution/);
  assert.match(task1.intel, /Quantitative Eval Suites/);
  assert.match(task1.intel, /CI\/CD Regression Gate/);

  const q1 = task1.questions[0];
  const q2 = task1.questions[1];
  assert.equal(q1.xp, 60);
  assert.equal(q2.xp, 60);
  assert.equal(q1.answerIndex, 1);
  assert.equal(q2.answerIndex, 1);
  assert.equal(q1.prompt, 'A teammate wants to merge a system-prompt edit after two manual spot-checks. Why is that insufficient?');
  assert.equal(q2.prompt, 'Spend jumped overnight. Which metadata pair lets you attribute the spike to a specific agent task?');
  assert.equal(q1.hint, 'Spot-checks miss silent regressions. CI has to rerun the suite on the change.');
  assert.equal(q2.hint, 'You need what cost the money and which workflow triggered it — not an aggregate invoice.');
  assert.equal(q1.options[1], 'Prompt or model edits can silently drop schema compliance or injection resistance unless CI reruns the eval suite');
  assert.equal(q2.options[1], 'Token count / model name paired with workflow_id');

  const task2 = room.tasks[1];
  assert.equal(task2.title, 'Task 2: Architecture Readiness Gate — Ship a Regression-Gated Eval Pipeline');
  assert.equal(task2.xp, 160);
  assert.match(task2.intel, /A teammate edited the Weekday Inbox Scan system prompt/);
  assert.equal(task2.intel.includes('on the right'), false);
  assert.match(task2.intel, /\.github\/workflows\/agent-evals\.yml/);
  assert.match(task2.intel, /data-copy-yaml="agent-evals"/);
  assert.match(task2.intel, /data-download-yaml="agent-evals"/);
  assert.equal(task2.questions[0].type, 'readiness');
  assert.equal(task2.questions[0].answer, undefined);
  assert.equal(task2.questions[0].xp, 160);

  assert.match(AgentBox.DATA.agentEvalsYml, /pytest -v --tb=short --junitxml=eval-results.xml tests\/test_eval_harness.py/);
  assert.match(AgentBox.DATA.agentEvalsYml, /pull_request/);
  assert.match(AgentBox.DATA.agentEvalsYml, /--min-pass-rate 0\.95/);
  assert.match(AgentBox.DATA.agentEvalsYml, /--min-tests 25/);
  assert.match(AgentBox.DATA.agentEvalsYml, /--require test_schema/);
  assert.doesNotMatch(AgentBox.DATA.agentEvalsYml, /OPENAI_API_KEY/);

  assert.equal(room.careerCard.heading, 'Career Translation // Proof of Work');
  assert.match(room.careerCard.resumeBullet, /Hardened \[agent\/workflow\] against \[specific failure mode\]/);
  assert.equal(room.careerCard.interviewTalkingPoints.length, 4);

  const productionRooms = rooms.filter((item) => String(item.id).startsWith('room-'));
  const bullets = productionRooms.map((item) => item.careerCard && item.careerCard.resumeBullet);
  assert.equal(bullets.every(Boolean), true);
  for (const item of productionRooms) {
    assert.equal(item.careerCard.heading, 'Career Translation // Proof of Work');
    assert.equal(item.careerCard.interviewTalkingPoints.length, 4);
    assert.ok(item.careerCard.interviewQuestion);
    assert.match(item.careerCard.resumeBullet, /verified in \[CI run\/commit link\]/);
    assert.doesNotMatch(item.careerCard.resumeBullet, /fail-closed CI\/CD evaluation harnesses/);
  }
});

test('runLab06Suite fails closed on the bypass trap, blocks missing controls, and confirms readiness without a flag', () => {
  const AgentBox = loadPlaybook();
  const run = AgentBox.Labs.runLab06Suite;
  assert.equal(typeof run, 'function');

  const trap = run(['otel_tracing', 'cost_tagging', 'golden_suite', 'ci_gate', 'auto_deploy']);
  assert.equal(trap.passed, false);
  assert.equal(trap.flag, null);
  assert.equal(trap.logs.includes("[FAIL] Trap triggered: 'Minor' prompt tweak bypassed CI and broke JSON schema in prod."), true);
  assert.equal(trap.logs.includes('[ALERT] Injection resistance dropped from 100% -> 75%. Merge gate NOT enforced.'), true);

  const missing = run(['otel_tracing', 'cost_tagging']);
  assert.equal(missing.passed, false);
  assert.equal(missing.flag, null);
  assert.equal(missing.logs.includes('[BLOCKED] Missing required defense: golden_suite'), true);
  assert.equal(missing.logs.includes('[BLOCKED] Missing required defense: ci_gate'), true);

  const passed = run(['otel_tracing', 'cost_tagging', 'golden_suite', 'ci_gate']);
  assert.equal(passed.passed, true);
  assert.equal(passed.flag, null);
  assert.equal(passed.logs.includes('[PASS] OpenTelemetry spans active: 4/4 tool & LLM calls traced.'), true);
  assert.equal(passed.logs.includes('[PASS] Cost attribution verified: $0.018/run (under $0.05 budget cap).'), true);
  assert.equal(passed.logs.includes('[PASS] 25/25 golden & adversarial cases scored (96.0% overall, 100% schema).'), true);
  assert.equal(passed.logs.includes('[PASS] GitHub Actions gate armed: PRs below 95% are automatically blocked.'), true);
  assert.equal(passed.logs.some((line) => line.includes('Architecture readiness confirmed')), true);
});

test('LAB 06 sandbox copy, 7-room navigation, counters, tracker, career card, and Copy Bullet wiring', () => {
  const AgentBox = loadPlaybook();
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const catalog = readFileSync('functions/_lib/playbookCatalog.js', 'utf8');
  const html = AgentBox.Labs.render('eval-gate');

  assert.match(html, /TARGET: INBOX SHIELD v2 PIPELINE/);
  assert.match(html, /Run CI\/CD Eval Pipeline/);
  assert.match(html, /Enable OpenTelemetry \/ Langfuse Span Tracing/);
  assert.match(html, /Attach Cost-Per-Task Attribution Tags/);
  assert.match(html, /Run 25-Case Golden \+ Adversarial Eval Suite/);
  assert.match(html, /Enforce GitHub Actions Merge Gate/);
  assert.doesNotMatch(html, /1\. Enable OpenTelemetry/);
  assert.doesNotMatch(html, /[1-5]\. Enable OpenTelemetry/);
  assert.doesNotMatch(html, /toggle-title">[1-5]\. /);
  assert.match(html, /Skip full eval suite on system-prompt wording edits under 15 tokens to preserve CI velocity/);
  assert.match(engine, /function runLab06Suite\(selectedIds\)/);
  assert.match(engine, /case 'eval-gate': html = renderEvalGate\(\)/);

  assert.equal(AgentBox.DATA.rooms.filter((room) => String(room.id).startsWith('room-')).length, 10);
  assert.deepEqual(Array.from(AgentBox.DATA.rooms.filter((room) => String(room.id).startsWith('room-')).map((room) => room.id)), [
    'room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'
  ]);
  assert.equal(AgentBox.DATA.milestones.some((item) => item.roomId === 'room-06'), true);
  assert.equal(AgentBox.DATA.milestones.every((item) => item.due == null), true);
  const drill4 = AgentBox.DATA.milestones.findIndex((item) => item.id === 'm-drill4');
  const drill6 = AgentBox.DATA.milestones.findIndex((item) => item.id === 'm-drill6');
  assert.ok(drill4 > -1 && drill6 === drill4 + 1);

  assert.match(app, /Enter Room 00 →/);
  assert.match(app, /Learning Path →/);
  assert.match(app, /LEARNING PATH \/\/ 3 BEGINNER · FOUNDATIONS · 10 PRODUCTION/);
  assert.match(app, /data-open-room="\$\{nextRoom\.id\}"/);
  assert.match(app, /Next ›/);
  assert.match(app, /‹ Prev/);
  assert.match(app, /room\\\/\(\?:room-\)\?0\(\[0-9\]\)/);
  assert.match(app, /details class="career-card"/);
  assert.match(app, /data-copy-career-bullet/);
  assert.match(app, /navigator\.clipboard && navigator\.clipboard\.writeText\(bullet\)/);
  assert.match(app, /renderCareerCard\(room\)/);
  assert.match(app, /data-copy-yaml="agent-evals"|data-copy-yaml/);
  assert.match(catalog, /code: 'ROOM-06'/);
  assert.match(catalog, /r6-q1/);

  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.portfolio-yaml[\s\S]*overflow:\s*auto/);
  assert.match(css, /\.tasks-column[\s\S]*min-width:\s*0/);
});

test('ROOM-06 sources stay free of TryHackMe and HackTheBox branding', () => {
  const files = [
    'public/js/data/playbookData.js',
    'public/js/labs/labEngine.js',
    'public/js/app.js',
    'functions/_lib/playbookCatalog.js'
  ];
  const banned = [/tryhackme/i, /hackthebox/i, /\bthm\b/i, /\bhtb\b/i];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.equal(pattern.test(text), false, `${file} still matches ${pattern}`);
    }
  }
});
