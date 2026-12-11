// BN validation (T-0013): schema checks via the existing zod schemas,
// reference resolution against the repo, id-in-use/locked rules, and the
// lint warnings from spec §7. Read-only — validate never writes anything.
import { TaskSchema, DecisionSchema, ReportSchema } from '../core/schemas.js';
import { strengthOf } from '../core/verdicts.js';
import { bnError, type BnError } from './errors.js';
import { parse } from './parser.js';
import type { Block, ParseResult } from './parser.js';

export interface ValidateContext {
  decisionIds: string[];
  taskIds: string[];
  lockedTaskIds?: string[];
}

export interface BnWarning {
  code: 'W_NO_BEHAVIOR_CHECK' | 'W_NO_SECRETS';
  message: string;
  line: number;
  col: number;
}

const PLACEHOLDER_TASK_ID = 'T-0000';
const PLACEHOLDER_DECISION_ID = 'D-0000';

function schemaFor(kind: Block['kind']) {
  if (kind === 'task') return TaskSchema;
  if (kind === 'decision') return DecisionSchema;
  return ReportSchema;
}

/** T-next/D-next get a placeholder id so the zod regex passes (B6). */
function valueForSchema(block: Block): Record<string, unknown> {
  const v = { ...block.value };
  if (block.kind === 'task' && v.id === undefined) v.id = PLACEHOLDER_TASK_ID;
  if (block.kind === 'decision' && v.id === undefined) v.id = PLACEHOLDER_DECISION_ID;
  return v;
}

/** Map one zod issue to a plain-English BnError with the specific code. */
// zod 4 widened issue.path to PropertyKey[] (symbols possible in theory);
// only string keys are meaningful for field naming, and the filter below
// already handles that. Accept the full width at the boundary.
function issueToError(kind: Block['kind'], line: number, issue: { path: PropertyKey[]; message: string; code: string }): BnError {
  const field = issue.path.filter(p => typeof p === 'string').join('.');
  const msg = issue.message;

  if (msg.includes('POSIX repo-relative') || msg.includes('must use / not')) {
    return bnError('E_BAD_PATH', line, 1,
      `the '${field}' entry ${msg}`,
      'paths must be repo-relative with / and no ..');
  }
  if (msg.startsWith('cmd run contains forbidden characters')) {
    return bnError('E_FORBIDDEN_CHAR', line, 1,
      `a command can't contain ; & | < > \` $ ( ) or newlines — ${field} was: ${msg.replace('cmd run contains forbidden characters: ', '')}`,
      'use the list form: ["npx", "tsc"]');
  }
  // zod 3 said "Required"; zod 4 says "Invalid input: expected X, received
  // undefined". Accept both wordings so the E_MISSING mapping is
  // schema-version-independent.
  if (issue.code === 'invalid_type' && (msg.toLowerCase().includes('required') || msg.includes('received undefined'))) {
    if (field === 'touches') {
      return bnError('E_MISSING', line, 1, `${kind} needs at least one 'touches'`);
    }
    if (field === 'checks') {
      return bnError('E_MISSING', line, 1, `${kind} needs at least one 'check'`);
    }
    return bnError('E_MISSING', line, 1, `the '${field}' field is missing`);
  }
  const what = msg === 'Invalid' ? 'does not match the expected format' : msg;
  return bnError('E_SCHEMA', line, 1,
    `the '${field || 'value'}' field ${what}`);
}

export function validate(
  result: ParseResult,
  ctx: ValidateContext,
): { errors: BnError[]; warnings: BnWarning[] } {
  const errors: BnError[] = [...result.errors];
  const warnings: BnWarning[] = [];
  const seenTaskIds = new Set<string>();

  for (const block of result.blocks) {
    const v = block.value as {
      id?: string; task?: string; decisions?: string[]; depends_on?: string[];
      checks?: { type: string }[];
    };

    // explicit task id bookkeeping: locked beats in-use (spec §9)
    if (block.kind === 'task' && typeof v.id === 'string') {
      if (ctx.lockedTaskIds?.includes(v.id)) {
        errors.push(bnError('E_LOCKED', block.line, 1,
          `${v.id} is locked. Unlock it first with 'wrrntline task unlock ${v.id} --reason ...'`));
      } else if (ctx.taskIds.includes(v.id) || seenTaskIds.has(v.id)) {
        errors.push(bnError('E_ID_IN_USE', block.line, 1,
          `${v.id} is already used by another task`));
      }
      seenTaskIds.add(v.id);
    }

    // typed, checked references (B6): dangling refs list what does exist
    for (const d of v.decisions ?? []) {
      if (!ctx.decisionIds.includes(d)) {
        errors.push(bnError('E_DANGLING_REF', block.line, 1,
          `${d} doesn't exist. Existing decisions: ${ctx.decisionIds.join(', ') || 'none'}`));
      }
    }
    for (const t of v.depends_on ?? []) {
      if (!ctx.taskIds.includes(t)) {
        errors.push(bnError('E_DANGLING_REF', block.line, 1,
          `${t} doesn't exist. Existing tasks: ${ctx.taskIds.join(', ') || 'none'}`));
      }
    }
    if (block.kind === 'report' && typeof v.task === 'string' && !ctx.taskIds.includes(v.task)) {
      errors.push(bnError('E_DANGLING_REF', block.line, 1,
        `${v.task} doesn't exist. Existing tasks: ${ctx.taskIds.join(', ') || 'none'}`));
    }

    // the existing zod schemas decide the shape (B1: no second validation)
    const parsed = schemaFor(block.kind).safeParse(valueForSchema(block));
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(issueToError(block.kind, block.line, issue));
      }
    }

    // lint warnings (spec §7): not errors, never change the exit code
    if (block.kind === 'task') {
      const checks = v.checks ?? [];
      if (!checks.some(c => strengthOf(c.type) === 'behavior')) {
        warnings.push({
          code: 'W_NO_BEHAVIOR_CHECK',
          message: `${typeof v.id === 'string' ? v.id : 'this task'} has no behaviour check — every check is artifact or hygiene strength; add a cmd check that exercises the behaviour`,
          line: block.line,
          col: 1,
        });
      }
      if (!checks.some(c => c.type === 'no_secrets')) {
        warnings.push({
          code: 'W_NO_SECRETS',
          message: `${typeof v.id === 'string' ? v.id : 'this task'} has no no_secrets check`,
          line: block.line,
          col: 1,
        });
      }
    }
  }

  errors.sort((a, b) => a.line - b.line || a.col - b.col);
  warnings.sort((a, b) => a.line - b.line || a.col - b.col);
  return { errors, warnings };
}

/** Convenience: parse + validate in one call. */
export function checkBn(source: string, ctx: ValidateContext): { errors: BnError[]; warnings: BnWarning[] } {
  return validate(parse(source), ctx);
}
