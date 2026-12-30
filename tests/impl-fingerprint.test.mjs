import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprintImplementation, normalizeImplementation } from '../functions/_lib/implFingerprint.js';

test('Python normalization strips comments and docstrings but keeps hash marks inside strings', () => {
  const source = [
    '"""module doc"""',
    'VALUE = "# keep"',
    '# trailing comment',
    'def run():',
    '    """inner doc"""',
    '    return VALUE  # done',
    ''
  ].join('\n');
  const normalized = normalizeImplementation('agent.py', source);
  assert.equal(normalized.includes('module doc'), false);
  assert.equal(normalized.includes('inner doc'), false);
  assert.equal(normalized.includes('trailing comment'), false);
  assert.match(normalized, /# keep/);
  assert.match(normalized, /NAME\t6\treturn/);
  assert.match(normalized, /NAME\t5\tVALUE/);
});

test('Python normalization treats CRLF, tabs, blank lines, BOM, and a missing final newline as the same file', async () => {
  const source = 'def run():\n    return 1\n';
  const variants = [
    source.replace(/\n/g, '\r\n'),
    'def run():\n\treturn 1\n',
    'def run():\n\n    return 1\n',
    '\uFEFF' + source,
    'def run():\n    return 1',
    'def run():\n    return 1\n\n',
    '# note\n' + source,
    'def run():   \n    return 1\n'
  ];
  const baseline = await fingerprintImplementation('memory.py', source);
  for (const variant of variants) {
    assert.equal(await fingerprintImplementation('memory.py', variant), baseline);
  }
});

test('JavaScript normalization strips comments without eating strings, templates, or regex', () => {
  const source = [
    '#!/usr/bin/env node',
    'const a = "http://example.test/#keep"; // line',
    "const b = '/* keep */';",
    'const c = `value ${name /* inner */} // still`;',
    'const d = /Content-Length:\\s*(\\d+)/i; /* block */',
    'const e = total / 2;',
    ''
  ].join('\n');
  const normalized = normalizeImplementation('server.mjs', source);
  assert.equal(normalized.includes('line'), false);
  assert.equal(normalized.includes('block'), false);
  assert.match(normalized, /http:\/\/example\.test\/#keep/);
  assert.match(normalized, /\/\* keep \*\//);
  assert.match(normalized, /\/\/ still/);
  assert.match(normalized, /\/Content-Length:\\s\*\(\\d\+\)\/i/);
  assert.match(normalized, /NAME\t5\ttotal/);
  assert.match(normalized, /OP\t1\t\//);
  assert.match(normalized, /"k":"n"/);
});

test('JavaScript normalization treats CRLF, tabs, blank lines, BOM, comments, and newline variants as the same file', async () => {
  const source = 'export function handle() {\n  return /ok/.test("yes");\n}\n';
  const variants = [
    source.replace(/\n/g, '\r\n'),
    'export function handle() {\n\treturn /ok/.test("yes");\n}\n',
    'export function handle() {\n\n  return /ok/.test("yes");\n}\n',
    '\uFEFF' + source,
    'export function handle() {\n  return /ok/.test("yes");\n}',
    source + '\n',
    '// note\n' + source,
    'export function handle() {   \n  return /ok/.test("yes");\n}\n'
  ];
  const baseline = await fingerprintImplementation('server.mjs', source);
  for (const variant of variants) {
    assert.equal(await fingerprintImplementation('server.mjs', variant), baseline);
  }
});

test('unterminated JavaScript block comments fail closed', () => {
  assert.throws(() => normalizeImplementation('server.mjs', 'const x = 1; /* open'));
});

test('JavaScript shebang is dropped after leading comments, blank lines, or spaces', async () => {
  const source = '#!/usr/bin/env node\nexport const ready = true;\n';
  const variants = [
    '// copied\n' + source,
    '/* copied */\n' + source,
    '\n' + source,
    ' #!/usr/bin/env node\nexport const ready = true;\n'
  ];
  const baseline = await fingerprintImplementation('server.mjs', source);
  for (const variant of variants) {
    assert.equal(await fingerprintImplementation('server.mjs', variant), baseline);
  }
  assert.equal(normalizeImplementation('server.mjs', source).includes('#!'), false);
});

test('leading Unicode whitespace does not change JS or Python fingerprints', async () => {
  const js = 'export const ready = true;\n';
  const py = 'ready = True\n';
  const prefixes = [' ', '\t', '\u00A0', '\u200B', '\uFEFF', '\u3000'];
  const jsBase = await fingerprintImplementation('server.mjs', js);
  const pyBase = await fingerprintImplementation('memory.py', py);
  for (const prefix of prefixes) {
    assert.equal(await fingerprintImplementation('server.mjs', prefix + js), jsBase);
    assert.equal(await fingerprintImplementation('memory.py', prefix + py), pyBase);
  }
});

test('Python or-empty-string spacing is not treated as a string prefix', async () => {
  const spaced = 'key = str(fact.get("key") or "")\n';
  const tabbed = 'key = str(fact.get("key") or\t"")\n';
  const formfeed = 'key = str(fact.get("key") or\f"")\n';
  const baseline = await fingerprintImplementation('memory.py', spaced);
  assert.equal(await fingerprintImplementation('memory.py', tabbed), baseline);
  assert.equal(await fingerprintImplementation('memory.py', formfeed), baseline);
});

test('tokenizer fails closed on oversized, unterminated, and deep input within the time budget', async () => {
  const big = `ready = True\n${'x = 1\n'.repeat(40_000)}`;
  assert.ok(big.length > 200_000);
  const started = Date.now();
  await fingerprintImplementation('memory.py', big);
  assert.ok(Date.now() - started < 1000, '200KB fingerprint exceeded the time budget');
  assert.throws(() => normalizeImplementation('memory.py', 'value = "unterminated\n'));
  const deep = `${'('.repeat(400)}1${')'.repeat(400)}\n`;
  const deepStarted = Date.now();
  await fingerprintImplementation('memory.py', deep);
  assert.ok(Date.now() - deepStarted < 1000, 'deep brackets exceeded the time budget');
});

test('Python literal rewrites keep the same fingerprint', async () => {
  const source = 'value = f"a"\ncount = 1000\ntext = "hi"\n';
  const variants = [
    'value = F"a"\ncount = 1000\ntext = "hi"\n',
    'value = f\'a\'\ncount = 1_000\ntext = \'hi\'\n',
    'value = f"a"\ncount = 0x3e8\ntext = "\\x68\\x69"\n',
    'value = f"a"\ncount = 1000\ntext = "h" "i"\n',
    'value = f"""a"""\ncount = 1000\ntext = \'\'\'hi\'\'\'\n'
  ];
  const baseline = await fingerprintImplementation('agent.py', source);
  for (const variant of variants) {
    assert.equal(await fingerprintImplementation('agent.py', variant), baseline, variant);
  }
  assert.notEqual(await fingerprintImplementation('agent.py', 'value = f"a"\ncount = 1000.0\ntext = "hi"\n'), baseline);
});

test('JavaScript literal rewrites and optional semicolons keep the same fingerprint', async () => {
  const source = 'const text = "hi";\nconst count = 1000;\n';
  const variants = [
    "const text = 'hi';\nconst count = 1_000;\n",
    'const text = `hi`;\nconst count = 0x3e8;\n',
    'const text = "\\x68\\x69"\nconst count = 1000\n',
    'const text = "hi"\nconst count = 1000\n'
  ];
  const baseline = await fingerprintImplementation('server.mjs', source);
  for (const variant of variants) {
    assert.equal(await fingerprintImplementation('server.mjs', variant), baseline, variant);
  }
});

test('Python fingerprints keep nesting depth while ignoring indent unit', async () => {
  const four = 'def run():\n    if ready:\n        return 1\n    return 2\n';
  const two = 'def run():\n  if ready:\n    return 1\n  return 2\n';
  const tabs = 'def run():\n\tif ready:\n\t\treturn 1\n\treturn 2\n';
  const moved = 'def run():\n    if ready:\n        return 1\n        return 2\n';
  const baseline = await fingerprintImplementation('memory.py', four);
  assert.equal(await fingerprintImplementation('memory.py', two), baseline);
  assert.equal(await fingerprintImplementation('memory.py', tabs), baseline);
  assert.notEqual(await fingerprintImplementation('memory.py', moved), baseline);
});
