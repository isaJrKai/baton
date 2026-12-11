// Phase H (H4) — parity suite + verified/experimental labels.
//
// H7: a target is "verified" only after its parity suite passes. Anything
// else is labelled experimental — including after a harness change (stale
// results) or a vendor update. Warrantline cannot drive the vendor tools itself:
// the five tasks are executed by the owner/operator in the real tool, and
// `wrrntline harness verify` records the evidence (H10 — honest limits).
//
// Results live in .baton/harness/parity/results-<target>.json and carry the
// hash of the canonical harness they were recorded against.

import { readFile, readdir, access, realpath } from 'node:fs/promises';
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
  /** Exact provider/model-version identity for this real parity run. */
  model_id: string;
  /** Sanitized operator evidence path and its content digest. */
  evidence_path: string;
  evidence_sha256: string;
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

function modelKey(modelId: string): string {
  return sha256Sync(modelId.trim().toLowerCase()).slice(0, 16);
}

function resultsPath(repoRoot: string, target: TargetTool, modelId: string): string {
  return path.join(repoRoot, '.baton', 'harness', 'parity', `results-${target}-${modelKey(modelId)}.json`);
}

function isParityResult(raw: unknown, target: TargetTool, modelId?: string): raw is ParityResult {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<ParityResult>;
  if (r.baton_version !== 1 || r.target !== target
    || typeof r.model_id !== 'string'
    || !/^[a-z0-9][a-z0-9._-]{0,63}\/[a-z0-9][a-z0-9._:/-]{0,127}$/i.test(r.model_id)
    || typeof r.evidence_path !== 'string'
    || typeof r.evidence_sha256 !== 'string'
    || !/^[a-f0-9]{64}$/i.test(r.evidence_sha256)
    || typeof r.harness_hash !== 'string'
    || !/^[a-f0-9]{64}$/i.test(r.harness_hash)
    || typeof r.recorded_at !== 'string'
    || !Number.isFinite(Date.parse(r.recorded_at))
    || (r.status !== 'verified' && r.status !== 'experimental')
    || !r.results || typeof r.results !== 'object' || Array.isArray(r.results)
    || (modelId && r.model_id.trim().toLowerCase() !== modelId.trim().toLowerCase())) return false;

  const entries = Object.entries(r.results);
  if (entries.some(([key, value]) =>
    !PARITY_TASK_IDS.includes(key as ParityTaskId)
    || (value !== 'pass' && value !== 'fail' && value !== 'skipped'))) return false;

  return r.status === computeStatus(r.results);
}

/** Load the accumulated result for one exact model identity. */
export async function loadParityResult(repoRoot: string, target: TargetTool, modelId: string): Promise<ParityResult> {
  const p = resultsPath(repoRoot, target, modelId);
  if (await exists(p)) {
    try {
      const raw: unknown = JSON.parse(await readFile(p, 'utf8'));
      if (isParityResult(raw, target, modelId)) return raw;
    } catch {
      // Malformed evidence never becomes VERIFIED.
    }
  }
  return {
    baton_version: 1, target, model_id: modelId, evidence_path: '', evidence_sha256: '',
    harness_hash: '', recorded_at: null, results: {}, status: 'experimental',
  };
}

/** Load all model-specific records for one adapter target. Legacy unbound records are ignored. */
export async function loadParityResults(repoRoot: string, target: TargetTool): Promise<ParityResult[]> {
  const dir = path.join(repoRoot, '.baton', 'harness', 'parity');
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return [];
  }
  const prefix = `results-${target}-`;
  const results: ParityResult[] = [];
  for (const file of files.filter(name => name.startsWith(prefix) && name.endsWith('.json')).sort()) {
    try {
      const raw: unknown = JSON.parse(await readFile(path.join(dir, file), 'utf8'));
      if (isParityResult(raw, target)
        && file === `results-${target}-${modelKey(raw.model_id)}.json`) results.push(raw);
    } catch {
      // Ignore malformed records; the target remains experimental for that model.
    }
  }
  return results;
}

export async function saveParityResult(repoRoot: string, result: ParityResult): Promise<void> {
  await atomicWrite(resultsPath(repoRoot, result.target, result.model_id), JSON.stringify(result, null, 2) + '\n');
}

