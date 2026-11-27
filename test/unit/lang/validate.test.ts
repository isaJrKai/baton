// LOCKED TEST for T-0013 (BN validation). The worker must not edit this file.
import { describe, it, expect } from 'vitest';
import { checkBn } from '../../../src/lang/validate.js';

const join = (...lines: string[]) => lines.join('\n') + '\n';
const ctx = { decisionIds: ['D-0001', 'D-0002'], taskIds: ['T-0001', 'T-0002'], lockedTaskIds: ['T-0002'] };
const codes = (r: { errors: { code: string }[] }) => r.errors.map((e) => e.code);
const wcodes = (r: { warnings: { code: string }[] }) => r.warnings.map((w) => w.code);

const GOOD = join(
  'bn 1', 'task T-next "Add widget"', '  touches src/widget.ts',
  '  check types cmd "npx tsc --noEmit"', '  check secrets no_secrets',
);

describe('validate: tasks', () => {
  it('accepts a good task with no errors and no warnings', () => {
    const r = checkBn(GOOD, ctx);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it('reports missing touches and missing checks separately', () => {
    const r = checkBn(join('bn 1', 'task T-next "x"'), ctx);
    const missing = r.errors.filter((e) => e.code === 'E_MISSING');
    expect(missing).toHaveLength(2);
    expect(missing.some((e) => e.message.includes('touches'))).toBe(true);
    expect(missing.some((e) => e.message.includes('check'))).toBe(true);
  });

  it('flags a decision that does not exist and lists the ones that do', () => {
    const r = checkBn(join('bn 1', 'task T-next "x"', '  touches a.ts', '  decides D-0099', '  check s no_secrets'), ctx);
    const e = r.errors.find((x) => x.code === 'E_DANGLING_REF');
    expect(e).toBeDefined();
    expect(e!.message).toContain('D-0099');
    expect(e!.message).toContain('D-0001');
  });

  it('flags a dependency on a task that does not exist', () => {
    const r = checkBn(join('bn 1', 'task T-next "x"', '  touches a.ts', '  after T-0099', '  check s no_secrets'), ctx);
    const e = r.errors.find((x) => x.code === 'E_DANGLING_REF');
    expect(e!.message).toContain('T-0099');
    expect(e!.message).toContain('T-0001');
  });

  it('rejects unsafe characters in a string command but allows the list form', () => {
    const bad = checkBn(join('bn 1', 'task T-next "x"', '  touches a.ts', '  check c cmd "npm test; ls"'), ctx);
    expect(codes(bad)).toContain('E_FORBIDDEN_CHAR');
    const ok = checkBn(join('bn 1', 'task T-next "x"', '  touches a.ts', '  check c cmd ["npm", "test; ls"]'), ctx);
    expect(codes(ok)).not.toContain('E_FORBIDDEN_CHAR');
  });

  it.each(['../x.ts', '/abs.ts', './x.ts', 'src\\x.ts'])('rejects the touches path %s', (p) => {
    const r = checkBn(join('bn 1', 'task T-next "x"', `  touches ${p}`, '  check s no_secrets'), ctx);
    expect(codes(r)).toContain('E_BAD_PATH');
  });

  it('refuses an explicit id that is already used, or locked', () => {
    const used = checkBn(join('bn 1', 'task T-0001 "x"', '  touches a.ts', '  check s no_secrets'), ctx);
    expect(codes(used)).toContain('E_ID_IN_USE');
    const locked = checkBn(join('bn 1', 'task T-0002 "x"', '  touches a.ts', '  check s no_secrets'), ctx);
    expect(codes(locked)).toContain('E_LOCKED');
    expect(codes(locked)).not.toContain('E_ID_IN_USE');
  });

  it('warns when no check is behaviour-level', () => {
    const r = checkBn(join('bn 1', 'task T-next "x"', '  touches a.ts', '  check a diff_scope a.ts', '  check b file_exists a.ts', '  check s no_secrets'), ctx);
    expect(r.errors).toEqual([]);
    expect(wcodes(r)).toEqual(['W_NO_BEHAVIOR_CHECK']);
  });

  it('warns when there is no secrets check', () => {
    const r = checkBn(join('bn 1', 'task T-next "x"', '  touches a.ts', '  check t cmd "npx tsc --noEmit"'), ctx);
    expect(wcodes(r)).toEqual(['W_NO_SECRETS']);
  });
});

describe('validate: decisions and reports', () => {
  const dec = (...lines: string[]) => join('bn 1', 'decision D-next "x"', '  key a.b', '  areas src/**', '  status proposed', '  date 2026-01-01', ...lines);

  it('accepts a good decision', () => {
    expect(checkBn(dec(), ctx).errors).toEqual([]);
  });

  it('turns schema problems into plain-English E_SCHEMA errors', () => {
    const badDate = checkBn(join('bn 1', 'decision D-next "x"', '  key a.b', '  areas src/**', '  status proposed', '  date 2026-9-30'), ctx);
    const e1 = badDate.errors.find((e) => e.code === 'E_SCHEMA');
    expect(e1!.message).toMatch(/^Line \d+/);
    expect(e1!.message).toMatch(/date/i);
    const badKey = checkBn(join('bn 1', 'decision D-next "x"', '  key Core.Bad', '  areas src/**', '  status proposed', '  date 2026-01-01'), ctx);
    expect(badKey.errors.find((e) => e.code === 'E_SCHEMA')!.message).toMatch(/key/i);
    const badStatus = checkBn(join('bn 1', 'decision D-next "x"', '  key a.b', '  areas src/**', '  status maybe', '  date 2026-01-01'), ctx);
    expect(badStatus.errors.find((e) => e.code === 'E_SCHEMA')!.message).toMatch(/status/i);
  });

  const REPORT = (extra = '') => join(
    'bn 1', 'report T-0001 by glm5', '  branch torchpass/T-0001-x', '  base a1b2c3d', '  head 9f8e7d6',
    '  claim "did it"', `  changed ${extra || 'src/a.ts'}`,
  );

  it('accepts a good report for an existing task', () => {
    expect(checkBn(REPORT(), ctx).errors).toEqual([]);
  });

  it('flags a report for a task that does not exist', () => {
    const r = checkBn(REPORT().replace('T-0001', 'T-0099'), ctx);
    expect(codes(r)).toContain('E_DANGLING_REF');
  });

  it('flags bad commit hashes and bad changed paths', () => {
    const badCommit = checkBn(REPORT().replace('a1b2c3d', 'zzzzzzz'), ctx);
    expect(badCommit.errors.find((e) => e.code === 'E_SCHEMA')!.message).toMatch(/commit/i);
    expect(codes(checkBn(REPORT('../x.ts'), ctx))).toContain('E_BAD_PATH');
  });
});

describe('validate: pipeline', () => {
  it('passes parser errors through', () => {
    const r = checkBn(join('bn 1', 'task T-0009 "x"', '  touchs a.ts'), ctx);
    expect(codes(r)).toContain('E_UNKNOWN_KEYWORD');
  });

  it('sorts errors by line then column', () => {
    const r = checkBn(join('bn 1', 'task T-next "x"', '  touches ../x.ts', '  decides D-0099', '  check s no_secrets'), ctx);
    const lines = r.errors.map((e) => e.line);
    expect(lines).toEqual([...lines].sort((a, b) => a - b));
    expect(r.errors.length).toBeGreaterThanOrEqual(2);
  });
});
