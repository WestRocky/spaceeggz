import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { crc32 } from 'node:zlib';
import { BUILDER_CI_GATES, CAPSTONE_CI_GATE, verifyBuilderCiRun } from '../functions/_lib/builderCiVerify.js';
import { fingerprintImplementation } from '../functions/_lib/implFingerprint.js';
import { pinnedTemplateText, templateTreeResponse } from './helpers/pinnedTemplateFiles.mjs';

const REFERENCE_COMMIT = 'd3aa85e90cb3c0dc870fb86c561c876cc21d1fb4';
const HEAD_SHA = 'dddddddddddddddddddddddddddddddddddddddd';

const LESSONS = [
  {
    lessonId: 'builder-03',
    gate: BUILDER_CI_GATES['builder-03'],
    templateDir: 'templates/builder-03-evals',
    command: ['python3', '-m', 'pytest', '-q', 'tests/test_agent_evals.py'],
    files: { 'agent.py': 'templates/builder-03-evals/agent.py' },
    alternatives: { 'agent.py': 'tests/helpers/impl-alternatives/builder-03/agent.py' }
  },
  {
    lessonId: 'builder-04',
    gate: BUILDER_CI_GATES['builder-04'],
    templateDir: 'templates/builder-04-memory',
    command: ['python3', '-m', 'pytest', '-q', 'tests/test_memory.py'],
    files: { 'memory.py': 'templates/builder-04-memory/memory.py' },
    alternatives: { 'memory.py': 'tests/helpers/impl-alternatives/builder-04/memory.py' }
  },
  {
    lessonId: 'builder-05',
    gate: BUILDER_CI_GATES['builder-05'],
    templateDir: 'templates/builder-05-mcp-server',
    command: [process.execPath, '--test', 'tests/server.test.mjs'],
    files: { 'server.mjs': 'templates/builder-05-mcp-server/server.mjs' },
    alternatives: { 'server.mjs': 'tests/helpers/impl-alternatives/builder-05/server.mjs' }
  },
  {
    lessonId: 'builder-06',
    gate: BUILDER_CI_GATES['builder-06'],
    templateDir: 'templates/builder-06-orchestration',
    command: ['python3', '-m', 'pytest', '-q', 'tests/test_orchestration.py'],
    files: { 'triad.py': 'templates/builder-06-orchestration/triad.py' },
    alternatives: { 'triad.py': 'tests/helpers/impl-alternatives/builder-06/triad.py' }
  },
  {
    lessonId: 'builder-07',
    gate: BUILDER_CI_GATES['builder-07'],
    templateDir: 'templates/builder-07-tracing',
    command: ['python3', '-m', 'pytest', '-q', 'tests/test_tracing.py'],
    files: { 'tracing.py': 'templates/builder-07-tracing/tracing.py' },
    alternatives: { 'tracing.py': 'tests/helpers/impl-alternatives/builder-07/tracing.py' }
  },
  {
    lessonId: 'builder-08',
    gate: BUILDER_CI_GATES['builder-08'],
    templateDir: 'templates/builder-08-deploy',
    command: [process.execPath, '--test', 'tests/server.test.mjs'],
    files: { 'server.mjs': 'templates/builder-08-deploy/server.mjs' },
    alternatives: { 'server.mjs': 'tests/helpers/impl-alternatives/builder-08/server.mjs' }
  },
  {
    lessonId: 'capstone',
    gate: CAPSTONE_CI_GATE,
    templateDir: 'templates/capstone',
    command: ['python3', '-m', 'pytest', '-q', 'tests/test_capstone.py'],
    files: {
      'agent.py': 'templates/capstone/agent.py',
      'memory.py': 'templates/capstone/memory.py',
      'mcp_server.py': 'templates/capstone/mcp_server.py',
      'triad.py': 'templates/capstone/triad.py',
      'tracing.py': 'templates/capstone/tracing.py',
      'server.py': 'templates/capstone/server.py'
    },
    alternatives: {
      'agent.py': 'tests/helpers/impl-alternatives/capstone/agent.py',
      'memory.py': 'tests/helpers/impl-alternatives/capstone/memory.py',
      'mcp_server.py': 'tests/helpers/impl-alternatives/capstone/mcp_server.py',
      'triad.py': 'tests/helpers/impl-alternatives/capstone/triad.py',
      'tracing.py': 'tests/helpers/impl-alternatives/capstone/tracing.py',
      'server.py': 'tests/helpers/impl-alternatives/capstone/server.py'
    }
  }
];

function githubContents(text) {
  return {
    encoding: 'base64',
    content: Buffer.from(text, 'utf8').toString('base64')
  };
}

