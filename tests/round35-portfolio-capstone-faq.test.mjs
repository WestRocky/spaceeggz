import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CAPSTONE_CI_GATE } from '../functions/_lib/builderCiVerify.js';
import { normalizeHandle } from '../functions/_lib/publicProfile.js';

const HOWTO_HEADING = 'Turn on your public profile';
const SETUP_HEADING = 'Set up your repo';
const FAQ_QUESTION = 'What does a public profile show?';
const SHARE_SENTENCE = 'When you share it, describe it as a verified completion record, not a certificate or certification.';
const FAQ_ANSWER = 'A published profile at /u/<handle> shows your handle, a display name only if you typed one, server-verified completions, and linked verified GitHub runs. It does not show your email. Publishing is off by default. Profiles stay noindex until you choose Allow search engines to index this profile on /portfolio. A public profile is a completion record. It is not a certificate, not a certification, and not a placement.';
const RUN_URL_FORM = 'https://github.com/<owner>/<repo>/actions/runs/<run_id>';
const CAPSTONE_COMMANDS = [
  'python -m pip install pytest==8.3.4',
  'python scripts/check_required_tests.py',
  'docker build -t spaceeggz-capstone .',
  'python -m pytest -v tests/test_capstone.py'
];
const WORKFLOW_NEEDLES = [
  'python -m pip install pytest==8.3.4',
  'python scripts/check_required_tests.py',
  'docker build -t spaceeggz-capstone .',
  'docker run -d --name capstone -p 8080:8080 spaceeggz-capstone',
  'python -m pytest -v --tb=short --junitxml=eval-results.xml tests/test_capstone.py'
];
const IMPL_FILES = ['agent.py', 'memory.py', 'mcp_server.py', 'triad.py', 'tracing.py', 'server.py'];
const PINNED_FILES = ['tests/test_capstone.py', 'required_tests.json', 'scripts/check_required_tests.py'];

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

