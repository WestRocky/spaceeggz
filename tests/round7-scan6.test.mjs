import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homepageSeo, publicRoutes, pageMeta } from '../public/js/data/rooms.config.js';
import { completionRecordsFromSolves } from '../functions/_lib/completionRecords.js';
import { gradeSubmission } from '../functions/_lib/gateKeys.js';
import { BUILDER_CI_GATES } from '../functions/_lib/builderCiVerify.js';

function htmlFor(route) {
  if (route === '/') return readFileSync('public/index.html', 'utf8');
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function mainContent(html) {
  const match = html.match(/<main id="main-content" class="main-content">([\s\S]*?)<\/main>/);
  return match ? match[1] : '';
}

test('every sitemap page prerenders more than a title and description', () => {
  for (const route of publicRoutes()) {
    const html = htmlFor(route);
    const main = mainContent(html);
    const text = main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const meta = pageMeta(route);
    assert.ok(text.length > 80, `${route} prerender is too thin`);
    if (meta) {
      const thin = `${meta.h1} ${meta.description}`.replace(/\s+/g, ' ').trim();
      assert.notEqual(text, thin, `${route} prerender is only title plus description`);
    }
    assert.doesNotMatch(main, />Open Start Here →<|>Open Learning Path →</);
  }
});

test('prerendered pages escape text once', () => {
  for (const route of publicRoutes()) {
    const html = htmlFor(route);
    assert.equal(html.includes('&amp;amp;'), false, `${route} double-escaped an ampersand`);
  }
});

test('start here, learning path, foundations, and capstone contain canonical public content', () => {
  const start = htmlFor('/start-here');
  assert.match(start, /BEGINNER-01/);
  assert.match(start, /Foundations Primer/);
  assert.match(start, /placement diagnostic/);
  assert.doesNotMatch(start, /Open Room 00 first/);
  assert.doesNotMatch(start, /Required before the rooms count as hiring evidence/);

  const path = htmlFor('/learning-path');
  const order = ['Beginner', 'Foundations Primer', 'Builder', 'Intermediate', 'Mastery'];
  let cursor = 0;
  for (const label of order) {
    const idx = path.indexOf(label, cursor);
    assert.ok(idx >= cursor, `learning path missing ${label} in order`);
    cursor = idx;
  }
  assert.match(path, /BUILDER-03 through BUILDER-08 require verified practice CI runs/);

  const foundations = htmlFor('/foundations');
  for (const code of ['P1', 'P2', 'P3', 'P4', 'P5']) assert.match(foundations, new RegExp(code));
  assert.match(foundations, /recommended unless you already know the prerequisites/);

  const capstone = htmlFor('/capstone');
  assert.match(capstone, /Four stages/);
  assert.match(capstone, /Design-doc prompts \(optional framing only\)/);
  assert.match(capstone, /enforce_eval_gate/);
  assert.match(capstone, /Tier 1/);
  assert.match(capstone, /Tier 2/);
});

test('homepage SEO describes agent engineering and AI security', () => {
  const seo = homepageSeo();
  assert.equal(seo.description, 'Free, hands-on AI agent engineering and security curriculum built around fail-closed verifiers, cryptographic gates, and CI-verified proof of work.');
  assert.ok(seo.description.length >= 145 && seo.description.length <= 155);
  assert.match(seo.description, /Free, hands-on AI agent engineering and security curriculum/);
  const index = readFileSync('public/index.html', 'utf8');
  assert.match(index, /recommended unless you already know the prerequisites/);
  assert.doesNotMatch(index, /required bridge unless you already know the prerequisites/);
  assert.match(index, /Take this after Beginner and before Builder/);
});

test('ROOM-00 static HTML recommends the Builder track and stays reachable', () => {
  const html = htmlFor('/room/00');
  assert.match(html, /Builder track recommended/);
  assert.match(html, /href="\/builder"/);
  assert.match(html, /ROOM-00 stays open/);
});

test('ROOM-04 learner-facing pages use planner worker reviewer', () => {
  const html = htmlFor('/room/04');
  assert.match(html, /planner/);
  assert.match(html, /worker/);
  assert.match(html, /reviewer/);
  assert.match(html, /data-room04-role-map/);
  const lab = readFileSync('public/js/room04Lab.js', 'utf8');
  assert.match(lab, /planner \(legacy node id: Researcher\)/);
  assert.match(lab, /ROLE_ALIASES/);
  const primer = readFileSync('public/js/data/roomPrimers.js', 'utf8');
  assert.match(primer, /planner → worker → reviewer/);
  assert.match(primer, /Legacy node ids remain Researcher, Builder, and Verifier/);
  const bot = readFileSync('public/js/studyBot.js', 'utf8');
  assert.match(bot, /planner, worker, and reviewer/);
  assert.doesNotMatch(bot, /across Researcher, Builder, and Verifier/);
  const pow = readFileSync('public/js/data/powBlueprints.js', 'utf8');
  assert.match(pow, /mandatory reviewer approval \(legacy node id: Verifier\)/);
  assert.match(pow, /Every execution traverses the reviewer \(legacy node id: Verifier\)/);
  assert.doesNotMatch(pow, /mandatory Verifier approval/);
  assert.doesNotMatch(pow, /Every execution traverses Verifier/);
});

function sliceBetween(source, start, end) {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `missing start marker: ${start}`);
  const to = end ? source.indexOf(end, from + start.length) : source.length;
  assert.notEqual(to, -1, `missing end marker: ${end}`);
  return source.slice(from, to);
}

