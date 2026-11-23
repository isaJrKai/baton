// BN (Baton Notation) lexer — token stream with 1-based positions.
// Line-oriented per spec §5: indentation is not significant, comments start
// with # outside strings, strings use "..." with \" \\ \n escapes, multi-line
// text uses """ heredocs, a line whose first non-space char is + continues the
// previous line. The lexer never throws and recovers at the next line.
// Task T-0011.

import { bnError, type BnError } from './errors.js';

export const MAX_BYTES = 262144; // 256 * 1024 (E_TOO_LARGE is counted in bytes)
export const MAX_LINE_CHARS = 2000;

export type TokenKind =
  | 'word' | 'string' | 'text' | 'comma' | 'semicolon'
  | 'lbracket' | 'rbracket' | 'newline' | 'eof';

export interface Token {
  kind: TokenKind;
  value: string;
  line: number;  // 1-based
  col: number;   // 1-based
}

export interface LexResult {
  tokens: Token[];
  errors: BnError[];
}

// Control characters (except \t \n \r which structure the file), Unicode
// bidirectional overrides, zero-width characters, word joiners, BOM and
// noncharacters — all invisible poison, rejected with E_HIDDEN_CHAR.
const HIDDEN = /[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\uFFFE\uFFFF]/;

// Characters that terminate a bare word.
function isWordStop(c: string): boolean {
  return c === ' ' || c === '\t' || c === ',' || c === ';' || c === '['
    || c === ']' || c === '"' || c === '#';
}

export function lex(source: string): LexResult {
  const tokens: Token[] = [];
  const errors: BnError[] = [];
  const push = (kind: TokenKind, value: string, line: number, col: number) => {
    tokens.push({ kind, value, line, col });
    pending = true;
  };

  // Size cap first: bytes, not characters, and nothing is tokenised.
  if (Buffer.byteLength(source, 'utf8') > MAX_BYTES) {
    return {
      tokens: [],
      errors: [bnError('E_TOO_LARGE', 1, 1,
        `file is over the ${MAX_BYTES} byte limit (counted in bytes, not characters)`,
        'split the file into smaller ones')],
    };
  }

  // Normalise line endings: \r\n and lone \r behave exactly like \n.
  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  let pending = false; // current logical line has emitted at least one token
  let li = 0;          // physical line index (0-based)

  while (li < lines.length) {
    const text = lines[li] ?? '';
    if (text.length > MAX_LINE_CHARS) {
      errors.push(bnError('E_LINE_TOO_LONG', li + 1, 1,
        `line is ${text.length} characters, the limit is ${MAX_LINE_CHARS}`));
    }

    const contMatch = /^\s*\+/.exec(text);
    const isCont = contMatch !== null;
    if (!isCont && pending) {
      tokens.push({ kind: 'newline', value: '\n', line: li + 1, col: 1 });
      pending = false;
    }

    let col = 0;
    if (isCont) {
      // Continuation line: join to the previous logical line, drop the '+'.
      if (contMatch) col = contMatch[0].length;
    }

    while (col < text.length) {
      const c = text[col] ?? '';
      if (c === ' ' || c === '\t') { col++; continue; }
      if (c === '#') break; // comment to end of line

      if (HIDDEN.test(c)) {
        errors.push(bnError('E_HIDDEN_CHAR', li + 1, col + 1,
          'there is an invisible character here. Delete and retype it',
          'retype the line with plain ASCII characters'));
        col++;
        continue;
      }

      if (c === ',') { push('comma', ',', li + 1, col + 1); col++; continue; }
      if (c === ';') { push('semicolon', ';', li + 1, col + 1); col++; continue; }
      if (c === '[') { push('lbracket', '[', li + 1, col + 1); col++; continue; }
      if (c === ']') { push('rbracket', ']', li + 1, col + 1); col++; continue; }

      if (c === '"') {
        if (text.slice(col, col + 3) === '"""') {
          // Triple-quoted multi-line text: collect until a line that is only
          // an (optionally indented) closing """.
          const openLine = li + 1;
          const openCol = col + 1;
          li++;
          const body: string[] = [];
          let closed = false;
          while (li < lines.length) {
            const raw = lines[li] ?? '';
            if (raw.length > MAX_LINE_CHARS) {
              errors.push(bnError('E_LINE_TOO_LONG', li + 1, 1,
                `line is ${raw.length} characters, the limit is ${MAX_LINE_CHARS}`));
            }
            if (/^\s*"""\s*$/.test(raw)) { closed = true; break; }
            body.push(raw);
            li++;
          }
          if (!closed) {
            errors.push(bnError('E_UNTERMINATED_TEXT', openLine, openCol,
              'the """ block was never closed',
              `end the block with a line containing only """`));
            break;
          }
          // Remove the common indentation of the non-empty body lines.
          let minIndent = -1;
          for (const b of body) {
            if (b.trim().length === 0) continue;
            const indent = b.length - b.trimStart().length;
            if (minIndent < 0 || indent < minIndent) minIndent = indent;
          }
          if (minIndent < 0) minIndent = 0;
          const dedented = body
            .map((b) => (b.trim().length === 0 ? '' : b.slice(minIndent)))
            .join('\n');
          push('text', dedented, openLine, openCol);
          break; // the closing line ends here; newline handled at the next line
        }
        // Single-quoted-line string with \" \\ \n escapes.
        const startCol = col + 1;
        col++;
        let value = '';
        let closed = false;
        while (col < text.length) {
          const ch = text[col] ?? '';
          if (HIDDEN.test(ch)) {
            errors.push(bnError('E_HIDDEN_CHAR', li + 1, col + 1,
              'there is an invisible character here. Delete and retype it',
              'retype the line with plain ASCII characters'));
            col++;
            continue;
          }
          if (ch === '\\') {
            const next = text[col + 1] ?? '';
            if (next === '') break; // backslash at end of line
            if (next === '"') { value += '"'; col += 2; continue; }
            if (next === '\\') { value += '\\'; col += 2; continue; }
            if (next === 'n') { value += '\n'; col += 2; continue; }
            value += next; // unknown escape stays literal
            col += 2;
            continue;
          }
          if (ch === '"') { closed = true; col++; break; }
          value += ch;
          col++;
        }
        if (!closed) {
          errors.push(bnError('E_UNTERMINATED_STRING', li + 1, startCol,
            'the string was never closed on this line',
            'close it with a \" or use a """ block for multi-line text'));
          break; // recover at the next line
        }
        push('string', value, li + 1, startCol);
        continue;
      }

      // Bare word: paths, globs, ids, keys, keywords.
      const startCol = col + 1;
      let value = '';
      while (col < text.length) {
        const ch = text[col] ?? '';
        if (isWordStop(ch)) break;
        if (HIDDEN.test(ch)) {
          errors.push(bnError('E_HIDDEN_CHAR', li + 1, col + 1,
            'there is an invisible character here. Delete and retype it',
            'retype the line with plain ASCII characters'));
          col++;
          continue;
        }
        value += ch;
        col++;
      }
      push('word', value, li + 1, startCol);
    }
    li++;
  }

  if (pending) {
    tokens.push({ kind: 'newline', value: '\n', line: lines.length, col: 1 });
    pending = false;
  }
  tokens.push({ kind: 'eof', value: '', line: lines.length, col: 1 });
  return { tokens, errors };
}
