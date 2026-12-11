// wrrntline growth — verified-work growth record (v1.5.0).
// Bailo-inspired lifecycle analytics, Warrantline-native: every metric is derived
// from the hash-chained ledger of verified work, never self-reported by workers.
// Reads only; the ledger is the single source of truth. No second store: the
// optional --snapshot appends to project-memory/GROWTH.md anchored to the
// ledger head event id, so tamper-evidence comes from the chain it points into.
import { readLedger } from '../services/ledger.js';
import type { LedgerEvent } from '../core/schemas.js';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface TaskGrowth {
  task: string;
  outcome: 'accepted' | 'rejected' | 'escalated' | 'open';
  verify_runs: number;
  failed_runs: number;
  first_pass: boolean;
  worker: string | null;
  locked_at: string | null;
  closed_at: string | null;
  claims_filed: number;
}

export interface WeekBucket { week: string; accepted: number; failed_runs: number }
export interface WorkerStat { worker: string; accepted: number; rejected: number; failed_runs: number }

export interface Growth {
  head_event_id: string;
  head_ts: string;
  totals: { locked: number; accepted: number; rejected: number; escalated: number; open: number };
  first_pass_rate: number;
  avg_failed_runs: number;
  verify: { runs: number; all_pass: number; has_failures: number; incomplete: number };
  checks: { pass: number; fail: number; skip: number };
  claims: { filed: number; verified: number; failed: number; stale: number };
  report_gaps: number;
  decisions_accepted: number;
  escalations: number;
  weeks: WeekBucket[];
  workers: WorkerStat[];
  tasks: TaskGrowth[];
}

