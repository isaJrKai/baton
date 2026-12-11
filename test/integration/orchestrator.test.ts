// v1.3 integration: orchestrator core.
// - torchpass next: deterministic scheduling with dependency + area-conflict rules
// - torchpass reject x2: automatic escalation
// - torchpass done: Definition of Done gate (exit 1 while work pending)
// - torchpass workers: reputation derived from report front matter + ledger
// - full lifecycle: ready -> packet -> worker branch -> verify -> accept -> done exits 0
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';

import { cliRunner } from '../helpers.js';
const CLI_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');

function runTorchpass(args: string[], cwd: string): { stdout: string; stderr: string; code: number } {
  const ledgerWriteCommands = new Set(['verify', 'accept', 'reject', 'packet', 'report-check', 'decide']);
  const ledgerWriteTaskSubs = new Set(['ready', 'block', 'unblock', 'unlock']);
  let isLedgerWrite = false;
  if (args.length > 0 && ledgerWriteCommands.has(args[0] ?? '')) isLedgerWrite = true;
  if (args.length > 1 && args[0] === 'task' && ledgerWriteTaskSubs.has(args[1] ?? '')) isLedgerWrite = true;
  const needsAllowWeak = args.length > 1 && args[0] === 'task' && args[1] === 'ready' && !args.includes('--allow-weak');
  const finalArgs = [
    ...args,
    ...(isLedgerWrite ? ['--allow-branch'] : []),
    ...(needsAllowWeak ? ['--allow-weak', 'test allows weak checks'] : []),
  ];
  const quotedArgs = finalArgs.map(a => a.includes(' ') ? `"${a}"` : a);
  try {
    const stdout = execSync(`${cliRunner()} ${quotedArgs.join(' ')}`, {
      cwd, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 30000,
    });
    return { stdout, stderr: '', code: 0 };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; status?: number };
    return { stdout: e.stdout ?? '', stderr: e.stderr ?? '', code: e.status ?? 1 };
  }
}

async function makeTempRepo(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'torchpass-orch-'));
  execSync('git init -b main', { cwd: dir, stdio: 'pipe' });
  execSync('git config user.email test@torchpass.local', { cwd: dir, stdio: 'pipe' });
  execSync('git config user.name "Torchpass Test"', { cwd: dir, stdio: 'pipe' });
  await writeFile(path.join(dir, 'README.md'), '# test\n');
  execSync('git add -A && git commit -m "init"', { cwd: dir, stdio: 'pipe' });
  return dir;
}

async function setupTask(
  repoDir: string,
  taskId: string,
  touches: string[],
  dependsOn: string[] = [],
): Promise<void> {
  const fm = [
    '---',
    'baton_version: 1',
    `id: ${taskId}`,
    `title: "Task ${taskId}"`,
    `touches: [${touches.map(t => `"${t}"`).join(', ')}]`,
    'reads: []',
    'decisions: []',
    'non_goals: []',
    ...(dependsOn.length > 0 ? [`depends_on: [${dependsOn.map(d => `"${d}"`).join(', ')}]`] : []),
    'checks:',
    `  - { id: scope, type: diff_scope, allow: [${touches.map(t => `"${t}"`).join(', ')}], description: "only task area may change" }`,
    '  - { id: secrets, type: no_secrets }',
    '---',
    '',
    '## Objective',
    '',
    '## Definition of done',
    '',
  ].join('\n');
  await mkdir(path.join(repoDir, 'project-memory/tasks'), { recursive: true });
  await writeFile(path.join(repoDir, 'project-memory/tasks', `${taskId}.md`), fm);
}

async function makeWorkerBranchWithReport(
  repoDir: string,
  taskId: string,
  slug: string,
  workerName: string,
  dirName: string,
): Promise<string> {
  execSync(`git checkout -b torchpass/${taskId}-${slug}`, { cwd: repoDir, stdio: 'pipe' });
  await mkdir(path.join(repoDir, dirName), { recursive: true });
  await writeFile(path.join(repoDir, dirName, 'impl.ts'), `// ${taskId} implementation\nexport const ok = true;\n`);

  const baseCommit = execSync('git rev-parse main', { cwd: repoDir, encoding: 'utf8' }).trim();
  execSync('git add -A && git commit -m "worker output"', { cwd: repoDir, stdio: 'pipe' });
  const codeHead = execSync('git rev-parse HEAD', { cwd: repoDir, encoding: 'utf8' }).trim();

  // Report head_commit points at the worker-output commit; the report commit itself
  // sits on top (check-engine accepts ancestors of the verified head).
  await mkdir(path.join(repoDir, 'project-memory/reports'), { recursive: true });
  const reportText = [
    '---',
    'baton_version: 1',
    `task: ${taskId}`,
    `worker: ${workerName}`,
    `branch: torchpass/${taskId}-${slug}`,
    `base_commit: ${baseCommit}`,
    `head_commit: ${codeHead}`,
    'claims:',
    `  - statement: "${taskId} implemented and committed"`,
    'changed_files:',
    `  - ${dirName}/impl.ts`,
    '---',
    '',
    '## Report',
    '',
    'Done.',
    '',
  ].join('\n');
  await writeFile(path.join(repoDir, 'project-memory/reports', `R-${slug}.md`), reportText);
  execSync('git add -A && git commit -m "report"', { cwd: repoDir, stdio: 'pipe' });
  const head = execSync('git rev-parse HEAD', { cwd: repoDir, encoding: 'utf8' }).trim();
  execSync('git checkout main', { cwd: repoDir, stdio: 'pipe' });
  execSync(`git checkout torchpass/${taskId}-${slug} -- project-memory/reports/R-${slug}.md`, { cwd: repoDir, stdio: 'pipe' });
  return head;
}

