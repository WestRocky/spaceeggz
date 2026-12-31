import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BUILDER_CI_GATES } from '../functions/_lib/builderCiVerify.js';

const SETUP_HEADING = 'Set up your repo';
const EXAMPLE_SENTENCE = 'No public example run is published yet';
const RUN_URL_FORM = 'https://github.com/<owner>/<repo>/actions/runs/<run_id>';

const LABS = {
  '04': {
    id: 'builder-04',
    folder: 'templates/builder-04-memory',
    workflow: '.github/workflows/builder-04-memory.yml',
    impl: 'memory.py',
    commands: [
      'python -m pip install pytest==8.3.4',
      'python scripts/check_required_tests.py',
      'python -m pytest -v tests/test_memory.py'
    ],
    workflowNeedles: [
      'python -m pip install pytest==8.3.4',
      'python scripts/check_required_tests.py',
      'python -m pytest -v --tb=short --junitxml=eval-results.xml tests/test_memory.py'
    ],
    pinned: ['tests/test_memory.py', 'required_tests.json', 'scripts/check_required_tests.py', 'package.json']
  },
  '05': {
    id: 'builder-05',
    folder: 'templates/builder-05-mcp-server',
    workflow: '.github/workflows/builder-05-mcp.yml',
    impl: 'server.mjs',
    commands: [
      'node scripts/check_required_tests.mjs',
      'node --test tests/server.test.mjs'
    ],
    workflowNeedles: [
      'node-version: "22"',
      'node scripts/check_required_tests.mjs',
      'node --test --test-reporter=junit --test-reporter-destination=eval-results.xml tests/server.test.mjs'
    ],
    pinned: ['tests/server.test.mjs', 'required_tests.json', 'scripts/check_required_tests.mjs', 'package.json']
  },
  '06': {
    id: 'builder-06',
    folder: 'templates/builder-06-orchestration',
    workflow: '.github/workflows/builder-06-orchestration.yml',
    impl: 'triad.py',
    commands: [
      'python -m pip install pytest==8.3.4',
      'python scripts/check_required_tests.py',
      'python -m pytest -v tests/test_orchestration.py'
    ],
    workflowNeedles: [
      'python -m pip install pytest==8.3.4',
      'python scripts/check_required_tests.py',
      'python -m pytest -v --tb=short --junitxml=eval-results.xml tests/test_orchestration.py'
    ],
    pinned: ['tests/test_orchestration.py', 'required_tests.json', 'scripts/check_required_tests.py']
  },
  '07': {
    id: 'builder-07',
    folder: 'templates/builder-07-tracing',
    workflow: '.github/workflows/builder-07-tracing.yml',
    impl: 'tracing.py',
    commands: [
      'python -m pip install pytest==8.3.4',
      'python scripts/check_required_tests.py',
      'python -m pytest -v tests/test_tracing.py'
    ],
    workflowNeedles: [
      'python -m pip install pytest==8.3.4',
      'python scripts/check_required_tests.py',
      'python -m pytest -v --tb=short --junitxml=eval-results.xml tests/test_tracing.py'
    ],
    pinned: ['tests/test_tracing.py', 'required_tests.json', 'scripts/check_required_tests.py']
  },
  '08': {
    id: 'builder-08',
    folder: 'templates/builder-08-deploy',
    workflow: '.github/workflows/builder-08-deploy.yml',
    impl: 'server.mjs',
    commands: [
      'node scripts/check_required_tests.mjs',
      'docker build -t spaceeggz-builder-08 .',
      'node --test tests/server.test.mjs'
    ],
    workflowNeedles: [
      'node-version: "22"',
      'node scripts/check_required_tests.mjs',
      'docker build -t spaceeggz-builder-08 .',
      'docker run -d --name builder08 -p 8080:8080 spaceeggz-builder-08',
      'node --test --test-reporter=junit --test-reporter-destination=eval-results.xml tests/server.test.mjs'
    ],
    pinned: ['tests/server.test.mjs', 'required_tests.json', 'scripts/check_required_tests.mjs', 'Dockerfile', 'package.json']
  }
};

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