test('public profile route, opt-in labels, handle rules, and indexing match the source files', () => {
  const pathFn = readFileSync('functions/[[path]].js', 'utf8');
  const portfolioApi = readFileSync('functions/api/portfolio.js', 'utf8');
  const publicProfile = readFileSync('functions/_lib/publicProfile.js', 'utf8');
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  const migration = readFileSync('migrations/0011_public_profiles.sql', 'utf8');

  assert.match(pathFn, /\/\^\\\/u\\\//);
  assert.match(pathFn, /servePublicProfile/);
  assert.match(pathFn, /noindex: gate\.allowIndex !== true/);
  assert.equal(normalizeHandle('ab'), '');
  assert.equal(normalizeHandle('abc'), 'abc');
  assert.equal(normalizeHandle('-abc'), '');
  assert.equal(normalizeHandle('abc-'), '');
  assert.equal(normalizeHandle('a'.repeat(32)).length, 32);
  assert.equal(normalizeHandle('a'.repeat(33)), '');
  assert.match(portfolioApi, /Choose a handle with lowercase letters, numbers, and hyphens/);
  assert.match(portfolioApi, /That handle is already taken/);
  assert.match(portfolioApi, /const allowIndex = published && body\.allowIndex === true/);
  assert.match(publicProfile, /published = 1/);
  assert.doesNotMatch(publicProfile, /email/);
  assert.match(pages, /Publish my public profile/);
  assert.match(pages, /Allow search engines to index this profile/);
  assert.match(pages, /Save portfolio settings/);
  assert.match(pages, /Unpublish/);
  assert.match(pages, /\/u\/\$\{escapeHtml\(data\.handle\)\}/);
  assert.match(migration, /published INTEGER NOT NULL DEFAULT 0/);
  assert.match(migration, /allow_index INTEGER NOT NULL DEFAULT 0/);
  assert.match(migration, /No email is stored here/);
});

test('/portfolio prerender includes the public-profile how-to once', () => {
  const html = htmlFor('/portfolio');
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');

  assert.equal(countOccurrences(html, HOWTO_HEADING), 1);
  assert.match(html, /data-portfolio-public-profile-howto/);
  assert.match(html, /Publish my public profile/);
  assert.match(html, /Save portfolio settings/);
  assert.match(html, /Allow search engines to index this profile/);
  assert.match(html, /\/u\/&lt;handle&gt;/);
  assert.match(html, /3 to 32 characters/);
  assert.match(html, /shows no email/);
  assert.match(html, /Profiles stay noindex until you choose otherwise/);
  assert.match(html, /verified completion record, not a certificate or certification/);
  assert.equal(countOccurrences(html, SHARE_SENTENCE), 1);
  assert.doesNotMatch(html, /Westley/i);

  for (const source of [pages, prerender]) {
    assert.equal(countOccurrences(source, HOWTO_HEADING), 1);
    assert.equal(source.includes(SHARE_SENTENCE), true);
    assert.match(source, /Publish my public profile/);
    assert.match(source, /\/u\/(?:&lt;|<)handle(?:&gt;|>)/);
  }
});

test('/capstone prerender includes Set up your repo steps that match the template and verifier', () => {
  const html = htmlFor('/capstone');
  const readme = readFileSync('templates/capstone/README.md', 'utf8');
  const workflow = readFileSync('templates/capstone/.github/workflows/capstone-build.yml', 'utf8');
  const tests = readFileSync('templates/capstone/tests/test_capstone.py', 'utf8');
  const verify = readFileSync('functions/_lib/builderCiVerify.js', 'utf8');
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');

  assert.equal(countOccurrences(html, SETUP_HEADING), 1);
  assert.match(html, /data-capstone-setup/);
  assert.match(html, /templates\/capstone/);
  assert.match(html, /\.github\/workflows\/capstone-build\.yml/);
  assert.match(html, /Create a new public GitHub repository/);
  assert.match(html, /The repository must be public/);
  assert.match(html, /Other extra files fail verification with a 422/);
  assert.match(html, /Docker is required for the GitHub Actions job/);
  assert.match(html, /docker info/);
  assert.match(html, /in-process/);
  assert.match(html, /CI does not accept that substitute/);
  assert.match(html, /requires exactly 12 tests/);
  assert.match(html, /does not check SLSA provenance or a Cosign signature/);
  assert.match(html, /Control Mapping Targets only — not a certification/);
  assert.match(html, /https:\/\/github\.com\/&lt;owner&gt;\/&lt;repo&gt;\/actions\/runs\/&lt;run_id&gt;/);
  assert.doesNotMatch(html, /Use this template/);
  assert.doesNotMatch(html, /uv run pytest/);
  assert.doesNotMatch(html, /docker pull/);

  for (const command of CAPSTONE_COMMANDS) {
    assert.equal(html.includes(command), true, command);
  }
  for (const file of IMPL_FILES) {
    assert.equal(html.includes(file), true, file);
    assert.equal(CAPSTONE_CI_GATE.implementationFiles.some((item) => item.path === file), true, file);
  }
  for (const file of PINNED_FILES) {
    assert.equal(html.includes(file), true, file);
    assert.equal(CAPSTONE_CI_GATE.pinnedFiles.some((item) => item.path === file), true, file);
  }

  assert.match(readme, /Copy this folder into one public GitHub repository/);
  assert.match(readme, /Local runs without Docker may exercise in-process `\/health`/);
  for (const needle of WORKFLOW_NEEDLES) {
    assert.equal(workflow.includes(needle), true, needle);
  }
  assert.match(tests, /docker", "info"/);
  assert.match(tests, /CI requires a running capstone container; in-process \/health is not accepted/);
  assert.match(tests, /Local skip-free mode: developers without Docker still exercise \/health in process/);
  assert.equal(CAPSTONE_CI_GATE.workflow, '.github/workflows/capstone-build.yml');
  assert.equal(CAPSTONE_CI_GATE.layoutFiles.includes('Dockerfile'), true);
  assert.equal(CAPSTONE_CI_GATE.exactTests, 12);
  assert.equal(
    createHash('sha256').update(workflow).digest('hex'),
    CAPSTONE_CI_GATE.workflowSha256
  );
  assert.match(verify, /https:\/\/github\.com\/<owner>\/<repo>\/actions\/runs\/<run_id>/);
  assert.match(verify, /INERT_ROOT_FILES = new Set\(\['README.md', 'LICENSE', '.gitignore', '.gitattributes'\]\)/);
  assert.match(verify, /DOC_FILE_RE = \/\^docs\\\/\.\+\\\.\(md\|png\|jpg\|svg\|txt\)\$\/i/);
  assert.equal(verify.includes('Cosign'), false);
  assert.equal(verify.includes('SLSA'), false);

  for (const source of [capstoneJs, prerender]) {
    assert.equal(source.includes('data-capstone-setup'), true);
    assert.equal(source.includes(SETUP_HEADING), true);
    assert.match(source, /templates\/capstone/);
    assert.match(source, /\.github\/workflows\/capstone-build\.yml/);
    for (const command of CAPSTONE_COMMANDS) {
      assert.equal(source.includes(command), true, command);
    }
    const setupStart = source.indexOf('data-capstone-setup');
    const setupSlice = source.slice(setupStart, setupStart + 4500);
    assert.equal(setupSlice.includes('Use this template'), false);
    assert.equal(setupSlice.includes('docker pull'), false);
    assert.equal(setupSlice.includes(RUN_URL_FORM) || setupSlice.includes('https://github.com/&lt;owner&gt;/&lt;repo&gt;/actions/runs/&lt;run_id&gt;'), true);
  }
});

test('/faq prerender adds one public-profile Q&A consistent with the how-to', () => {
  const html = htmlFor('/faq');
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');

  assert.equal(countOccurrences(html, FAQ_QUESTION), 1);
  assert.match(html, /\/u\/&lt;handle&gt;/);
  assert.match(html, /does not show your email/);
  assert.match(html, /Publishing is off by default/);
  assert.match(html, /not a certificate, not a certification, and not a placement/);
  assert.match(html, /not a certification and not a job placement/);
  assert.match(html, /Control Mapping Targets only — not a certification/);

  for (const source of [pages, prerender]) {
    assert.equal(countOccurrences(source, FAQ_QUESTION), 1);
    assert.equal(source.includes(FAQ_ANSWER), true);
  }
});

test('privacy and terms dates stay unchanged and privacy keeps the public profile bullet', () => {
  const privacy = htmlFor('/privacy');
  const terms = htmlFor('/terms');
  assert.match(privacy, /Effective Date:<\/strong> December 31, 2026/);
  assert.match(privacy, /Optional public profile:/);
  assert.match(privacy, /\/u\/&lt;handle&gt;/);
  assert.match(terms, /Effective Date:<\/strong> December 30, 2026/);
});
