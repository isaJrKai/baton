// Regression test (orchestrator): suggest()'s edit-distance DP missed the
// deletion cost — `up` lacked its +1, so shorter candidates were judged
// closer than they are and alphabetical tie-break picked the wrong word
// ('touchs' suggested 'task' instead of 'touches'). Found by T-0012's locked
// parser test; T-0011's own locked test did not cover multi-candidate ties.
import { describe, it, expect } from 'vitest';
import { suggest } from '../../../src/lang/errors.js';

describe('suggest: deletion cost regression', () => {
  it('prefers the true closest candidate over a too-short decoy', () => {
    expect(suggest('touchs', ['task', 'touches'])).toBe('touches');
    expect(suggest('touchs', ['touches', 'task'])).toBe('touches');
    expect(suggest('checkk', ['task', 'check', 'tick'])).toBe('check');
  });

  it('still refuses candidates beyond edit distance 2', () => {
    expect(suggest('touchs', ['task'])).toBeUndefined();
    expect(suggest('tchs', ['touches'])).toBeUndefined();
  });
});
