// baton harness — Phase H commands (H1 scope: enable, init, report).
//
//   baton harness enable   owner action: turn harness_adapter ON for this repo
//   baton harness init     import an existing Claude Code setup into
//                          .baton/harness/ (writes canonical files where
//                          missing + report; reads tool folders read-only)
//   baton harness report   re-render the last translation report
//
// H2+ (build/diff/clean/verify) land in their own sub-phase branches.
//
// Constitution refs: H1 (canonical source of truth), H6 (never auto-trust),
// H8 (never overwrite hand-edited/canonical files), H10 (honest report).

import { mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { atomicWrite, readText } from '../io/fs-safe.js';
import { requireHarnessEnabled, HARNESS_ENABLED_MARKER } from '../harness/flag.js';
import { importClaude } from '../harness/import-claude.js';
import {
  countItems, formatHarnessReport,
} from '../harness/report.js';
import { HarnessReportSchema, type HarnessReport } from '../harness/types.js';
import {
  HARNESS_README, DEFAULT_RULES_MD, DEFAULT_HOOKS_YAML, DEFAULT_TOOLS_YAML,
  DEFAULT_PERMISSIONS_YAML, DEFAULT_MODELS_YAML, DEFAULT_TARGETS_YAML,
  DEFAULT_PARITY_TASKS_YAML, defaultTargetSpec,
} from '../harness/scaffold.js';
import { harnessBuild, type BuildResult } from '../harness/build.js';
import {
  loadManifest, saveManifest, cleanOne,
} from '../harness/manifest.js';

async function exists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}

export interface EnableResult {
  created: string[];
  alreadyOn: boolean;
}

/**
 * Owner action: enable harness_adapter. Creates the harness directory, the
 * `enabled` marker and a README that points at `harness init`. Deliberately
 * does NOT scaffold canonical content files — that is `init`'s job (imported
 * content where available, defaults where not), so an import is never a
 * silent no-op. Never touches tool folders. Idempotent.
 */
export async function harnessEnable(repoRoot: string): Promise<EnableResult> {
  const root = path.join(repoRoot, '.baton', 'harness');
  const created: string[] = [];
  const alreadyOn = await exists(path.join(repoRoot, HARNESS_ENABLED_MARKER));

  await mkdir(path.join(root, 'targets'), { recursive: true });
  await mkdir(path.join(root, 'parity'), { recursive: true });

  const readmePath = path.join(root, 'README.md');
  if (!(await exists(readmePath))) {
    await atomicWrite(readmePath, HARNESS_README);
    created.push('.baton/harness/README.md');
  }

  if (!alreadyOn) {
    await atomicWrite(path.join(root, 'enabled'), 'harness_adapter=on\n');
    created.push(HARNESS_ENABLED_MARKER);
  }
  return { created, alreadyOn };
}

export interface HarnessInitResult {
  sourceTool: string;
  detected: string[];
  imported: number;
  counts: ReturnType<typeof countItems>;
  written: string[];
  skippedExisting: string[];
  problems: string[];
  report: HarnessReport;
}

/**
 * T1 import: read the repo's Claude Code setup, classify every item, write
 * canonical files that do not exist yet, and write report.json. Writes only
 * inside .baton/harness/ — tool folders are read-only.
 */
