/**
 * Token-stream fingerprints for Builder/capstone implementation files.
 * Python and JS/MJS are tokenized in JS. The Worker never executes learner code.
 */

import { sha256Hex } from './crypto.js';

const MAX_SOURCE_CHARS = 512_000;
const MAX_TOKENS = 500_000;
const MAX_MS = 1000;
const ZERO_WIDTH = new Set(['\u200B', '\u200C', '\u200D', '\u2060']);
const PY_PREFIXES = new Set(['r', 'b', 'u', 'f', 'rb', 'br', 'fr', 'rf']);
const PY_OPS = [
  '**=', '//=', '>>=', '<<=', '...',
  '==', '!=', '<=', '>=', ':=', '->', '**', '//', '>>', '<<',
  '+', '-', '*', '/', '%', '@', '&', '|', '^', '~', '<', '>',
  '(', ')', '[', ']', '{', '}', ',', ':', '.', ';', '=', '@'
];

export function stripBom(text) {
  const value = String(text || '');
  return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value;
}

export function languageForPath(filePath) {
  const path = String(filePath || '').toLowerCase();
  if (path.endsWith('.py')) return 'python';
  if (path.endsWith('.mjs') || path.endsWith('.js')) return 'javascript';
  return '';
}

function isZeroWidth(ch) {
  return ZERO_WIDTH.has(ch);
}

function isLineBreak(ch) {
  return ch === '\n' || ch === '\r' || ch === '\u2028' || ch === '\u2029';
}

function isUnicodeSpace(ch) {
  if (!ch) return false;
  if (isZeroWidth(ch) || ch === '\uFEFF') return true;
  return /\s/.test(ch);
}

function isHorizontalSpace(ch) {
  return Boolean(ch) && !isLineBreak(ch) && isUnicodeSpace(ch);
}

function isIdentStart(ch) {
  return /[A-Za-z_]/.test(ch) || (ch && ch.charCodeAt(0) > 127 && !isUnicodeSpace(ch));
}

function isIdentPart(ch) {
  return /[A-Za-z0-9_]/.test(ch) || (ch && ch.charCodeAt(0) > 127 && !isUnicodeSpace(ch));
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function normalizeNewlines(text) {
  return stripBom(String(text || ''))
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u2028|\u2029/g, '\n');
}

function checkBudget(started, tokens) {
  if (tokens.length > MAX_TOKENS) throw new Error('implementation token limit exceeded');
  if (Date.now() - started > MAX_MS) throw new Error('implementation tokenize timed out');
}

function serializeTokens(tokens) {
  return tokens.map((token) => `${token.type}\t${token.value.length}\t${token.value}`).join('\n');
}

function canonicalJson(value) {
  return JSON.stringify(value);
}

function decodePythonEscapes(body, raw) {
  if (raw) return body;
  let out = '';
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] !== '\\') {
      out += body[i];
      continue;
    }
    const next = body[i + 1];
    if (next == null) {
      out += '\\';
      break;
    }
    const simple = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '\n': '' };
    if (Object.prototype.hasOwnProperty.call(simple, next)) {
      out += simple[next];
      i += 1;
      continue;
    }
    if (next === 'x' && /[0-9A-Fa-f]{2}/.test(body.slice(i + 2, i + 4))) {
      out += String.fromCharCode(parseInt(body.slice(i + 2, i + 4), 16));
      i += 3;
      continue;
    }
    if (next === 'u' && /[0-9A-Fa-f]{4}/.test(body.slice(i + 2, i + 6))) {
      out += String.fromCharCode(parseInt(body.slice(i + 2, i + 6), 16));
      i += 5;
      continue;
    }
    if (next === 'U' && /[0-9A-Fa-f]{8}/.test(body.slice(i + 2, i + 10))) {
      out += String.fromCodePoint(parseInt(body.slice(i + 2, i + 10), 16));
      i += 9;
      continue;
    }
    if (/[0-7]/.test(next)) {
      const oct = body.slice(i + 1).match(/^[0-7]{1,3}/)[0];
      out += String.fromCharCode(parseInt(oct, 8));
      i += oct.length;
      continue;
    }
    out += next;
    i += 1;
  }
  return out;
}