test('BUILDER-04 through BUILDER-08 prerenders include lab-specific Set up your repo steps', () => {
  const verify = readFileSync('functions/_lib/builderCiVerify.js', 'utf8');
  assert.match(verify, /https:\/\/github\.com\/<owner>\/<repo>\/actions\/runs\/<run_id>/);

  for (const [n, lab] of Object.entries(LABS)) {
    const html = htmlFor(`/builder/${n}`);
    const readme = readFileSync(`${lab.folder}/README.md`, 'utf8');
    const workflow = readFileSync(`${lab.folder}/${lab.workflow}`, 'utf8');
    const gate = BUILDER_CI_GATES[lab.id];

    assert.equal(countOccurrences(html, SETUP_HEADING), 1, `/builder/${n} heading`);
    assert.equal(countOccurrences(html, EXAMPLE_SENTENCE), 1, `/builder/${n} example sentence`);
    assert.match(html, new RegExp(`data-builder-${n}-setup`));
    assert.match(html, new RegExp(lab.folder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(html, new RegExp(lab.workflow.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(html, new RegExp(`Implement <code>${lab.impl}<\\/code>`));
    assert.match(html, /Create a new public GitHub repository/);
    assert.match(html, /Put the copied files at the root of that repository/);
    assert.match(html, /The repository must be public/);
    assert.match(html, /Other extra files fail verification with a 422/);
    assert.match(html, /does not check SLSA provenance or a Cosign signature/);
    assert.doesNotMatch(html, /Use this template/);
    assert.doesNotMatch(html, /uv run pytest/);
    assert.doesNotMatch(html, /templates\/builder-03-evals/);
    assert.match(html, /https:\/\/github\.com\/&lt;owner&gt;\/&lt;repo&gt;\/actions\/runs\/&lt;run_id&gt;/);

    for (const command of lab.commands) {
      assert.equal(html.includes(command), true, `${lab.id} ${command}`);
    }
    for (const file of lab.pinned) {
      assert.equal(html.includes(file), true, `${lab.id} unchanged ${file}`);
    }

    assert.match(readme, /Copy this folder into a public GitHub repository/);
    assert.match(readme, new RegExp(lab.impl.replace('.', '\\.')));
    for (const needle of lab.workflowNeedles) {
      assert.equal(workflow.includes(needle), true, `${lab.id} workflow ${needle}`);
    }
    assert.equal(gate.workflow, lab.workflow);
    assert.equal(gate.implementationFiles[0].path, lab.impl);
    assert.equal(
      createHash('sha256').update(workflow).digest('hex'),
      gate.workflowSha256
    );
    assert.equal(gate.artifact, 'eval-results');
  }

  const html05 = htmlFor('/builder/05');
  assert.match(html05, /builder-05-mcp\.yml/);
  assert.doesNotMatch(html05, /builder-05-mcp-server\.yml/);

  const html08 = htmlFor('/builder/08');
  assert.match(html08, /Docker is required for the GitHub Actions job/);
  assert.match(html08, /If Docker is not installed, the container health test starts a local Node server instead/);
  assert.match(readFileSync('templates/builder-08-deploy/tests/server.test.mjs', 'utf8'), /spawnSync\("docker", \["--version"\]/);
  assert.match(readFileSync('templates/builder-08-deploy/.github/workflows/builder-08-deploy.yml', 'utf8'), /docker build -t spaceeggz-builder-08 \./);
});

test('BUILDER-04 through BUILDER-08 JavaScript renderers keep the same setup facts', () => {
  const sources = [
    readFileSync('public/js/appLite.js', 'utf8'),
    readFileSync('public/js/builderHandsOn.js', 'utf8'),
    readFileSync('scripts/prerender-routes.mjs', 'utf8')
  ];
  assert.match(readFileSync('public/js/app.js', 'utf8'), /BuilderHandsOn\.setupHtml/);
  for (const source of sources) {
    assert.equal(source.includes('Use this template'), false);
    assert.equal(source.includes('uv run pytest'), false);
    for (const lab of Object.values(LABS)) {
      assert.match(source, new RegExp(lab.folder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(source, new RegExp(lab.workflow.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      for (const command of lab.commands) {
        assert.equal(source.includes(command), true, command);
      }
    }
  }
  assert.match(readFileSync('public/styles/practice.css', 'utf8'), /\[data-builder-setup\] pre/);
  assert.match(readFileSync('public/styles/mobile.css', 'utf8'), /\[data-builder-setup\] pre/);
  assert.doesNotMatch(readFileSync('public/js/builderHandsOn.js', 'utf8'), /No public example run is published yet/);
  assert.match(readFileSync('public/js/appLite.js', 'utf8'), /No public example run is published yet/);
  assert.match(readFileSync('public/js/app.js', 'utf8'), /No public example run is published yet/);
  assert.match(readFileSync('functions/_lib/builderCiVerify.js', 'utf8'), new RegExp(RUN_URL_FORM.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});