export async function harnessInit(repoRoot: string): Promise<HarnessInitResult> {
  await requireHarnessEnabled(repoRoot);

  const result = await importClaude(repoRoot);
  const root = path.join(repoRoot, '.baton', 'harness');
  const written: string[] = [];
  const skippedExisting: string[] = [...result.skippedExisting];

  // Target specs are data files (per-tool), scaffolded when missing.
  for (const tool of ['claude', 'codex'] as const) {
    const rel = `targets/${tool}.yaml`;
    if (!(await exists(path.join(root, rel)))) {
      await mkdir(path.dirname(path.join(root, rel)), { recursive: true });
      await atomicWrite(path.join(root, rel), defaultTargetSpec(tool));
      written.push(`.baton/harness/${rel}`);
    }
  }

  for (const w of result.canonicalWrites) {
    const p = path.join(root, w.relPath);
    if (await exists(p)) {
      // H8: canonical files are hand-editable — never overwritten by import.
      skippedExisting.push(`.baton/harness/${w.relPath} (kept your version)`);
      continue;
    }
    await mkdir(path.dirname(p), { recursive: true });
    await atomicWrite(p, w.content);
    written.push(`.baton/harness/${w.relPath}`);
  }

  // Defaults for canonical files the import does not provide (no Claude setup,
  // or partial setup). Import content wins; defaults only fill real gaps.
  const defaults: Array<{ rel: string; content: string }> = [
    { rel: 'rules.md', content: DEFAULT_RULES_MD },
    { rel: 'hooks.yaml', content: DEFAULT_HOOKS_YAML },
    { rel: 'tools.yaml', content: DEFAULT_TOOLS_YAML },
    { rel: 'permissions.yaml', content: DEFAULT_PERMISSIONS_YAML },
    { rel: 'targets.yaml', content: DEFAULT_TARGETS_YAML },
    { rel: 'models.yaml', content: DEFAULT_MODELS_YAML },
    { rel: 'parity/tasks.yaml', content: DEFAULT_PARITY_TASKS_YAML },
  ];
  for (const d of defaults) {
    const p = path.join(root, d.rel);
    if (await exists(p)) continue;
    if (result.canonicalWrites.some(w => w.relPath === d.rel)) continue; // importer wrote it above
    await mkdir(path.dirname(p), { recursive: true });
    await atomicWrite(p, d.content);
    written.push(`.baton/harness/${d.rel}`);
  }

  const report: HarnessReport = HarnessReportSchema.parse({
    baton_version: 1,
    harness_adapter_version: 1,
    generated_at: new Date().toISOString(),
    source_tool: result.sourceTool,
    items: result.items,
  });
  await atomicWrite(path.join(root, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  written.push('.baton/harness/report.json');

  return {
    sourceTool: result.sourceTool,
    detected: result.detected,
    imported: result.items.length,
    counts: countItems(result.items),
    written,
    skippedExisting,
    problems: result.problems,
    report,
  };
}

/** Load + validate report.json for `harness report`. */
export async function loadHarnessReport(repoRoot: string): Promise<HarnessReport> {
  const p = path.join(repoRoot, '.baton', 'harness', 'report.json');
  if (!(await exists(p))) {
    const err = new Error(`no report yet — run: baton harness init`);
    (err as Error & { exitCode?: number }).exitCode = 2;
    throw err;
  }
  const raw: unknown = JSON.parse(await readText(p));
  const parsed = HarnessReportSchema.safeParse(raw);
  if (!parsed.success) {
    const err = new Error('report.json does not match the harness report schema — re-run: baton harness init');
    (err as Error & { exitCode?: number }).exitCode = 2;
    throw err;
  }
  return parsed.data;
}

// ---------- H2: build / diff / clean ----------

export function formatBuildResult(r: BuildResult, verb: string): string {
  const lines: string[] = [];
  lines.push(`Baton harness ${verb}${r.dryRun ? ' (dry-run — nothing written)' : ''} — targets: ${r.targets.join(', ') || '(none)'}`);

  // T4 severity gate output (H3): unresolved criticals block the build.
  if (r.unresolvedCritical.length > 0) {
    lines.push('SEVERITY GATE FAILED — critical items are not enforced (T4). Nothing was written.');
    for (const c of r.unresolvedCritical) {
      lines.push(`  ! [${c.kind}] ${c.id}: ${c.title.slice(0, 100)}`);
      lines.push(`    ${c.detail}`);
    }
    lines.push('  Fix: set repo_enforcement in hooks.yaml, (enforced-by: ...) in rules.md, or');
    lines.push('  run build with --ack-critical <id> to record a written owner acknowledgement.');
  }

  if (r.secretFindings.length > 0) {
    lines.push('SECRET SCAN FAILED — build aborted, nothing was written (T6):');
    for (const s of r.secretFindings) lines.push(`  ! ${s}`);
    lines.push('  Secrets must live in the environment. tools.yaml carries variable NAMES only.');
  }

  if (r.problems.length > 0) {
    lines.push('Problems (build aborted):');
    for (const p of r.problems) lines.push(`  ! ${p}`);
  }

  const writes = r.actions.filter(a => a.action === 'write');
  const unchanged = r.actions.filter(a => a.action === 'unchanged');
  if (writes.length > 0) {
    lines.push(r.dryRun ? 'Would write:' : 'Written:');
    for (const w of writes) lines.push(`  + ${w.relPath}   (source: ${w.source})`);
  }
  if (unchanged.length > 0) {
    lines.push('Unchanged (already up to date):');
    for (const u of unchanged) lines.push(`  = ${u.relPath}`);
  }
  if (r.conflicts.length > 0) {
    lines.push('CONFLICTS (hand-edited or pre-existing — original untouched, proposal saved as .proposed):');
    for (const c of r.conflicts) lines.push(`  ! ${c.relPath} -> ${c.proposedPath}`);
  }

  // T3 fallback ladder summary (H10: honest limits, mandatory).
  for (const f of r.fallback) {
    const s = f.summary;
    lines.push(`Ladder (${f.target}): native ${s.native} · approximated ${s.approximated} · enforced-elsewhere ${s.enforcedElsewhere} · unsupported ${s.unsupported}`);
    for (const a of f.approximations) lines.push(`  ~ ${a}`);
  }
  if (r.resolvedCritical.length > 0) {
    lines.push('Critical items (resolved):');
    for (const c of r.resolvedCritical) lines.push(`  [${c.resolution}] ${c.id}: ${c.detail}`);
  }

  for (const t of r.trustSteps) lines.push(t);
  return lines.join('\n');
}

/** Clean: remove only manifest-tracked, unmodified generated files (H8). */
export async function harnessClean(repoRoot: string): Promise<{
  removed: string[]; kept: string[]; absent: string[]; proposals: string[];
}> {
  await requireHarnessEnabled(repoRoot);
  const manifest = await loadManifest(repoRoot);
  const removed: string[] = [];
  const kept: string[] = [];
  const absent: string[] = [];
  const rels = Object.keys(manifest.files).sort();
  for (const rel of rels) {
    const res = await cleanOne(repoRoot, rel, manifest);
    if (res === 'removed') removed.push(rel);
    else if (res === 'kept_hand_edited') kept.push(rel);
    else absent.push(rel);
  }
  // .proposed leftovers are not manifest-tracked — list them for manual cleanup.
  const proposals: string[] = [];
  for (const rel of rels) {
    const p = path.join(repoRoot, `${rel}.proposed`);
    if (await exists(p)) proposals.push(`${rel}.proposed`);
  }
  if (removed.length > 0 || absent.length > 0) {
    // Prune removed/absent entries from the manifest and save.
    for (const rel of removed) delete manifest.files[rel];
    for (const rel of absent) delete manifest.files[rel];
    await saveManifest(repoRoot, manifest);
  } else if (rels.length === 0) {
    // Nothing tracked — leave manifest as-is.
  }
  return { removed, kept, absent, proposals };
}

export { formatHarnessReport };
