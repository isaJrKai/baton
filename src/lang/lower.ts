// BN lowering: build check objects shaped like the zod CheckSchema input
// (T-0012). Defaults are printed explicitly here: grep mode must_match,
// file_exists exists true, contract expect either — one meaning per line,
// no hidden defaults in the parsed value (constitution B3/B4).

export interface CheckArgs {
  run?: string;          // cmd string form
  argv?: string[];       // cmd argv form
  allow?: string[];      // diff_scope
  file?: string;         // grep file / contract file
  pattern?: string;      // grep pattern
  modeWord?: string;     // grep: 'must' | 'must-not'
  path?: string;         // file_exists path
  existsWord?: string;   // file_exists: 'present' | 'absent'
  expectWord?: string;   // contract: 'changed' | 'unchanged' | 'either'
}

export function buildCheck(cid: string, ctype: string, a: CheckArgs): Record<string, unknown> {
  const chk: Record<string, unknown> = { id: cid, type: ctype };
  switch (ctype) {
    case 'cmd':
      chk.run = a.argv !== undefined ? a.argv : (a.run ?? '');
      break;
    case 'diff_scope':
      chk.allow = a.allow ?? [];
      break;
    case 'grep':
      chk.file = a.file ?? '';
      chk.pattern = a.pattern ?? '';
      chk.mode = a.modeWord === 'must-not' ? 'must_not_match' : 'must_match';
      break;
    case 'file_exists':
      chk.path = a.path ?? '';
      chk.exists = a.existsWord !== 'absent';
      break;
    case 'contract':
      chk.file = a.file ?? '';
      chk.expect = a.expectWord === 'changed' || a.expectWord === 'unchanged' ? a.expectWord : 'either';
      break;
    case 'no_secrets':
      break; // takes no arguments
  }
  return chk;
}

/** Attach a covers/watch/note clause line to an open check. */
export function applyCheckClause(
  chk: Record<string, unknown>,
  clause: string,
  list: string[] | undefined,
  text: string | undefined,
): void {
  if (clause === 'covers' && list !== undefined) {
    const prev = Array.isArray(chk.covers) ? (chk.covers as string[]) : [];
    chk.covers = [...prev, ...list];
  } else if (clause === 'watch' && list !== undefined) {
    const prev = Array.isArray(chk.watch) ? (chk.watch as string[]) : [];
    chk.watch = [...prev, ...list];
  } else if (clause === 'note' && text !== undefined) {
    chk.description = text;
  }
}

/** Assemble a task block's value/body from collected parts. */
export function assembleTask(
  id: string,
  parts: {
    title: string;
    touches?: string[]; reads?: string[]; decisions?: string[];
    depends_on?: string[]; non_goals?: string[]; allow_protected?: boolean;
    base?: string; checks: Record<string, unknown>[];
    objective?: string; definition_of_done?: string;
  },
): { value: Record<string, unknown>; body: Record<string, string> } {
  const value: Record<string, unknown> = { baton_version: 1 };
  if (!id.startsWith('T-next')) value.id = id;
  value.title = parts.title;
  if (parts.touches !== undefined) value.touches = parts.touches;
  if (parts.reads !== undefined) value.reads = parts.reads;
  if (parts.decisions !== undefined) value.decisions = parts.decisions;
  if (parts.depends_on !== undefined) value.depends_on = parts.depends_on;
  if (parts.non_goals !== undefined) value.non_goals = parts.non_goals;
  if (parts.allow_protected === true) value.allow_protected = true;
  if (parts.base !== undefined) value.base = parts.base;
  if (parts.checks.length > 0) value.checks = parts.checks;
  const body: Record<string, string> = {};
  if (parts.objective !== undefined) body.objective = parts.objective;
  if (parts.definition_of_done !== undefined) body.definition_of_done = parts.definition_of_done;
  return { value, body };
}

/** Assemble a decision block's value/body from collected parts. */
export function assembleDecision(
  id: string,
  parts: {
    title: string; key?: string; areas?: string[]; status?: string;
    date?: string; supersedes?: string;
    statement?: string; why?: string; alternatives?: string;
  },
): { value: Record<string, unknown>; body: Record<string, string> } {
  const value: Record<string, unknown> = { baton_version: 1 };
  if (!id.startsWith('D-next')) value.id = id;
  value.title = parts.title;
  if (parts.key !== undefined) value.key = parts.key;
  if (parts.areas !== undefined) value.areas = parts.areas;
  if (parts.status !== undefined) value.status = parts.status;
  if (parts.date !== undefined) value.date = parts.date;
  if (parts.supersedes !== undefined) value.supersedes = parts.supersedes;
  const body: Record<string, string> = {};
  if (parts.statement !== undefined) body.decision = parts.statement;
  if (parts.why !== undefined) body.why = parts.why;
  if (parts.alternatives !== undefined) body.alternatives = parts.alternatives;
  return { value, body };
}

/** Assemble a report block's value/body from collected parts. */
export function assembleReport(
  taskId: string,
  parts: {
    worker: string; branch?: string; base?: string; head?: string;
    claims: Record<string, unknown>[]; changed?: string[]; not_done?: string[];
    questions?: string[]; decisions_proposed?: string[]; notes?: string;
  },
): { value: Record<string, unknown>; body: Record<string, string> } {
  const value: Record<string, unknown> = { baton_version: 1, task: taskId, worker: parts.worker };
  if (parts.branch !== undefined) value.branch = parts.branch;
  if (parts.base !== undefined) value.base_commit = parts.base;
  if (parts.head !== undefined) value.head_commit = parts.head;
  if (parts.claims.length > 0) value.claims = parts.claims;
  if (parts.changed !== undefined) value.changed_files = parts.changed;
  if (parts.not_done !== undefined) value.not_done = parts.not_done;
  if (parts.questions !== undefined) value.questions = parts.questions;
  if (parts.decisions_proposed !== undefined) value.decisions_proposed = parts.decisions_proposed;
  const body: Record<string, string> = {};
  if (parts.notes !== undefined) body.notes = parts.notes;
  return { value, body };
}
