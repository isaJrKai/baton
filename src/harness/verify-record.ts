// Phase H (H5) — risk routing + verification records (§7).
//
// Models differ in how reliably they handle risky code, so Warrantline tags each
// task with a risk level and requires extra evidence before HIGH-risk work
// can be marked done:
//
//   high   → tests pass AND a DIFFERENT model reviewed the diff AND a
//            verification record exists (wrrntline accept enforces this)
//   medium → tests pass + verification record recommended (advisory)
//   low    → tests pass (if any)
//
// Routing is ADVISORY in v1 for medium/low; the high-risk gate is the only
// hard gate, and the whole mechanism sits behind harness_adapter (OFF by
// default). Model names live ONLY in .baton/harness/models.yaml (H9).

import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { VerificationRecordSchema, type VerificationRecord, type ModelTier } from './types.js';
import { ModelsSchema, type ModelsConfig } from './types.js';

export const VERIFICATIONS_DIR = 'project-memory/verifications';

export interface VerificationCheck {
  ok: boolean;
  record?: VerificationRecord;
  reason?: string;
}

async function exists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}

/** The verification record file for a task. */
export function verificationPath(repoRoot: string, taskId: string): string {
  return path.join(repoRoot, VERIFICATIONS_DIR, `${taskId}.json`);
}

/**
 * Load + validate a task's verification record.
 * Rules (S7): schema-valid, task id matches, at least one passing test,
 * reviewer model DIFFERENT from the model that did the work.
 */
export async function checkVerificationRecord(
  repoRoot: string,
  taskId: string,
  expectedCommit: string,
): Promise<VerificationCheck> {
  const p = verificationPath(repoRoot, taskId);
  if (!(await exists(p))) {
    return {
      ok: false,
      reason: `no verification record at ${VERIFICATIONS_DIR}/${taskId}.json — create it (task, verified_commit, model_used, reviewer_model, tests[], date), then re-run`,
    };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(p, 'utf8'));
  } catch (err) {
    return { ok: false, reason: `verification record is not valid JSON: ${err instanceof Error ? err.message : err}` };
  }
  const parsed = VerificationRecordSchema.safeParse(raw);
  if (!parsed.success) {
    const detail = parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ');
    return { ok: false, reason: `verification record does not match the schema — ${detail}` };
  }
  const record = parsed.data;
  if (record.task !== taskId) {
    return { ok: false, reason: `verification record is for ${record.task}, not ${taskId}` };
  }
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(expectedCommit)) {
    return { ok: false, reason: 'no valid verified commit is available for this task; re-run verification' };
  }
  if (record.verified_commit.toLowerCase() !== expectedCommit.toLowerCase()) {
    return {
      ok: false,
      reason: `verification record is bound to commit ${record.verified_commit.slice(0, 12)}, but the latest verified commit is ${expectedCommit.slice(0, 12)}; review and record the exact verified commit`,
    };
  }
  if (record.reviewer_model.toLowerCase() === record.model_used.toLowerCase()) {
    return { ok: false, reason: 'cross-model review violated: reviewer_model must differ from model_used (a different model reviews the diff)' };
  }
  if (!record.tests.some(t => t.result === 'pass')) {
    return { ok: false, reason: 'verification record has no passing test (tests must include at least one result: "pass")' };
  }
  if (record.tests.some(t => t.result === 'fail')) {
    return { ok: false, reason: 'verification record contains failing tests — fix them before accepting' };
  }
  return { ok: true, record };
}

/** Load models.yaml (owner config). Missing file → null (routing advisory only). */
export async function loadModels(repoRoot: string): Promise<ModelsConfig | null> {
  const p = path.join(repoRoot, '.baton', 'harness', 'models.yaml');
  if (!(await exists(p))) return null;
  try {
    const parsed = ModelsSchema.safeParse(parseYaml(await readFile(p, 'utf8')));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export interface RoutingAdvice {
  lines: string[];
}

/**
 * Advisory routing note for a task's risk level (v1: advisory for medium/low;
 * high additionally gated by wrrntline accept).
 */
export function routingAdvice(risk: 'high' | 'medium' | 'low' | undefined, models: ModelsConfig | null): RoutingAdvice {
  const lines: string[] = [];
  if (!risk) return { lines };
  const tierFor: Record<'high' | 'medium' | 'low', ModelTier> = { high: 'high', medium: 'mid', low: 'low' };
  const tier = tierFor[risk];
  const names = models?.tiers[tier] ?? [];
  lines.push(`risk: ${risk} → route to a tier: ${tier} model (see .baton/harness/models.yaml; routing is advisory in v1)`);
  if (names.length > 0) {
    lines.push(`tier ${tier} currently holds: ${names.join(', ')}`);
  } else {
    lines.push(`tier ${tier} is empty — OWNER-DECISION: fill models.yaml tiers (§7)`);
  }
  if (risk === 'high') {
    lines.push(`high-risk: wrrntline accept refuses "done" without a verification record (tests pass + cross-model review) in ${VERIFICATIONS_DIR}/<T-id>.json`);
  }
  return { lines };
}

/** Extract the task's declared risk from its front matter. */
export function riskFromFrontMatter(fm: Record<string, unknown>): 'high' | 'medium' | 'low' | undefined {
  return fm.risk === 'high' || fm.risk === 'medium' || fm.risk === 'low' ? fm.risk : undefined;
}