function parsePythonStringLiteral(text) {
  const prefixLen = pythonPrefixLength(text, 0);
  const prefix = text.slice(0, prefixLen).toLowerCase().replace(/u/g, '');
  const quoteIndex = prefixLen;
  const quote = text[quoteIndex];
  const triple = text.slice(quoteIndex, quoteIndex + 3) === quote + quote + quote;
  const closer = triple ? quote + quote + quote : quote;
  const body = text.slice(quoteIndex + closer.length, text.length - closer.length);
  return {
    prefix,
    raw: prefix.includes('r'),
    bytes: prefix.includes('b'),
    fstring: prefix.includes('f'),
    body
  };
}

function canonicalPythonString(text) {
  const parsed = parsePythonStringLiteral(text);
  if (parsed.fstring) {
    return canonicalJson({ k: 'f', p: parsed.raw ? 'fr' : 'f', v: parsed.body });
  }
  if (parsed.raw) {
    return canonicalJson({ k: parsed.bytes ? 'br' : 'r', v: parsed.body });
  }
  const value = decodePythonEscapes(parsed.body, false);
  return canonicalJson({ k: parsed.bytes ? 'b' : 's', v: value });
}

function canonicalPythonNumber(text) {
  const cleaned = text.replace(/_/g, '');
  if (/[jJ]$/.test(cleaned)) {
    const real = cleaned.slice(0, -1);
    return canonicalJson({ k: 'imag', v: String(Number(real)) });
  }
  if (/^0[xX]/.test(cleaned)) return canonicalJson({ k: 'int', v: BigInt(cleaned).toString() });
  if (/^0[oO]/.test(cleaned)) return canonicalJson({ k: 'int', v: BigInt(cleaned).toString() });
  if (/^0[bB]/.test(cleaned)) return canonicalJson({ k: 'int', v: BigInt(cleaned).toString() });
  if (/[.eE]/.test(cleaned)) return canonicalJson({ k: 'float', v: String(Number(cleaned)) });
  return canonicalJson({ k: 'int', v: BigInt(cleaned).toString() });
}

function decodeJsStringBody(body) {
  let out = '';
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] !== '\\') {
      out += body[i];
      continue;
    }
    const next = body[i + 1];
    if (next == null) break;
    const simple = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '`': '`', $: '$', '\n': '' };
    if (Object.prototype.hasOwnProperty.call(simple, next)) {
      out += simple[next];
      i += 1;
      continue;
    }
    if (next === 'x' && /[0-9A-Fa-f]{2}/.test(body.slice(i + 2, i + 4))) {
      out += String.fromCharCode(parseInt(body.slice(i + 2, i + 4), 16));
      i += 3;
      continue;
    }
    if (next === 'u' && body[i + 2] === '{' ) {
      const close = body.indexOf('}', i + 3);
      if (close !== -1) {
        out += String.fromCodePoint(parseInt(body.slice(i + 3, close), 16));
        i = close;
        continue;
      }
    }
    if (next === 'u' && /[0-9A-Fa-f]{4}/.test(body.slice(i + 2, i + 6))) {
      out += String.fromCharCode(parseInt(body.slice(i + 2, i + 6), 16));
      i += 5;
      continue;
    }
    out += next;
    i += 1;
  }
  return out;
}

function canonicalJsString(text) {
  return canonicalJson({ k: 's', v: decodeJsStringBody(text.slice(1, -1)) });
}

function canonicalJsTemplate(text) {
  const body = text.slice(1, -1);
  if (!body.includes('${')) return canonicalJson({ k: 's', v: decodeJsStringBody(body) });
  return canonicalJson({ k: 't', v: body });
}

