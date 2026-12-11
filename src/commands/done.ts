// v1.3.0 — wrrntline done: the computable definition of "the work is complete".
//
// This is the orchestrator's terminal signal. Completion is not a feeling, it
// is a checklist over the ledger and the repo:
//
//   G1. Every task file ends in status done (replayed from ledger).
//       Draft/ready/assigned/in_review/needs_work/blocked/rejected = fail.
//       A rejected task only passes if it carries a follow-up that is done.
//   G2. Zero stale verified claims (stale --dry-run equivalent).
//   G3. Zero unacknowledged conflicts (decision + claim conflicts).
//   G4. doctor reports zero errors (structural integrity).
//   G5. No decisions left in proposed state.
//   G6. project-memory/STATE.md exists and is within the 60-line budget
//       (warning-level in doctor; here it is a hard gate).
//
// Read-only: writes nothing to the ledger. Exit 0 = done, exit 1 = not done.
// --json for the orchestrator to consume programmatically.

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import * as yaml from 'yaml';
import { readLedger } from '../services/ledger.js';
import { replay } from '../core/ledger-replay.js';
import { doctor } from './doctor.js';
import { stale } from './stale.js';
import { conflicts } from './conflicts.js';

export interface DoneGate {
  id: string;
  label: string;
  pass: boolean;
  status: 'pass' | 'fail' | 'skipped' | 'not_applicable' | 'unavailable';
  required: boolean;
  detail: string;
}

export interface DoneResult {
  done: boolean;
  gates: DoneGate[];
}

function parseFrontMatter(text: string): Record<string, unknown> {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('front matter not found');
  return yaml.parse(m[1] ?? '') as Record<string, unknown>;
}

