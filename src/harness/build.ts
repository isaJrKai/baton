// Phase H (H2+H3) — build orchestrator: compile canonical harness into tool files.
//
// Pipeline: load canonical (invalid → abort) → pick targets → emitters plan
// writes → T4 severity gate (critical items must be enforced/acknowledged) →
// secret scan (T6, fail with file+line, never the value) → conflict
// classification (T7: hand-edited generated files become <path>.proposed) →
// write (or dry-run) → manifest update → trust notice (T9, never auto-trust).
//
// Every write is logged to stdout. Dry-run and diff write nothing (§11).

import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { atomicWrite } from '../io/fs-safe.js';
import { sha256Sync } from '../io/hash.js';
import { scan } from '../core/secrets.js';
import { loadCanonical, type CanonicalHarness } from './canonical.js';
import { emitFor, type PlannedFile } from './emit.js';
import {
  loadManifest, saveManifest, classifyWrite, diskHash, type HarnessManifest,
} from './manifest.js';
import { collectCriticalItems, fallbackSummary, type CriticalItem } from './severity.js';
import { parityStatusOf } from './parity.js';
import { canonicalContents } from './canonical.js';
import type { TargetTool } from './types.js';

/**
 * T6 scan for GENERATED content. `${VAR}` / `$VAR` references are env var
 * NAMES (H5) — indirections, not secrets — and are neutralised before
 * scanning so a compliant generated config never fails its own scan. Any
 * literal credential in the same line is still caught.
 */
export function scanGenerated(content: string): ReturnType<typeof scan> {
  const neutralised = content.replace(/\$\{[A-Za-z_][A-Za-z0-9_]*\}/g, 'ENV_REF').replace(/\$[A-Za-z_][A-Za-z0-9_]*\b/g, 'ENV_REF');
  return scan(neutralised);
}

export interface FileAction {
  relPath: string;
  action: 'write' | 'conflict_proposed' | 'unchanged';
  source: string;
  target: TargetTool;
  /** For conflicts: where the proposed content was written. */
  proposedPath?: string;
}

export interface BuildResult {
  dryRun: boolean;
  targets: TargetTool[];
  actions: FileAction[];
  conflicts: FileAction[];
  /** Canonical validation problems (abort when non-empty). */
  problems: string[];
  /** relPath:line — masked, never the value (S5). */
  secretFindings: string[];
  /** T4 severity gate: unresolved critical items (build fails when non-empty). */
  unresolvedCritical: CriticalItem[];
  /** Resolved critical items, reported for honesty (H10). */
  resolvedCritical: CriticalItem[];
  /** T3 ladder counts per target + approximation notes. */
  fallback: Array<{ target: TargetTool; summary: ReturnType<typeof fallbackSummary>; approximations: string[] }>;
  /** H7 labels per exact model identity: verified | experimental (+ why). */
  parity: Array<{ target: TargetTool; modelId: string; status: 'verified' | 'experimental'; pass: number; reason: string; docsVerified: string }>;
  /** T9 notices. */
  trustSteps: string[];
  manifestUpdated: boolean;
}

interface Planned extends PlannedFile { target: TargetTool }

function sha256Text(content: string): string {
  return sha256Sync(content);
}

function emptyResult(opts: { dryRun?: boolean }, patch: Partial<BuildResult>): BuildResult {
  return {
    dryRun: !!opts.dryRun, targets: [], actions: [], conflicts: [], problems: [],
    secretFindings: [], unresolvedCritical: [], resolvedCritical: [], fallback: [],
    parity: [], trustSteps: [], manifestUpdated: false, ...patch,
  };
}

/** sha256 over the canonical harness state (parity staleness key). */
function stateHash(contents: Record<string, string>): string {
  const keys = Object.keys(contents).sort();
  return sha256Sync(keys.map(k => `${k}:${sha256Sync(contents[k] ?? '')}`).join('\n'));
}

/**
 * Compile the canonical harness into target files.
 * Writes nothing when opts.dryRun is true.
 * opts.ackCritical: owner acknowledgements for unresolved critical items (T4).
 */
