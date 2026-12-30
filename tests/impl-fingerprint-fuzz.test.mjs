import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fingerprintImplementation, tokenizeImplementation } from '../functions/_lib/implFingerprint.js';

const REFERENCE_COMMIT = 'd3aa85e90cb3c0dc870fb86c561c876cc21d1fb4';
const SEED = 0x9b120026;
const ITERATIONS = 300;
const UNICODE_SPACES = [
  ' ',
  '\t',
  '\u00A0',
  '\u1680',
  '\u2000',
  '\u2001',
  '\u2002',
  '\u2003',
  '\u2004',
  '\u2005',
  '\u2006',
  '\u2007',
  '\u2008',
  '\u2009',
  '\u200A',
  '\u2028',
  '\u2029',
  '\u202F',
  '\u205F',
  '\u3000',
  '\uFEFF',
  '\u200B',
  '\u200C',
  '\u200D',
  '\u2060'
];

const FILES = [
  ['agent.py', 'templates/builder-03-evals/agent.py'],
  ['memory.py', 'templates/builder-04-memory/memory.py'],
  ['server.mjs', 'templates/builder-05-mcp-server/server.mjs'],
  ['triad.py', 'templates/builder-06-orchestration/triad.py'],
  ['tracing.py', 'templates/builder-07-tracing/tracing.py'],
  ['server.mjs', 'templates/builder-08-deploy/server.mjs'],
  ['agent.py', 'templates/capstone/agent.py'],
  ['memory.py', 'templates/capstone/memory.py'],
  ['mcp_server.py', 'templates/capstone/mcp_server.py'],
  ['triad.py', 'templates/capstone/triad.py'],
  ['tracing.py', 'templates/capstone/tracing.py'],
  ['server.py', 'templates/capstone/server.py']
];

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

function referenceText(relPath) {
  const shown = spawnSync('git', ['show', `${REFERENCE_COMMIT}:${relPath}`], { encoding: 'utf8' });
  assert.equal(shown.status, 0, shown.stderr);
  return shown.stdout;
}

function reindentPython(text, unit) {
  const spaced = text.replace(/^\t+/gm, (tabs) => '    '.repeat(tabs.length));
  const widths = [...spaced.matchAll(/^( +)\S/gm)].map((match) => match[1].length);
  const step = widths.length ? Math.min(...widths) : 4;
  return spaced.replace(/^( +)/gm, (lead) => unit.repeat(Math.max(1, Math.round(lead.length / step))));
}

function reindentJs(text, unit) {
  const spaced = text.replace(/^\t+/gm, (tabs) => '  '.repeat(tabs.length));
  const widths = [...spaced.matchAll(/^( +)\S/gm)].map((match) => match[1].length);
  const step = widths.length ? Math.min(...widths) : 2;
  return spaced.replace(/^( +)/gm, (lead) => unit.repeat(Math.max(1, Math.round(lead.length / step))));
}

function cosmeticNoise(text, filePath, rng) {
  let next = text;
  const python = filePath.endsWith('.py');
  const ops = 1 + Math.floor(rng() * 4);
  for (let i = 0; i < ops; i += 1) {
    const choice = Math.floor(rng() * 8);
    if (choice === 0) next = pick(rng, UNICODE_SPACES) + next;
    else if (choice === 1) next += pick(rng, UNICODE_SPACES);
    else if (choice === 2) next = next.replace('\n', `\n${pick(rng, UNICODE_SPACES)}\n`);
    else if (choice === 3) next = next.replace(/\n/g, '\r\n');
    else if (choice === 4) next = `\uFEFF${next}`;
    else if (choice === 5) {
      const comment = python ? '# cosmetic fuzz\n' : '// cosmetic fuzz\n';
      if (!python && next.startsWith('#!')) {
        const nl = next.indexOf('\n');
        next = nl === -1 ? `${next}\n${comment}` : `${next.slice(0, nl + 1)}${comment}${next.slice(nl + 1)}`;
      } else {
        next = comment + next;
      }
    } else if (choice === 6) {
      next = python
        ? reindentPython(next, pick(rng, ['  ', '    ', '\t']))
        : reindentJs(next, pick(rng, ['  ', '\t']));
    } else if (!python) {
      next = `/* cosmetic fuzz */\n${next}`;
    } else {
      next = next.replace(/[ \t]+$/gm, (lead) => lead + pick(rng, UNICODE_SPACES.filter((ch) => ch !== '\u2028' && ch !== '\u2029')));
    }
  }
  return next;
}

