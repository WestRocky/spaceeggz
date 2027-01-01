import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

test('AgentBox JS files have valid syntax', () => {
  const files = walk('public/js').filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 6);
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${file}\n${result.stderr}`);
  }
});

test('AgentBox sources no longer contain personal identifiers', () => {
  const files = [...walk('public/js'), 'public/index.html', 'public/styles/main.css'];
  const banned = [
    /west\.personal@gmail\.com/i,
    /west-personal-gmail-grok-bot-tuesday/i,
    /west@agentbox/i,
    /\bWest\b/,
    /ThinkPad/i,
    /Mac mini/i,
    /Arch Linux Dell/i,
    /T480/
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.equal(pattern.test(text), false, `${file} still matches ${pattern}`);
    }
  }
});

test('playbook data still exposes 10 rooms and drill-checkpoint answers', () => {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  const data = sandbox.window.AgentBox.DATA;
  assert.equal(data.rooms.length, 21);
  assert.equal(data.rooms.filter((room) => String(room.id).startsWith('room-')).length, 10);
  const flags = Array.from(data.rooms.flatMap((room) =>
    room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'flag').map((q) => q.answer))
  ));
  assert.deepEqual(flags, [
  ]);
});

test('lab engine still mints the same flags and uses scrubbed n8n identifiers', () => {
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  for (const flag of [
    'DRILL-CHECKPOINT{BLOCKED_NO_SILENT_SKIP_INJECTION_PROOF}',
    'DRILL-CHECKPOINT{SKILL_MD_PORTABLE_ZERO_SECRETS}',
    'DRILL-CHECKPOINT{N8N_EXTERNAL_GATE_FAILS_CLOSED}',
    'DRILL-CHECKPOINT{TRIAD_SWARM_VERIFIED_ON_BUDGET}',
    'DRILL-CHECKPOINT{HYGIENE_LOCKED_5X5_SCORECARD_PROVEN}'
  ]) {
    assert.match(engine, new RegExp(flag.replace(/[{}]/g, '\\$&')));
  }
  assert.doesNotMatch(engine, /DRILL-CHECKPOINT\{C1_EVAL_G4T3_L0CK3D_2027\}/);
  assert.doesNotMatch(engine, /DRILL-CHECKPOINT\{RAG_RECALL_GROUNDED_POISON_BLOCKED\}/);
  assert.match(engine, /strictApprovedOperator/);
  assert.match(engine, /signer === 'Operator'/);
  assert.match(engine, /operator@lab.invalid/);
  assert.match(engine, /operator-mail-sync-tuesday/);
  assert.match(engine, /Self-Hosted Inference Node/);
  assert.match(engine, /Primary Workstation/);
  assert.match(engine, /Secondary Linux Node/);
});

test('AgentBox is the root site and keeps SpaceEggz favicons', () => {
  const html = readFileSync('public/index.html', 'utf8');
  assert.match(html, /SpaceEggz/);
  assert.match(html, /<title>SpaceEggz — learn to build AI agents, then attack what you built<\/title>/);
  assert.match(html, /href="\/favicon\.ico"/);
  assert.match(html, /href="\/favicon\.svg"/);
  assert.match(html, /href="\/favicon\.png"/);
  assert.match(html, /href="\/styles\/core\.css"/);
  assert.match(html, /src="\/js\/homeBoot\.js"/);
  assert.match(readFileSync('public/js/homeBoot.js', 'utf8'), /\/js\/app\.js/);
  assert.match(readFileSync('public/js/homeBoot.js', 'utf8'), /ensureStudyBot/);
  assert.match(html, /data-view="operator"/);
  assert.match(html, /> Example portfolio/);
  const roomHtml = readFileSync('public/room/00/index.html', 'utf8');
  assert.match(roomHtml, /src="\/js\/githubPow\.js"/);
  assert.match(roomHtml, /src="\/js\/data\/labArtifacts\.js"/);
  assert.match(roomHtml, /src="\/js\/data\/roomVideos\.js"/);
  assert.match(roomHtml, /src="\/js\/data\/roomPrimers\.js"/);
  const capstoneHtml = readFileSync('public/capstone/index.html', 'utf8');
  assert.match(capstoneHtml, /src="\/js\/homeBoot\.js"/);
  assert.match(readFileSync('public/js/data/rooms.config.js', 'utf8'), /\/js\/capstone\.js/);
  assert.match(readFileSync('public/js/data/rooms.config.js', 'utf8'), /\/js\/data\/capstoneData\.js/);
  assert.match(html, /Study Bot/);
  assert.match(html, /Sign in with GitHub/);
  assert.match(html, /GitHub Proof of Work/);
  assert.doesNotMatch(html, /data-view="start"/);
  assert.doesNotMatch(html, /nav-btn-start/);
  assert.match(html, /data-view="capstone"/);
  assert.match(html, /> Capstone/);
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com/);
  assert.doesNotMatch(html, /href="\/agentbox\/"/);
});

test('Start Here guide and FAQ cover beginner onboarding', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /Start Here/);
  assert.match(app, /Open BEGINNER-01/);
  assert.match(app, /A browser is enough/);
  assert.match(app, /BEGINNER-01/);
  assert.match(app, /Save Proof of Work to GitHub/);
  assert.match(app, /Don't have your own AI bot\?/);
  assert.match(app, /agentbox-operator/);
  assert.match(app, /grok\.com/);
  assert.match(app, /Who should NOT start here\?/);
  assert.match(app, /This is not a weekend checklist/);
  assert.doesNotMatch(app, /Do I need coding or cybersecurity experience to start\?/);
  assert.doesNotMatch(app, /BEGINNER GUIDE \/\/ ZERO EXPERIENCE NEEDED/);
  assert.doesNotMatch(app, /You do not need coding, cybersecurity, or your own AI bot to begin/);
  assert.match(app, /Is SpaceEggz free\?/);
  assert.match(app, /What is Proof of Work and why connect GitHub\?/);
  assert.match(app, /Is connecting the SpaceEggz GitHub App safe\?/);
  assert.match(app, /Will syncing spoil checkpoint answers in my public repo\?/);
  assert.match(app, /Do I need my own AI bot to do the rooms\?/);
  assert.match(app, /Where is my progress saved\?/);
  assert.match(app, /What is the Capstone project\?/);
});

test('Capstone track exposes beginner charter, starters, and milestones', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  const data = readFileSync('public/js/data/capstoneData.js', 'utf8');
  assert.match(app, /currentView === 'capstone'/);
  assert.match(app, /Capstone\.renderCallout/);
  assert.match(capstone, /Principal-Level Self-Audit Rubric/);
  assert.match(capstone, /Use as design-doc framing/);
  assert.match(capstone, /Design-doc prompt only\. The verified build is/);
  assert.match(capstone, /Sign in to cloud-save/);
  assert.match(capstone, /Open Capstone Template on GitHub/);
  assert.match(capstone, /https:\/\/github\.com\/WestRocky\/agentbox-capstone-template/);
  assert.match(capstone, /target="_blank"/);
  assert.match(capstone, /rel="noopener noreferrer"/);
  assert.match(capstone, /Use this template/);
  assert.match(capstone, /GitHub Proof of Work/);
  assert.match(data, /Python 3\.12\+/);
  assert.match(data, /JSON Schema \/ Pydantic/);
  assert.match(data, /Inbox & Support Triage Helper/);
  assert.match(data, /Home Network & Log Watchdog/);
  assert.match(data, /Receipt & Invoice Sanity Checker/);
  assert.match(data, /Study & Research Synthesizer/);
  assert.match(data, /Meeting & Task Follow-Up Tracker/);
  assert.match(data, /Capstone Charter/);
  assert.match(data, /Tools & Harness Design/);
  assert.match(data, /Guardrails & Eval Suite/);
  assert.match(data, /Failure-Mode Postmortem/);
  assert.match(data, /Live Demo & Case Study/);
});

test('legacy /agentbox paths 301 redirect to root', () => {
  const redirects = readFileSync('public/_redirects', 'utf8');
  assert.match(redirects, /^\/agentbox \/ 301$/m);
  assert.match(redirects, /^\/agentbox\/ \/ 301$/m);
  assert.match(redirects, /^\/agentbox\/\* \/ 301$/m);
});
