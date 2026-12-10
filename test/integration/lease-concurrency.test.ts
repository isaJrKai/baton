import { describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { leaseTake } from '../../src/commands/lease.js';
import { readLedger } from '../../src/services/ledger.js';

function git(cwd: string, ...args: string[]): void {
  execFileSync('git', args, { cwd, stdio: 'ignore' });
}

async function makeRepo(): Promise<string> {
  const repo = await mkdtemp(path.join(tmpdir(), 'torchpass-lease-race-'));
  await mkdir(path.join(repo, '.baton'), { recursive: true });
  await mkdir(path.join(repo, 'project-memory/tasks'), { recursive: true });
  await writeFile(path.join(repo, '.baton/policy.yml'), 'baton_version: 1\ndefault_branch: main\n');
  await writeFile(path.join(repo, 'README.md'), 'test\n');
  for (const id of ['T-0001', 'T-0002']) {
    await writeFile(path.join(repo, 'project-memory/tasks', id + '.md'),
      [
        '---',
        'baton_version: 1',
        'id: ' + id,
        'title: Lease race task',
        'touches:',
        '  - src/**',
        'checks:',
        '  - id: readme',
        '    type: file_exists',
        '    path: README.md',
        '---',
        '',
      ].join('\n'));
  }
  git(repo, 'init', '-b', 'main');
  git(repo, 'config', 'user.email', 'test@torchpass.local');
  git(repo, 'config', 'user.name', 'Torchpass Test');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-m', 'initial fixture');
  return repo;
}

describe('lease acquisition transaction', () => {
  it('allows only one concurrent lease for overlapping areas', async () => {
    const repo = await makeRepo();
    try {
      const outcomes = await Promise.allSettled([
        leaseTake(repo, 'T-0001', { worker: 'worker-a', ttlMinutes: 30 }),
        leaseTake(repo, 'T-0002', { worker: 'worker-b', ttlMinutes: 30 }),
      ]);
      expect(outcomes.filter(x => x.status === 'fulfilled')).toHaveLength(1);
      expect(outcomes.filter(x => x.status === 'rejected')).toHaveLength(1);
      const { events } = await readLedger(repo);
      expect(events.filter(e => e.type === 'lease_acquired')).toHaveLength(1);
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });

  it('rejects TTL values outside the bounded integer range', async () => {
    const repo = await makeRepo();
    try {
      await expect(leaseTake(repo, 'T-0001', { worker: 'worker-a', ttlMinutes: 0 }))
        .rejects.toThrow(/integer between 1 and 1440/);
      await expect(leaseTake(repo, 'T-0001', { worker: 'worker-a', ttlMinutes: 1441 }))
        .rejects.toThrow(/integer between 1 and 1440/);
      await expect(leaseTake(repo, 'T-0001', { worker: 'worker-a', ttlMinutes: 1.5 }))
        .rejects.toThrow(/integer between 1 and 1440/);
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });
});