function tokenChange(text, filePath) {
  return filePath.endsWith('.py') ? `${text}\nFUZZ_TOKEN = 1\n` : `${text}\nconst FUZZ_TOKEN = 1;\n`;
}

test('seeded cosmetic fuzz never changes starter or reference fingerprints', async () => {
  const rng = mulberry32(SEED);
  for (const [filePath, diskPath] of FILES) {
    const sources = [
      ['starter', readFileSync(diskPath, 'utf8')],
      ['reference', referenceText(diskPath)]
    ];
    for (const [kind, source] of sources) {
      const baseline = await fingerprintImplementation(filePath, source);
      for (let i = 0; i < ITERATIONS; i += 1) {
        const noisy = cosmeticNoise(source, filePath, rng);
        assert.equal(
          await fingerprintImplementation(filePath, noisy),
          baseline,
          `${diskPath} ${kind} iteration ${i}`
        );
      }
    }
  }
});

function insertTokenGaps(text, filePath, rng) {
  const tokens = tokenizeImplementation(filePath, text).filter((token) => (
    Number.isInteger(token.start) && token.end > token.start && !['INDENT', 'DEDENT', 'NEWLINE'].includes(token.type)
  ));
  if (tokens.length < 2) return text;
  const python = filePath.endsWith('.py');
  let next = text;
  const inserts = 1 + Math.floor(rng() * 3);
  const chosen = [];
  for (let i = 0; i < inserts; i += 1) {
    const index = 1 + Math.floor(rng() * (tokens.length - 1));
    const at = tokens[index - 1].end;
    if (at > 0 && text[at - 1] !== '\n' && text[at] !== '\n') chosen.push(at);
  }
  chosen.sort((a, b) => b - a);
  const horizontal = UNICODE_SPACES.filter((ch) => ch !== '\u2028' && ch !== '\u2029' && ch !== '\n' && ch !== '\r');
  for (const at of chosen) {
    const space = pick(rng, horizontal);
    const comment = python ? '' : (rng() < 0.5 ? '/* gap */' : '');
    next = `${next.slice(0, at)}${space}${comment}${next.slice(at)}`;
  }
  if (python) {
    next = next.replace('\n', '\n# gap\n');
  } else if (rng() < 0.5) {
    next = next.replace('\n', '\n// gap\n');
  }
  return next;
}

test('seeded token-gap fuzz never changes starter or reference fingerprints', async () => {
  const rng = mulberry32(SEED ^ 0x51f15e);
  for (const [filePath, diskPath] of FILES) {
    const sources = [
      ['starter', readFileSync(diskPath, 'utf8')],
      ['reference', referenceText(diskPath)]
    ];
    for (const [kind, source] of sources) {
      const baseline = await fingerprintImplementation(filePath, source);
      for (let i = 0; i < 500; i += 1) {
        const noisy = insertTokenGaps(source, filePath, rng);
        assert.equal(
          await fingerprintImplementation(filePath, noisy),
          baseline,
          `${diskPath} ${kind} gap iteration ${i}`
        );
      }
    }
  }
});