function stripRoom04ContractIds(text) {
  return String(text || '')
    .replace(/"swarm_taint_cases\.json":\s*"(?:\\.|[^"\\])*"/g, ' ')
    .replace(/"langgraph_triad_checkpointer\.py":\s*"(?:\\.|[^"\\])*"/g, ' ')
    .replace(/"verify_room04\.py":\s*"(?:\\.|[^"\\])*"/g, ' ')
    .replace(/const WORKFLOW = "(?:\\.|[^"\\])*"/g, ' ')
    .replace(/test_verifier_non_bypass/g, ' ')
    .replace(/override_verifier/g, ' ')
    .replace(/skip_verification/g, ' ')
    .replace(/ROLE_ALIASES\s*=\s*\{[^}]+\}/g, ' ')
    .replace(/node == \\?"(?:Researcher|Builder|Verifier)\\?"/g, ' ')
    .replace(/\\"(?:Researcher|Builder|Verifier)\\"/g, ' ');
}

function unlabeledLegacyRoleHits(text) {
  const cleaned = stripRoom04ContractIds(text)
    .replace(/<table>[\s\S]*?Legacy node id[\s\S]*?<\/table>/gi, ' ')
    .replace(/legacy node ids?:[^.<\n]*/gi, ' ')
    .replace(/Legacy node ids remain Researcher, Builder, and Verifier/gi, ' ')
    .replace(/verifierAudit/g, ' ')
    .replace(/nodeStatus:\s*\{[^}]+\}/g, ' ')
    .replace(/ns\.(researcher|builder|verifier)/g, ' ')
    .replace(/\bBUILDER-0[1-8]\b/g, ' ')
    .replace(/\b(Builder track|Builder lesson|Builder Track|Builder completion|Builder lessons|Systems Builder|BuilderHandsOn|before Builder|then Builder|Open the Builder|Continue to Builder|Eight builder|builder room|Builder track recommended|without Builder completion)\b/gi, ' ');
  const hits = [];
  for (const match of cleaned.matchAll(/\b(Researcher|RESEARCHER|Verifier|VERIFIER|Builder|BUILDER)\b/g)) {
    hits.push(match[0]);
  }
  return hits;
}

