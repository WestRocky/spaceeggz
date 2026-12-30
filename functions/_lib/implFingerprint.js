/**
 * Normalized fingerprints for Builder/capstone implementation files.
 * Python and JS/MJS are scanned in JS. The Worker never executes learner code.
 */

import { sha256Hex } from './crypto.js';

const PY_PREFIX_RE = /^(?:[rR][fFbB]|[fFbBuU][rR]|[rRuUbBfF])/;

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

function isIdentStart(ch) {
  return /[A-Za-z_$]/.test(ch);
}

function isIdentPart(ch) {
  return /[A-Za-z0-9_$]/.test(ch);
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function pythonPrefixLength(source, index) {
  const slice = source.slice(index, index + 3);
  const two = slice.slice(0, 2);
  if (PY_PREFIX_RE.test(two) && (source[index + 2] === '"' || source[index + 2] === "'")) {
    return 2;
  }
  if (/^[rRuUbBfF]$/.test(source[index] || '') && (source[index + 1] === '"' || source[index + 1] === "'")) {
    return 1;
  }
  return 0;
}

function readPythonString(source, index) {
  const prefixLen = pythonPrefixLength(source, index);
  const quoteIndex = index + prefixLen;
  const quote = source[quoteIndex];
  if (quote !== '"' && quote !== "'") return null;
  const triple = source.slice(quoteIndex, quoteIndex + 3) === quote + quote + quote;
  const closer = triple ? quote + quote + quote : quote;
  const raw = /[rR]/.test(source.slice(index, quoteIndex));
  let i = quoteIndex + closer.length;
  while (i < source.length) {
    if (source.startsWith(closer, i)) {
      return { end: i + closer.length, text: source.slice(index, i + closer.length) };
    }
    if (source[i] === '\\' && !raw) {
      i += 2;
      continue;
    }
    if (source[i] === '\\' && raw) {
      i += source[i + 1] ? 2 : 1;
      continue;
    }
    if (!triple && (source[i] === '\n' || source[i] === '\r')) return null;
    i += 1;
  }
  return null;
}

function skipWsLookahead(source, index) {
  let i = index;
  while (i < source.length && (source[i] === ' ' || source[i] === '\t' || source[i] === '\f' || source[i] === '\v')) {
    i += 1;
  }
  return i;
}

function pythonDocstringFollows(source, index) {
  let i = skipWsLookahead(source, index);
  if (source[i] === ';') i = skipWsLookahead(source, i + 1);
  return i >= source.length || source[i] === '\n' || source[i] === '\r' || source[i] === '#';
}

function stripPythonCommentsAndDocstrings(source) {
  let out = '';
  let i = 0;
  let stmtStart = true;
  let lastNonWs = '';
  while (i < source.length) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\f' || ch === '\v') {
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '\n' || ch === '\r') {
      out += ch;
      stmtStart = true;
      lastNonWs = ch;
      i += 1;
      continue;
    }
    if (ch === '#') {
      while (i < source.length && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }
    const stringLit = (ch === '"' || ch === "'" || pythonPrefixLength(source, i))
      ? readPythonString(source, i)
      : null;
    if (stringLit) {
      const docstring = stmtStart && (lastNonWs === '' || lastNonWs === '\n' || lastNonWs === '\r' || lastNonWs === ':' || lastNonWs === ';')
        && pythonDocstringFollows(source, stringLit.end);
      if (!docstring) out += stringLit.text;
      i = stringLit.end;
      stmtStart = false;
      lastNonWs = '"';
      continue;
    }
    if (ch === ':' || ch === ';') {
      out += ch;
      stmtStart = true;
      lastNonWs = ch;
      i += 1;
      continue;
    }
    out += ch;
    stmtStart = false;
    lastNonWs = ch;
    i += 1;
  }
  return out;
}

function jsAllowsRegex(prev) {
  if (!prev) return true;
  if (prev.type === 'number' || prev.type === 'string' || prev.type === 'regex' || prev.type === 'template') {
    return false;
  }
  if (prev.type === 'name') {
    return /^(?:return|case|throw|else|do|typeof|void|delete|new|in|instanceof|of|await|yield)$/.test(prev.value);
  }
  if (prev.type === 'punct') {
    return !/^[)\]}]$/.test(prev.value) && prev.value !== '++' && prev.value !== '--';
  }
  return true;
}