function referenceText(relPath) {
  const shown = spawnSync('git', ['show', `${REFERENCE_COMMIT}:${relPath}`], { encoding: 'utf8' });
  assert.equal(shown.status, 0, shown.stderr);
  return shown.stdout;
}

function storedZip(name, content) {
  const data = Buffer.from(content);
  const nameBuf = Buffer.from(name);
  const crc = crc32(data) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  const localPart = Buffer.concat([local, nameBuf, data]);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  const cd = Buffer.concat([central, nameBuf]);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(localPart.length, 16);
  return Buffer.concat([localPart, cd, eocd]);
}

function junitXml(names) {
  return `<?xml version="1.0"?><testsuites><testsuite tests="${names.length}">${names.map((name) => `<testcase name="${name}"/>`).join('')}</testsuite></testsuites>`;
}

function addComment(text, filePath) {
  const comment = filePath.endsWith('.py') ? '# copied from a known file\n' : '// copied from a known file\n';
  if (text.startsWith('#!')) {
    const nl = text.indexOf('\n');
    return nl === -1 ? `${text}\n${comment}` : `${text.slice(0, nl + 1)}${comment}${text.slice(nl + 1)}`;
  }
  return comment + text;
}

function tabsInsteadOfSpaces(text, filePath) {
  const width = filePath.endsWith('.py') ? 4 : 2;
  return text.replace(new RegExp(`^( {${width}})+`, 'gm'), (lead) => '\t'.repeat(lead.length / width));
}

