// LOCKED TEST for T-0011 (BN lexer + errors). The worker must not edit this file.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { lex, MAX_BYTES, MAX_LINE_CHARS } from '../../../src/lang/lexer.js';
import { bnError, suggest } from '../../../src/lang/errors.js';

const pairs = (src: string) => lex(src).tokens.map((t) => [t.kind, t.value]);

describe('lexer: tokens', () => {
  it('splits words, commas, newlines and ends with eof', () => {
    expect(pairs('touches src/a.ts, src/b/**\n')).toEqual([
      ['word', 'touches'], ['word', 'src/a.ts'], ['comma', ','],
      ['word', 'src/b/**'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('decodes string escapes', () => {
    const src = String.raw`note "a \"b\" \\ c\nd"` + '\n';
    const t = lex(src).tokens.find((x) => x.kind === 'string');
    expect(t?.value).toBe('a "b" \\ c\nd');
  });

  it('skips comment lines, trailing comments and blank lines', () => {
    expect(pairs('# header\nbn 1  # trailing\n\n\ntask T-0010 "x"\n')).toEqual([
      ['word', 'bn'], ['word', '1'], ['newline', '\n'],
      ['word', 'task'], ['word', 'T-0010'], ['string', 'x'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('keeps # inside strings', () => {
    expect(pairs('note "a # b"\n')).toEqual([
      ['word', 'note'], ['string', 'a # b'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('reads triple-quoted text and removes common indentation', () => {
    const src = ['goal """', '  line one', '    line two', '', '  line four', '"""', ''].join('\n');
    expect(pairs(src)).toEqual([
      ['word', 'goal'], ['text', 'line one\n  line two\n\nline four'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('allows an indented closing triple quote', () => {
    const src = ['done """', 'x', '  """', ''].join('\n');
    expect(pairs(src)).toEqual([
      ['word', 'done'], ['text', 'x'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('joins a line that starts with + to the previous line', () => {
    expect(pairs('touches a.ts,\n  + b.ts\n')).toEqual([
      ['word', 'touches'], ['word', 'a.ts'], ['comma', ','], ['word', 'b.ts'],
      ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('treats CRLF like LF', () => {
    expect(pairs('bn 1\r\ntask T-0001 "x"\r\n')).toEqual(pairs('bn 1\ntask T-0001 "x"\n'));
  });

  it('treats tabs as whitespace', () => {
    expect(pairs('touches\ta.ts\n')).toEqual([
      ['word', 'touches'], ['word', 'a.ts'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('tokenises argument vectors', () => {
    expect(pairs('cmd ["npx", "tsc"]\n')).toEqual([
      ['word', 'cmd'], ['lbracket', '['], ['string', 'npx'], ['comma', ','],
      ['string', 'tsc'], ['rbracket', ']'], ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('tokenises semicolons', () => {
    expect(pairs('never "a"; "b"\n')).toEqual([
      ['word', 'never'], ['string', 'a'], ['semicolon', ';'], ['string', 'b'],
      ['newline', '\n'], ['eof', ''],
    ]);
  });

  it('records 1-based line and column', () => {
    const toks = lex('bn 1\ntask T-0001 "x"\n').tokens;
    const task = toks.find((t) => t.value === 'task');
    const str = toks.find((t) => t.kind === 'string');
    expect([task?.line, task?.col]).toEqual([2, 1]);
    expect([str?.line, str?.col]).toEqual([2, 13]);
  });

  it('is deterministic', () => {
    const src = 'bn 1\ntask T-0001 "x"\n  touches a.ts\n';
    expect(lex(src)).toEqual(lex(src));
  });
});

describe('lexer: errors', () => {
  it('rejects bidirectional override characters with exact position', () => {
    const r = lex('note "a\u202Eb"\n');
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({ code: 'E_HIDDEN_CHAR', line: 1, col: 8 });
    expect(r.errors[0]!.message).toMatch(/^Line 1, column 8:/);
  });

  it('rejects zero-width characters inside words', () => {
    const r = lex('tou\u200Bches a\n');
    expect(r.errors[0]).toMatchObject({ code: 'E_HIDDEN_CHAR', line: 1, col: 4 });
  });

  it('rejects a byte-order mark', () => {
    const r = lex('\uFEFFbn 1\n');
    expect(r.errors[0]).toMatchObject({ code: 'E_HIDDEN_CHAR', line: 1, col: 1 });
  });

  it('rejects control characters', () => {
    const r = lex('note "a\u0000b"\n');
    expect(r.errors[0]).toMatchObject({ code: 'E_HIDDEN_CHAR', line: 1, col: 8 });
  });

  it('reports an unterminated string and recovers on the next line', () => {
    const r = lex('note "abc\ntouches a\n');
    expect(r.errors[0]).toMatchObject({ code: 'E_UNTERMINATED_STRING', line: 1, col: 6 });
    const touches = r.tokens.find((t) => t.value === 'touches');
    expect(touches?.line).toBe(2);
  });

  it('reports an unterminated triple-quoted text', () => {
    const r = lex('goal """\nabc\n');
    expect(r.errors[0]).toMatchObject({ code: 'E_UNTERMINATED_TEXT', line: 1, col: 6 });
  });

  it('rejects files over the byte limit without tokenising (counts bytes, not characters)', () => {
    const t0 = performance.now();
    const r = lex('\u20AC'.repeat(100000)); // 300000 bytes, 100000 characters
    expect(performance.now() - t0).toBeLessThan(200);
    expect(MAX_BYTES).toBe(256 * 1024);
    expect(r.tokens).toEqual([]);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({ code: 'E_TOO_LARGE', line: 1, col: 1 });
  });

  it('rejects over-long lines', () => {
    expect(MAX_LINE_CHARS).toBe(2000);
    const r = lex('a'.repeat(MAX_LINE_CHARS + 1) + '\n');
    expect(r.errors.some((e) => e.code === 'E_LINE_TOO_LONG' && e.line === 1)).toBe(true);
  });

  it('never throws and always ends with eof on 3000 random inputs', () => {
    let s = 12345;
    const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    const alphabet = ['a', 'b', '1', '-', '_', '/', '*', '.', ' ', '\t', '\n', '\r\n', '"', '\\',
      '#', '+', ',', ';', '[', ']', '"""', '\u202E', '\u200B', '\u0000', '\u20AC'];
    const t0 = performance.now();
    for (let i = 0; i < 3000; i++) {
      let str = '';
      const len = Math.floor(rnd() * 120);
      for (let j = 0; j < len; j++) str += alphabet[Math.floor(rnd() * alphabet.length)];
      const r = lex(str);
      expect(Array.isArray(r.tokens)).toBe(true);
      expect(Array.isArray(r.errors)).toBe(true);
      expect(r.tokens[r.tokens.length - 1]?.kind).toBe('eof');
    }
    expect(performance.now() - t0).toBeLessThan(3000);
  });
});

describe('errors helpers', () => {
  it('formats messages with line and column', () => {
    const e = bnError('E_SYNTAX', 3, 5, 'something is wrong');
    expect(e).toMatchObject({ code: 'E_SYNTAX', line: 3, col: 5 });
    expect(e.message).toBe('Line 3, column 5: something is wrong');
  });

  it('keeps an optional hint', () => {
    expect(bnError('E_SYNTAX', 1, 1, 'x', 'try y').hint).toBe('try y');
  });

  it('suggests the closest keyword within edit distance 2', () => {
    expect(suggest('touchs', ['touches', 'reads'])).toBe('touches');
    expect(suggest('chek', ['check', 'task'])).toBe('check');
    expect(suggest('tches', ['touches'])).toBe('touches');
  });

  it('returns nothing when too far, or when already exact', () => {
    expect(suggest('tchs', ['touches'])).toBeUndefined();
    expect(suggest('zzzzzz', ['touches', 'reads'])).toBeUndefined();
    expect(suggest('check', ['check', 'task'])).toBeUndefined();
  });

  it('breaks ties alphabetically', () => {
    expect(suggest('tast', ['test', 'task'])).toBe('task');
  });
});

describe('house rules', () => {
  it('keeps every src/lang file at or under 300 lines', () => {
    const dir = fileURLToPath(new URL('../../../src/lang/', import.meta.url));
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.ts'))) {
      const lines = readFileSync(path.join(dir, f), 'utf8').split('\n').length;
      expect(lines, f).toBeLessThanOrEqual(300);
    }
  });
});
