import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BUILDER_CI_GATES } from '../functions/_lib/builderCiVerify.js';

const SETUP_HEADING = 'Set up your repo';
const LOCAL_COMMANDS = [
  'python -m pip install pytest==8.3.4',
  'python scripts/check_required_tests.py',
  'python -m pytest -v tests/test_agent_evals.py'
];
const RUN_URL_FORM = 'https://github.com/<owner>/<repo>/actions/runs/<run_id>';
const STATUS_JS = 'This page shows complete or not complete after it loads with JavaScript.';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let from = 0;
  while (from <= haystack.length) {
    const index = haystack.indexOf(needle, from);
    if (index === -1) break;
    count += 1;
    from = index + needle.length;
  }
  return count;
}

test('BUILDER-03 prerender includes Set up your repo steps that match the template and verifier', () => {
  const html = htmlFor('/builder/03');
  const readme = readFileSync('templates/builder-03-evals/README.md', 'utf8');
  const workflow = readFileSync('templates/builder-03-evals/.github/workflows/builder-03-evals.yml', 'utf8');
  const verify = readFileSync('functions/_lib/builderCiVerify.js', 'utf8');
  const gate = BUILDER_CI_GATES['builder-03'];

  assert.equal(countOccurrences(html, SETUP_HEADING), 1);
  assert.match(html, /data-builder-03-setup/);
  assert.match(html, /templates\/builder-03-evals/);
  assert.match(html, /Create a new public GitHub repository/);
  assert.match(html, /Put the copied files at the root of that repository/);
  assert.match(html, /baseline_results\.json<\/code> unchanged/);
  assert.match(html, /The repository must be public/);
  assert.match(html, /Other extra files fail verification with a 422/);
  assert.match(html, new RegExp(STATUS_JS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(html, /Use this template/);
  assert.doesNotMatch(html, /uv run pytest/);
  assert.match(html, /No public example run is published yet/);

  for (const command of LOCAL_COMMANDS) {
    assert.equal(html.includes(command), true, command);
  }
  assert.match(html, /https:\/\/github\.com\/&lt;owner&gt;\/&lt;repo&gt;\/actions\/runs\/&lt;run_id&gt;/);

  assert.match(readme, /Copy this folder into a new public GitHub repository/);
  assert.match(readme, /baseline_results\.json` must not be edited/);
  assert.match(readme, /Paste that run URL on the BUILDER-03 lesson and verify it/);
  assert.match(workflow, /python -m pip install pytest==8\.3\.4/);
  assert.match(workflow, /python scripts\/check_required_tests\.py/);
  assert.match(workflow, /python -m pytest -v --tb=short --junitxml=eval-results\.xml tests\/test_agent_evals\.py/);
  assert.match(verify, /https:\/\/github\.com\/<owner>\/<repo>\/actions\/runs\/<run_id>/);
  assert.equal(
    createHash('sha256').update(workflow).digest('hex'),
    gate.workflowSha256
  );
  assert.equal(gate.workflow, '.github/workflows/builder-03-evals.yml');
});

test('BUILDER-04 through BUILDER-08 prerenders do not copy the BUILDER-03 setup facts', () => {
  for (const n of ['04', '05', '06', '07', '08']) {
    const html = htmlFor(`/builder/${n}`);
    assert.equal(html.includes('data-builder-03-setup'), false, `/builder/${n}`);
    assert.equal(html.includes('templates/builder-03-evals'), false, `/builder/${n}`);
    assert.equal(html.includes('baseline_results.json'), false, `/builder/${n}`);
    assert.match(html, /Status: not recorded in this static view/);
  }
});

test('BUILDER-03 JavaScript renderers keep one Set up your repo block and the verified URL form', () => {
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  const handsOn = readFileSync('public/js/builderHandsOn.js', 'utf8');
  for (const source of [appLite, prerender, handsOn]) {
    assert.match(source, /data-builder-03-setup/);
    for (const command of LOCAL_COMMANDS) {
      assert.equal(source.includes(command), true, command);
    }
    assert.equal(source.includes('Use this template'), false);
    assert.equal(source.includes('uv run pytest'), false);
  }
  assert.match(app, /BuilderHandsOn\.setupHtml/);
  assert.match(appLite, /BuilderHandsOn\.setupHtml/);
  assert.equal(countOccurrences(htmlFor('/builder/03'), SETUP_HEADING), 1);
  assert.match(prerender, new RegExp(STATUS_JS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(readFileSync('public/js/builderHandsOn.js', 'utf8'), /\/api\/builder-ci\/verify/);
  assert.match(readFileSync('functions/_lib/builderCiVerify.js', 'utf8'), new RegExp(RUN_URL_FORM.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(readFileSync('public/styles/practice.css', 'utf8'), /\[data-builder-03-setup\] pre/);
  assert.match(readFileSync('public/styles/mobile.css', 'utf8'), /\[data-builder-03-setup\] pre/);
});