function readJsString(source, index, quote) {
  let i = index + 1;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === quote) return { end: i + 1, text: source.slice(index, i + 1) };
    if (ch === '\n' || ch === '\r') return null;
    i += 1;
  }
  return null;
}

function readJsTemplate(source, index) {
  let i = index + 1;
  let text = '`';
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      text += source.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '`') {
      text += '`';
      return { end: i + 1, text };
    }
    if (ch === '$' && source[i + 1] === '{') {
      const expr = readJsExpression(source, i + 2);
      if (!expr) return null;
      text += '${' + expr.text + '}';
      i = expr.end;
      continue;
    }
    text += ch;
    i += 1;
  }
  return null;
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
    if (ch === '\n' || ch === '\r') return null;
    if (ch === '[') inClass = true;
    else if (ch === ']' && inClass) inClass = false;
    else if (ch === '/' && !inClass) {
      i += 1;
      while (i < source.length && /[A-Za-z]/.test(source[i])) i += 1;
      return { end: i, text: source.slice(index, i) };
    }
    i += 1;
  }
  return null;
}

function readJsExpression(source, index) {
  const stripped = stripJsComments(source.slice(index), { stopAtBrace: true });
  if (!stripped.ok) return null;
  return { end: index + stripped.consumed, text: stripped.text };
}

function stripJsComments(source, options = {}) {
  let out = '';
  let i = 0;
  let prev = null;
  let brace = options.stopAtBrace ? 1 : 0;
  const tokens = [];
  const push = (type, value, raw) => {
    tokens.push({ type, value });
    prev = { type, value };
    out += raw;
  };
  while (i < source.length) {
    const ch = source[i];
    if (options.stopAtBrace && ch === '}' && brace === 1) {
      return { ok: true, text: out, consumed: i + 1 };
    }
    if (ch === ' ' || ch === '\t' || ch === '\f' || ch === '\v' || ch === '\n' || ch === '\r') {
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < source.length && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      if (i >= source.length) return { ok: false, text: '', consumed: source.length };
      i += 2;
      out += ' ';
      continue;
    }
    if (ch === '"' || ch === "'") {
      const str = readJsString(source, i, ch);
      if (!str) return { ok: false, text: '', consumed: source.length };
      push('string', str.text, str.text);
      i = str.end;
      continue;
    }
    if (ch === '`') {
      const tmpl = readJsTemplate(source, i);
      if (!tmpl) return { ok: false, text: '', consumed: source.length };
      push('template', tmpl.text, tmpl.text);
      i = tmpl.end;
      continue;
    }
    if (ch === '/' && jsAllowsRegex(prev)) {
      const regex = readJsRegex(source, i);
      if (!regex) return { ok: false, text: '', consumed: source.length };
      push('regex', regex.text, regex.text);
      i = regex.end;
      continue;
    }
    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < source.length && isIdentPart(source[j])) j += 1;
      const name = source.slice(i, j);
      push('name', name, name);
      i = j;
      continue;
    }
    if (isDigit(ch) || (ch === '.' && isDigit(source[i + 1]))) {
      let j = i + 1;
      while (j < source.length && /[A-Za-z0-9_.]/.test(source[j])) j += 1;
      const number = source.slice(i, j);
      push('number', number, number);
      i = j;
      continue;
    }
    if (ch === '{') brace += 1;
    if (ch === '}') brace -= 1;
    const two = source.slice(i, i + 2);
    const punct = /^(?:===|!==|>>>|<<=|>>=|\*\*|&&|\|\||\?\?|==|!=|<=|>=|\+\+|--|=>|\?\.|\.\.\.)/.test(source.slice(i))
      ? source.slice(i).match(/^(?:===|!==|>>>|<<=|>>=|\*\*|&&|\|\||\?\?|==|!=|<=|>=|\+\+|--|=>|\?\.|\.\.\.)/)[0]
      : (two === '//' || two === '/*' ? ch : ch);
    push('punct', punct, punct);
    i += punct.length;
  }
  if (options.stopAtBrace) return { ok: false, text: '', consumed: source.length };
  return { ok: true, text: out, consumed: source.length };
}