function isoWeek(ts: string): string {
  const d = new Date(ts);
  if (isNaN(d.getTime())) return 'unknown';
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const week = 1 + Math.round((t.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export async function computeGrowth(repoRoot: string): Promise<Growth> {
  const { events } = await readLedger(repoRoot);
  const tasks = new Map<string, TaskGrowth>();
  const workerByTask = new Map<string, string>();
  const weeks = new Map<string, WeekBucket>();
  const growth: Growth = {
    head_event_id: '', head_ts: '',
    totals: { locked: 0, accepted: 0, rejected: 0, escalated: 0, open: 0 },
    first_pass_rate: 0, avg_failed_runs: 0,
    verify: { runs: 0, all_pass: 0, has_failures: 0, incomplete: 0 },
    checks: { pass: 0, fail: 0, skip: 0 },
    claims: { filed: 0, verified: 0, failed: 0, stale: 0 },
    report_gaps: 0, decisions_accepted: 0, escalations: 0,
    weeks: [], workers: [], tasks: [],
  };

  const ensure = (task: string): TaskGrowth => {
    let tg = tasks.get(task);
    if (!tg) {
      tg = { task, outcome: 'open', verify_runs: 0, failed_runs: 0, first_pass: false, worker: null, locked_at: null, closed_at: null, claims_filed: 0 };
      tasks.set(task, tg);
    }
    return tg;
  };
  const bucket = (ts: string): WeekBucket => {
    const week = isoWeek(ts);
    let wb = weeks.get(week);
    if (!wb) { wb = { week, accepted: 0, failed_runs: 0 }; weeks.set(week, wb); }
    return wb;
  };

  for (const e of events as LedgerEvent[]) {
    growth.head_event_id = e.id;
    growth.head_ts = e.ts;
    if ('task' in e) {
      const tg = ensure(e.task);
      if (e.type === 'task_locked') tg.locked_at = e.ts;
      else if (e.type === 'lease_acquired') workerByTask.set(e.task, e.worker);
      else if (e.type === 'verify_run') {
        tg.verify_runs++;
        growth.verify.runs++;
        growth.verify[e.verdict]++;
        if (e.verdict !== 'all_pass') { tg.failed_runs++; bucket(e.ts).failed_runs++; }
      }
      else if (e.type === 'claim') { tg.claims_filed++; growth.claims.filed++; }
      else if (e.type === 'check_result') growth.checks[e.result]++;
      else if (e.type === 'report_checked') growth.report_gaps += e.missing_in_report.length + e.extra_in_report.length;
      else if (e.type === 'accepted') { tg.outcome = 'accepted'; tg.closed_at = e.ts; bucket(e.ts).accepted++; }
      else if (e.type === 'rejected') { tg.outcome = 'rejected'; tg.closed_at = e.ts; }
      else if (e.type === 'escalated') growth.escalations++;
    }
    else if (e.type === 'claim_status') growth.claims[e.status]++;
    else if (e.type === 'decision_status' && e.to === 'accepted') growth.decisions_accepted++;
  }

  const list = [...tasks.values()];
  for (const tg of list) {
    tg.worker = workerByTask.get(tg.task) ?? null;
    tg.first_pass = tg.outcome === 'accepted' && tg.failed_runs === 0;
    const acc = tg.outcome === 'accepted';
    const rej = tg.outcome === 'rejected';
    growth.totals.locked++;
    if (acc) growth.totals.accepted++;
    if (rej) growth.totals.rejected++;
    if (tg.outcome === 'open') growth.totals.open++;
  }
  growth.totals.escalated = growth.escalations;
  const accepted = list.filter(t => t.outcome === 'accepted');
  if (accepted.length > 0) {
    growth.first_pass_rate = accepted.filter(t => t.first_pass).length / accepted.length;
    growth.avg_failed_runs = accepted.reduce((s, t) => s + t.failed_runs, 0) / accepted.length;
  }
  const workers = new Map<string, WorkerStat>();
  for (const tg of list) {
    if (!tg.worker) continue;
    let ws = workers.get(tg.worker);
    if (!ws) { ws = { worker: tg.worker, accepted: 0, rejected: 0, failed_runs: 0 }; workers.set(tg.worker, ws); }
    if (tg.outcome === 'accepted') ws.accepted++;
    if (tg.outcome === 'rejected') ws.rejected++;
    ws.failed_runs += tg.failed_runs;
  }
  growth.tasks = list.sort((a, b) => a.task.localeCompare(b.task));
  growth.weeks = [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week));
  growth.workers = [...workers.values()].sort((a, b) => b.accepted - a.accepted || a.worker.localeCompare(b.worker));
  return growth;
}

const pct = (rate: number): string => `${Math.round(rate * 100)}%`;

export function formatGrowthText(g: Growth): string {
  if (g.totals.locked === 0) {
    return [
      'No verified work recorded yet.',
      'Tasks: 0 locked | 0 accepted | 0 rejected | 0 open',
      '',
      'As workers complete locked tasks, this record tracks outcomes,',
      'first-pass rate, rework depth and per-worker stats from the ledger.',
    ].join('\n');
  }
  const lines = [
    `Warrantline Growth — verified-work record (ledger ${g.head_event_id}, ${g.head_ts})`,
    '',
    `Tasks: ${g.totals.locked} locked | ${g.totals.accepted} accepted | ${g.totals.rejected} rejected | ${g.totals.open} open`,
    `first-pass rate: ${pct(g.first_pass_rate)} | avg failed verify runs per accepted task: ${g.avg_failed_runs.toFixed(1)}`,
    `Verify runs: ${g.verify.runs} (${g.verify.all_pass} all_pass / ${g.verify.has_failures} has_failures / ${g.verify.incomplete} incomplete)`,
    `Check results: ${g.checks.pass} pass / ${g.checks.fail} fail / ${g.checks.skip} skip`,
    `Claims: ${g.claims.filed} filed | ${g.claims.verified} verified / ${g.claims.failed} failed / ${g.claims.stale} stale`,
    `Report gaps (missing + extra vs changed files): ${g.report_gaps}`,
    `Decisions accepted: ${g.decisions_accepted} | escalations: ${g.escalations}`,
  ];
  if (g.workers.length > 0) {
    lines.push('', 'Workers (lease-attributed):');
    for (const w of g.workers) lines.push(`  ${w.worker}: ${w.accepted} accepted, ${w.rejected} rejected, ${w.failed_runs} failed verify runs`);
  }
  lines.push('', 'Week        accepted  failed-verifies');
  for (const wb of g.weeks) lines.push(`${wb.week}    ${String(wb.accepted).padEnd(9)} ${wb.failed_runs}`);
  return lines.join('\n');
}

export async function snapshotGrowth(repoRoot: string, g: Growth): Promise<string> {
  const growthPath = path.join(repoRoot, 'project-memory', 'GROWTH.md');
  let existing = '';
  try { existing = await readFile(growthPath, 'utf8'); } catch { /* first snapshot */ }
  const header = existing
    ? ''
    : '# Growth Record\n\nAppend-only snapshots of verified-work growth. Each snapshot is anchored to the ledger head event id (e-NNNNNN); tamper-evidence comes from the hash chain it points into. Never edit past sections.\n\n';
  const section = [
    `## Growth snapshot — ${new Date().toISOString()} (ledger ${g.head_event_id || 'empty'})`,
    '',
    `- Tasks: ${g.totals.locked} locked | ${g.totals.accepted} accepted | ${g.totals.rejected} rejected | ${g.totals.open} open`,
    `- first-pass rate: ${pct(g.first_pass_rate)} | avg failed verify runs: ${g.avg_failed_runs.toFixed(1)}`,
    `- Verify runs: ${g.verify.runs} (${g.verify.all_pass} all_pass / ${g.verify.has_failures} has_failures / ${g.verify.incomplete} incomplete)`,
    `- Claims: ${g.claims.filed} filed, ${g.claims.verified} verified | report gaps: ${g.report_gaps}`,
    `- Decisions accepted: ${g.decisions_accepted} | escalations: ${g.escalations}`,
    '',
  ].join('\n');
  await writeFile(growthPath, header + existing + section, 'utf8');
  return growthPath;
}
