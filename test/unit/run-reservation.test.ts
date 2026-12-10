import { describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { appendLedger, nextEventId, nextRunId, readLedger } from '../../src/io/ledger-file.js';
import { withLock } from '../../src/io/lock.js';

describe('verification run ID reservation', () => {
  it('allocates distinct IDs when reservations race', async () => {
    const repo = await mkdtemp(path.join(tmpdir(), 'torchpass-run-reservation-'));
    await mkdir(path.join(repo, '.baton'), { recursive: true });
    try {
      const reservations = await Promise.all(Array.from({ length: 8 }, async (_, index) =>
        withLock(repo, async () => {
          const runId = await nextRunId(repo);
          const eventId = await nextEventId(repo);
          await appendLedger(repo, {
            v: 1, id: eventId, ts: new Date(Date.UTC(2026, 11, 10, 0, index)).toISOString(),
            type: 'verify_started', run_id: runId, task: 'T-0001',
            base_commit: 'a'.repeat(40), head_commit: 'b'.repeat(40),
          });
          return runId;
        })
      ));
      expect(new Set(reservations).size).toBe(8);
      expect(reservations.sort()).toEqual(Array.from({ length: 8 }, (_, i) => `r-${String(i + 1).padStart(4, '0')}`));
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });

  it('does not reuse an ID after an interrupted run with no verify_run event', async () => {
    const repo = await mkdtemp(path.join(tmpdir(), 'torchpass-run-interrupted-'));
    await mkdir(path.join(repo, '.baton'), { recursive: true });
    try {
      await appendLedger(repo, {
        v: 1, id: 'e-000001', ts: '2026-12-10T00:00:00.000Z',
        type: 'verify_started', run_id: 'r-0001', task: 'T-0001',
        base_commit: 'a'.repeat(40), head_commit: 'b'.repeat(40),
      });
      expect(await nextRunId(repo)).toBe('r-0002');
      const { events } = await readLedger(repo);
      expect(events).toHaveLength(1);
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });
});
