import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

const HEREDOC_FILES = [
  'math_ops.py',
  'test_math_ops.py',
  'contract_demo.py',
  'http_client_demo.py',
  'test_http_client_demo.py',
  'cli.py',
  'mock_triage.py',
  '.github/workflows/ci.yml'
];

const WINDOWS_HEREDOC_NOTE = 'On Windows, save the FILE block in an editor instead and do not paste this heredoc into PowerShell.';

test('BUILDER-02 prerender closes with a Next: BUILDER-03 note about the first public repo and Actions lab', () => {
  const html = htmlFor('/builder/02');
  assert.match(html, /data-builder-02-next/);
  assert.match(html, /Next: BUILDER-03/);
  assert.match(html, /BUILDER-03 is the first lab that needs a public GitHub repo and a GitHub Actions run/);
  assert.match(html, /href="\/foundations#p5"/);
  assert.match(html, /Foundations walkthrough/);
  const nextAt = html.indexOf('data-builder-02-next');
  const pathBtn = html.indexOf('Open the learning path');
  assert.ok(nextAt >= 0 && pathBtn > nextAt, 'BUILDER-02 next-step note must close the lesson');
});

test('Foundations prerender uses only the uv add pytest pydantic httpx setup command', () => {
  const html = htmlFor('/foundations');
  assert.match(html, /uv add pytest pydantic httpx/);
  assert.doesNotMatch(html, /uv add --dev pytest/);
  const forms = [...html.matchAll(/uv add(?: --dev)? [a-z0-9][a-z0-9 ._-]*/g)].map((match) => match[0].trim());
  assert.ok(forms.length >= 1, 'foundations must show a uv add command');
  for (const form of forms) {
    assert.equal(form, 'uv add pytest pydantic httpx', 'unexpected uv add form: ' + form);
  }
  assert.match(html, /uv add pytest pydantic httpx<\/code> records pytest, pydantic, and httpx in <code>pyproject\.toml<\/code> and locks exact versions in <code>uv\.lock<\/code>/);
});

test('each Foundations Bash or Zsh heredoc prerenders the Windows editor note', () => {
  const html = htmlFor('/foundations');
  const details = [...html.matchAll(/<details class="foundations-heredoc" data-foundations-heredoc="([^"]+)">([\s\S]*?)<\/details>/g)];
  assert.equal(details.length, HEREDOC_FILES.length);
  assert.deepEqual(details.map((detail) => detail[1].replace(/&quot;/g, '"')), HEREDOC_FILES);
  for (const detail of details) {
    const file = detail[1];
    const body = detail[2];
    assert.match(body, /paste this entire block into Bash or Zsh/);
    assert.match(body, /data-foundations-windows-heredoc/);
    assert.ok(body.includes(WINDOWS_HEREDOC_NOTE), file + ' missing Windows heredoc note');
    const bashAt = body.indexOf('Bash or Zsh');
    const noteAt = body.indexOf(WINDOWS_HEREDOC_NOTE);
    assert.ok(bashAt >= 0 && noteAt > bashAt, file + ' Windows note must sit under the Bash/Zsh heredoc');
  }
});

test('BUILDER-03 prerender links back to the Foundations Git and Actions steps', () => {
  const html = htmlFor('/builder/03');
  assert.match(html, /data-builder-03-foundations-p5/);
  assert.match(html, /href="\/foundations#p5"/);
  assert.match(html, /Foundations Git and Actions steps \(P5\)/);
  assert.match(html, /new to git push or GitHub Actions/);
  const foundations = htmlFor('/foundations');
  assert.match(foundations, /id="p5"/);
  assert.match(foundations, /P5 \/\/ Git/);
});
