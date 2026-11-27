// Phase H (H4) — parity suite + verified/experimental labels.
//
// H7: a target is "verified" only after its parity suite passes. Anything
// else is labelled experimental — including after a harness change (stale
// results) or a vendor update. Torchpass cannot drive the vendor tools itself:
// the five tasks are executed by the owner/operator in the real tool, and
// `torchpass harness verify` records the evidence (H10 — honest limits).
//
// Results live in .baton/harness/parity/results-<target>.json and carry the
// hash of the canonical harness they were recorded against.

import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { atomicWrite } from '../io/fs-safe.js';
import { sha256Sync } from '../io/hash.js';
import type { TargetTool } from './types.js';

export const PARITY_TASK_IDS = ['P1', 'P2', 'P3', 'P4', 'P5'] as const;
export type ParityTaskId = (typeof PARITY_TASK_IDS)[number];
export type ParityOutcome = 'pass' | 'fail' | 'skipped';
export type ParityStatus = 'verified' | 'experimental';

export interface ParityResult {
  baton_version: 1;
  target: TargetTool;
  /** sha256 over the canonical harness at record time (staleness detection). */
  harness_hash: string;
  recorded_at: string | null;
  results: Partial<Record<ParityTaskId, ParityOutcome>>;
  status: ParityStatus;
}

export interface ParityTaskDef {
  id: ParityTaskId;
  title: string;
}

async function exists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}

/** Load parity task definitions from canonical parity/tasks.yaml. */
export function loadParityTasks(raw: string | undefined): ParityTaskDef[] {
  if (!raw?.trim()) return PARITY_TASK_IDS.map(id => ({ id, title: '' }));
  try {
    const doc = parseYaml(raw) as { tasks?: Array<{ id?: string; title?: string }> } | null;
    const tasks = doc?.tasks ?? [];
    const defs: ParityTaskDef[] = [];
    for (const id of PARITY_TASK_IDS) {
      const found = tasks.find(t => typeof t.id === 'string' && t.id.toUpperCase() === id);
      defs.push({ id, title: typeof found?.title === 'string' ? found.title : '' });
    }
    return defs;
  } catch {
    return PARITY_TASK_IDS.map(id => ({ id, title: '' }));
  }
}

/**
 * Hash of the canonical harness state. Results recorded against a different
 * hash are stale → experimental until re-verified (§8).
 */
export function harnessStateHash(canonicalFiles: Record<string, string>): string {
  const keys = Object.keys(canonicalFiles).sort();
  const h = sha256Sync(keys.map(k => `${k}:${sha256Sync(canonicalFiles[k] ?? '')}`).join('\n'));
  return h;
}

export function computeStatus(results: Partial<Record<ParityTaskId, ParityOutcome>>): ParityStatus {
  const allPass = PARITY_TASK_IDS.every(id => results[id] === 'pass');
  return allPass ? 'verified' : 'experimental';
}

function resultsPath(repoRoot: string, target: TargetTool): string {
  return path.join(repoRoot, '.baton', 'harness', 'parity', `results-${target}.json`);
}

export async function loadParityResult(repoRoot: string, target: TargetTool): Promise<ParityResult> {
  const p = resultsPath(repoRoot, target);
  if (await exists(p)) {
    try {
      const raw = JSON.parse(await readFile(p, 'utf8')) as ParityResult;
      if (raw && raw.baton_version === 1 && raw.target === target) return raw;
    } catch {
      // fall through to empty
    }
  }
  return {
    baton_version: 1, target, harness_hash: '', recorded_at: null,
    results: {}, status: 'experimental',
  };
}

export async function saveParityResult(repoRoot: string, result: ParityResult): Promise<void> {
  await atomicWrite(resultsPath(repoRoot, result.target), JSON.stringify(result, null, 2) + '\n');
}

export interface VerifyOutcome {
  target: TargetTool;
  status: ParityStatus;
  results: Partial<Record<ParityTaskId, ParityOutcome>>;
  recordedAt: string;
  harnessHash: string;
  stale: boolean;
  missing: ParityTaskId[];
  failed: ParityTaskId[];
}

/**
 * Record parity outcomes for one target. Unset tasks stay unset — the target
 * remains experimental until all five pass (S8: failures are loud, never silent).
 */
export async function recordParity(
  repoRoot: string,
  target: TargetTool,
  outcomes: Partial<Record<ParityTaskId, ParityOutcome>>,
  currentHarnessHash: string,
): Promise<VerifyOutcome> {
  const existing = await loadParityResult(repoRoot, target);
  const results = { ...existing.results, ...outcomes };
  const status = computeStatus(results);
  const result: ParityResult = {
    baton_version: 1,
    target,
    harness_hash: currentHarnessHash,
    recorded_at: new Date().toISOString(),
    results,
    status,
  };
  await saveParityResult(repoRoot, result);
  const missing = PARITY_TASK_IDS.filter(id => results[id] === undefined);
  const failed = PARITY_TASK_IDS.filter(id => results[id] === 'fail' || results[id] === 'skipped');
  const stale = existing.harness_hash !== '' && existing.harness_hash !== currentHarnessHash;
  return {
    target, status, results,
    recordedAt: result.recorded_at as string,
    harnessHash: currentHarnessHash,
    stale, missing, failed,
  };
}

/** Current recorded status of a target, with staleness check. */
export async function parityStatusOf(
  repoRoot: string,
  target: TargetTool,
  currentHarnessHash: string,
): Promise<{ status: ParityStatus; recordedAt: string | null; stale: boolean; pass: number; reason: string }> {
  const r = await loadParityResult(repoRoot, target);
  const pass = PARITY_TASK_IDS.filter(id => r.results[id] === 'pass').length;
  const stale = r.recorded_at !== null && r.harness_hash !== currentHarnessHash;
  if (r.recorded_at === null) {
    return { status: 'experimental', recordedAt: null, stale: false, pass: 0, reason: 'parity suite never recorded' };
  }
  if (stale) {
    return { status: 'experimental', recordedAt: r.recorded_at, stale, pass, reason: 'harness changed since the parity run — re-verify' };
  }
  if (r.status === 'verified') {
    return { status: 'verified', recordedAt: r.recorded_at, stale: false, pass: 5, reason: 'all five parity tasks passed' };
  }
  const missing = PARITY_TASK_IDS.filter(id => r.results[id] === undefined).length;
  const failed = PARITY_TASK_IDS.filter(id => r.results[id] === 'fail' || r.results[id] === 'skipped').length;
  return {
    status: 'experimental', recordedAt: r.recorded_at, stale: false, pass,
    reason: `${failed > 0 ? `${failed} failed` : ''}${failed > 0 && missing > 0 ? ', ' : ''}${missing > 0 ? `${missing} not recorded` : ''}`,
  };
}
