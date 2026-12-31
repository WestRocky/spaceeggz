import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

test('Foundations prerender is a beginner walkthrough with commands, trees, and troubleshooting', () => {
  const html = htmlFor('/foundations');
  for (const phrase of [
    'Before P1: terminal, uv, Python 3.12, and Git',
    'macOS: press Command+Space',
    'Windows PowerShell',
    'Linux: open the Terminal app',
    'curl -LsSf https://astral.sh/uv/install.sh | sh',
    'powershell -ExecutionPolicy ByPass -c &quot;irm https://astral.sh/uv/install.ps1 | iex&quot;',
    'uv python install 3.12',
    'uv init preflight-p1',
    'uv add pytest pydantic httpx',
    'uv run pytest',
    'git config --global user.name',
    'Troubleshooting',
    'command not found',
    'Wrong Python version',
    'Windows execution policy',
    'File tree',
    'P1 // Python 3.12+',
    'P5 // Git',
    'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
    'astral-sh/setup-uv@d4b2f3b6ecc6e67c4457f6d3e41ec42d3d0fcb86',
    'httpx.MockTransport',
    'ConfigDict(extra=&quot;forbid&quot;',
    'test_divide_zero_divisor_message',
    'ungraded'
  ]) {
    assert.ok(html.includes(phrase), 'foundations prerender missing: ' + phrase);
  }
  assert.match(html, /data-foundations-setup/);
  assert.match(html, /data-foundations-troubleshooting/);
  assert.match(html, /data-foundations-file="math_ops.py"/);
  assert.match(html, /data-foundations-file="test_math_ops.py"/);
  assert.match(html, /data-foundations-file="contract_demo.py"/);
  assert.match(html, /data-foundations-file="http_client_demo.py"/);
  assert.match(html, /data-foundations-file=".github\/workflows\/ci.yml"/);
  assert.doesNotMatch(html, /Foundations is graded/);
  assert.doesNotMatch(html, /TODO/);
});

test('BUILDER-01, BEGINNER-03, and Start Here describe browser-only Beginner and BUILDER-03 as the first local Python lab', () => {
  const builder = htmlFor('/builder/01');
  const beginner = htmlFor('/beginner/03');
  const start = htmlFor('/start-here');
  const app = readFileSync('public/js/app.js', 'utf8');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');

  for (const text of [builder, app, appLite]) {
    assert.match(text, /This BUILDER-01 lab runs in the browser/);
    assert.match(text, /needs only the Beginner loop/);
    assert.match(text, /BUILDER-03, the first Builder lab that uses a local Python repository/);
    assert.match(text, /href="\/foundations"/);
    assert.doesNotMatch(text, /If you skip it, be comfortable writing typed Python and running pytest/);
  }

  assert.match(beginner, /Foundations walkthrough/);
  assert.match(beginner, /bridge to Builder/);
  assert.match(beginner, /BUILDER-03 is the first Builder lab that needs a local Python repository/);
  assert.match(beginner, /href="\/foundations"/);

  assert.match(start, /Beginner needs only a browser/);
  assert.match(start, /Before Builder/);
  assert.match(start, /Python 3.12\+/);
  assert.match(start, /href="\/foundations"/);
  assert.match(start, /BUILDER-03 is the first Builder lab that needs a local Python repository/);
  assert.doesNotMatch(start, /Recommended engineering prerequisites/);
});
