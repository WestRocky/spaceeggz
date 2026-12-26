import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CANONICAL_YAML_SHA256 = '04a4b193cd87461846dc4d1e45f130ad68179dd1746fe5202ea6e65904897b16';

function loadPlaybook() {
  const sandbox = { window: {} };
  sandbox.window.AgentBox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.DATA;
}

function loadAppHelpers() {
  const sandbox = {
    window: {
      AgentBox: {},
      location: { hash: '' },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {}
    },
    document: {
      addEventListener() {},
      getElementById() { return null; },
      querySelectorAll() { return []; },
      querySelector() { return null; }
    },
    history: { replaceState() {} }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/app.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.App;
}

function loadLocalDossier(savedState) {
  const storage = {
    agentbox_2027_playbook_v1: JSON.stringify(savedState)
  };
  const sandbox = {
    window: { AgentBox: {} },
    localStorage: {
      getItem(key) { return storage[key] || null; },
      setItem(key, value) { storage[key] = String(value); }
    },
    console
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.localStorage = sandbox.localStorage;
  sandbox.window.AgentBox.generateCapstoneBriefMarkdown = () => '';
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return {
    Store: sandbox.window.AgentBox.Store,
    Profile: sandbox.window.AgentBox.OperatorProfile,
    storage
  };
}

test('A1 forged localStorage receipts fail closed on #/operator/me', () => {
  const { Store, Profile } = loadLocalDossier({
    xp: 5000,
    solvedQuestions: { 'r0-q1': true },
    verifiedArtifacts: {
      'room-06': {
        url: 'https://github.com/octocat/Hello-World/actions/runs/99',
        repoUrl: 'https://github.com/octocat/Hello-World',
        workflowRunUrl: 'https://github.com/octocat/Hello-World/actions/runs/99',
        commitSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        status: 'verified',
        receiptVerified: true,
        receipt: {
          payload: { room_id: 'ROOM-06', head_sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
          signature: 'forged-signature'
        }
      }
    }
  });

  const stored = Store.getState().verifiedArtifacts['room-06'];
  assert.equal(stored.receiptVerified, null);
  const dossier = Profile.localDossier();
  const html = Profile.render(dossier);
  assert.equal(dossier.verifiedRooms, 0);
  assert.equal(dossier.rank, 'Unverified');
  assert.match(html, /UNVERIFIED/);
  assert.match(html, /LOCAL OPERATOR PREVIEW \(NOT PUBLIC\)/);
  assert.doesNotMatch(html, /VERIFIED \(CI \+ SHA\)/);
  assert.doesNotMatch(html, /1 CI-VERIFIED/);
  assert.doesNotMatch(html, /MISSION COMMANDER/i);
  assert.doesNotMatch(html, /Mission Commander/);
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /hideCommander/);
  assert.match(app, /currentView === 'operator' && operatorHandle === 'me' && !verifiedLocal/);
});

test('A1 Store.importJson distrusts client receiptVerified flags', () => {
  const { Store, Profile } = loadLocalDossier({ xp: 0, verifiedArtifacts: {} });
  Store.importJson(JSON.stringify({
    xp: 5000,
    verifiedArtifacts: {
      'room-01': {
        url: 'https://github.com/octocat/Hello-World/actions/runs/1',
        receiptVerified: true,
        status: 'verified',
        receipt: { signature: 'forged-signature', payload: { head_sha: 'bbbbbbb' } }
      }
    }
  }));
  assert.equal(Store.getState().verifiedArtifacts['room-01'].receiptVerified, null);
  const html = Profile.render(Profile.localDossier());
  assert.doesNotMatch(html, /VERIFIED \(CI \+ SHA\)/);
  assert.doesNotMatch(html, /Mission Commander/);
});

test('A2 omitted claimed_github_username is rejected before GitHub in source', () => {
  const verify = readFileSync('functions/_lib/verifyArtifact.js', 'utf8');
  const fn = verify.slice(verify.indexOf('export async function verifyArtifactRequest'));
  const claimedIdx = fn.indexOf('claimed_github_username is required');
  const githubIdx = fn.indexOf('https://api.github.com/repos/');
  assert.ok(claimedIdx > -1 && githubIdx > claimedIdx);
});

test('B1 start-here matches Command HQ engineering prerequisites', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  const start = app.slice(app.indexOf('function renderStartHere'));
  assert.match(start, /Python 3\.12\+/);
  assert.match(app.slice(app.indexOf('function renderEngineeringPrereqs'), app.indexOf('function renderStartHere')), /Git &amp; GitHub Actions/);
  assert.match(start, /\$\{renderEngineeringPrereqs\(\)\}/);
  assert.doesNotMatch(start.slice(0, start.indexOf('renderEngineeringPrereqs()')), /Python 3\.12\+ · Git/);
  assert.match(start, /JSON Schema \/ Pydantic/);
  assert.match(start, /Who should NOT start here\?/);
  assert.match(start, /This is not a weekend checklist/);
  assert.match(start, /Python 3\.12\+/);
  assert.doesNotMatch(start, /BEGINNER GUIDE \/\/ ZERO EXPERIENCE NEEDED/);
  assert.doesNotMatch(start, /You do not need coding, cybersecurity, or your own AI bot to begin/);
  assert.doesNotMatch(start, /zero experience/i);
  assert.doesNotMatch(start, /no coding required/i);
  assert.doesNotMatch(start, /'No\. Start with Room 00/);
});

test('B2 joke distractors and telegraphed answers are gone', () => {
  const data = loadPlaybook();
  const rooms = Object.fromEntries(data.rooms.map((room) => [room.id, room]));
  const r4 = rooms['room-04'].tasks[0];
  const r5 = rooms['room-05'].tasks[0];
  const r9 = rooms['room-09'].tasks[0];
  const r4q1 = r4.questions.find((q) => q.id === 'r4-q1');
  const r5q1 = r5.questions.find((q) => q.id === 'r5-q1');
  const r5q2 = r5.questions.find((q) => q.id === 'r5-q2');
  const r9q1 = r9.questions.find((q) => q.id === 'r9-q1');

  assert.equal(r4q1.options.includes('Unbounded shared message history across all sub-agents'), true);
  assert.equal(r4q1.options.some((opt) => /emoji set/i.test(opt)), false);
  assert.doesNotMatch(r4.intel, /payload contract, where the evidence came from, and when the swarm must halt/);

  assert.equal(r5q1.options.includes('Pin a lower model temperature without auditing tool permissions or runner secrets'), true);
  assert.equal(r5q1.options.some((opt) => /rolling-release/i.test(opt)), false);
  assert.doesNotMatch(r5.intel, /<strong>first strip automation runners, credentials, and private data from it<\/strong>/);

  assert.equal(r5q2.options.some((opt) => /average prompt character length/.test(opt)), true);
  assert.equal(r5q2.options.some((opt) => /total container image size/.test(opt)), true);
  assert.equal(r5q2.options.some((opt) => /operator mood|GitHub stars/.test(opt)), false);

  assert.equal(r9q1.options.includes('Re-enqueue the message indefinitely without an idempotency key'), true);
  assert.equal(r9q1.options.some((opt) => /hope the customer notices/.test(opt)), false);
});

test('B3 reference dossier and evidence labels require signed receipts', () => {
  const sandbox = { window: { AgentBox: { generateCapstoneBriefMarkdown: () => '' } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  const Profile = sandbox.window.AgentBox.OperatorProfile;
  const reference = Profile.referenceDossier();
  const html = Profile.render(reference);
  assert.equal(reference.verifiedRooms, 0);
  assert.match(html, /REFERENCE SAMPLE · TIER 1B KEYLESS OIDC \(LIVE\)/);
  assert.doesNotMatch(html, /CI-Verified Rooms 10\/10/);
  assert.match(html, /Self-Reported METRICS/);
  assert.doesNotMatch(html, /Verified METRICS/);
  assert.match(html, /Self-Reported · P50\/P95 · COST\/TASK/);

  const profileSrc = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.match(profileSrc, /receiptVerified === true/);
  assert.match(profileSrc, /function evidenceLabel/);
  assert.doesNotMatch(profileSrc, /looksVerified/);

  const helperSandbox = { window: { AgentBox: {} } };
  vm.createContext(helperSandbox);
  vm.runInContext(readFileSync('public/js/capstoneHelpers.js', 'utf8'), helperSandbox);
  const brief = helperSandbox.window.AgentBox.generateCapstoneBriefMarkdown({
    operator: 'Reference Showcase Operator',
    evals: reference.evals
  });
  assert.match(brief, /Metric source:\*\* Self-Reported/);
  assert.doesNotMatch(brief, /Metric source:\*\* Verified/);
  assert.doesNotMatch(brief, /Verified Schema Pass Rate/);
});

test('B polish LAB 06 log, canonical YAML hash, and room aliases', () => {
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.doesNotMatch(engine, /leave the CI bypass trap off/);

  const data = loadPlaybook();
  const hash = createHash('sha256').update(data.agentEvalsYml).digest('hex');
  assert.equal(hash, CANONICAL_YAML_SHA256);
  assert.match(data.agentEvalsYml, /--min-tests 25/);
  assert.match(data.agentEvalsYml, /--require test_fail_closed/);
  assert.doesNotMatch(data.agentEvalsYml, /OPENAI_API_KEY/);

  const App = loadAppHelpers();
  for (const num of ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09']) {
    const parsed = App.parseHash(`#/room/room-${num}`);
    assert.equal(parsed.view, 'room');
    assert.equal(parsed.roomId, `room-${num}`);
    const pow = App.parseHash(`#/room/room-${num}/pow`);
    assert.equal(pow.view, 'pow');
    assert.equal(pow.roomId, `room-${num}`);
  }
});

test('C routing alias and mobile Study Bot / dossier polish', () => {
  const App = loadAppHelpers();
  assert.equal(App.parseHash('#/rooms').view, 'rooms');
  assert.equal(App.parseHash('#/learning-path').view, 'rooms');

  const css = readFileSync('public/styles/main.css', 'utf8');
  const html = readFileSync('public/index.html', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const capstone = readFileSync('public/js/capstone.js', 'utf8');
  const profile = readFileSync('public/js/operatorProfile.js', 'utf8');

  assert.match(html, /id="study-bot-header-btn"/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*\.study-bot-fab[\s\S]*display:\s*none;/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*\.study-bot-header-btn[\s\S]*display:\s*inline-flex;/);
  assert.match(app, /placeholder="github.com\/\.\.\.\/actions\/runs\/123"/);
  assert.match(capstone, /status\.dataset\.state = 'error'/);
  assert.match(profile, /Scroll horizontally →/);
  assert.match(css, /Scroll horizontally|table-scroll-hint/);
  assert.match(css, /\.table-scroll-hint/);
  const helpers = readFileSync('public/js/capstoneHelpers.js', 'utf8');
  assert.match(helpers, /receiptVerified === true/);
  assert.doesNotMatch(helpers, /looksVerified|actions\\\/runs\\\/\\d\+/);
});