export async function harnessBuild(
  repoRoot: string,
  opts: { dryRun?: boolean; target?: TargetTool | 'all'; ackCritical?: string[] } = {},
): Promise<BuildResult> {
  const problems: string[] = [];
  const canonical = await loadCanonical(repoRoot);
  problems.push(...canonical.problems);
  if (problems.length > 0 || canonical.filesPresent.length === 0) {
    return emptyResult(opts, {
      problems: problems.length > 0 ? problems : ['.baton/harness/ is empty — run: wrrntline harness init'],
    });
  }

  // Resolve targets: --target wins; else targets.yaml; else none.
  let targets: TargetTool[];
  if (opts.target && opts.target !== 'all') {
    targets = [opts.target];
  } else if (canonical.targets && canonical.targets.targets.length > 0) {
    targets = canonical.targets.targets;
  } else {
    return emptyResult(opts, { problems: ['targets.yaml lists no targets — add one (claude, codex, gemini, cursor, glm)'] });
  }

  // Specs must exist for every requested target (S8: never emit guesses).
  for (const t of targets) {
    if (!canonical.targetSpecs[t]) {
      problems.push(`no target spec at .baton/harness/targets/${t}.yaml — target cannot be built`);
    }
  }
  if (problems.length > 0) {
    return emptyResult(opts, { targets, problems });
  }

  const manifest: HarnessManifest = await loadManifest(repoRoot);

  // Owner acknowledgements given on THIS run apply immediately (T4 owner_ack);
  // they are persisted when the build actually writes.
  const effectiveAcks: Record<string, { at: string }> = { ...(manifest.acks ?? {}) };
  const nowIso = new Date().toISOString();
  for (const id of opts.ackCritical ?? []) {
    effectiveAcks[id] = effectiveAcks[id] ?? { at: nowIso };
  }

  // Plan emission per target + collect the T3 fallback ladder (H10).
  const planned: Planned[] = [];
  const fallback: BuildResult['fallback'] = [];
  for (const t of targets) {
    const spec = canonical.targetSpecs[t]!;
    const emitted = emitFor(t, canonical, spec);
    for (const f of emitted.files) {
      planned.push({ ...f, target: t });
    }
    const summary = fallbackSummary(canonical, spec);
    fallback.push({ target: t, summary, approximations: emitted.approximations });
  }

  // H7 labels: verified only after the parity suite passes; anything else
  // (never recorded, failed, or stale) is experimental.
  const parity: BuildResult['parity'] = [];
  try {
    const hash = stateHash(await canonicalContents(repoRoot));
    for (const t of targets) {
      const statuses = await parityStatusOf(repoRoot, t, hash);
      const spec = canonical.targetSpecs[t];
      for (const status of statuses) {
        parity.push({
          target: t, modelId: status.modelId, status: status.status, pass: status.pass,
          reason: status.reason, docsVerified: spec?.docs_verified ?? 'never',
        });
      }
    }
  } catch {
    // Parity status is informational — never block the build on it.
  }

  // T4 severity gate: every critical item must be resolved or build FAILS (S1, S4).
  const unresolvedCritical: CriticalItem[] = [];
  const resolvedCritical: CriticalItem[] = [];
  for (const t of targets) {
    const spec = canonical.targetSpecs[t]!;
    for (const item of collectCriticalItems(canonical, spec, effectiveAcks)) {
      const targetList = item.resolution === 'unresolved' ? unresolvedCritical : resolvedCritical;
      if (!targetList.some(u => u.id === item.id)) targetList.push(item);
    }
  }
  if (unresolvedCritical.length > 0) {
    return emptyResult(opts, { targets, unresolvedCritical, resolvedCritical, fallback, parity });
  }

  // Deduplicate planned writes (H6): the same path planned by two targets
  // with IDENTICAL content is written once (no duplicate); with different
  // content the build aborts loudly — silently picking one target's file
  // would drop the other's rules (H2/H10).
  const byPath = new Map<string, Planned>();
  for (const f of planned) {
    const existing = byPath.get(f.relPath);
    if (!existing) {
      byPath.set(f.relPath, f);
      continue;
    }
    if (existing.content !== f.content) {
      problems.push(
        `cross-target collision: ${f.relPath} is emitted by both ${existing.target} and ${f.target} with different content — ` +
        `point one of the target specs at a different path (.baton/harness/targets/<tool>.yaml) or drop one of the targets`,
      );
    }
  }
  if (problems.length > 0) {
    return emptyResult(opts, { targets, resolvedCritical, fallback, parity, problems });
  }
  const unique: Planned[] = [...byPath.values()];

  // T6 secret scan: fail the build before anything is written (S5).
  const secretFindings: string[] = [];
  for (const f of unique) {
    for (const finding of scanGenerated(f.content)) {
      secretFindings.push(`${f.relPath}:${finding.line} [${finding.name}] ${finding.masked}`);
    }
  }
  if (secretFindings.length > 0) {
    return emptyResult(opts, { targets, secretFindings, resolvedCritical, fallback, parity });
  }

  // Classify each write against the manifest + disk (T7/H8).
  const actions: FileAction[] = [];
  const conflicts: FileAction[] = [];

  for (const f of unique) {
    const cls = await classifyWrite(repoRoot, f.relPath, manifest);
    if (cls === 'write') {
      const onDisk = await diskHash(repoRoot, f.relPath);
      if (onDisk === sha256Text(f.content)) {
        // Regeneration with identical content — nothing to do.
        actions.push({ relPath: f.relPath, action: 'unchanged', source: f.source, target: f.target });
      } else {
        actions.push({ relPath: f.relPath, action: 'write', source: f.source, target: f.target });
      }
    } else {
      conflicts.push({
        relPath: f.relPath, action: 'conflict_proposed', source: f.source,
        target: f.target, proposedPath: `${f.relPath}.proposed`,
      });
    }
  }

  const dryRun = !!opts.dryRun;
  if (!dryRun) {
    // Apply writes; conflicts become <path>.proposed (original untouched, S3).
    for (const a of actions.filter(x => x.action === 'write')) {
      const f = unique.find(p => p.relPath === a.relPath)!;
      await mkdir(path.dirname(path.join(repoRoot, f.relPath)), { recursive: true });
      await atomicWrite(path.join(repoRoot, f.relPath), f.content);
    }
    for (const cf of conflicts) {
      const f = unique.find(p => p.relPath === cf.relPath)!;
      await atomicWrite(path.join(repoRoot, cf.proposedPath!), f.content);
    }
    // Record manifest entries for everything we wrote this run.
    const now = new Date().toISOString();
    for (const a of [...actions.filter(x => x.action !== 'unchanged'), ...conflicts]) {
      const f = unique.find(p => p.relPath === a.relPath)!;
      manifest.files[f.relPath] = {
        sha256: sha256Text(f.content),
        source: f.source,
        target: f.target,
        at: now,
      };
    }
    // Persist owner acknowledgements (--ack-critical, T4 owner_ack).
    if (opts.ackCritical && opts.ackCritical.length > 0) {
      manifest.acks = manifest.acks ?? {};
      for (const id of opts.ackCritical) {
        manifest.acks[id] = { at: now };
      }
    }
    await saveManifest(repoRoot, manifest);
  }

  return {
    dryRun, targets, actions, conflicts, problems, secretFindings,
    unresolvedCritical: [], resolvedCritical, fallback, parity,
    trustSteps: buildTrustSteps(targets, actions, dryRun),
    manifestUpdated: !dryRun,
  };
}