function canonicalJsNumber(text) {
  const cleaned = text.replace(/_/g, '');
  if (/^0[xX]/.test(cleaned) || /^0[oO]/.test(cleaned) || /^0[bB]/.test(cleaned)) {
    return canonicalJson({ k: 'n', v: String(Number(cleaned)) });
  }
  return canonicalJson({ k: 'n', v: String(Number(cleaned)) });
}

function mergePythonStrings(tokens) {
  const out = [];
  for (const token of tokens) {
    const prev = out[out.length - 1];
    if (token.type === 'STRING' && prev && prev.type === 'STRING') {
      const left = JSON.parse(prev.value);
      const right = JSON.parse(token.value);
      if (left.k === 'f' || right.k === 'f') {
        const leftText = left.k === 'f' ? left.v : String(left.v).replace(/\{/g, '{{').replace(/\}/g, '}}');
        const rightText = right.k === 'f' ? right.v : String(right.v).replace(/\{/g, '{{').replace(/\}/g, '}}');
        prev.value = canonicalJson({ k: 'f', p: 'f', v: leftText + rightText });
      } else if ((left.k === 'b' || left.k === 'br') === (right.k === 'b' || right.k === 'br')) {
        const leftVal = left.k === 'r' || left.k === 'br' ? left.v : left.v;
        const rightVal = right.k === 'r' || right.k === 'br' ? right.v : right.v;
        const bytes = left.k === 'b' || left.k === 'br';
        prev.value = canonicalJson({ k: bytes ? 'b' : 's', v: leftVal + rightVal });
      } else {
        out.push({ ...token });
        continue;
      }
      prev.end = token.end;
      continue;
    }
    out.push({ ...token });
  }
  return out;
}

function dropJsOptionalSemis(tokens, source) {
  return tokens.filter((token, index) => {
    if (!(token.type === 'OP' && token.value === ';')) return true;
    const next = tokens[index + 1];
    if (!next) return false;
    if (next.type === 'OP' && next.value === '}') return false;
    const between = source.slice(token.end, next.start);
    return !between.includes('\n');
  });
}

function canonicalizeTokens(tokens, language, source) {
  const mapped = tokens.map((token) => {
    if (token.type === 'STRING' && language === 'python') {
      return { ...token, value: canonicalPythonString(token.value) };
    }
    if (token.type === 'NUMBER' && language === 'python') {
      return { ...token, value: canonicalPythonNumber(token.value) };
    }
    if (token.type === 'STRING' && language === 'javascript') {
      return { ...token, value: canonicalJsString(token.value) };
    }
    if (token.type === 'TEMPLATE' && language === 'javascript') {
      const value = canonicalJsTemplate(token.value);
      return { ...token, type: value.startsWith('{"k":"s"') ? 'STRING' : 'TEMPLATE', value };
    }
    if (token.type === 'NUMBER' && language === 'javascript') {
      return { ...token, value: canonicalJsNumber(token.value) };
    }
    return { ...token };
  });
  if (language === 'python') return mergePythonStrings(mapped);
  return dropJsOptionalSemis(mapped, source);
}

function pythonPrefixLength(source, index) {
  let end = index;
  while (end < source.length && end - index < 2 && /[A-Za-z]/.test(source[end])) end += 1;
  if (end === index) return 0;
  const prefix = source.slice(index, end).toLowerCase();
  if (!PY_PREFIXES.has(prefix)) return 0;
  const quote = source[end];
  if (quote !== '"' && quote !== "'") return 0;
  return end - index;
}

function readPythonString(source, index) {
  const prefixLen = pythonPrefixLength(source, index);
  const quoteIndex = index + prefixLen;
  const quote = source[quoteIndex];
  if (quote !== '"' && quote !== "'") return null;
  const triple = source.slice(quoteIndex, quoteIndex + 3) === quote + quote + quote;
  const closer = triple ? quote + quote + quote : quote;
  const raw = /r/i.test(source.slice(index, quoteIndex));
  let i = quoteIndex + closer.length;
  while (i < source.length) {
    if (source.startsWith(closer, i)) {
      return { end: i + closer.length, text: source.slice(index, i + closer.length) };
    }
    if (source[i] === '\\') {
      i += source[i + 1] ? 2 : 1;
      continue;
    }
    if (!triple && source[i] === '\n') return null;
    i += 1;
  }
  throw new Error('unterminated python string');
}