function prefixCase(text, filePath) {
  if (!filePath.endsWith('.py')) return text;
  return text.replace(/\b([rbufRBUF]{1,2})(['"])/g, (all, prefix, quote) => {
    const lower = prefix.toLowerCase();
    if (!['r', 'b', 'u', 'f', 'rb', 'br', 'fr', 'rf'].includes(lower)) return all;
    return `${prefix === prefix.toUpperCase() ? lower : prefix.toUpperCase()}${quote}`;
  });
}

function variantsFor(text, filePath) {
  const withFinal = text.endsWith('\n') ? text : `${text}\n`;
  return {
    crlf: text.replace(/\n/g, '\r\n'),
    trailingSpaces: text.replace(/[ \t]*\n/g, '   \n'),
    addedComment: addComment(text, filePath),
    addedFinalNewline: `${withFinal}\n`,
    removedFinalNewline: withFinal.replace(/\n$/, ''),
    bom: `\uFEFF${text}`,
    tabsVsSpaces: tabsInsteadOfSpaces(text, filePath),
    extraBlankLine: text.replace('\n', '\n\n'),
    prefixCase: prefixCase(text, filePath)
  };
}

function mockFetch(gate, files, { pass = false } = {}) {
  const zipBytes = storedZip('eval-results.xml', junitXml(gate.requiredIds));
  return async (url) => {
    const href = String(url);
    if (href.endsWith(`/repos/octocat/${gate.lessonId}`)) {
      return new Response(JSON.stringify({ private: false }), { status: 200 });
    }
    const tree = templateTreeResponse(gate, href);
    if (tree) return tree;
    if (href.includes(`/contents/${gate.workflow}`)) {
      return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
    }
    for (const [path, text] of Object.entries(files)) {
      if (href.includes(`/contents/${path}?`) || href.endsWith(`/contents/${path}`)) {
        return new Response(JSON.stringify(githubContents(text)), { status: 200 });
      }
    }
    const pinned = pinnedTemplateText(gate, href);
    if (pinned != null) {
      return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
    }
    if (!pass) {
      if (href.includes('/artifacts') || href.includes('/zip')) {
        throw new Error('cosmetic starter or reference copies must fail before artifact download');
      }
    } else {
      if (href.includes(`/actions/runs/88/artifacts`)) {
        return new Response(JSON.stringify({ artifacts: [{ id: 31, name: 'eval-results', expired: false }] }), { status: 200 });
      }
      if (href.includes('/actions/artifacts/31/zip')) {
        return new Response(zipBytes, { status: 200, headers: { 'content-length': String(zipBytes.length) } });
      }
    }
    if (href.includes('/actions/runs/88')) {
      return new Response(JSON.stringify({
        path: gate.workflow,
        conclusion: 'success',
        updated_at: new Date().toISOString(),
        head_sha: HEAD_SHA
      }), { status: 200 });
    }
    return new Response('nope', { status: 404 });
  };
}

async function verify(gate, files, options) {
  return verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/88` },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    mockFetch(gate, files, options)
  );
}

function baselineFiles(lesson, kind) {
  const files = {};
  for (const file of lesson.gate.implementationFiles) {
    files[file.path] = kind === 'starter'
      ? readFileSync(lesson.files[file.path], 'utf8')
      : referenceText(lesson.files[file.path]);
  }
  return files;
}

test('stored starter and reference fingerprints match live normalized sources', async () => {
  for (const lesson of LESSONS) {
    for (const file of lesson.gate.implementationFiles) {
      const starter = readFileSync(lesson.files[file.path], 'utf8');
      const reference = referenceText(lesson.files[file.path]);
      assert.equal(await fingerprintImplementation(file.path, starter), file.starterFingerprint, `${lesson.lessonId} ${file.path} starter fingerprint`);
      assert.equal(await fingerprintImplementation(file.path, reference), file.referenceFingerprint, `${lesson.lessonId} ${file.path} reference fingerprint`);
      assert.notEqual(file.starterFingerprint, file.referenceFingerprint);
    }
  }
});

test('cosmetic copies of every starter and reference implementation file are rejected', async () => {
  for (const lesson of LESSONS) {
    for (const kind of ['starter', 'reference']) {
      const originals = baselineFiles(lesson, kind);
      for (const file of lesson.gate.implementationFiles) {
        const variants = variantsFor(originals[file.path], file.path);
        for (const [variantName, variantText] of Object.entries(variants)) {
          const files = { ...originals, [file.path]: variantText };
          const result = await verify(lesson.gate, files);
          assert.equal(result.status, 422, `${lesson.lessonId} ${file.path} ${kind} ${variantName}`);
          assert.match(
            result.error,
            kind === 'starter' ? /shipped starter/ : /known reference/,
            `${lesson.lessonId} ${file.path} ${kind} ${variantName}: ${result.error}`
          );
        }
      }
    }
  }
});

test('a genuinely different correct implementation passes mocked verification', async () => {
  for (const lesson of LESSONS) {
    const work = mkdtempSync(join(tmpdir(), `spaceeggz-${lesson.lessonId}-`));
    try {
      cpSync(lesson.templateDir, work, { recursive: true });
      const files = {};
      for (const file of lesson.gate.implementationFiles) {
        const text = readFileSync(lesson.alternatives[file.path], 'utf8');
        files[file.path] = text;
        cpSync(lesson.alternatives[file.path], join(work, file.path));
        const fingerprint = await fingerprintImplementation(file.path, text);
        assert.notEqual(fingerprint, file.starterFingerprint);
        assert.notEqual(fingerprint, file.referenceFingerprint);
      }
      const env = { ...process.env };
      delete env.NODE_TEST_CONTEXT;
      const ran = spawnSync(lesson.command[0], lesson.command.slice(1), { cwd: work, encoding: 'utf8', env });
      assert.equal(ran.status, 0, `${lesson.lessonId} alternative failed:\n${ran.stdout}\n${ran.stderr}`);
      const result = await verify(lesson.gate, files, { pass: true });
      assert.equal(result.ok, true, `${lesson.lessonId}: ${result.error}`);
      assert.equal(result.verified, true);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
});

function shebangVariants(text) {
  return {
    lineComment: `// copied\n${text}`,
    blockComment: `/* copied */\n${text}`,
    blankLine: `\n${text}`,
    leadingSpace: ` ${text}`
  };
}

function reindentPython(text, unit) {
  return text.replace(/^( {4})+/gm, (lead) => unit.repeat(lead.length / 4));
}

function moveStatementOutOfBlock(text) {
  const lines = text.split('\n');
  for (let i = 1; i < lines.length; i += 1) {
    const current = lines[i].match(/^( +)(\S.*)$/);
    const previous = lines[i - 1].match(/^( *)(\S.*)$/);
    if (!current || !previous) continue;
    if (!previous[2].endsWith(':')) continue;
    if (current[1].length >= previous[1].length + 4) {
      lines[i] = `${previous[1]}${current[2]}`;
      return lines.join('\n');
    }
  }
  throw new Error('no nested statement found to move out of its block');
}

test('BUILDER-05 shebang copies stay rejected after a leading comment, blank line, or space', async () => {
  const lesson = LESSONS.find((item) => item.lessonId === 'builder-05');
  for (const kind of ['starter', 'reference']) {
    const originals = baselineFiles(lesson, kind);
    for (const [variantName, variantText] of Object.entries(shebangVariants(originals['server.mjs']))) {
      const result = await verify(lesson.gate, { ...originals, 'server.mjs': variantText });
      assert.equal(result.status, 422, `builder-05 ${kind} ${variantName}`);
      assert.match(result.error, kind === 'starter' ? /shipped starter/ : /known reference/);
    }
  }
});

