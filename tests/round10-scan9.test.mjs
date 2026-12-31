import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copyCheckSentence } from '../public/js/data/rooms.config.js';
import vm from 'node:vm';

function loadWalkthroughs() {
  const sandbox = { window: { AgentBox: {} }, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox;
}

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

function mainContent(html) {
  const match = html.match(/<main id="main-content" class="main-content">([\s\S]*?)<\/main>/);
  return match ? match[1] : '';
}

const COPY = "The verifier compares your implementation's code tokens to the starter and known reference implementations. Changing only whitespace, comments, quote style or similar formatting does not count.";

test('starter READMEs keep the fail-closed starter warning and add contracts', () => {
  const files = [
    'templates/builder-04-memory/README.md',
    'templates/builder-05-mcp-server/README.md',
    'templates/builder-06-orchestration/README.md',
    'templates/builder-07-tracing/README.md',
    'templates/builder-08-deploy/README.md',
    'templates/capstone/README.md'
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    assert.match(text, /starter you complete/);
    assert.match(text, /fresh copy fails/);
    assert.match(text, /Run the tests locally\. They are the spec\./);
    assert.match(text, /## Contract/);
    assert.match(text, /## Suggested order of work/);
    assert.equal(text.includes(COPY), true, file);
    assert.doesNotMatch(text, /TODO/);
  }
  assert.match(readFileSync('templates/builder-03-evals/README.md', 'utf8'), /code tokens/);
  assert.match(readFileSync('templates/builder-04-memory/README.md', 'utf8'), /python -m pytest/);
  assert.match(readFileSync('templates/builder-05-mcp-server/README.md', 'utf8'), /node --test/);
  assert.match(readFileSync('templates/builder-08-deploy/README.md', 'utf8'), /docker build/);
  const capstone = readFileSync('templates/capstone/README.md', 'utf8');
  for (const name of ['memory.py', 'mcp_server.py', 'triad.py', 'tracing.py', 'agent.py', 'server.py']) {
    assert.match(capstone, new RegExp(name.replace('.', '\\.')));
  }
});

test('builder and capstone pages prerender walkthroughs and the copy-check sentence', () => {
  assert.equal(copyCheckSentence, COPY);
  for (const n of ['03', '04', '05', '06', '07', '08']) {
    const html = mainContent(htmlFor(`/builder/${n}`));
    assert.equal(html.includes(COPY), true, `/builder/${n}`);
    assert.match(html, /No public example run is published yet/);
  }
  for (const n of ['04', '05', '06', '07', '08']) {
    const html = mainContent(htmlFor(`/builder/${n}`));
    assert.match(html, new RegExp(`data-lesson-walkthrough="builder-${n}"`));
    assert.match(html, /lesson-walkthrough-flow/);
    assert.match(html, /aria-label="/);
    const walk = loadWalkthroughs().renderLessonWalkthroughHtml(`builder-${n}`);
    const words = walk.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
    assert.ok(words >= 150 && words <= 300, `builder-${n} walkthrough is ${words} words`);
  }
  const capstone = mainContent(htmlFor('/capstone'));
  assert.equal(capstone.includes(COPY), true);
  assert.match(capstone, /data-lesson-walkthrough="capstone"/);
  const prerender = readFileSync('scripts/prerender-routes.mjs', 'utf8');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  const capstoneJs = readFileSync('public/js/capstone.js', 'utf8');
  assert.match(prerender, /lessonWalkthroughs/);
  assert.match(appLite, /renderLessonWalkthroughHtml/);
  assert.match(capstoneJs, /renderLessonWalkthroughHtml/);
  assert.match(readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8'), /builder-04/);
});
