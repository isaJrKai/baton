// LOCKED TEST for T-0013 (`torchpass bn check`). The worker must not edit this file.
import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRepo, runTorchpass, gitSync } from '../helpers.js';

const join = (...lines: string[]) => lines.join('\n') + '\n';
let dir = '';
const out = (r: { stdout: string; stderr: string }) => r.stdout + r.stderr;

beforeAll(async () => {
  dir = await createRepo('torchpass-bn-');
});

const write = (name: string, text: string) => writeFileSync(path.join(dir, name), text);

describe('torchpass bn check', () => {
  it('accepts a good plan: exit 0 and a summary', () => {
    write('good.bn', join('bn 1', 'task T-next "Add widget"', '  touches src/widget.ts',
      '  check types cmd "npx tsc --noEmit"', '  check secrets no_secrets'));
    const r = runTorchpass(['bn', 'check', 'good.bn'], dir);
    expect(r.code).toBe(0);
    expect(out(r)).toMatch(/OK/);
    expect(out(r)).toMatch(/1 task/);
  });

  it('prints warnings but still exits 0', () => {
    write('weak.bn', join('bn 1', 'task T-next "Weak"', '  touches src/w.ts',
      '  check f file_exists src/w.ts', '  check s no_secrets'));
    const r = runTorchpass(['bn', 'check', 'weak.bn'], dir);
    expect(r.code).toBe(0);
    expect(out(r)).toContain('WARN W_NO_BEHAVIOR_CHECK');
  });

  it('prints plain-English errors with line numbers and exits 1', () => {
    write('typo.bn', join('bn 1', 'task T-next "Typo"', '  touchs src/a.ts', '  check s no_secrets'));
    const r = runTorchpass(['bn', 'check', 'typo.bn'], dir);
    expect(r.code).toBe(1);
    expect(out(r)).toContain('ERROR E_UNKNOWN_KEYWORD');
    expect(out(r)).toContain('Line 3');
    expect(out(r)).toMatch(/FAILED/);
  });

  it('checks references against the real repo', () => {
    write('dangling.bn', join('bn 1', 'task T-next "Dangling"', '  touches src/a.ts',
      '  decides D-0099', '  check s no_secrets'));
    const r = runTorchpass(['bn', 'check', 'dangling.bn'], dir);
    expect(r.code).toBe(1);
    expect(out(r)).toContain('E_DANGLING_REF');
  });

  it('reports a missing file clearly', () => {
    const r = runTorchpass(['bn', 'check', 'nope.bn'], dir);
    expect(r.code).not.toBe(0);
    expect(out(r)).toContain('nope.bn');
  });

  it('writes nothing: no new files, no ledger change', () => {
    write('good2.bn', join('bn 1', 'task T-next "Add widget"', '  touches src/widget.ts',
      '  check types cmd "npx tsc --noEmit"', '  check secrets no_secrets'));
    const ledger = path.join(dir, 'project-memory', 'ledger.jsonl');
    const before = existsSync(ledger) ? readFileSync(ledger, 'utf8') : null;
    const statusBefore = gitSync('git status --porcelain', dir);
    runTorchpass(['bn', 'check', 'good2.bn'], dir);
    const statusAfter = gitSync('git status --porcelain', dir);
    const after = existsSync(ledger) ? readFileSync(ledger, 'utf8') : null;
    expect(statusAfter).toBe(statusBefore);
    expect(after).toBe(before);
    expect(existsSync(path.join(dir, 'project-memory', 'tasks', 'T-0001.md'))).toBe(false);
  });
});
