// BN parser (T-0012): hand-written recursive descent over the lexer token
// stream (spec §8). One error per statement, then recover at the next line;
// a block that had errors is dropped from blocks. The parser never executes
// anything and adds no interpretation beyond lowering (validation is T-0013).
// Token primitives live in parse-tokens.ts; check/claim statements in
// parse-check.ts; lowering in lower.ts.
import { lex } from './lexer.js';
import { bnError, type BnError } from './errors.js';
import { assembleDecision, assembleReport, assembleTask } from './lower.js';
import {
  atEnd, badKeyword, createCtx, expectLineEnd, next, parseList,
  parseStringList, parseText, peek, skipLine, skipToBlockHeader,
  DID_RE, TID_RE, type ParseCtx,
} from './parse-tokens.js';
import {
  parseCheckStatement, parseClaimStatement, type Claim,
} from './parse-check.js';
import {
  BLOCK_KEYWORDS, DECISION_STATEMENTS, REPORT_STATEMENTS,
  RESULT_KEYWORDS, RESERVED_KEYWORDS, TASK_STATEMENTS, type Block, type BlockKind,
} from './ast.js';

export type { Block, ParseResult } from './ast.js';
import type { ParseResult } from './ast.js';

const LIST_STMTS = ['touches', 'reads', 'decides', 'after', 'areas', 'changed'];
const STRINGLIST_STMTS = ['never', 'notdone', 'ask', 'proposes'];
const WORD_STMTS = ['base', 'head', 'branch', 'status', 'date', 'supersedes', 'key'];
const TEXT_STMTS = ['goal', 'done', 'statement', 'why', 'alternatives', 'notes'];

