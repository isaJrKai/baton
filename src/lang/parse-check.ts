// BN parser: check and claim statements (T-0012). Check arguments per type
// (spec §5 grammar), defaults applied by lower.buildCheck. A claim collects
// its optional key/evidence from the same line or from continuation lines.
import { bnError, suggest } from './errors.js';
import { buildCheck, type CheckArgs } from './lower.js';
import {
  expectLineEnd, next, parseList, parseText, peek, skipLine, type ParseCtx,
} from './parse-tokens.js';
import { CHECK_TYPES } from './ast.js';

export interface Claim { statement: string; key?: string; evidence?: string }

export function parseCheckStatement(c: ParseCtx): { ok: boolean; chk: Record<string, unknown> | null } {
  // the 'check' keyword itself was already consumed by the dispatch loop
  const cidTok = next(c);
  if (cidTok.kind !== 'word') {
    c.errors.push(bnError('E_SYNTAX', cidTok.line, cidTok.col, 'check needs an id, like: check types cmd "npx tsc --noEmit"'));
    skipLine(c);
    return { ok: false, chk: null };
  }
  const typeTok = next(c);
  if (typeTok.kind !== 'word' || !CHECK_TYPES.includes(typeTok.value)) {
    const w = typeTok.kind === 'word' ? typeTok.value : '';
    const s = suggest(w, CHECK_TYPES);
    c.errors.push(bnError('E_UNKNOWN_CHECK_TYPE', typeTok.line, typeTok.col,
      `I don't know the check type '${w}'.${s !== undefined ? ` Did you mean '${s}'?` : ''} Known types: cmd, diff_scope, grep, file_exists, contract, no_secrets`));
    skipLine(c);
    return { ok: false, chk: null };
  }
  const a: CheckArgs = {};
  if (typeTok.value === 'cmd') {
    const t = peek(c);
    if (t.kind === 'string') { a.run = t.value; next(c); }
    else if (t.kind === 'lbracket') {
      next(c);
      const argv: string[] = [];
      for (;;) {
        const it = peek(c);
        if (it.kind === 'rbracket') { next(c); break; }
        if (it.kind !== 'string') {
          c.errors.push(bnError('E_SYNTAX', it.line, it.col, 'argument vectors hold quoted strings: ["cmd", "arg"]'));
          skipLine(c);
          return { ok: false, chk: null };
        }
        argv.push(it.value);
        next(c);
        const sep = peek(c);
        if (sep.kind === 'comma') { next(c); continue; }
        if (sep.kind !== 'rbracket') {
          c.errors.push(bnError('E_SYNTAX', sep.line, sep.col, "argument vector items are separated by ','"));
          skipLine(c);
          return { ok: false, chk: null };
        }
      }
      a.argv = argv;
    } else {
      c.errors.push(bnError('E_SYNTAX', t.line, t.col, 'cmd check needs a quoted command or an argument vector ["cmd", "arg"]'));
      skipLine(c);
      return { ok: false, chk: null };
    }
  } else if (typeTok.value === 'diff_scope') {
    const l = parseList(c);
    if (l === null) return { ok: false, chk: null };
    a.allow = l;
  } else if (typeTok.value === 'grep') {
    const f = next(c);
    const pat = next(c);
    if (f.kind !== 'word' || pat.kind !== 'string') {
      c.errors.push(bnError('E_SYNTAX', f.line, f.col, 'grep check needs: grep <path> "<pattern>" [must|must-not]'));
      skipLine(c);
      return { ok: false, chk: null };
    }
    a.file = f.value;
    a.pattern = pat.value;
    const m = peek(c);
    if (m.kind === 'word' && (m.value === 'must' || m.value === 'must-not')) { a.modeWord = m.value; next(c); }
  } else if (typeTok.value === 'file_exists') {
    const pa = next(c);
    if (pa.kind !== 'word') {
      c.errors.push(bnError('E_SYNTAX', pa.line, pa.col, 'file_exists check needs: file_exists <path> [present|absent]'));
      skipLine(c);
      return { ok: false, chk: null };
    }
    a.path = pa.value;
    const e = peek(c);
    if (e.kind === 'word' && (e.value === 'present' || e.value === 'absent')) { a.existsWord = e.value; next(c); }
  } else if (typeTok.value === 'contract') {
    const f = next(c);
    if (f.kind !== 'word') {
      c.errors.push(bnError('E_SYNTAX', f.line, f.col, 'contract check needs: contract <path> [changed|unchanged|either]'));
      skipLine(c);
      return { ok: false, chk: null };
    }
    a.file = f.value;
    const e = peek(c);
    if (e.kind === 'word' && (e.value === 'changed' || e.value === 'unchanged' || e.value === 'either')) { a.expectWord = e.value; next(c); }
  }
  if (!expectLineEnd(c)) return { ok: false, chk: null };
  return { ok: true, chk: buildCheck(cidTok.value, typeTok.value, a) };
}

