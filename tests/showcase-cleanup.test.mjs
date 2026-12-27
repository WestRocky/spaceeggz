import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseModule } from '../scripts/ingest-provenance-manifest.mjs';

const SHOWCASE_SHA = '6df5a8032b35aa64e48859c7fef9dc090dceb569';
const SHOWCASE_RUN = '52163383061';
const LAB_IDS = [
  'gap-matcher',
  'inbox-shield',
  'skill-extractor',
  'n8n-gate',
  'langgraph-swarm',
  'eval-lab',
  'eval-gate',
  'rag-eval',
  'tool-sandbox',
  'reliability-lab'
];

function loadProfile() {
  const sandbox = { window: { AgentBox: { generateCapstoneBriefMarkdown: () => 'brief' } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.OperatorProfile;
}

function loadLabs() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/labs/labEngine.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.Labs;
}

test('reference dossier and Command HQ pin the attested main run and inspectable room artifacts', () => {
  const Profile = loadProfile();
  const html = Profile.render(Profile.referenceDossier());
  const app = readFileSync('public/js/app.js', 'utf8');
  const profileSrc = readFileSync('public/js/operatorProfile.js', 'utf8');

  assert.match(html, new RegExp(`actions/runs/${SHOWCASE_RUN}`));
  assert.match(html, new RegExp(SHOWCASE_SHA));
  assert.match(html, /TIER 1B · KEYLESS OIDC \(LIVE\)|Tier 2 · Blind-Grader Attested \(Live\)/);
  assert.match(html, /60\/60 deterministic eval cases \(schema_structured_output 15\/15, prompt_injection_boundary 20\/20, fail_closed_connector 15\/15, idempotency_concurrency 10\/10\) · 797\/797 pytest tests \(1,753 static assertions\) · verifier_overhead_p95_ms 16\.961 · end_to_end_task_latency_p95_ms 17\.105/);
  assert.doesNotMatch(html, /51867578737/);
  assert.doesNotMatch(html, /ba6533ea01f1f4d092744b94d99c6c5b864ee25f/);
  assert.doesNotMatch(profileSrc, /51867578737/);
  assert.doesNotMatch(profileSrc, /ba6533ea01f1f4d092744b94d99c6c5b864ee25f/);

  const signed = JSON.parse(readFileSync('public/data/provenance_manifest.json', 'utf8'));
  const { data: provenance } = parseModule(readFileSync('public/js/data/provenanceManifest.js', 'utf8'));
  assert.equal(provenance.artifacts.length, 11);
  for (const row of provenance.artifacts) {
    assert.ok(signed.subjects.room_matrix_artifacts[row.roomKey]);
    const href = 'https://github.com/WestRocky/agentbox-capstone-template/actions/runs/' + SHOWCASE_RUN + '/job/' + row.jobId;
    assert.equal(row.jobUrl, href);
    assert.ok(html.includes(href), row.artifactId);
  }

  assert.match(app, /data-reference-showcase/);
  const tele = readFileSync('public/js/data/referenceTelemetry.js', 'utf8');
  assert.match(tele, /workflowRunId: PROVENANCE\.workflowRunId/);
  assert.match(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), /"workflowRunId": "52163383061"/);
  assert.match(tele, /verifierOverheadP95Ms:\s*16\.961/);
  assert.match(tele, /harnessWallClockP95Ms:\s*17\.105/);
  assert.match(app, /at commit \$\{shortSha\}/);
  assert.match(app, /60\/60/);
  assert.match(app, /window\.AgentBox\.Provenance\.pytestSummary\(\)/);
  assert.match(app, /Self-Verified \/ Unattested/);
  assert.doesNotMatch(app, /51867578737/);
  assert.doesNotMatch(app, /ba6533ea/);
});

test('Rooms 01-09 lab checkbox titles have zero numeric prefixes', () => {
  const Labs = loadLabs();
  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.doesNotMatch(engine, /title: '[1-5]\. /);
  assert.doesNotMatch(engine, /toggle-title">[1-5]\. /);

  for (const labId of LAB_IDS) {
    const html = Labs.render(labId);
    const titles = [...html.matchAll(/<div class="toggle-title"[^>]*>([^<]+)<\/div>/g)].map((match) => match[1].trim());
    for (const title of titles) {
      assert.doesNotMatch(title, /^[1-5]\.\s/, `${labId} checkbox title still numbered: ${title}`);
    }
  }

  const room01 = Labs.render('inbox-shield');
  const room02 = Labs.render('skill-extractor');
  assert.match(room01, /Define Explicit Input & Output Schemas/);
  assert.match(room01, /Choose a verifier confidence threshold/);
  assert.doesNotMatch(room01, /1\. Define Explicit/);
  assert.doesNotMatch(room01, /5\. Choose a verifier/);
  assert.match(room02, /Scrub Hardcoded API Key/);
  assert.doesNotMatch(room02, /1\. Scrub Hardcoded/);
});