describe('v1.3 orchestrator core', () => {
  let repoDir: string;

  beforeEach(async () => {
    repoDir = await makeTempRepo();
    runTorchpass(['init'], repoDir);
  });

  afterEach(async () => {
    await rm(repoDir, { recursive: true, force: true });
  });

  it('next schedules ready tasks in order and skips area-conflicted ones', async () => {
    await setupTask(repoDir, 'T-0001', ['src/api/**']);
    await setupTask(repoDir, 'T-0002', ['src/web/**']);
    execSync('git add -A && git commit -m "tasks"', { cwd: repoDir, stdio: 'pipe' });
    runTorchpass(['task', 'ready', 'T-0001'], repoDir);
    runTorchpass(['task', 'ready', 'T-0002'], repoDir);
    execSync('git add -A && git commit -m "ready"', { cwd: repoDir, stdio: 'pipe' });

    const n1 = runTorchpass(['next'], repoDir);
    expect(n1.code).toBe(0);
    expect(n1.stdout).toContain('NEXT: T-0001');

    // Dispatch T-0001 (packet issue -> assigned -> its area is reserved)
    runTorchpass(['packet', 'T-0001'], repoDir);
    execSync('git add -A && git commit -m "packet"', { cwd: repoDir, stdio: 'pipe' });

    const n2 = runTorchpass(['next'], repoDir);
    expect(n2.code).toBe(0);
    expect(n2.stdout).toContain('NEXT: T-0002');
    expect(n2.stdout).toContain('T-0001'); // in-flight listing
  });

  it('next respects dependencies and reports blockers', async () => {
    await setupTask(repoDir, 'T-0001', ['src/api/**']);
    await setupTask(repoDir, 'T-0002', ['src/web/**'], ['T-0001']);
    execSync('git add -A && git commit -m "tasks"', { cwd: repoDir, stdio: 'pipe' });
    runTorchpass(['task', 'ready', 'T-0001'], repoDir);
    runTorchpass(['task', 'ready', 'T-0002'], repoDir);
    execSync('git add -A && git commit -m "ready"', { cwd: repoDir, stdio: 'pipe' });

    // Dispatch T-0001 — T-0002 has no overlap but depends on T-0001 (not done)
    runTorchpass(['packet', 'T-0001'], repoDir);
    execSync('git add -A && git commit -m "packet"', { cwd: repoDir, stdio: 'pipe' });

    const n = runTorchpass(['next'], repoDir);
    expect(n.code).toBe(1); // nothing eligible
    expect(n.stdout).toContain('No eligible task right now');
    expect(n.stdout).toContain('Waiting on dependencies');
    expect(n.stdout).toContain('T-0002');
  });

  it('two rejections escalate the task; done reports it', async () => {
    await setupTask(repoDir, 'T-0001', ['src/api/**']);
    execSync('git add -A && git commit -m "task"', { cwd: repoDir, stdio: 'pipe' });
    runTorchpass(['task', 'ready', 'T-0001'], repoDir);
    execSync('git add -A && git commit -m "ready"', { cwd: repoDir, stdio: 'pipe' });

    // reject requires ledger-known task — the task is locked (ready), fine
    const r1 = runTorchpass(['reject', 'T-0001', '--reason', 'scope creep'], repoDir);
    expect(r1.code).toBe(0);
    expect(r1.stdout).not.toContain('ESCALATED');

    const r2 = runTorchpass(['reject', 'T-0001', '--reason', 'tests still failing'], repoDir);
    expect(r2.code).toBe(0);
    expect(r2.stdout).toContain('ESCALATED');
    expect(r2.stdout).toContain('2 rejections');

    const d = runTorchpass(['done'], repoDir);
    expect(d.code).toBe(1);
    expect(d.stdout).toContain('NOT DONE');
    expect(d.stdout).toContain('ESCALATED');
    expect(d.stdout).toContain('T-0001');

    const dl = runTorchpass(['task', 'list'], repoDir);
    expect(dl.stdout).toContain('rejected');
  });

  it('workers derives reputation from report front matter + ledger outcomes', async () => {
    await setupTask(repoDir, 'T-0001', ['src/api/**']);
    execSync('git add -A && git commit -m "task"', { cwd: repoDir, stdio: 'pipe' });
    runTorchpass(['task', 'ready', 'T-0001'], repoDir);
    execSync('git add -A && git commit -m "ready"', { cwd: repoDir, stdio: 'pipe' });

    // Worker A does the work, verify passes, accepted
    const head = await makeWorkerBranchWithReport(repoDir, 'T-0001', '0001', 'alpha-agent', 'src/api');
    const v = runTorchpass(['verify', 'T-0001', '--branch', 'torchpass/T-0001-0001', '--head', head, '--yes'], repoDir);
    expect(v.code).toBe(0);
    const a = runTorchpass(['accept', 'T-0001'], repoDir);
    expect(a.code).toBe(0);

    const w = runTorchpass(['workers'], repoDir);
    expect(w.code).toBe(0);
    expect(w.stdout).toContain('alpha-agent');
    expect(w.stdout).toContain('accepted 1');

    // done should now be satisfied (only task, accepted; doctor clean)
    const d = runTorchpass(['done'], repoDir);
    expect(d.code).toBe(0);
    expect(d.stdout).toContain('WARRANTLINE: DONE');
  });

  it('done fails G1 on a fresh repo (no tasks defined, exit 1)', () => {
    const d = runTorchpass(['done'], repoDir);
    expect(d.code).toBe(1);
    expect(d.stdout).toContain('WARRANTLINE: NOT DONE');
    expect(d.stdout).toContain('G1');
  });
});