export async function done(repoRoot: string): Promise<DoneResult> {
  const gates: (Omit<DoneGate, 'status' | 'required'> & Partial<Pick<DoneGate, 'status' | 'required'>>)[] = [];

  // ---- G1: all tasks done ----
  const { events } = await readLedger(repoRoot);
  const state = replay(events);

  // Enumerate task files (a task that was never locked is still draft — fail).
  let taskFiles: string[] = [];
  try {
    taskFiles = (await readdir(path.join(repoRoot, 'project-memory/tasks'))).filter(f => f.endsWith('.md'));
  } catch { taskFiles = []; }

  const offenders: string[] = [];
  for (const f of taskFiles) {
    const taskId = f.replace(/\.md$/, '');
    const t = state.tasks.get(taskId);
    if (!t) {
      offenders.push(`${taskId} (draft — never locked)`);
      continue;
    }
    if (t.status === 'done') continue;
    if (t.status === 'rejected' && t.followUpTask) {
      const fu = state.tasks.get(t.followUpTask);
      if (fu?.status === 'done') continue;
      offenders.push(`${taskId} (rejected, follow-up ${t.followUpTask} not done${t.escalated ? ', ESCALATED' : ''})`);
      continue;
    }
    offenders.push(`${taskId} (${t.status}${t.escalated ? ', ESCALATED' : ''})`);
  }
  // Tasks known only to the ledger but whose file was deleted also fail.
  for (const [taskId, t] of state.tasks) {
    if (!taskFiles.includes(`${taskId}.md`)) {
      offenders.push(`${taskId} (${t.status}, task file missing)`);
    }
  }
  gates.push({
    id: 'G1',
    label: 'All tasks done',
    pass: offenders.length === 0 && taskFiles.length > 0,
    detail: offenders.length === 0
      ? `${taskFiles.length} task(s), all done`
      : offenders.join('; '),
  });

  // ---- G2: zero stale claims (dry-run) ----
  const staleResult = await stale(repoRoot, { dryRun: true });
  gates.push({
    id: 'G2',
    label: 'Zero stale verified claims',
    pass: staleResult.staleClaims.length === 0,
    detail: `${staleResult.totalChecked} checked, ${staleResult.staleClaims.length} stale`,
  });

  // ---- G3: zero unacknowledged conflicts ----
  const conflictResult = await conflicts(repoRoot, {});
  const unresolved = [
    ...conflictResult.decisionConflicts.filter(c => !c.acknowledged),
    ...conflictResult.claimConflicts.filter(c => !c.acknowledged),
  ];
  gates.push({
    id: 'G3',
    label: 'Zero unacknowledged conflicts',
    pass: unresolved.length === 0,
    detail: unresolved.length === 0
      ? 'no conflicts'
      : unresolved.map(c => (c as { key: string }).key).join(', '),
  });

  // ---- G4: doctor clean (errors only) ----
  const doctorResult = await doctor(repoRoot);
  const doctorErrors = doctorResult.findings.filter(f => f.level === 'error');
  gates.push({
    id: 'G4',
    label: 'doctor reports no errors',
    pass: !doctorResult.hasErrors,
    detail: doctorErrors.length === 0
      ? `${doctorResult.findings.filter(f => f.level === 'warning').length} warning(s)`
      : doctorErrors.map(e => `${e.code}: ${e.message}`).join('; ').slice(0, 300),
  });

  // ---- G5: no proposed decisions ----
  let decisionFiles: string[] = [];
  try {
    decisionFiles = (await readdir(path.join(repoRoot, 'project-memory/decisions'))).filter(f => f.endsWith('.md'));
  } catch { decisionFiles = []; }
  const proposed: string[] = [];
  for (const f of decisionFiles) {
    try {
      const text = await readFile(path.join(repoRoot, 'project-memory/decisions', f), 'utf8');
      const fm = parseFrontMatter(text);
      if (fm.status === 'proposed') proposed.push(String(fm.id ?? f));
    } catch { /* malformed handled by doctor */ }
  }
  gates.push({
    id: 'G5',
    label: 'No decisions left proposed',
    pass: proposed.length === 0,
    detail: proposed.length === 0 ? `${decisionFiles.length} decision(s) resolved` : proposed.join(', '),
  });

  // ---- G6: STATE.md present and within budget ----
  let stateMd = '';
  try {
    stateMd = await readFile(path.join(repoRoot, 'project-memory/STATE.md'), 'utf8');
  } catch { /* missing */ }
  const stateLines = stateMd ? stateMd.split('\n').length : 0;
  gates.push({
    id: 'G6',
    label: 'STATE.md present and <= 60 lines',
    pass: stateLines > 0 && stateLines <= 60,
    detail: stateLines === 0 ? 'STATE.md missing' : `${stateLines} lines`,
  });

  // ---- G7 (v1.3 orchestrator): no escalated tasks awaiting human review ----
  // A task rejected twice or more carries an `escalated` ledger event and is
  // excluded from auto-dispatch until a human decides its fate.
  const escalatedTasks: string[] = [];
  for (const [taskId, t] of state.tasks) {
    if (t.escalated) escalatedTasks.push(taskId);
  }
  gates.push({
    id: 'G7',
    label: 'No escalated tasks (2+ rejections) awaiting review',
    pass: escalatedTasks.length === 0,
    detail: escalatedTasks.length === 0
      ? 'no escalated tasks'
      : `${escalatedTasks.sort().join(', ')} — human decision required`,
  });

  // ---- G8 (Phase H5 §7): high-risk tasks carry verification records ----
  // Defense in depth: `wrrntline accept` enforces this at accept time when
  // harness_adapter is ON; G8 re-checks every high-risk task at closeout.
  // Flag OFF → the gate passes with an honest detail line (phase disabled).
  {
    const { harnessEnabled } = await import('../harness/flag.js');
    const { riskFromFrontMatter, checkVerificationRecord } = await import('../harness/verify-record.js');
    if (await harnessEnabled(repoRoot)) {
      const highRiskMissing: string[] = [];
      let highRiskCount = 0;
      for (const f of taskFiles) {
        const taskId = f.replace(/\.md$/, '');
        let fm: Record<string, unknown>;
        try {
          const text = await readFile(path.join(repoRoot, 'project-memory/tasks', f), 'utf8');
          fm = parseFrontMatter(text);
        } catch (error) {
          // If risk cannot be determined, do not silently omit the task from G8.
          highRiskMissing.push(`${taskId} (cannot determine task risk: ${error instanceof Error ? error.message : String(error)})`);
          continue;
        }
        if (riskFromFrontMatter(fm) !== 'high') continue;
        highRiskCount++;
        const taskState = state.tasks.get(taskId);
        if (!taskState?.latestVerifyHead || taskState.latestVerifyVerdict !== 'all_pass') {
          highRiskMissing.push(`${taskId} (latest Warrantline verification is missing or did not pass)`);
          continue;
        }
        const check = await checkVerificationRecord(repoRoot, taskId, taskState.latestVerifyHead);
        if (!check.ok) highRiskMissing.push(`${taskId} (${check.reason?.slice(0, 160)})`);
      }
      gates.push({
        id: 'G8',
        label: 'High-risk reviews match successful verified commits',
        pass: highRiskMissing.length === 0,
        detail: highRiskMissing.length > 0
          ? highRiskMissing.join('; ')
          : highRiskCount === 0
            ? 'no high-risk tasks'
            : `${highRiskCount} high-risk task(s), all verified`,
      });
    } else {
      gates.push({
        id: 'G8',
        label: 'High-risk reviews match successful verified commits',
        pass: false,
        status: 'skipped',
        required: false,
        detail: 'harness_adapter OFF — gate skipped (enable: wrrntline harness enable)',
      });
    }
  }

  const normalizedGates: DoneGate[] = gates.map(g => ({
    ...g,
    status: g.status ?? (g.pass ? 'pass' : 'fail'),
    required: g.required ?? true,
  }));
  return {
    done: normalizedGates.every(g => !g.required || g.status === 'pass'),
    gates: normalizedGates,
  };
}

export function formatDoneOutput(result: DoneResult): string {
  const lines: string[] = [];
  lines.push(result.done ? 'WARRANTLINE: DONE' : 'WARRANTLINE: NOT DONE');
  lines.push('');
  for (const g of result.gates) {
    const marker = g.status === 'pass' ? 'PASS'
      : g.status === 'fail' ? 'FAIL'
        : g.status === 'skipped' ? 'SKIP'
          : g.status === 'not_applicable' ? 'N/A' : 'UNAVAILABLE';
    lines.push(`  [${marker}] ${g.id} ${g.label}`);
    lines.push(`         ${g.detail}`);
  }
  if (!result.done) {
    lines.push('');
    lines.push('Complete the failing gates, then re-run wrrntline done.');
  }
  return lines.join('\n');
}