export interface VerifyOutcome {
  target: TargetTool;
  modelId: string;
  evidencePath: string;
  evidenceSha256: string;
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
  modelId: string,
  evidencePath: string,
  evidenceSha256: string,
): Promise<VerifyOutcome> {
  const existing = await loadParityResult(repoRoot, target, modelId);
  // Partial outcomes accumulate only for the same model, evidence artifact,
  // and canonical harness. A changed identity starts a fresh record.
  const sameRun = existing.recorded_at !== null
    && existing.harness_hash === currentHarnessHash
    && existing.evidence_sha256 === evidenceSha256
    && existing.evidence_path === evidencePath;
  const results = { ...(sameRun ? existing.results : {}), ...outcomes };
  const status = computeStatus(results);
  const result: ParityResult = {
    baton_version: 1,
    target,
    model_id: modelId,
    evidence_path: evidencePath,
    evidence_sha256: evidenceSha256,
    harness_hash: currentHarnessHash,
    recorded_at: new Date().toISOString(),
    results,
    status,
  };
  await saveParityResult(repoRoot, result);
  const missing = PARITY_TASK_IDS.filter(id => results[id] === undefined);
  const failed = PARITY_TASK_IDS.filter(id => results[id] === 'fail' || results[id] === 'skipped');
  const stale = false; // newly recorded results are bound to currentHarnessHash
  return {
    target, modelId, evidencePath, evidenceSha256, status, results,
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
): Promise<Array<{ modelId: string; evidencePath: string; evidenceSha256: string; status: ParityStatus; recordedAt: string | null; stale: boolean; pass: number; reason: string }>> {
  const records = await loadParityResults(repoRoot, target);
  if (records.length === 0) {
    return [{
      modelId: '', evidencePath: '', evidenceSha256: '', status: 'experimental',
      recordedAt: null, stale: false, pass: 0,
      reason: 'no model-bound parity evidence recorded',
    }];
  }
  return Promise.all(records.map(async r => {
    const pass = PARITY_TASK_IDS.filter(id => r.results[id] === 'pass').length;
    const stale = r.recorded_at !== null && r.harness_hash !== currentHarnessHash;
    if (stale) {
      return {
        modelId: r.model_id, evidencePath: r.evidence_path, evidenceSha256: r.evidence_sha256,
        status: 'experimental' as const, recordedAt: r.recorded_at, stale, pass,
        reason: 'harness changed since the parity run — re-verify',
      };
    }

    // A result file alone is not enough: re-hash the evidence artifact on
    // every status read so deleted/edited evidence cannot leave a green label.
    let evidenceValid = false;
    try {
      const repoReal = await realpath(repoRoot);
      const root = await realpath(path.join(repoRoot, 'project-memory/model-evidence'));
      const rootRelative = path.relative(repoReal, root);
      const evidence = await realpath(path.resolve(repoRoot, r.evidence_path));
      const relative = path.relative(root, evidence);
      if (rootRelative && !rootRelative.startsWith('..') && !path.isAbsolute(rootRelative)
        && relative && !relative.startsWith('..') && !path.isAbsolute(relative)) {
        const content = await readFile(evidence, 'utf8');
        evidenceValid = content.trim().length > 0 && sha256Sync(content) === r.evidence_sha256;
      }
    } catch {
      evidenceValid = false;
    }
    if (!evidenceValid) {
      return {
        modelId: r.model_id, evidencePath: r.evidence_path, evidenceSha256: r.evidence_sha256,
        status: 'experimental' as const, recordedAt: r.recorded_at, stale: false, pass,
        reason: 'evidence file missing or SHA-256 mismatch',
      };
    }

    if (r.status === 'verified') {
      return {
        modelId: r.model_id, evidencePath: r.evidence_path, evidenceSha256: r.evidence_sha256,
        status: 'verified' as const, recordedAt: r.recorded_at, stale: false, pass: 5,
        reason: 'all five parity tasks passed for this model',
      };
    }
    const missing = PARITY_TASK_IDS.filter(id => r.results[id] === undefined).length;
    const failed = PARITY_TASK_IDS.filter(id => r.results[id] === 'fail' || r.results[id] === 'skipped').length;
    return {
      modelId: r.model_id, evidencePath: r.evidence_path, evidenceSha256: r.evidence_sha256,
      status: 'experimental' as const, recordedAt: r.recorded_at, stale: false, pass,
      reason: (failed > 0 ? String(failed) + ' failed' : '')
        + (failed > 0 && missing > 0 ? ', ' : '')
        + (missing > 0 ? String(missing) + ' not recorded' : ''),
    };
  }));
}