function dropShebangLines(source) {
  return String(source || '')
    .split('\n')
    .filter((line) => !/^[ \t\f\v]*#!/.test(line))
    .join('\n');
}

function indentWidth(lead) {
  let col = 0;
  for (const ch of lead) {
    if (ch === '\t') col += 8 - (col % 8);
    else col += 1;
  }
  return col;
}

function scanPythonCode(line, startInString) {
  let i = 0;
  let inString = startInString;
  let bracket = 0;
  let lastNonWs = '';
  while (i < line.length) {
    if (inString) {
      const closer = inString.closer;
      if (line.startsWith(closer, i)) {
        i += closer.length;
        inString = null;
        lastNonWs = '"';
        continue;
      }
      if (line[i] === '\\' && !inString.raw) {
        i += 2;
        continue;
      }
      if (line[i] === '\\' && inString.raw) {
        i += line[i + 1] ? 2 : 1;
        continue;
      }
      i += 1;
      continue;
    }
    const prefixLen = pythonPrefixLength(line, i);
    if (line[i] === '"' || line[i] === "'" || prefixLen) {
      const quoteIndex = i + prefixLen;
      const quote = line[quoteIndex];
      if (quote === '"' || quote === "'") {
        const triple = line.slice(quoteIndex, quoteIndex + 3) === quote + quote + quote;
        inString = {
          closer: triple ? quote + quote + quote : quote,
          raw: /[rR]/.test(line.slice(i, quoteIndex)),
          triple
        };
        i = quoteIndex + inString.closer.length;
        lastNonWs = '"';
        continue;
      }
    }
    const ch = line[i];
    if (ch === '(' || ch === '[' || ch === '{') bracket += 1;
    if (ch === ')' || ch === ']' || ch === '}') bracket -= 1;
    if (ch !== ' ' && ch !== '\t' && ch !== '\f' && ch !== '\v') lastNonWs = ch;
    i += 1;
  }
  return {
    inString: inString && inString.triple ? inString : null,
    bracket,
    continued: lastNonWs === '\\'
  };
}

function collapsePythonLine(line) {
  const text = String(line || '');
  let out = '';
  let i = 0;
  let pendingSpace = false;
  let started = false;
  const emit = (value) => {
    if (pendingSpace && started) out += ' ';
    pendingSpace = false;
    started = true;
    out += value;
  };
  while (i < text.length) {
    const ch = text[i];
    const str = (ch === '"' || ch === "'" || pythonPrefixLength(text, i)) ? readPythonString(text, i) : null;
    if (str) {
      emit(str.text);
      i = str.end;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\f' || ch === '\v') {
      if (started) pendingSpace = true;
      i += 1;
      continue;
    }
    emit(ch);
    i += 1;
  }
  return out;
}

function collapsePython(source) {
  const text = stripBom(source).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = text.split('\n');
  const lines = [];
  const stack = [0];
  let inString = null;
  let bracket = 0;
  let continued = false;
  for (const rawLine of rawLines) {
    const startsInString = Boolean(inString);
    const leadMatch = rawLine.match(/^[ \t\f\v]*/);
    const lead = leadMatch ? leadMatch[0] : '';
    const body = rawLine.slice(lead.length);
    const meta = scanPythonCode(rawLine, inString);
    const ignoreDepth = startsInString || continued || bracket > 0;
    let depth = stack.length - 1;
    if (!ignoreDepth && body) {
      const width = indentWidth(lead);
      if (width > stack[stack.length - 1]) stack.push(width);
      while (stack.length > 1 && width < stack[stack.length - 1]) stack.pop();
      if (width !== stack[stack.length - 1]) stack.push(width);
      depth = stack.length - 1;
    }
    const collapsed = startsInString ? rawLine : collapsePythonLine(body);
    if (collapsed.trim() || startsInString) {
      lines.push(`${'\u001e'.repeat(depth)}${collapsed}`);
    }
    inString = meta.inString;
    bracket += meta.bracket;
    if (bracket < 0) bracket = 0;
    continued = meta.continued;
  }
  return lines.join('\n');
}

function collapseNormalized(source, language) {
  const text = stripBom(source).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = [];
  let line = '';
  let i = 0;
  let atLineStart = true;
  let lineIndented = false;
  let pendingSpace = false;
  let prev = null;

  const startContent = () => {
    if (!atLineStart) return;
    if (lineIndented) line += ' ';
    atLineStart = false;
    pendingSpace = false;
  };

  const emitCodeSpace = () => {
    if (atLineStart) return;
    pendingSpace = true;
  };

  const emitText = (value, token) => {
    startContent();
    if (pendingSpace) {
      line += ' ';
      pendingSpace = false;
    }
    line += value;
    if (token) prev = token;
  };

  const finishLine = () => {
    if (line.trim()) lines.push(line);
    line = '';
    atLineStart = true;
    lineIndented = false;
    pendingSpace = false;
  };

  const emitLiteral = (value, token) => {
    const normalized = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const parts = normalized.split('\n');
    emitText(parts[0], token);
    for (let p = 1; p < parts.length; p += 1) {
      lines.push(line);
      line = parts[p];
      atLineStart = false;
      pendingSpace = false;
      lineIndented = false;
    }
    if (parts.length > 1 && parts[parts.length - 1] === '') {
      atLineStart = true;
    }
  };

  const readString = (index) => {
    if (language === 'python') return readPythonString(text, index);
    const ch = text[index];
    if (ch === '"' || ch === "'") return readJsString(text, index, ch);
    if (ch === '`') return readJsTemplate(text, index);
    return null;
  };

  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') {
      finishLine();
      i += 1;
      continue;
    }
    if (atLineStart && (ch === ' ' || ch === '\t' || ch === '\f' || ch === '\v')) {
      lineIndented = true;
      i += 1;
      continue;
    }
    const str = (ch === '"' || ch === "'" || ch === '`' || (language === 'python' && pythonPrefixLength(text, i)))
      ? readString(i)
      : null;
    if (str) {
      emitLiteral(str.text, { type: 'string', value: str.text });
      i = str.end;
      continue;
    }
    if (language === 'javascript' && ch === '/' && jsAllowsRegex(prev)) {
      const regex = readJsRegex(text, i);
      if (regex) {
        emitLiteral(regex.text, { type: 'regex', value: regex.text });
        i = regex.end;
        continue;
      }
    }
    if (ch === ' ' || ch === '\t' || ch === '\f' || ch === '\v') {
      emitCodeSpace();
      i += 1;
      continue;
    }
    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < text.length && isIdentPart(text[j])) j += 1;
      const name = text.slice(i, j);
      emitText(name, { type: 'name', value: name });
      i = j;
      continue;
    }
    if (isDigit(ch) || (ch === '.' && isDigit(text[i + 1]))) {
      let j = i + 1;
      while (j < text.length && /[A-Za-z0-9_.]/.test(text[j])) j += 1;
      const number = text.slice(i, j);
      emitText(number, { type: 'number', value: number });
      i = j;
      continue;
    }
    emitText(ch, { type: 'punct', value: ch });
    i += 1;
  }
  finishLine();
  return lines.join('\n');
}

export function normalizeImplementation(filePath, source) {
  const language = languageForPath(filePath);
  if (!language) {
    throw new Error('unsupported implementation file type');
  }
  const raw = stripBom(String(source || '')).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (language === 'python') {
    return collapsePython(dropShebangLines(stripPythonCommentsAndDocstrings(raw)));
  }
  const stripped = stripJsComments(raw);
  if (!stripped.ok) {
    throw new Error('javascript implementation could not be scanned');
  }
  return collapseNormalized(dropShebangLines(stripped.text), 'javascript');
}

export async function fingerprintImplementation(filePath, source) {
  return sha256Hex(normalizeImplementation(filePath, source));
}
