// BN AST types and keyword sets — the parser's vocabulary (T-0012).
import type { BnError } from './errors.js';

export type BlockKind = 'task' | 'decision' | 'report';

export interface Block {
  kind: BlockKind;
  id: string;            // T-0010, T-next, D-0001, D-next; for a report, the task id it reports on
  line: number;          // line of the block header
  value: Record<string, unknown>;   // plain object shaped like the zod input (see src/core/schemas.ts)
  body: Record<string, string>;     // task: objective, definition_of_done; decision: decision, why, alternatives; report: notes
}

export interface ParseResult {
  blocks: Block[];
  errors: BnError[];
}

export const BLOCK_KEYWORDS: readonly string[] = ['task', 'decision', 'report'];

export const TASK_STATEMENTS: readonly string[] = [
  'touches', 'reads', 'decides', 'after', 'never', 'allow-protected',
  'base', 'check', 'goal', 'done',
];
export const DECISION_STATEMENTS: readonly string[] = [
  'key', 'areas', 'status', 'date', 'supersedes', 'statement', 'why', 'alternatives',
];
export const REPORT_STATEMENTS: readonly string[] = [
  'branch', 'base', 'head', 'claim', 'changed', 'notdone', 'ask', 'proposes', 'notes',
];

// Write-side vs read-side (constitution B2): workers may author plans and
// claims, never results. These keywords are Warrantline-only output.
export const RESULT_KEYWORDS: readonly string[] = [
  'accepted', 'rejected', 'verdict', 'verified', 'locked', 'escalated',
  'blocked', 'check_result', 'claim_status',
];
export const RESERVED_KEYWORDS: readonly string[] = ['risk', 'review', 'tier', 'lease'];

export const CHECK_TYPES: readonly string[] = [
  'cmd', 'diff_scope', 'grep', 'file_exists', 'contract', 'no_secrets',
];
export const CHECK_CLAUSES: readonly string[] = ['covers', 'watch', 'note'];
export const CLAIM_CLAUSES: readonly string[] = ['key', 'evidence'];