function readPythonNumber(source, index) {
  let i = index;
  if (source[i] === '0' && /[xXbBoO]/.test(source[i + 1] || '')) {
    i += 2;
    while (i < source.length && /[0-9A-Fa-f_]/.test(source[i])) i += 1;
    return source.slice(index, i);
  }
  while (i < source.length && /[0-9_]/.test(source[i])) i += 1;
  if (source[i] === '.' && isDigit(source[i + 1])) {
    i += 1;
    while (i < source.length && /[0-9_]/.test(source[i])) i += 1;
  }
  if (source[i] === 'e' || source[i] === 'E') {
    let j = i + 1;
    if (source[j] === '+' || source[j] === '-') j += 1;
    if (isDigit(source[j])) {
      i = j + 1;
      while (i < source.length && /[0-9_]/.test(source[i])) i += 1;
    }
  }
  if (source[i] === 'j' || source[i] === 'J') i += 1;
  return source.slice(index, i);
}

function indentWidth(lead) {
  let col = 0;
  for (const ch of lead) {
    if (isZeroWidth(ch) || ch === '\uFEFF') continue;
    if (ch === '\t') col += 8 - (col % 8);
    else col += 1;
  }
  return col;
}

function trimFileWhitespace(source) {
  return String(source || '')
    .replace(/^[\s\uFEFF\u200B\u200C\u200D\u2060]+/, '')
    .replace(/[\s\uFEFF\u200B\u200C\u200D\u2060]+$/, '');
}

