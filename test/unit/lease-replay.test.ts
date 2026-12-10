import { describe, expect, it } from 'vitest';
import { activeLeases, replay } from '../../src/core/ledger-replay.js';
import type { LedgerEvent } from '../../src/core/schemas.js';

const acquired = (leaseId?: string): LedgerEvent => ({
  v: 1, id: 'e-000001', ts: '2026-12-10T00:00:00.000Z',
  type: 'lease_acquired', task: 'T-0001', worker: 'worker-a',
  areas: ['src/**'], ttl_minutes: 30, ...(leaseId ? { lease_id: leaseId } : {}),
});

const released = (leaseId?: string): LedgerEvent => ({
  v: 1, id: 'e-000002', ts: '2026-12-10T00:01:00.000Z',
  type: 'lease_released', task: 'T-0001', reason: 'done',
  ...(leaseId ? { lease_id: leaseId } : {}),
});

describe('lease identity replay', () => {
  it('ignores a delayed release for an older lease identity', () => {
    const state = replay([
      acquired('lease-new'),
      { ...released('lease-old'), id: 'e-000002' },
    ]);
    expect(activeLeases(state, Date.parse('2026-12-10T00:05:00.000Z'))).toHaveLength(1);
  });

  it('releases only the matching lease identity', () => {
    const state = replay([acquired('lease-new'), released('lease-new')]);
    expect(activeLeases(state, Date.parse('2026-12-10T00:05:00.000Z'))).toHaveLength(0);
  });

  it('preserves legacy acquire/release replay without lease identities', () => {
    const state = replay([acquired(), released()]);
    expect(activeLeases(state, Date.parse('2026-12-10T00:05:00.000Z'))).toHaveLength(0);
  });

  it('does not let a legacy release close a lease with an identity', () => {
    const state = replay([acquired('lease-new'), released()]);
    expect(activeLeases(state, Date.parse('2026-12-10T00:05:00.000Z'))).toHaveLength(1);
  });
});
