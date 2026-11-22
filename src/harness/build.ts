// Phase H (H2) — build orchestrator: compile canonical harness into tool files.
//
// Pipeline: load canonical (invalid → abort) → pick targets → emitters plan
// writes → secret scan (T6, fail with file+line, never the value) → conflict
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
  /** T9 notices. */
  trustSteps: string[];
  manifestUpdated: boolean;
}

interface Planned extends PlannedFile { target: TargetTool }

function sha256Text(content: string): string {
  return sha256Sync(content);
}

/**
 * Compile the canonical harness into target files.
 * Writes nothing when opts.dryRun is true.
 */
export async function harnessBuild(
  repoRoot: string,
  opts: { dryRun?: boolean; target?: 'claude' | 'codex' | 'all' } = {},
): Promise<BuildResult> {
  const problems: string[] = [];
  const canonical = await loadCanonical(repoRoot);
  problems.push(...canonical.problems);
  if (problems.length > 0 || canonical.filesPresent.length === 0) {
    return {
      dryRun: !!opts.dryRun, targets: [], actions: [], conflicts: [],
      problems: problems.length > 0 ? problems : ['.baton/harness/ is empty — run: baton harness init'],
      secretFindings: [], trustSteps: [], manifestUpdated: false,
    };
  }

  // Resolve targets: --target wins; else targets.yaml; else none.
  let targets: TargetTool[];
  if (opts.target && opts.target !== 'all') {
    targets = [opts.target];
  } else if (canonical.targets && canonical.targets.targets.length > 0) {
    targets = canonical.targets.targets;
  } else {
    return {
      dryRun: !!opts.dryRun, targets: [], actions: [], conflicts: [],
      problems: ['targets.yaml lists no targets — add one (claude, codex)'],
      secretFindings: [], trustSteps: [], manifestUpdated: false,
    };
  }

  // Specs must exist for every requested target (S8: never emit guesses).
  for (const t of targets) {
    if (!canonical.targetSpecs[t]) {
      problems.push(`no target spec at .baton/harness/targets/${t}.yaml — target cannot be built`);
    }
  }
  if (problems.length > 0) {
    return {
      dryRun: !!opts.dryRun, targets, actions: [], conflicts: [], problems,
      secretFindings: [], trustSteps: [], manifestUpdated: false,
    };
  }

  // Plan emission per target.
  const planned: Planned[] = [];
  for (const t of targets) {
    const spec = canonical.targetSpecs[t]!;
    for (const f of emitFor(t, canonical, spec)) {
      planned.push({ ...f, target: t });
    }
  }

  // Deduplicate planned writes (same path planned twice → keep first).
  const seen = new Set<string>();
  const unique: Planned[] = [];
  for (const f of planned) {
    if (!seen.has(f.relPath)) {
      seen.add(f.relPath);
      unique.push(f);
    }
  }

  // T6 secret scan: fail the build before anything is written (S5).
  const secretFindings: string[] = [];
  for (const f of unique) {
    for (const finding of scanGenerated(f.content)) {
      secretFindings.push(`${f.relPath}:${finding.line} [${finding.name}] ${finding.masked}`);
    }
  }
  if (secretFindings.length > 0) {
    return {
      dryRun: !!opts.dryRun, targets, actions: [], conflicts: [], problems,
      secretFindings, trustSteps: [], manifestUpdated: false,
    };
  }

  // Classify each write against the manifest + disk (T7/H8).
  const manifest: HarnessManifest = await loadManifest(repoRoot);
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
    await saveManifest(repoRoot, manifest);
  }

  return {
    dryRun, targets, actions, conflicts, problems, secretFindings,
    trustSteps: buildTrustSteps(targets, actions, dryRun),
    manifestUpdated: !dryRun,
  };
}

function buildTrustSteps(targets: TargetTool[], actions: FileAction[], dryRun: boolean): string[] {
  if (dryRun) return [];
  if (!actions.some(a => a.action === 'write')) return [];
  const steps: string[] = [];
  if (targets.includes('claude')) {
    steps.push('TRUST REQUIRED (claude): review the generated files (CLAUDE.md, .claude/**, .mcp.json) and approve them in Claude Code if prompted. Baton never edits trust settings.');
  }
  if (targets.includes('codex')) {
    steps.push('TRUST REQUIRED (codex): review AGENTS.md and .codex/config.toml; Codex loads project-local config only when the session is trusted. Baton never edits trust settings.');
  }
  return steps;
}

// Re-export for the command layer.
export { loadCanonical };
export type { CanonicalHarness };
