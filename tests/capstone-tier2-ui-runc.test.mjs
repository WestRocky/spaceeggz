import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(path, 'utf8');
const css = read('public/styles/main.css');
const capstone = read('public/js/capstone.js');

function extract(name, nextName) {
  const start = capstone.indexOf('function ' + name + '(');
  const end = capstone.indexOf('function ' + nextName + '(', start);
  assert.ok(start >= 0 && end > start);
  return capstone.slice(start, end);
}

test('#/capstone hides the Tier 2 auth gate and operator panel when hidden', () => {
  assert.match(css, /\.tier2-v2-auth-gate\[hidden\],\s*\.tier2-v2-operator-panel\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
});

test('#/capstone aligns only the Stage 3 repository and commit fields', () => {
  assert.match(css, /\.tier2-v2-form-grid > label\.capstone-form\s*\{[^}]*grid-template-rows:\s*1fr auto;/);
  assert.match(css, /\.tier2-v2-form-grid > label\.capstone-form > input\s*\{\s*align-self:\s*end;/);
  assert.match(capstone, /<label class="capstone-form"><span>Public Repository \(<code>owner\/repo<\/code>\)<\/span>/);
  assert.match(capstone, /<label class="capstone-form"><span>Pinned 40-Char Commit SHA<\/span>/);
  assert.match(css, /\n\.capstone-form \{\s*display: grid;\s*gap: 12px;\s*\}/);
});

test('Tier 2 isolation copy discloses the runc fallback and records no runsc-only claim', () => {
  const summary = capstone.match(/<p class="muted tier2-v2-isolation-summary">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
  for (const text of [summary, read('README.md').replaceAll(String.fromCharCode(96), '')]) {
    assert.match(text, /prefers gVisor \(runsc\)/);
    assert.match(text, /falls back to runc on GitHub-hosted runners where gVisor is unavailable/);
    assert.match(text, /isolation_runtime/);
  }
  for (const path of ['public/js/capstone.js', 'public/js/operatorProfile.js', 'README.md']) {
    assert.doesNotMatch(read(path), /(?:always|only|exclusively)\s+(?:runs?|uses?|executes?|under|in|with)[^.<\n]{0,30}(?:gVisor|runsc)/i);
  }
});

test('#/capstone run history displays the runtime recorded by each verdict', () => {
  const tbody = { innerHTML: '', querySelectorAll: () => [] };
  const context = {
    root: { querySelector: () => tbody },
    escapeHtml: (v) => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  };
  vm.runInNewContext(extract('statusStageLabel', 'scheduleTier2Poll'), context);
  context.renderTier2Runs([
    { dispatch_id: 'a', candidate_sha: '', verdict_summary: { isolation_runtime: 'runc' } },
    { dispatch_id: 'b', candidate_sha: '', verdict_json: JSON.stringify({ isolation_runtime: 'runsc' }) },
    { dispatch_id: 'c', candidate_sha: '' },
    { dispatch_id: 'd', candidate_sha: '', verdict_json: '{bad' },
    { dispatch_id: 'e', candidate_sha: '', verdict_summary: { isolation_runtime: '<x>' } }
  ], 'tester');
  const values = [...tbody.innerHTML.matchAll(/data-isolation-runtime>isolation_runtime: (.*?)<\/div>/g)].map((m) => m[1]);
  assert.deepEqual(values, ['runc', 'runsc', 'not recorded', 'not recorded', '&lt;x&gt;']);
});