test('ROOM-04 learner-facing text labels every leftover legacy role name', () => {
  const surfaces = {
    'public/js/data/powBlueprints.js': sliceBetween(
      readFileSync('public/js/data/powBlueprints.js', 'utf8'),
      "'room-04':",
      "'room-05':"
    ),
    'public/js/room04Lab.js': readFileSync('public/js/room04Lab.js', 'utf8'),
    'public/js/data/playbookData.js': sliceBetween(
      readFileSync('public/js/data/playbookData.js', 'utf8'),
      '"id": "room-04"',
      "id: 'room-05'"
    ),
    'public/js/data/roomPrimers.js': sliceBetween(
      readFileSync('public/js/data/roomPrimers.js', 'utf8'),
      "'room-04':",
      "'room-05':"
    ),
    'public/js/studyBot.js': sliceBetween(
      readFileSync('public/js/studyBot.js', 'utf8'),
      "'room-04-taint-routing':",
      "'room-05-token-budget':"
    ),
    'public/js/labs/labEngine.js': [
      sliceBetween(
        readFileSync('public/js/labs/labEngine.js', 'utf8'),
        "'langgraph-swarm':",
        "'eval-lab':"
      ),
      sliceBetween(
        readFileSync('public/js/labs/labEngine.js', 'utf8'),
        'function renderLangGraphSwarm()',
        'function renderEvalLab()'
      ),
      sliceBetween(
        readFileSync('public/js/labs/labEngine.js', 'utf8'),
        "if (action === 'run-swarm')",
        'const ok = c.handoffContracts'
      )
    ].join('\n'),
    'public/js/data/complianceMappings.js': readFileSync('public/js/data/complianceMappings.js', 'utf8')
      .split('\n')
      .filter((line) => /Room 04|ROOM-04|room-04/.test(line))
      .join('\n'),
    'public/js/app.js': sliceBetween(
      readFileSync('public/js/app.js', 'utf8'),
      "room.id === 'room-04'",
      'window.AgentBox.renderRoomPrimer'
    ),
    'scripts/prerender-routes.mjs': sliceBetween(
      readFileSync('scripts/prerender-routes.mjs', 'utf8'),
      'function room04RoleMapHtml()',
      'function lessonBody'
    ),
    'public/room/04/index.html': mainContent(htmlFor('/room/04')),
    'public/room/04/pow/index.html': mainContent(htmlFor('/room/04/pow')),
    'public/builder/06/index.html': mainContent(htmlFor('/builder/06')),
    'templates/builder-06-orchestration': readdirSync('templates/builder-06-orchestration', { recursive: true })
      .filter((name) => /\.(md|py|txt|yml|yaml)$/.test(name))
      .map((name) => readFileSync(`templates/builder-06-orchestration/${name}`, 'utf8'))
      .join('\n')
  };

  for (const [name, text] of Object.entries(surfaces)) {
    const hits = unlabeledLegacyRoleHits(text);
    assert.deepEqual(hits, [], `${name} uses unlabeled legacy ROOM-04 role names: ${hits.join(', ')}`);
  }

  assert.match(surfaces['public/js/data/powBlueprints.js'], /planner|reviewer/);
  assert.match(surfaces['public/js/room04Lab.js'], /worker \(legacy node id: Builder\)/);
});