test('Python reference copies reindented with 2 spaces, 4 spaces, or tabs stay rejected', async () => {
  for (const lesson of LESSONS) {
    const originals = baselineFiles(lesson, 'reference');
    for (const file of lesson.gate.implementationFiles) {
      if (!file.path.endsWith('.py')) continue;
      for (const [variantName, unit] of [['twoSpaces', '  '], ['fourSpaces', '    '], ['tabs', '\t']]) {
        const files = { ...originals, [file.path]: reindentPython(originals[file.path], unit) };
        const result = await verify(lesson.gate, files);
        assert.equal(result.status, 422, `${lesson.lessonId} ${file.path} ${variantName}`);
        assert.match(result.error, /known reference/);
      }
    }
  }
});

test('moving one Python statement out of a block does not match the reference fingerprint', async () => {
  for (const lesson of LESSONS) {
    for (const file of lesson.gate.implementationFiles) {
      if (!file.path.endsWith('.py')) continue;
      const reference = referenceText(lesson.files[file.path]);
      const moved = moveStatementOutOfBlock(reference);
      let movedFingerprint = '';
      try {
        movedFingerprint = await fingerprintImplementation(file.path, moved);
      } catch {
        movedFingerprint = '';
      }
      assert.notEqual(
        movedFingerprint,
        file.referenceFingerprint,
        `${lesson.lessonId} ${file.path} un-nested variant collided`
      );
    }
  }
});

test('unreadable or unscannable implementation files fail closed', async () => {
  const gate = BUILDER_CI_GATES['builder-05'];
  const unread = await verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/88` },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    async (url) => {
      const href = String(url);
      if (href.endsWith(`/repos/octocat/${gate.lessonId}`)) {
        return new Response(JSON.stringify({ private: false }), { status: 200 });
      }
      const tree = templateTreeResponse(gate, href);
      if (tree) return tree;
      if (href.includes('/actions/runs/88') && !href.includes('/artifacts')) {
        return new Response(JSON.stringify({
          path: gate.workflow,
          conclusion: 'success',
          updated_at: new Date().toISOString(),
          head_sha: HEAD_SHA
        }), { status: 200 });
      }
      if (href.includes(`/contents/${gate.workflow}`)) {
        return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
      }
      const pinned = pinnedTemplateText(gate, href);
      if (pinned != null) {
        return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
      }
      if (href.includes('/contents/server.mjs')) {
        return new Response(JSON.stringify({ encoding: 'base64', content: '!!!!' }), { status: 200 });
      }
      return new Response('nope', { status: 404 });
    }
  );
  assert.equal(unread.status, 422);
  assert.match(unread.error, /could not be read/);

  const broken = await verify(gate, { 'server.mjs': 'export function handleMessage() { /* unterminated' });
  assert.equal(broken.status, 422);
  assert.match(broken.error, /could not be read/);
});

test('GitHub fetch errors while reading implementation files are never a pass', async () => {
  const gate = BUILDER_CI_GATES['builder-04'];
  const result = await verifyBuilderCiRun(
    { lessonId: gate.lessonId, runUrl: `https://github.com/octocat/${gate.lessonId}/actions/runs/88` },
    { GITHUB_TOKEN: 'ghs_readonly' },
    new Request('https://spaceeggz.com/api/builder-ci/verify'),
    async (url) => {
      const href = String(url);
      if (href.endsWith(`/repos/octocat/${gate.lessonId}`)) {
        return new Response(JSON.stringify({ private: false }), { status: 200 });
      }
      const tree = templateTreeResponse(gate, href);
      if (tree) return tree;
      if (href.includes('/actions/runs/88') && !href.includes('/artifacts')) {
        return new Response(JSON.stringify({
          path: gate.workflow,
          conclusion: 'success',
          updated_at: new Date().toISOString(),
          head_sha: HEAD_SHA
        }), { status: 200 });
      }
      if (href.includes(`/contents/${gate.workflow}`)) {
        return new Response(JSON.stringify(githubContents(readFileSync(gate.templatePath, 'utf8'))), { status: 200 });
      }
      const pinned = pinnedTemplateText(gate, href);
      if (pinned != null) {
        return new Response(JSON.stringify(githubContents(pinned)), { status: 200 });
      }
      if (href.includes('/contents/memory.py')) {
        return new Response('nope', { status: 500 });
      }
      throw new Error('fetch error must fail closed before artifact download');
    }
  );
  assert.equal(result.ok, false);
  assert.notEqual(result.status, 200);
});