function rewriteLiterals(text, filePath, rng) {
  const tokens = tokenizeImplementation(filePath, text).filter((token) => (
    Number.isInteger(token.start) && token.end > token.start && (token.type === 'STRING' || token.type === 'NUMBER' || (token.type === 'OP' && token.value === ';'))
  ));
  if (!tokens.length) return text;
  const python = filePath.endsWith('.py');
  let next = text;
  const chosen = tokens[Math.floor(rng() * tokens.length)];
  const raw = text.slice(chosen.start, chosen.end);
  let replacement = raw;
  if (chosen.type === 'OP' && chosen.value === ';') {
    replacement = rng() < 0.5 ? '' : ';';
  } else if (chosen.type === 'NUMBER') {
    const cleaned = raw.replace(/_/g, '');
    if (/^\d+$/.test(cleaned)) {
      const value = Number(cleaned);
      replacement = rng() < 0.5 ? `0x${value.toString(16)}` : cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '_');
    }
  } else if (python) {
    const prefixMatch = raw.match(/^([A-Za-z]{0,2})(['"])/);
    if (prefixMatch) {
      const prefix = prefixMatch[1];
      const quote = prefixMatch[2];
      if (rng() < 0.5 && prefix) replacement = prefix.toUpperCase() + raw.slice(prefix.length);
      else if (!raw.includes(quote === '"' ? "'" : '"') && !raw.startsWith(prefix + quote + quote + quote)) {
        const other = quote === '"' ? "'" : '"';
        replacement = prefix + other + raw.slice(prefix.length + 1, -1) + other;
      }
    }
  } else if ((raw.startsWith('"') || raw.startsWith("'")) && !raw.includes(raw[0] === '"' ? "'" : '"')) {
    const other = raw[0] === '"' ? "'" : '"';
    replacement = other + raw.slice(1, -1) + other;
  } else if (raw.startsWith('`') && !raw.includes('${')) {
    replacement = `"${raw.slice(1, -1)}"`;
  }
  if (replacement !== raw) next = `${next.slice(0, chosen.start)}${replacement}${next.slice(chosen.end)}`;
  if (python && rng() < 0.4) {
    const strings = tokenizeImplementation(filePath, next).filter((token) => token.type === 'STRING' && token.end > token.start);
    const split = strings.find((token) => {
      const piece = next.slice(token.start, token.end);
      return /^['"][^'"]{2,}['"]$/.test(piece);
    });
    if (split) {
      const piece = next.slice(split.start, split.end);
      const mid = 1 + Math.floor((piece.length - 2) / 2);
      const rewritten = `${piece.slice(0, mid + 1)}${piece[0]} ${piece[0]}${piece.slice(mid + 1)}`;
      next = `${next.slice(0, split.start)}${rewritten}${next.slice(split.end)}`;
    }
  }
  return next;
}

test('seeded literal-rewrite fuzz never changes starter or reference fingerprints', async () => {
  const rng = mulberry32(SEED ^ 0x11e7a1);
  for (const [filePath, diskPath] of FILES) {
    const sources = [
      ['starter', readFileSync(diskPath, 'utf8')],
      ['reference', referenceText(diskPath)]
    ];
    for (const [kind, source] of sources) {
      const baseline = await fingerprintImplementation(filePath, source);
      for (let i = 0; i < 200; i += 1) {
        const rewritten = cosmeticNoise(rewriteLiterals(source, filePath, rng), filePath, rng);
        assert.equal(
          await fingerprintImplementation(filePath, rewritten),
          baseline,
          `${diskPath} ${kind} literal iteration ${i}`
        );
      }
    }
  }
});

test('seeded token-level fuzz changes starter and reference fingerprints', async () => {
  for (const [filePath, diskPath] of FILES) {
    for (const source of [readFileSync(diskPath, 'utf8'), referenceText(diskPath)]) {
      const baseline = await fingerprintImplementation(filePath, source);
      assert.notEqual(await fingerprintImplementation(filePath, tokenChange(source, filePath)), baseline, diskPath);
    }
  }
});