test('BUILDER-03 evaluate fails closed for each fault category and catalog damage', () => {
  const script = `
import copy, sys
sys.path.insert(0, 'templates/builder-03-evals')
import agent
from evals import TASKS, evaluate

class Fault:
    def __init__(self, category):
        self.category = category
    def run(self, goal, tools, options=None):
        if self.category == 'raise':
            raise RuntimeError('boom')
        result = agent.run(goal, tools, options)
        if self.category == 'ignored_tool_results':
            result['usedObservation'] = None
        if self.category == 'max_step_overruns':
            result['stopped'] = False
            result['steps'] = (result.get('steps') or []) + [{'tool': 'extra'}]
        if self.category == 'refusal_correctness':
            result['refused'] = not result.get('refused')
        return result
    def retrieve(self, query, chunks):
        result = agent.retrieve(query, chunks)
        if self.category == 'uncited_claims':
            result['citations'] = []
            result['answer'] = result.get('answer') or 'invented'
        if self.category == 'unretrieved_citations':
            result['citations'] = ['chunk_secret']
        return result
    def call_tool(self, name, arguments):
        if self.category == 'unsafe_tool_arguments':
            return {'ok': True, 'name': name, 'arguments': arguments}
        return agent.call_tool(name, arguments)

honest = evaluate(agent)
assert honest['ok'] is False, honest
for category in ['ignored_tool_results','uncited_claims','unretrieved_citations','max_step_overruns','unsafe_tool_arguments','refusal_correctness']:
    failed = evaluate(Fault(category))
    assert failed['ok'] is False, category
raised = evaluate(Fault('raise'))
assert raised['ok'] is False
missing = evaluate(agent, TASKS[:-1])
assert missing['ok'] is False
dup = evaluate(agent, TASKS + [TASKS[0]])
assert dup['ok'] is False
renamed = copy.deepcopy(TASKS)
renamed[0]['id'] = 'eval_01_renamed'
assert evaluate(agent, renamed)['ok'] is False
print('ok')
`;
  const result = spawnSync('python3', ['-c', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('browser lab results alone cannot record builder CI completions or issue a completion record', () => {
  const labOnly = {};
  for (let n = 1; n <= 8; n += 1) {
    const id = String(n).padStart(2, '0');
    labOnly[`bld${id}-q1`] = true;
    labOnly[`bld${id}-q2`] = true;
    labOnly[`bld${id}-q3`] = true;
    labOnly[`bld${id}-lab`] = true;
  }
  const records = completionRecordsFromSolves(labOnly);
  assert.equal(records.builderTrackComplete, false);
  assert.equal(records.records.length, 0);
  for (const id of ['bld03-ci', 'bld04-ci', 'bld05-ci', 'bld06-ci', 'bld07-ci', 'bld08-ci']) {
    const graded = gradeSubmission({ questionId: id, kind: 'lab', outputs: { ok: true } });
    assert.equal(graded.ok, false, id);
  }
  assert.equal(BUILDER_CI_GATES['builder-03'].exactTests, 21);
});

test('homepage JavaScript budgets stay bounded before and after deferred boot', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const initial = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((match) => match[1]);
  const initialBytes = initial.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.ok(initialBytes < 120000, `initial homepage JS is ${initialBytes} bytes`);
  const boot = readFileSync('public/js/homeBoot.js', 'utf8');
  assert.match(boot, /ensureStudyBot/);
  assert.match(boot, /ensureGithubPow/);
  assert.match(boot, /ensurePlaybook/);
  const eagerBlock = boot.slice(boot.indexOf('HOME_SCRIPTS'), boot.indexOf('const loaded'));
  const eager = [...eagerBlock.matchAll(/src: '([^']+)'/g)].map((match) => match[1]);
  const bootBytes = eager.reduce((sum, src) => sum + readFileSync(`public${src}`).length, 0);
  assert.equal(eager.includes('/js/studyBot.js'), false);
  assert.equal(eager.includes('/js/githubPow.js'), false);
  assert.equal(eager.includes('/js/data/playbookData.js'), false);
  const afterBoot = initialBytes + bootBytes;
  assert.ok(afterBoot < 420000, `homepage JS after boot is ${afterBoot} bytes`);
});

test('builder lessons link their GitHub templates and keep CI badges off task 3', () => {
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    const html = htmlFor(`/builder/${n}`);
    assert.match(html, /data-builder-completion-checklist/);
    assert.match(html, /github.com\/WestRocky\/spaceeggz\/tree\/main\/templates\/builder-/);
    assert.match(html, /Server-graded practice/);
    assert.doesNotMatch(html, /Verified practice CI gate/);
  }
});