function buildTrustSteps(targets: TargetTool[], actions: FileAction[], dryRun: boolean): string[] {
  if (dryRun) return [];
  if (!actions.some(a => a.action === 'write')) return [];
  const steps: string[] = [];
  if (targets.includes('claude')) {
    steps.push('TRUST REQUIRED (claude): review the generated files (CLAUDE.md, .claude/**, .mcp.json) and approve them in Claude Code if prompted. Warrantline never edits trust settings.');
  }
  if (targets.includes('codex')) {
    steps.push('TRUST REQUIRED (codex): review AGENTS.md and .codex/config.toml; Codex loads project-local config only when the session is trusted. Warrantline never edits trust settings.');
  }
  if (targets.includes('gemini')) {
    steps.push('TRUST REQUIRED (gemini): review GEMINI.md, .gemini/** (commands, settings.json) before running Gemini CLI in this repo. Warrantline never edits trust settings.');
  }
  if (targets.includes('cursor')) {
    steps.push('TRUST REQUIRED (cursor): review .cursor/** (rules, commands, mcp.json) before opening the repo in Cursor. Warrantline never edits trust settings.');
  }
  if (targets.includes('glm')) {
    steps.push('TRUST REQUIRED (glm): review AGENTS.md, .agents/** and .mcp.json as consumed by your GLM harness adapter. Warrantline never edits trust settings.');
  }
  return steps;
}

// Re-export for the command layer.
export { loadCanonical };
export type { CanonicalHarness };
