// Phase H (H3) — T4 severity gate + T3 fallback ladder accounting.
//
// `advisory`: approximation is acceptable.
// `important`: approximation allowed, flagged in the report.
// `critical`: CANNOT rest on instruction alone. A critical item must be
//   resolved by one of:
//     native   — the target tool natively enforces it (only hooks on
//                targets with native hooks);
//     repo     — enforced inside the repo: hooks.yaml repo_enforcement, or a
//                critical rule carrying (enforced-by: ...);
//     owner_ack— the owner ran build with --ack-critical <id> (recorded in
//                the manifest).
//   Otherwise build FAILS (S1, S4). Nothing is dropped silently.

import type { CanonicalHarness } from './canonical.js';
import type { TargetSpec } from './types.js';

export type Enforcement = 'native' | 'repo' | 'owner_ack';

export interface CriticalItem {
  id: string;
  kind: 'rule' | 'hook';
  title: string;
  /** 'unresolved' when none of the three resolutions apply. */
  resolution: Enforcement | 'unresolved';
  detail: string;
}

/**
 * Collect critical items from the canonical harness and resolve their
 * enforcement status for the given target.
 */
export function collectCriticalItems(
  canonical: CanonicalHarness,
  spec: TargetSpec | undefined,
  acks: Record<string, { at: string }> | undefined,
): CriticalItem[] {
  const items: CriticalItem[] = [];

  // Critical rules — instructions alone are never enough (T4).
  for (const [idx, r] of (canonical.rules ?? []).entries()) {
    if (r.severity !== 'critical') continue;
    const id = `rule-${String(idx + 1).padStart(3, '0')}`;
    if (r.enforcedBy) {
      items.push({ id, kind: 'rule', title: r.text, resolution: 'repo', detail: `enforced-by: ${r.enforcedBy}` });
    } else if (acks?.[id]) {
      items.push({ id, kind: 'rule', title: r.text, resolution: 'owner_ack', detail: `acknowledged at ${acks[id].at}` });
    } else {
      items.push({
        id, kind: 'rule', title: r.text, resolution: 'unresolved',
        detail: 'critical rule carried as instruction only — add (enforced-by: ...) in rules.md, a repo_enforcement hook, or run build with --ack-critical ' + id,
      });
    }
  }

  // Critical hooks.
  for (const [event, entries] of Object.entries(canonical.hooks?.events ?? {})) {
    for (const h of entries) {
      if (h.severity !== 'critical') continue;
      const id = `hook-${event}/${h.id}`;
      const nativeOk = !!spec && spec.native.hooks;
      if (h.repo_enforcement) {
        items.push({ id, kind: 'hook', title: `${event}: ${h.run}`, resolution: 'repo', detail: `repo_enforcement: ${h.repo_enforcement}` });
      } else if (nativeOk) {
        items.push({ id, kind: 'hook', title: `${event}: ${h.run}`, resolution: 'native', detail: `${spec.tool} enforces ${event} hooks natively` });
      } else if (acks?.[id]) {
        items.push({ id, kind: 'hook', title: `${event}: ${h.run}`, resolution: 'owner_ack', detail: `acknowledged at ${acks[id].at}` });
      } else {
        items.push({
          id, kind: 'hook', title: `${event}: ${h.run}`, resolution: 'unresolved',
          detail: `critical ${event} hook has no native enforcement on ${spec?.tool ?? 'target'} — set repo_enforcement in hooks.yaml or run build with --ack-critical "${id}"`,
        });
      }
    }
  }

  return items;
}

/** Number of times each T3 ladder step was used for this target. */
export interface FallbackSummary {
  native: number;
  approximated: number;
  enforcedElsewhere: number;
  unsupported: number;
}

/**
 * The fallback ladder for a target, applied to canonical content:
 *  - hooks on a target without native hooks → approximated (instruction in the
 *    rules file) or enforced elsewhere when repo_enforcement is set;
 *  - permissions on a target with approximated permission support → approximated;
 *  - capabilities that cannot be expressed at all → unsupported.
 */
export function fallbackSummary(canonical: CanonicalHarness, spec: TargetSpec): FallbackSummary {
  const s: FallbackSummary = { native: 0, approximated: 0, enforcedElsewhere: 0, unsupported: 0 };
  const hookEntries = Object.values(canonical.hooks?.events ?? {}).flat();
  for (const h of hookEntries) {
    if (spec.native.hooks) s.native++;
    else if (h.repo_enforcement) s.enforcedElsewhere++;
    else s.approximated++;
  }
  if ((canonical.permissions?.rules?.length ?? 0) > 0 || canonical.permissions?.defaults) {
    if (spec.native.permissions === 'native') s.native++;
    else if (spec.native.permissions === 'approximated') s.approximated++;
    else s.unsupported++;
  }
  for (const _a of canonical.agents) {
    void _a;
    if (spec.native.agents) s.native++;
    else s.approximated++;
  }
  return s;
}
