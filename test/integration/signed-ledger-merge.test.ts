import { describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { doctor } from '../../src/commands/doctor.js';
import { doctorFix } from '../../src/commands/doctor.js';

describe('signed ledger divergence', () => {
  it('reports signed duplicate IDs as a manual-reconciliation condition', async () => {
    const repo = await mkdtemp(path.join(tmpdir(), 'torchpass-signed-merge-'));
    await mkdir(path.join(repo, 'project-memory'), { recursive: true });
    try {
      const signature = { algorithm: 'Ed25519', key_id: 'a'.repeat(64), value: 'not-a-valid-signature' };
      const events = [
        { v: 1, id: 'e-000001', ts: '2026-12-10T00:00:00.000Z', type: 'task_locked', task: 'T-0001', hash: 'a'.repeat(64), base_commit: 'b'.repeat(40), signature },
        { v: 1, id: 'e-000001', ts: '2026-12-10T00:01:00.000Z', type: 'task_locked', task: 'T-0002', hash: 'c'.repeat(64), base_commit: 'd'.repeat(40), signature },
      ];
      await writeFile(path.join(repo, 'project-memory/ledger.jsonl'), events.map(e => JSON.stringify(e)).join('\n') + '\n');
      const result = await doctor(repo);
      expect(result.findings.some(f => f.code === 'E_SIGNED_LEDGER_DIVERGENCE')).toBe(true);
      await expect(doctorFix(repo)).rejects.toThrow(/cannot --fix a signed ledger/);
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });
});
