import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Item 1: unified Tier 1B (Live) vs Tier 2 (Planned) wording with no contradictory OIDC copy', () => {
  const op = read('public/js/operatorProfile.js');
  const app = read('public/js/app.js');
  assert.match(op, /data-tier-distinction/);
  assert.match(op, /TIER 1B · KEYLESS OIDC \(LIVE\)/);
  assert.doesNotMatch(op, /Tier 2 OIDC\/Cosign certification is not live/);
  assert.equal((app.match(/The Field Manual stays readable without an account\. Browser drill checkpoints remain local to this device; sign in with email and password, or use Create Account, to sync progress to the cloud and attach Tier 1 \(self-hosted CI\) credentials to your own operator portfolio\./g) || []).length, 2);
  assert.doesNotMatch(app, /planned and not yet live/);
  for (const rel of ['public/js/capstone.js', 'public/js/powBlueprint.js', 'public/js/data/powBlueprints.js']) {
    assert.doesNotMatch(read(rel), /not live|not deployed/, rel);
  }
  const tier2 = read('public/js/data/tier2Bundle.js');
  assert.match(tier2, /function failClosed\(reason\)/);
});

test('Item 2: non-matrix rooms link to their own template files, never another room', () => {
  const op = read('public/js/operatorProfile.js');
  const context = { window: {} };
  vm.runInNewContext(read('public/js/data/provenanceManifest.js'), context);
  const rows = context.window.AgentBox.provenance_manifest.artifacts;
  assert.equal(rows.length, 11);
  for (const row of rows) {
    if (row.status === 'CI Matrix · OIDC') {
      assert.ok(row.jobUrl.endsWith('/job/' + row.jobId));
      assert.equal(row.jobName, 'Room Evidence (' + row.roomKey + ')');
    } else {
      assert.equal(row.status, 'Matrix Spec Ready · Awaiting Run');
      assert.equal(row.jobUrl, null);
      assert.equal(row.sha256, null);
      assert.match(row.workflowSpecUrl, /\/\.github\/workflows\/eval-verify\.yml$/);
    }
  }
  assert.match(op, /window\.AgentBox\.Provenance\.renderTable\(\)/);
  const css = read('public/styles/main.css');
  assert.match(css, /\.operator-artifacts \.pow-table \{[\s\S]*?table-layout: fixed;/);
});

test('Item 3: NIST and OWASP list items linkify file references into evidence pills', () => {
  const op = read('public/js/operatorProfile.js');
  assert.match(op, /function linkifyEvidence\(text\)/);
  assert.match(op, /<li>' \+ linkifyEvidence\(item\)/);
  assert.match(op, /compliance-inline-evidence/);
  const comp = read('public/js/data/complianceMappings.js');
  assert.match(comp, /not a certification/);
});

test('Item 4: Codex filter pills stay on one row on desktop', () => {
  const css = read('public/styles/main.css');
  assert.match(css, /@media \(min-width: 769px\) \{\s*\.codex-filters \{\s*flex-wrap: nowrap;/);
});

test('Item 5: Start Here drops duplicate prerequisites and flag wording; Room 01 uses checkpoint', () => {
  const app = read('public/js/app.js');
  const pb = read('public/js/data/playbookData.js');
  assert.doesNotMatch(app, /Follow these four steps after you can work in Python 3\.12\+/);
  assert.doesNotMatch(app, /flag answers|flag strings/);
  assert.match(app, /Will syncing spoil checkpoint answers in my public repo\?/);
  assert.match(pb, /Submit the bare digest printed by verify_room01\.py/);
  assert.doesNotMatch(pb, /completion flag|capture the flag|Submit the flag|mint a flag|Capstone Flag/);
  assert.match(app, /practice-xp-muted/);
});

test('Item 3b: every evidence alias resolves to a file committed on template main 0ddde8d1', () => {
  const op = read('public/js/operatorProfile.js');
  const setBlock = op.slice(op.indexOf('const TEMPLATE_FILES'), op.indexOf('const EVIDENCE_ALIASES'));
  const files = new Set([...setBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]));
  const aliasBlock = op.slice(op.indexOf('const EVIDENCE_ALIASES'), op.indexOf('function resolveEvidencePath'));
  const targets = [...aliasBlock.matchAll(/:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(targets.length >= 10);
  for (const t of targets) assert.ok(files.has(t), t + ' must exist on template main');
  for (const row of ['tests/test_room00_policy_gate.py', 'tests/test_room02_git_hygiene.py', 'architecture/STATE_SCHEMA.md', '.github/workflows/eval-verify.yml', 'evals/cases.json', 'labs/room-08/tests/test_sandbox_escape.py']) {
    assert.ok(files.has(row), row);
  }
});

test('Item 1b: reference compliance honesty tag uses Tier 1B live wording', () => {
  const op = read('public/js/operatorProfile.js');
  assert.match(op, /showcaseTier1b \? 'TIER 1B · KEYLESS OIDC \(LIVE\)'/);
  assert.doesNotMatch(read('public/js/capstone.js'), /unless a live Tier 2 OIDC\/Cosign runner/);
  assert.doesNotMatch(read('public/js/app.js'), /until externally verified by a pinned OIDC\/Cosign grader/);
});
