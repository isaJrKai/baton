// BN parser shared token-cursor primitives (T-0012). A thin stateful cursor
// over the lexer token stream plus the syntax-error helpers every parse-*.ts
// module needs.
import { bnError, suggest, type BnError } from './errors.js';
import {
  BLOCK_KEYWORDS, DECISION_STATEMENTS, REPORT_STATEMENTS,
  RESULT_KEYWORDS, RESERVED_KEYWORDS, TASK_STATEMENTS,
} from './ast.js';
import type { Token } from './lexer.js';

export const EOF: Token = { kind: 'eof', value: '', line: 1, col: 1 };
const TID_RE = /^T-\d{4}$/;
const DID_RE = /^D-\d{4}$/;
export { TID_RE, DID_RE };

export interface ParseCtx {
  toks: Token[];
  p: number;
  errors: BnError[];
}

export function createCtx(toks: Token[], errors: BnError[]): ParseCtx {
  return { toks, p: 0, errors };
}

export function peek(c: ParseCtx): Token {
  return c.toks[c.p] ?? EOF;
}

export function next(c: ParseCtx): Token {
  const t = c.toks[c.p] ?? EOF;
  if (c.p < c.toks.length) c.p++;
  return t;
}

export function atEnd(c: ParseCtx): boolean {
  return peek(c).kind === 'eof';
}

/** Consume the rest of the current line, including its trailing newline. */
export function skipLine(c: ParseCtx): void {
  while (peek(c).kind !== 'newline' && peek(c).kind !== 'eof') next(c);
  if (peek(c).kind === 'newline') next(c);
}

/** Advance line by line until the next line starts with a block keyword. */
export function skipToBlockHeader(c: ParseCtx): void {
  while (!atEnd(c)) {
    const t = peek(c);
    if (t.kind === 'word' && BLOCK_KEYWORDS.includes(t.value)) return;
    skipLine(c);
  }
}

/** The right plain-English error for a line that is not a known statement. */
export function badKeyword(c: ParseCtx, t: Token, extraCandidates: readonly string[] = []): void {
  if (t.kind !== 'word') {
    c.errors.push(bnError('E_SYNTAX', t.line, t.col, 'a statement must start with a keyword'));
    return;
  }
  const w = t.value;
  if (RESULT_KEYWORDS.includes(w)) {
    c.errors.push(bnError('E_OUTPUT_ONLY', t.line, t.col,
      `only Torchpass (now Warrantline) can write results like '${w}'. Workers report claims; checks decide.`,
      'delete the line; put the outcome in the report instead'));
    return;
  }
  if (RESERVED_KEYWORDS.includes(w)) {
    c.errors.push(bnError('E_RESERVED', t.line, t.col,
      `'${w}' is reserved for a future version of the language`));
    return;
  }
  const s = suggest(w, [...TASK_STATEMENTS, ...DECISION_STATEMENTS, ...REPORT_STATEMENTS, ...BLOCK_KEYWORDS, ...extraCandidates]);
  c.errors.push(bnError('E_UNKNOWN_KEYWORD', t.line, t.col,
    `I don't know '${w}'.${s !== undefined ? ` Did you mean '${s}'?` : ''}`,
    'check the spelling against the cheat sheet in docs/bn-language-spec.md'));
}

/**
 * Comma-separated list of bare words or strings. A trailing comma is a
 * syntax error reported at the comma itself. Consumes the line on error.
 */
export function parseList(c: ParseCtx): string[] | null {
  const items: string[] = [];
  for (;;) {
    const t = peek(c);
    if (t.kind !== 'word' && t.kind !== 'string') {
      c.errors.push(bnError('E_SYNTAX', t.line, t.col, 'expected a path, glob or id'));
      skipLine(c);
      return null;
    }
    items.push(t.value);
    next(c);
    const sep = peek(c);
    if (sep.kind !== 'comma') return items;
    next(c);
    const after = peek(c);
    if (after.kind === 'newline' || after.kind === 'eof') {
      c.errors.push(bnError('E_SYNTAX', sep.line, sep.col,
        "trailing comma — a list cannot end with ','"));
      skipLine(c);
      return null;
    }
  }
}

/** Semicolon-separated quoted strings (never / notdone / ask / proposes). */
export function parseStringList(c: ParseCtx): string[] | null {
  const items: string[] = [];
  for (;;) {
    const t = peek(c);
    if (t.kind !== 'string') {
      c.errors.push(bnError('E_SYNTAX', t.line, t.col, 'expected a quoted string'));
      skipLine(c);
      return null;
    }
    items.push(t.value);
    next(c);
    if (peek(c).kind === 'semicolon') { next(c); continue; }
    return items;
  }
}

/** A quoted string or a triple-quoted text block (already dedented). */
export function parseText(c: ParseCtx): string | null {
  const t = peek(c);
  if (t.kind === 'string' || t.kind === 'text') { next(c); return t.value; }
  c.errors.push(bnError('E_SYNTAX', t.line, t.col, "expected a quoted string or a \"\"\" block"));
  skipLine(c);
  return null;
}

/** The statement's line must end here; anything else is a syntax error. */
export function expectLineEnd(c: ParseCtx): boolean {
  const t = peek(c);
  if (t.kind === 'newline' || t.kind === 'eof') return true;
  c.errors.push(bnError('E_SYNTAX', t.line, t.col, `unexpected '${t.value}' after the statement`));
  skipLine(c);
  return false;
}
