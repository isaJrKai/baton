import { describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { appendLedger } from '../../src/io/ledger-file.js';
import { workers } from '../../src/commands/workers.js';

describe('worker verification metrics', () => {
  it('counts failed runs separately from affected tasks', async () => {
    const repo = await mkdtemp(path.join(tmpdir(), 'torchpass-worker-metrics-'));
    await mkdir(path.join(repo, '.baton'), { recursive: true });
    await mkdir(path.join(repo, 'project-memory/reports'), { recursive: true });
    try {
      await writeFile(path.join(repo, 'project-memory/reports/R-0001.md'),
        '---\ntask: T-0001\nworker: worker-a\n---\n');
      for (let i = 1; i <= 3; i++) {
        await appendLedger(repo, {
          v: 1, id: `e-${String(i).padStart(6, '0')}`,
          ts: new Date(Date.UTC(2026, 11, 10, 0, i)).toISOString(),
          type: 'verify_run', run_id: `r-${String(i).padStart(4, '0')}`,
          task: 'T-0001', base_commit: 'a'.repeat(40),
          head_commit: 'b'.repeat(40), verdict: 'has_failures',
        });
      }
      const result = await workers(repo);
      expect(result.workers).toHaveLength(1);
      expect(result.workers[0]).toMatchObject({
        worker: 'worker-a',
        verifyFailedTasks: 1,
        verifyFailedRuns: 3,
        score: -3,
      });
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });
});
