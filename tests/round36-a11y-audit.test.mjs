import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = [
  'public/index.html',
  'public/start-here/index.html',
  'public/beginner/01/index.html',
  'public/learning-path/index.html',
  'public/builder/03/index.html',
  'public/builder/live/index.html',
  'public/room/01/index.html',
  'public/room/09/index.html'
];

test('audited pages label QuickNav and Study Bot fields', () => {
  for (const file of pages) {
    const html = readFileSync(file, 'utf8');
    assert.match(html, /id="attackbox-input"[\s\S]*?aria-label="QuickNav command"/, file);
    assert.match(html, /id="study-bot-input"[^>]*aria-label="Study Bot question"/, file);
  }
});

test('BEGINNER-01 grading UI keeps an accessible name and live result region', () => {
  const handsOn = readFileSync('public/js/beginnerHandsOn.js', 'utf8');
  const lite = readFileSync('public/js/appLite.js', 'utf8');
  assert.match(handsOn, /label class="beginner-code-label" for="beginner-code-/);
  assert.match(handsOn, /data-beginner-self-check role="status" aria-live="polite"/);
  assert.match(lite, /data-mcq-result="\$\{escapeHtml\(q\.id\)\}" role="status" aria-live="polite"/);
  assert.match(lite, /role="group" aria-labelledby="prompt-\$\{escapeHtml\(q\.id\)\}"/);
});

test('room pager accessible name includes the visible Previous label', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /aria-label="Previous room ‹ Prev"/);
});

test('package includes axe-core Playwright checks', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.ok(pkg.devDependencies['@axe-core/playwright']);
});
