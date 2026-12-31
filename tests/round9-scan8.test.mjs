import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function htmlFor(route) {
  if (route === '/') return readFileSync('public/index.html', 'utf8');
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function mainContent(html) {
  const match = html.match(/<main id="main-content" class="main-content">([\s\S]*?)<\/main>/);
  return match ? match[1] : '';
}

function loadBrowser(rel) {
  const sandbox = { window: { AgentBox: {} }, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(rel, 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

test('capstone keeps starter prompts as optional design-doc framing under a primary verified build', () => {
  const html = htmlFor('/capstone');
  const main = mainContent(html);
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  for (const text of [main, capstoneJs, prerender]) {
    assert.match(text, /Design-doc prompts \(optional framing only\)/);
    assert.match(text, /Design-doc prompt only\. The verified build is/);
    assert.match(text, /templates\/capstone/);
    assert.doesNotMatch(text, /Starter options/);
  }
  assert.match(main, /capstone-verified-primary/);
  assert.match(capstoneJs, /capstone-verified-primary/);
  const verifiedAt = main.indexOf('Verified build');
  const promptsAt = main.indexOf('Design-doc prompts (optional framing only)');
  assert.ok(verifiedAt >= 0 && promptsAt > verifiedAt);
  const labels = [...main.matchAll(/Design-doc prompt only\. The verified build is/g)];
  assert.equal(labels.length, 7);
});

test('BUILDER-01 and Foundations warn that the ungraded primer is recommended and skippable', () => {
  const builder = htmlFor('/builder/01');
  const foundations = htmlFor('/foundations');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  const app = readFileSync('public/js/app.js', 'utf8');
  const foundationsJs = readFileSync('public/js/foundations.js', 'utf8');
  for (const text of [builder, appLite, app]) {
    assert.match(text, /This BUILDER-01 lab runs in the browser/);
    assert.match(text, /needs only the Beginner loop/);
    assert.match(text, /BUILDER-03, the first Builder lab that uses a local Python repository/);
    assert.match(text, /ungraded/);
    assert.match(text, /href="\/foundations"/);
    assert.match(text, /pytest/);
    assert.match(text, /Pydantic/);
  }
  assert.match(foundations, /Optional self-check before Builder/);
  assert.match(foundationsJs, /Optional self-check before Builder/);
  assert.match(foundations, /does not unlock rooms/);
  assert.doesNotMatch(foundations, /data-foundations-lock/);
});

test('BUILDER-03 through BUILDER-08 optional-lab text never says Submit as lesson completion', () => {
  const playbook = readFileSync('public/js/data/playbookData.js', 'utf8');
  const handsOn = loadBrowser('public/js/builderHandsOn.js').BuilderHandsOn;
  const labIds = {
    '03': 'builder-evals',
    '04': 'builder-memory',
    '05': 'builder-mcp',
    '06': 'builder-orchestration',
    '07': 'builder-tracing',
    '08': 'builder-deploy'
  };
  for (const n of Object.keys(labIds)) {
    const html = mainContent(htmlFor(`/builder/${n}`));
    const labHtml = handsOn.render(labIds[n]);
    for (const text of [html, labHtml]) {
      assert.doesNotMatch(text, /Submit(?:\s+\w+)?\s+for (?:server )?grading/i);
      assert.doesNotMatch(text, />Submit</);
      assert.match(text, /Check practice answer|optional check does not complete|Optional practice/i);
    }
    assert.match(html, /What a verified run looks like/);
    assert.match(html, /eval-results/);
    assert.match(html, /head_sha/);
    assert.doesNotMatch(html, /https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs\/\d+/);
  }
  assert.doesNotMatch(playbook, /Submit buildEval for server grading/);
  assert.match(playbook, /Check the buildEval practice answer/);
  const beginner = handsOn.render('builder-state-loop');
  assert.match(beginner, /Submit for grading/);
});

test('verified-run copy lists verifier fields and never invents a run URL, run ID, or digest', () => {
  const capstone = mainContent(htmlFor('/capstone'));
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  const spaSection = capstoneJs.slice(
    capstoneJs.indexOf('data-verified-run-looks-like="capstone"'),
    capstoneJs.indexOf('capstone-save-banner')
  );
  for (const text of [capstone, spaSection]) {
    assert.match(text, /What a verified run looks like/);
    assert.match(text, /must be public/);
    assert.match(text, /head_sha/);
    assert.match(text, /eval-results/);
    assert.match(text, /exact required test IDs/);
    assert.match(text, /zero skips and zero failures/);
    assert.match(text, /recent successful run/);
    assert.match(text, /Capstone — verified build/);
    assert.match(text, /not a certification/);
    assert.match(text, /Example: a real passing run from Dec 30, 2026/);
    assert.match(text, /proof repository was made private after verification/);
    assert.match(text, /No solution code is published/);
    assert.match(text, /52856726955/);
    assert.match(text, /70443c7/);
    assert.match(text, /12 tests/);
    assert.match(text, /\/img\/capstone-proof\/github-run\.webp/);
    assert.match(text, /\/img\/capstone-proof\/github-tests\.webp/);
    assert.match(text, /\/img\/capstone-proof\/spaceeggz-verified\.webp/);
    assert.match(text, /loading="lazy"/);
    assert.doesNotMatch(text, /No public example run is published yet/);
    assert.doesNotMatch(text, /https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs\/\d+/);
    assert.doesNotMatch(text, /sha256:[0-9a-f]{64}/);
  }
});

test('Builder verified-run sections keep the unpublished-example wording', () => {
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    const html = mainContent(htmlFor(`/builder/${n}`));
    assert.match(html, /No public example run is published yet/);
    assert.doesNotMatch(html, /\/img\/capstone-proof\//);
  }
  const app = readFileSync('public/js/app.js', 'utf8');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  const handsOn = readFileSync('public/js/builderHandsOn.js', 'utf8');
  for (const text of [app, appLite]) {
    assert.match(text, /No public example run is published yet/);
  }
  assert.doesNotMatch(handsOn, /No public example run is published yet/);
});

test('capstone verified-build panel links meet the site high-contrast dark-mode style', () => {
  const dossier = readFileSync('public/styles/dossier.css', 'utf8');
  assert.match(dossier, /\.capstone-verified-primary a:not\(\.btn\)/);
  assert.match(dossier, /color: var\(--neon-cyan, #14f1c9\)/);
});