function parseBlock(c: ParseCtx, blocks: Block[]): void {
  const head = next(c);
  const kind = head.value as BlockKind;
  let hadErrors = false;

  // id: T-0000 / T-next / D-0000 / D-next; a report always names an existing task id
  let id = '';
  const idTok = peek(c);
  if (idTok.kind === 'word') {
    const ok = kind === 'report' ? TID_RE.test(idTok.value)
      : kind === 'task' ? (idTok.value === 'T-next' || TID_RE.test(idTok.value))
        : (idTok.value === 'D-next' || DID_RE.test(idTok.value));
    if (ok) { id = idTok.value; next(c); }
    else {
      c.errors.push(bnError('E_BAD_ID', idTok.line, idTok.col,
        `'${idTok.value}' is not a valid ${kind} id. Use T-0000 / T-next or D-0000 / D-next`));
      hadErrors = true;
      id = idTok.value;
      next(c);
    }
  } else {
    c.errors.push(bnError('E_BAD_ID', head.line, head.col, `${kind} block needs an id`));
    hadErrors = true;
  }

  // title (task/decision) or `by <worker>` (report)
  let title = '';
  let worker = '';
  if (kind === 'report') {
    const by = peek(c);
    if (by.kind === 'word' && by.value === 'by') {
      next(c);
      const w = next(c);
      if (w.kind === 'word') worker = w.value;
      else { c.errors.push(bnError('E_SYNTAX', by.line, by.col, 'report needs: report T-0000 by <worker>')); hadErrors = true; }
    } else {
      c.errors.push(bnError('E_SYNTAX', head.line, head.col, 'report needs: report T-0000 by <worker>'));
      hadErrors = true;
    }
  } else {
    const s = peek(c);
    if (s.kind === 'string') { title = s.value; next(c); }
    else { c.errors.push(bnError('E_SYNTAX', head.line, head.col, `${kind} needs a quoted title`)); hadErrors = true; }
  }

  const parts: Record<string, unknown> = {};
  const checks: Record<string, unknown>[] = [];
  const claims: Claim[] = [];
  const stmts = kind === 'task' ? TASK_STATEMENTS : kind === 'decision' ? DECISION_STATEMENTS : REPORT_STATEMENTS;
  const seen = new Set<string>();
  let openCheck: Record<string, unknown> | null = null;
  let openClaim: Claim | null = null;

  while (!atEnd(c)) {
    const st = peek(c);
    if (st.kind === 'newline') { next(c); continue; }
    if (st.kind === 'eof') break;
    if (st.kind === 'word' && BLOCK_KEYWORDS.includes(st.value)) break;
    if (st.kind !== 'word') {
      c.errors.push(bnError('E_SYNTAX', st.line, st.col, 'a statement must start with a keyword'));
      hadErrors = true;
      skipLine(c);
      continue;
    }
    const w = st.value;
    // clause lines attach to the check / claim parsed just before them
    if (openCheck !== null && (w === 'covers' || w === 'watch' || w === 'note')) {
      const chk = openCheck;
      next(c); // consume the clause keyword itself
      if (w === 'note') {
        const tx = parseText(c);
        if (tx !== null && expectLineEnd(c)) chk.description = tx;
      } else {
        const l = parseList(c);
        if (l !== null && expectLineEnd(c)) {
          const field = w === 'covers' ? 'covers' : 'watch';
          const prev = Array.isArray(chk[field]) ? (chk[field] as string[]) : [];
          chk[field] = [...prev, ...l];
        }
      }
      continue;
    }
    if (openClaim !== null && (w === 'key' || w === 'evidence')) {
      const claim = openClaim;
      next(c);
      const v = next(c);
      const okKind = w === 'key' ? v.kind === 'word' : v.kind === 'string';
      if (!okKind) {
        c.errors.push(bnError('E_SYNTAX', v.line, v.col, w === 'key'
          ? 'claim key is a bare word like cli.task.list.limit'
          : 'claim evidence is a quoted string'));
        hadErrors = true;
        skipLine(c);
        continue;
      }
      if (w === 'key') claim.key = v.value;
      else claim.evidence = v.value;
      if (!expectLineEnd(c)) hadErrors = true;
      continue;
    }
    openCheck = null;
    openClaim = null;
    if (RESULT_KEYWORDS.includes(w) || RESERVED_KEYWORDS.includes(w) || !stmts.includes(w)) {
      badKeyword(c, st, kind === 'task' ? ['cmd', 'diff_scope', 'grep', 'file_exists', 'contract', 'no_secrets'] : []);
      hadErrors = true;
      skipLine(c);
      continue;
    }
    if (seen.has(w) && w !== 'check' && w !== 'claim') {
      c.errors.push(bnError('E_DUPLICATE', st.line, st.col, `duplicate '${w}' statement in this ${kind} block`));
      hadErrors = true;
      skipLine(c);
      continue;
    }
    seen.add(w);
    next(c); // the keyword itself

    if (LIST_STMTS.includes(w)) {
      const l = parseList(c);
      if (l !== null && expectLineEnd(c)) parts[w] = l;
      else hadErrors = true;
    } else if (STRINGLIST_STMTS.includes(w)) {
      const l = parseStringList(c);
      if (l !== null && expectLineEnd(c)) parts[w] = l;
      else hadErrors = true;
    } else if (w === 'allow-protected') {
      if (expectLineEnd(c)) parts.allow_protected = true;
      else hadErrors = true;
    } else if (WORD_STMTS.includes(w)) {
      const v = peek(c);
      if (v.kind !== 'word') {
        c.errors.push(bnError('E_SYNTAX', v.line, v.col, w === 'key'
          ? 'key is a bare dotted word like core.commands.pattern'
          : `'${w}' needs a bare value`));
        hadErrors = true;
        skipLine(c);
      } else {
        next(c);
        if (expectLineEnd(c)) parts[w] = v.value;
        else hadErrors = true;
      }
    } else if (TEXT_STMTS.includes(w)) {
      const tx = parseText(c);
      if (tx !== null && expectLineEnd(c)) parts[w] = tx;
      else hadErrors = true;
    } else if (w === 'check') {
      const r = parseCheckStatement(c);
      if (!r.ok || r.chk === null) hadErrors = true;
      else { checks.push(r.chk); openCheck = r.chk; }
    } else if (w === 'claim') {
      const r = parseClaimStatement(c);
      if (!r.ok || r.claim === null) hadErrors = true;
      else { claims.push(r.claim); openClaim = r.claim; }
    }
  }

  if (hadErrors) return; // a block that had errors is dropped
  let value: Record<string, unknown>;
  let body: Record<string, string>;
  if (kind === 'task') {
    ({ value, body } = assembleTask(id, {
      title,
      touches: parts.touches as string[] | undefined,
      reads: parts.reads as string[] | undefined,
      decisions: parts.decides as string[] | undefined,
      depends_on: parts.after as string[] | undefined,
      non_goals: parts.never as string[] | undefined,
      allow_protected: parts.allow_protected as boolean | undefined,
      base: parts.base as string | undefined,
      checks,
      objective: parts.goal as string | undefined,
      definition_of_done: parts.done as string | undefined,
    }));
  } else if (kind === 'decision') {
    ({ value, body } = assembleDecision(id, {
      title,
      key: parts.key as string | undefined,
      areas: parts.areas as string[] | undefined,
      status: parts.status as string | undefined,
      date: parts.date as string | undefined,
      supersedes: parts.supersedes as string | undefined,
      statement: parts.statement as string | undefined,
      why: parts.why as string | undefined,
      alternatives: parts.alternatives as string | undefined,
    }));
  } else {
    ({ value, body } = assembleReport(id, {
      worker,
      branch: parts.branch as string | undefined,
      base: parts.base as string | undefined,
      head: parts.head as string | undefined,
      claims: claims as unknown as Record<string, unknown>[],
      changed: parts.changed as string[] | undefined,
      not_done: parts.notdone as string[] | undefined,
      questions: parts.ask as string[] | undefined,
      decisions_proposed: parts.proposes as string[] | undefined,
      notes: parts.notes as string | undefined,
    }));
  }
  blocks.push({ kind, id, line: head.line, value, body });
}

export function parse(source: string): ParseResult {
  const lexed = lex(source);
  const errors: BnError[] = [...lexed.errors];
  const blocks: Block[] = [];
  const c = createCtx(lexed.tokens, errors);

  // ---------- version line ----------
  const first = peek(c);
  if (first.kind === 'word' && first.value === 'bn') {
    next(c);
    const num = next(c);
    if (!(num.kind === 'word' && num.value === '1')) {
      c.errors.push(bnError('E_VERSION', first.line, first.col,
        "the first statement must be 'bn 1'", "start the file with 'bn 1'"));
    }
    while (peek(c).kind !== 'newline' && peek(c).kind !== 'eof') next(c);
    if (peek(c).kind === 'newline') next(c);
  } else {
    const at = first.kind === 'eof' ? { line: 1, col: 1 } : { line: first.line, col: first.col };
    c.errors.push(bnError('E_VERSION', at.line, at.col,
      "the first statement must be 'bn 1'", "start the file with 'bn 1'"));
    if (first.kind === 'eof') return { blocks, errors };
    skipToBlockHeader(c);
  }

  // ---------- blocks ----------
  while (!atEnd(c)) {
    const t = peek(c);
    if (t.kind === 'newline') { next(c); continue; }
    if (t.kind === 'word' && BLOCK_KEYWORDS.includes(t.value)) {
      parseBlock(c, blocks);
      continue;
    }
    badKeyword(c, t);
    skipLine(c);
  }

  return { blocks, errors };
}
