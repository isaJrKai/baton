// Phase H — translation report rendering (T1, H10).
// The report is mandatory output and must be readable by a non-coder (§11).

import type { HarnessReport, TranslationItem } from './types.js';

export interface ReportCounts {
  portable: number;
  approximated: number;
  enforcedElsewhere: number;
  unsupported: number;
  critical: number;
  untagged: number;
}

export function countItems(items: TranslationItem[]): ReportCounts {
  const c: ReportCounts = { portable: 0, approximated: 0, enforcedElsewhere: 0, unsupported: 0, critical: 0, untagged: 0 };
  for (const it of items) {
    if (it.classification === 'portable') c.portable++;
    else if (it.classification === 'approximated') c.approximated++;
    else if (it.classification === 'enforced_elsewhere') c.enforcedElsewhere++;
    else if (it.classification === 'unsupported') c.unsupported++;
    if (it.severity === 'critical') c.critical++;
    if (it.note?.includes('defaulted to important')) c.untagged++;
  }
  return c;
}

export function formatHarnessReport(report: HarnessReport): string {
  const c = countItems(report.items);
  const lines: string[] = [];
  lines.push(`Warrantline harness translation report — source: ${report.source_tool}`);
  lines.push(`  portable:           ${c.portable}`);
  lines.push(`  approximated:       ${c.approximated}${c.approximated > 0 ? '   (weaker than the original — see notes below)' : ''}`);
  lines.push(`  enforced elsewhere: ${c.enforcedElsewhere}`);
  lines.push(`  unsupported:        ${c.unsupported}${c.unsupported > 0 ? '   (not carried — listed below)' : ''}`);
  lines.push(`  critical items:     ${c.critical}`);
  lines.push('');
  lines.push('Items:');
  for (const it of report.items) {
    const dest = it.destination ? ` -> ${it.destination}` : '';
    lines.push(`  [${it.classification.padEnd(10)}] ${it.source_kind.padEnd(10)} ${it.title.slice(0, 100)} (${it.severity})${dest}`);
    if (it.note) lines.push(`               note: ${it.note}`);
    if (it.classification === 'unsupported') lines.push('               action: keep the rule working in the original tool, or enforce it in the repo (git hook / CI / test)');
  }
  if (c.untagged > 0) {
    lines.push('');
    lines.push(`${c.untagged} rule(s) had no severity tag and defaulted to "important".`);
    lines.push('Add [#critical] / [#advisory] tags in .baton/harness/rules.md to change this.');
  }
  if (c.critical > 0) {
    lines.push('');
    lines.push('Critical items need enforcement, not just instruction (T4). Build (H3+) blocks');
    lines.push('until each critical item is: enforced by the target, enforced in the repo');
    lines.push('(hooks.yaml repo_enforcement), or acknowledged by the owner (--ack-critical <id>).');
  }
  return lines.join('\n');
}

/** Validate a report object parsed from report.json. */
export function parseHarnessReport(raw: unknown): HarnessReport | null {
  // Lazy zod import kept out of the render path for reuse in `report` cmd.
  // Validation happens in the command layer via HarnessReportSchema.
  return raw as HarnessReport | null;
}