/** A covers/watch/note line attaching to the check parsed just before it. */
export function parseCheckClauseLine(c: ParseCtx, chk: Record<string, unknown>): void {
  const kw = next(c);
  if (kw.value === 'note') {
    const tx = parseText(c);
    if (tx !== null && expectLineEnd(c)) {
      chk.description = tx;
    }
    return;
  }
  const l = parseList(c);
  if (l !== null && expectLineEnd(c)) {
    const field = kw.value === 'covers' ? 'covers' : 'watch';
    const prev = Array.isArray(chk[field]) ? (chk[field] as string[]) : [];
    chk[field] = [...prev, ...l];
  }
}

export function parseClaimStatement(c: ParseCtx): { ok: boolean; claim: Claim | null } {
  // the 'claim' keyword itself was already consumed by the dispatch loop
  const s = peek(c);
  if (s.kind !== 'string') {
    c.errors.push(bnError('E_SYNTAX', s.line, s.col, 'claim needs a quoted statement, like: claim "what you did"'));
    skipLine(c);
    return { ok: false, claim: null };
  }
  next(c);
  const claim: Claim = { statement: s.value };
  for (;;) {
    const t = peek(c);
    if (t.kind === 'word' && t.value === 'key' && claim.key === undefined) {
      next(c);
      const k = next(c);
      if (k.kind !== 'word') {
        c.errors.push(bnError('E_SYNTAX', k.line, k.col, 'claim key is a bare word like cli.task.list.limit'));
        skipLine(c);
        return { ok: false, claim: null };
      }
      claim.key = k.value;
      continue;
    }
    if (t.kind === 'word' && t.value === 'evidence' && claim.evidence === undefined) {
      next(c);
      const e = next(c);
      if (e.kind !== 'string') {
        c.errors.push(bnError('E_SYNTAX', e.line, e.col, 'claim evidence is a quoted string'));
        skipLine(c);
        return { ok: false, claim: null };
      }
      claim.evidence = e.value;
      continue;
    }
    break;
  }
  if (!expectLineEnd(c)) return { ok: false, claim: null };
  return { ok: true, claim };
}

export function parseClaimClauseLine(c: ParseCtx, claim: Claim): void {
  const kw = next(c);
  if (kw.value === 'key') {
    const k = next(c);
    if (k.kind !== 'word') {
      c.errors.push(bnError('E_SYNTAX', k.line, k.col, 'claim key is a bare word like cli.task.list.limit'));
      skipLine(c);
      return;
    }
    claim.key = k.value;
  } else {
    const e = next(c);
    if (e.kind !== 'string') {
      c.errors.push(bnError('E_SYNTAX', e.line, e.col, 'claim evidence is a quoted string'));
      skipLine(c);
      return;
    }
    claim.evidence = e.value;
  }
  expectLineEnd(c);
}