function tokenizePython(source) {
  const text = normalizeNewlines(source);
  if (text.length > MAX_SOURCE_CHARS) throw new Error('implementation source too large');
  const started = Date.now();
  const tokens = [];
  const indents = [0];
  let i = 0;
  let bracket = 0;
  let atLineStart = true;
  let continued = false;
  let anchored = false;
  let stmtStart = true;
  let expectSuite = false;
  let pendingDocstring = true;

  const push = (type, value, start, end) => {
    tokens.push({ type, value, start, end });
    checkBudget(started, tokens);
  };

  while (i < text.length) {
    if (atLineStart && bracket === 0 && !continued) {
      const lineStart = i;
      let lead = '';
      while (i < text.length && isHorizontalSpace(text[i])) {
        lead += text[i];
        i += 1;
      }
      if (i >= text.length) break;
      if (text[i] === '\n' || text[i] === '#') {
        if (text[i] === '#') while (i < text.length && text[i] !== '\n') i += 1;
        if (text[i] === '\n') i += 1;
        continue;
      }
      const width = anchored ? indentWidth(lead) : 0;
      if (!anchored) {
        anchored = true;
      } else if (width > indents[indents.length - 1]) {
        indents.push(width);
        push('INDENT', '', lineStart, i);
      } else {
        while (indents.length > 1 && width < indents[indents.length - 1]) {
          indents.pop();
          push('DEDENT', '', lineStart, i);
        }
        if (width !== indents[indents.length - 1]) {
          throw new Error('inconsistent python indentation');
        }
      }
      atLineStart = false;
      stmtStart = true;
      if (expectSuite) {
        pendingDocstring = true;
        expectSuite = false;
      }
      continue;
    }

    const ch = text[i];
    if (ch === '\n') {
      if (bracket === 0 && !continued) {
        push('NEWLINE', '\n', i, i + 1);
        atLineStart = true;
        stmtStart = true;
      }
      continued = false;
      i += 1;
      continue;
    }
    if (isUnicodeSpace(ch)) {
      i += 1;
      continue;
    }
    if (ch === '#') {
      while (i < text.length && text[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '\\' && text[i + 1] === '\n') {
      continued = true;
      i += 2;
      continue;
    }
    const stringLit = (ch === '"' || ch === "'" || pythonPrefixLength(text, i))
      ? readPythonString(text, i)
      : null;
    if (stringLit) {
      const only = stmtStart && pendingDocstring;
      let look = stringLit.end;
      while (look < text.length && isHorizontalSpace(text[look])) look += 1;
      const stmtOnly = look >= text.length || text[look] === '\n' || text[look] === '#' || text[look] === ';';
      if (only && stmtOnly) {
        i = look;
        if (text[i] === '#') while (i < text.length && text[i] !== '\n') i += 1;
        if (text[i] === '\n') i += 1;
        atLineStart = true;
        stmtStart = true;
        pendingDocstring = false;
        continue;
      }
      push('STRING', stringLit.text, i, stringLit.end);
      i = stringLit.end;
      stmtStart = false;
      pendingDocstring = false;
      continue;
    }
    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < text.length && isIdentPart(text[j])) j += 1;
      const name = text.slice(i, j);
      push('NAME', name, i, j);
      if (name === 'def' || name === 'class') expectSuite = false;
      i = j;
      stmtStart = false;
      pendingDocstring = false;
      continue;
    }
    if (isDigit(ch) || (ch === '.' && isDigit(text[i + 1]))) {
      const number = readPythonNumber(text, i);
      if (!number) throw new Error('invalid python number');
      push('NUMBER', number, i, i + number.length);
      i += number.length;
      stmtStart = false;
      pendingDocstring = false;
      continue;
    }
    const op = PY_OPS.find((item) => text.startsWith(item, i));
    if (!op) throw new Error('invalid python token');
    push('OP', op, i, i + op.length);
    if (op === '(' || op === '[' || op === '{') bracket += 1;
    if (op === ')' || op === ']' || op === '}') bracket = Math.max(0, bracket - 1);
    if (op === ':') {
      const prev = tokens[tokens.length - 2];
      if (prev && prev.type === 'NAME' && (prev.value === 'def' || prev.value === 'class')) expectSuite = true;
      else {
        let k = tokens.length - 2;
        while (k >= 0 && tokens[k].type !== 'NEWLINE' && tokens[k].type !== 'INDENT') {
          if (tokens[k].type === 'NAME' && (tokens[k].value === 'def' || tokens[k].value === 'class')) {
            expectSuite = true;
            break;
          }
          k -= 1;
        }
      }
      stmtStart = true;
    } else if (op === ';') {
      stmtStart = true;
      pendingDocstring = false;
    } else {
      stmtStart = false;
      pendingDocstring = false;
    }
    i += op.length;
  }
  if (bracket !== 0) throw new Error('unbalanced python brackets');
  if (tokens.length && tokens[tokens.length - 1].type !== 'NEWLINE') {
    push('NEWLINE', '\n', text.length, text.length);
  }
  while (indents.length > 1) {
    indents.pop();
    push('DEDENT', '', text.length, text.length);
  }
  return tokens.filter((token) => token.type !== 'NL' && token.type !== 'COMMENT');
}

function jsAllowsRegex(prev) {
  if (!prev) return true;
  if (prev.type === 'NUMBER' || prev.type === 'STRING' || prev.type === 'REGEX' || prev.type === 'TEMPLATE') {
    return false;
  }
  if (prev.type === 'NAME') {
    return /^(?:return|case|throw|else|do|typeof|void|delete|new|in|instanceof|of|await|yield)$/.test(prev.value);
  }
  if (prev.type === 'OP') {
    return !/^[)\]}]$/.test(prev.value) && prev.value !== '++' && prev.value !== '--';
  }
  return true;
}

function readJsString(source, index, quote) {
  let i = index + 1;
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2;
      continue;
    }
    if (source[i] === quote) return { end: i + 1, text: source.slice(index, i + 1) };
    if (source[i] === '\n') throw new Error('unterminated javascript string');
    i += 1;
  }
  throw new Error('unterminated javascript string');
}

