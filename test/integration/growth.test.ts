// torchpass growth — verified-work growth record and monitor (v1.5.0).
// Bailo-inspired lifecycle analytics, Torchpass-native: every metric is derived
// from the hash-chained ledger of verified work, never self-reported by workers.
//
// These tests pin the contract:
//   - zero state prints a clean empty record (exit 0)
//   - first-pass accepted task: outcome, verify_runs, first_pass=true
//   - rework then re-verify then accept: failed_runs counted, first_pass=false
//   - rejected task counted in totals
//   - worker attribution via lease_acquired
//   - --snapshot appends dated sections to project-memory/GROWTH.md (append-only)
//   - --html writes a single-file monitor to .baton/growth.html
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { createRepo, runTorchpass, setupTask, writeReport } from '../helpers.js';

let repoDir: string;
let cleanupDirs: string[] = [];

beforeEach(async () => {
  repoDir = await createRepo('growth-test-');
  cleanupDirs.push(repoDir);
});

afterEach(() => {
  for (const dir of cleanupDirs.splice(0)) {
    try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});

function writeWorkerFile(relPath: string, content = 'export const x = 1;\n'): void {
  mkdirSync(path.join(repoDir, path.dirname(relPath)), { recursive: true });
  writeFileSync(path.join(repoDir, relPath), content);
  execSync('git add -A && git commit -m "worker output"', { cwd: repoDir, stdio: 'pipe' });
}

const CHECKS = [
  // ledger.jsonl explicitly allowed: these fixtures commit referee-written
  // ledger appends (lease/verify events) between verify runs, and diff_scope
  // denies it unless the task explicitly allows it (spec TABLE 4).
  { id: 'scope', type: 'diff_scope', allow: ['src/api/**', 'project-memory/ledger.jsonl'], description: 'src/api only; ledger advances are referee-owned' },
  { id: 'behavior', type: 'file_exists', path: 'src/api/handler.ts', exists: true },
  { id: 'secrets', type: 'no_secrets' },
];

/**
 * Drive one task through the full verified lifecycle on its worker branch.
 * failFirst: verify #1 fails (behavior check — file missing), then rework,
 * refresh the report, and re-verify to ALL_PASS before accepting.
 */
async function driveTask(
  taskId: string,
  opts: { withFile?: boolean; failFirst?: boolean; worker?: string } = {},
): Promise<void> {
  await setupTask(repoDir, taskId, ['src/api/**'], CHECKS);
  const ready = runTorchpass(['task', 'ready', taskId], repoDir);
  expect(ready.code).toBe(0);
  execSync('git add -A && git commit -m "task ready"', { cwd: repoDir, stdio: 'pipe' });

  if (opts.worker) {
    const lease = runTorchpass(['lease', 'take', taskId, '--worker', opts.worker], repoDir);
    expect(lease.code).toBe(0);
  }

  execSync(`git checkout -b torchpass/${taskId}-test`, { cwd: repoDir, stdio: 'pipe' });
  if (opts.withFile) writeWorkerFile('src/api/handler.ts');
  // report_matches requires changed_files to list EVERY changed file: when the
  // fixture commits referee-written ledger appends (lease event or a previous
  // verify run), the committed ledger.jsonl must appear in the report too.
  const reportFiles = ['src/api/handler.ts', ...((opts.worker || opts.failFirst) ? ['project-memory/ledger.jsonl'] : [])];
  await writeReport(repoDir, taskId, reportFiles);

  if (opts.failFirst) {
    // First verify fails: the behavior check requires src/api/handler.ts, which
    // does not exist yet. Rework: add the file, refresh the report, re-verify.
    const first = runTorchpass(['verify', taskId], repoDir);
    expect(first.stdout).toContain('HAS_FAILURES');
    writeWorkerFile('src/api/handler.ts');
    await writeReport(repoDir, taskId, reportFiles);
  }

  const verify = runTorchpass(['verify', taskId], repoDir);
  expect(verify.code).toBe(0);
  expect(verify.stdout).toContain('ALL_PASS');
  const accept = runTorchpass(['accept', taskId], repoDir);
  expect(accept.code).toBe(0);
  expect(accept.stdout).toContain('accepted');
}

describe('torchpass growth — verified-work growth record', () => {
  it('prints a zero-state record on a fresh repo', () => {
    const r = runTorchpass(['growth'], repoDir);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('No verified work recorded yet');
    expect(r.stdout).toContain('Tasks: 0 locked');
  });

  it('counts a first-pass accepted task (outcome, first_pass, rate)', async () => {
    await driveTask('T-0001', { withFile: true });
    const r = runTorchpass(['growth'], repoDir);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('1 accepted');
    expect(r.stdout).toContain('first-pass rate: 100%');
    const j = JSON.parse(runTorchpass(['growth', '--json'], repoDir).stdout);
    expect(j.totals.locked).toBe(1);
    expect(j.totals.accepted).toBe(1);
    expect(j.tasks[0].first_pass).toBe(true);
    expect(j.tasks[0].verify_runs).toBe(1);
    expect(j.tasks[0].failed_runs).toBe(0);
    expect(j.verify.all_pass).toBe(1);
  });

  it('counts rework: failed verify run then re-verify then accept', async () => {
    await driveTask('T-0002', { failFirst: true });
    const j = JSON.parse(runTorchpass(['growth', '--json'], repoDir).stdout);
    expect(j.totals.accepted).toBe(1);
    expect(j.tasks[0].verify_runs).toBe(2);
    expect(j.tasks[0].failed_runs).toBe(1);
    expect(j.tasks[0].first_pass).toBe(false);
    expect(j.first_pass_rate).toBe(0);
    expect(j.avg_failed_runs).toBe(1);
    expect(j.verify.has_failures).toBe(1);
  });

  it('counts a rejected task and refuses to inflate the accepted totals', async () => {
    await setupTask(repoDir, 'T-0003', ['src/api/**'], CHECKS);
    const ready = runTorchpass(['task', 'ready', 'T-0003'], repoDir);
    expect(ready.code).toBe(0);
    execSync('git add -A && git commit -m "task ready"', { cwd: repoDir, stdio: 'pipe' });
    execSync('git checkout -b torchpass/T-0003-test', { cwd: repoDir, stdio: 'pipe' });
    await writeReport(repoDir, 'T-0003', ['src/api/handler.ts']);
    const v = runTorchpass(['verify', 'T-0003'], repoDir);
    expect(v.stdout).toContain('HAS_FAILURES');
    const rej = runTorchpass(['reject', 'T-0003', '--reason', 'work not done'], repoDir);
    expect(rej.code).toBe(0);

    const j = JSON.parse(runTorchpass(['growth', '--json'], repoDir).stdout);
    expect(j.totals.locked).toBe(1);
    expect(j.totals.accepted).toBe(0);
    expect(j.totals.rejected).toBe(1);
    expect(j.tasks[0].outcome).toBe('rejected');
    const t = runTorchpass(['growth'], repoDir);
    expect(t.stdout).toContain('1 rejected');
  });

  it('attributes outcomes to workers via lease_acquired', async () => {
    await driveTask('T-0004', { withFile: true, worker: 'glm5' });
    const j = JSON.parse(runTorchpass(['growth', '--json'], repoDir).stdout);
    expect(j.tasks[0].worker).toBe('glm5');
    expect(j.workers).toEqual([{ worker: 'glm5', accepted: 1, rejected: 0, failed_runs: 0 }]);
  });

  it('--snapshot appends dated, ledger-anchored sections (append-only)', async () => {
    await driveTask('T-0005', { withFile: true });
    const s1 = runTorchpass(['growth', '--snapshot'], repoDir);
    expect(s1.code).toBe(0);
    const growthPath = path.join(repoDir, 'project-memory', 'GROWTH.md');
    const text1 = readFileSync(growthPath, 'utf8');
    expect(text1).toContain('# Growth Record');
    expect(text1).toContain('Growth snapshot');
    expect(text1).toMatch(/ledger e-\d{6}/);
    expect(text1).toContain('1 accepted');

    const s2 = runTorchpass(['growth', '--snapshot'], repoDir);
    expect(s2.code).toBe(0);
    const text2 = readFileSync(growthPath, 'utf8');
    expect(text2.split('## Growth snapshot').length - 1).toBe(2);
  });

  it('--html writes a single-file monitor to .baton/growth.html', async () => {
    await driveTask('T-0006', { withFile: true });
    const r = runTorchpass(['growth', '--html'], repoDir);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('growth.html');
    const html = readFileSync(path.join(repoDir, '.baton', 'growth.html'), 'utf8');
    expect(html).toContain('Torchpass Growth');
    expect(html).toContain('First-pass rate');
    expect(html).toContain('MCP admission posture');
    expect(html).toContain('Observed MCP clients');
    expect(html).toContain('Local stdio MCP clients only');
    expect(html).toContain("default-src 'none'");
    expect(html).toContain('<svg');
  });
});
