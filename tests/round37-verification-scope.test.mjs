import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  builder01GradingScopeSentence,
  capstoneVerifiedBuildScopeSentence,
  portfolioTestCountScopeSentence
} from '../public/js/data/rooms.config.js';
import { CAPSTONE_CI_GATE } from '../functions/_lib/builderCiVerify.js';

const BUILDER_SCOPE = 'Grading uses a deterministic practice model. Nothing graded on SpaceEggz calls OpenAI, Anthropic, or any other live model. Optional local Ollama practice is unverified and is not graded.';
const CAPSTONE_SCOPE = 'The Capstone — verified build record proves that the 12 required tests passed in a public GitHub Actions run of the pinned capstone-build.yml workflow on your repository, including building and running the container in CI. It is not a deployed or hosted service, not proof of use with a live model, and not a certificate.';
const PORTFOLIO_SCOPE = 'A count such as 12/12 means those required tests passed in that run. It does not show that a live model was used or that a service is running.';
const LIVE_MODEL_RE = /openai|anthropic|ollama|api\.openai|chat\/completions/i;

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function decode(html) {
  return String(html || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#8212;|&mdash;/g, '—');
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

function walkFiles(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

test('graded paths do not call a live model, and optional Ollama stays unverified practice', () => {
  const labChecks = readFileSync('functions/_lib/labChecks.js', 'utf8');
  const labSandbox = readFileSync('public/js/labSandbox.js', 'utf8');
  const grade = readFileSync('functions/api/grade.js', 'utf8');
  const tutor = readFileSync('functions/api/tutor/chat.js', 'utf8');
  const builderHandsOn = readFileSync('public/js/builderHandsOn.js', 'utf8');
  const beginnerHandsOn = readFileSync('public/js/beginnerHandsOn.js', 'utf8');
  const functionFiles = walkFiles('functions').filter((path) => path.endsWith('.js'));
  const templateFiles = walkFiles('templates').filter((path) => /\.(py|mjs|js|yml)$/.test(path));

  assert.match(labChecks, /Learner code is never executed in the Worker/);
  assert.match(labChecks, /const mockModel = \(goal, observation\)/);
  assert.match(labChecks, /const mockModel = \(goal, memory\)/);
  assert.match(labSandbox, /const mockModel = \(goal, observation\)/);
  assert.match(labSandbox, /const mockModel = \(goal, memory\)/);
  assert.doesNotMatch(grade, /env\.AI|openai|anthropic|ollama/i);
  assert.match(tutor, /env\.AI\.run/);
  assert.match(beginnerHandsOn, /deterministic mock model/);
  assert.match(builderHandsOn, /'builder-state-loop': true/);
  assert.match(builderHandsOn, /'builder-memory': true/);
  assert.match(builderHandsOn, /'builder-orchestration': true/);
  assert.match(builderHandsOn, /http:\/\/localhost:11434\/v1\/chat\/completions/);
  assert.match(builderHandsOn, /This practice run was not graded/);
  assert.match(builderHandsOn, /Grading stays on the deterministic mock path/);

  for (const path of functionFiles) {
    if (path.endsWith('functions/api/tutor/chat.js') || path.endsWith('functions/api/tutor/status.js') || path.endsWith('functions/_lib/tutor.js')) {
      continue;
    }
    const text = readFileSync(path, 'utf8');
    assert.equal(text.includes('env.AI'), false, path);
    assert.doesNotMatch(text, /api\.openai\.com|api\.anthropic\.com|localhost:11434/, path);
  }

  for (const path of templateFiles) {
    const text = readFileSync(path, 'utf8');
    assert.doesNotMatch(text, LIVE_MODEL_RE, path);
  }
});

test('capstone required-test count is 12 and CI builds and runs the container', () => {
  const manifest = JSON.parse(readFileSync('templates/capstone/required_tests.json', 'utf8'));
  const tests = readFileSync('templates/capstone/tests/test_capstone.py', 'utf8');
  const workflow = readFileSync('templates/capstone/.github/workflows/capstone-build.yml', 'utf8');
  const names = [...tests.matchAll(/^def (test_cap_\d+_[a-z0-9_]+)\(/gm)].map((match) => match[1]);

  assert.equal(manifest.exact, 12);
  assert.equal(manifest.required.length, 12);
  assert.equal(CAPSTONE_CI_GATE.exactTests, 12);
  assert.equal(names.length, 12);
  assert.deepEqual(names, manifest.required);
  assert.match(workflow, /docker build -t spaceeggz-capstone \./);
  assert.match(workflow, /docker run -d --name capstone -p 8080:8080 spaceeggz-capstone/);
  assert.match(workflow, /python -m pytest -v --tb=short --junitxml=eval-results\.xml tests\/test_capstone\.py/);
  assert.equal(CAPSTONE_CI_GATE.workflow, '.github/workflows/capstone-build.yml');
});

test('/builder/01 prerender states the live-model grading scope once', () => {
  const page = decode(htmlFor('/builder/01'));
  const lite = readFileSync('public/js/appLite.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');

  assert.equal(builder01GradingScopeSentence, BUILDER_SCOPE);
  assert.equal(countOccurrences(page, BUILDER_SCOPE), 1);
  assert.match(page, /data-builder01-grading-scope/);
  assert.match(page, /data-ollama-prerender/);
  assert.match(page, /Unverified practice/);
  assert.match(lite, /builder01GradingScopeSentence/);
  assert.match(prerender, /builder01GradingScopeSentence/);
  assert.doesNotMatch(page, /Westley/i);
});

test('/capstone prerender states what the verified-build record proves once', () => {
  const page = decode(htmlFor('/capstone'));
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');

  assert.equal(capstoneVerifiedBuildScopeSentence, CAPSTONE_SCOPE);
  assert.equal(countOccurrences(page, CAPSTONE_SCOPE), 1);
  assert.match(page, /data-capstone-verified-build-scope/);
  assert.match(page, /That record is not a certification/);
  assert.match(page, /Control Mapping Targets only — not a certification/);
  assert.match(page, /52856726955/);
  assert.match(page, /70443c7/);
  assert.match(page, /requires exactly 12 tests/);
  assert.match(capstoneJs, /capstoneVerifiedBuildScopeSentence/);
  assert.match(prerender, /capstoneVerifiedBuildScopeSentence/);
  assert.equal(countOccurrences(page, 'A verified run is the public record. It is not a certificate, and it is not a placement.'), 1);
});

test('/portfolio prerender explains 12/12 under the labeled example record', () => {
  const page = decode(htmlFor('/portfolio'));
  const pages = readFileSync('public/js/sitePages.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');

  assert.equal(portfolioTestCountScopeSentence, PORTFOLIO_SCOPE);
  assert.equal(countOccurrences(page, PORTFOLIO_SCOPE), 1);
  assert.match(page, /data-portfolio-test-count-scope/);
  assert.match(page, /Example: the site's own capstone proof run, not a learner\./);
  assert.match(page, /12\/12 tests passed/);
  assert.match(page, /52856726955/);
  assert.match(page, /70443c7462b696bffba69800e603007c974d6547/);
  assert.match(page, /Verified build, not a certification/);
  assert.match(pages, /portfolioTestCountScopeSentence/);
  assert.match(prerender, /portfolioTestCountScopeSentence/);
});

test('/faq and /about do not claim graded work calls a live model or that verification is a certificate', () => {
  const faq = decode(htmlFor('/faq'));
  const about = decode(htmlFor('/about'));
  const pages = readFileSync('public/js/sitePages.js', 'utf8');

  assert.match(faq, /It is not a certification and not a job placement/);
  assert.match(faq, /Control Mapping Targets only — not a certification/);
  assert.doesNotMatch(faq, /live model was used|calls OpenAI|certificate of completion/i);
  assert.match(about, /Control Mapping Targets only — not a certification/);
  assert.doesNotMatch(about, /live model was used|Nothing graded on SpaceEggz calls OpenAI/i);
  assert.match(pages, /It is not a certificate, not a certification, and not a placement/);
  assert.match(htmlFor('/privacy'), /Effective Date:<\/strong> December 31, 2026/);
  assert.match(htmlFor('/terms'), /Effective Date:<\/strong> December 30, 2026/);
});