function readJsRegex(source, index) {
  let i = index + 1;
  let inClass = false;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '\n') throw new Error('unterminated javascript regex');
    if (ch === '[') inClass = true;
    else if (ch === ']' && inClass) inClass = false;
    else if (ch === '/' && !inClass) {
      i += 1;
      while (i < source.length && /[A-Za-z]/.test(source[i])) i += 1;
      return { end: i, text: source.slice(index, i) };
    }
    i += 1;
  }
  throw new Error('unterminated javascript regex');
}

function readJsTemplate(source, index) {
  let i = index + 1;
  let text = '`';
  let depth = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      text += source.slice(i, Math.min(source.length, i + 2));
      i += 2;
      continue;
    }
    if (ch === '`' && depth === 0) {
      text += '`';
      return { end: i + 1, text };
    }
    if (ch === '$' && source[i + 1] === '{') {
      depth += 1;
      text += '${';
      i += 2;
      continue;
    }
    if (ch === '{' && depth > 0) depth += 1;
    if (ch === '}' && depth > 0) depth -= 1;
    text += ch;
    i += 1;
  }
  throw new Error('unterminated javascript template');
}

function tokenizeJavascript(source) {
  const text = normalizeNewlines(source);
  if (text.length > MAX_SOURCE_CHARS) throw new Error('implementation source too large');
  const started = Date.now();
  const tokens = [];
  let i = 0;
  const push = (type, value, start, end) => {
    tokens.push({ type, value, start, end });
    checkBudget(started, tokens);
  };
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n' || isUnicodeSpace(ch)) {
      i += 1;
      continue;
    }
    if (ch === '#' && text[i + 1] === '!' && (i === 0 || text[i - 1] === '\n' || isUnicodeSpace(text[i - 1]))) {
      while (i < text.length && text[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && text[i + 1] === '/') {
      i += 2;
      while (i < text.length && text[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1;
      if (i >= text.length) throw new Error('unterminated javascript comment');
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const str = readJsString(text, i, ch);
      push('STRING', str.text, i, str.end);
      i = str.end;
      continue;
    }
    if (ch === '`') {
      const tmpl = readJsTemplate(text, i);
      push('TEMPLATE', tmpl.text, i, tmpl.end);
      i = tmpl.end;
      continue;
    }
    const prev = tokens[tokens.length - 1] || null;
    if (ch === '/' && jsAllowsRegex(prev)) {
      const regex = readJsRegex(text, i);
      push('REGEX', regex.text, i, regex.end);
      i = regex.end;
      continue;
    }
    if (isIdentStart(ch) || ch === '$') {
      let j = i + 1;
      while (j < text.length && (isIdentPart(text[j]) || text[j] === '$')) j += 1;
      push('NAME', text.slice(i, j), i, j);
      i = j;
      continue;
    }
    if (isDigit(ch) || (ch === '.' && isDigit(text[i + 1]))) {
      let j = i + 1;
      while (j < text.length && /[A-Za-z0-9_.]/.test(text[j])) j += 1;
      push('NUMBER', text.slice(i, j), i, j);
      i = j;
      continue;
    }
    const punct = text.slice(i).match(/^(?:===|!==|>>>|<<=|>>=|\*\*|&&|\|\||\?\?|==|!=|<=|>=|\+\+|--|=>|\?\.|\.\.\.)/);
    const value = punct ? punct[0] : ch;
    push('OP', value, i, i + value.length);
    i += value.length;
  }
  return tokens;
}

export function tokenizeImplementation(filePath, source) {
  const language = languageForPath(filePath);
  if (!language) throw new Error('unsupported implementation file type');
  const raw = language === 'python' ? tokenizePython(source) : tokenizeJavascript(source);
  return canonicalizeTokens(raw, language, normalizeNewlines(source));
}

export function normalizeImplementation(filePath, source) {
  return serializeTokens(tokenizeImplementation(filePath, source));
}

export async function fingerprintImplementation(filePath, source) {
  return sha256Hex(normalizeImplementation(filePath, source));
}
