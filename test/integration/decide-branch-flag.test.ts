// v1.3.3 bug: `decide accept|reject <D-id> --allow-branch` silently ignored the
// flag. The parent `decide` command also declares --allow-branch, and commander
// consumes parent-declared options BEFORE dispatching to a subcommand, so the
// subcommand handler saw allowBranch=undefined and the branch guard refused
// (exit 4) even with the override passed. Discovered during BN L1 setup when
// accepting D-0003 on lang/bn.
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRepo, runTorchpass, gitSync } from '../helpers.js';

const setup = (dir: string) => {
  runTorchpass(['init'], dir);  // recreate project-memory dirs lost in the template clone
  return runTorchpass(
    ['decide', 'BN is a thin layer over existing files', '--key', 'lang.bn.thin-layer', '--areas', 'src/**'],
    dir,
  );
};

describe('decide accept/reject on a feature branch with --allow-branch', () => {
  it('accepts a decision when --allow-branch is passed', async () => {
    const dir = await createRepo('torchpass-decide-branch-');
    expect(setup(dir).code).toBe(0);
    gitSync('git checkout -b feat/bn', dir);
    const r = runTorchpass(['decide', 'accept', 'D-0001', '--allow-branch'], dir);
    expect(r.stderr, 'accept with --allow-branch must not be refused by the branch guard').toBe('');
    expect(r.code).toBe(0);
    const fm = await readFile(path.join(dir, 'project-memory/decisions/D-0001.md'), 'utf8');
    expect(fm).toContain('status: accepted');
    const ledger = await readFile(path.join(dir, 'project-memory/ledger.jsonl'), 'utf8');
    expect(ledger).toContain('"to":"accepted"');
  });

  it('rejects a decision when --allow-branch is passed', async () => {
    const dir = await createRepo('torchpass-decide-branch-');
    expect(setup(dir).code).toBe(0);
    gitSync('git checkout -b feat/bn', dir);
    const r = runTorchpass(['decide', 'reject', 'D-0001', '--allow-branch'], dir);
    expect(r.stderr, 'reject with --allow-branch must not be refused by the branch guard').toBe('');
    expect(r.code).toBe(0);
    const fm = await readFile(path.join(dir, 'project-memory/decisions/D-0001.md'), 'utf8');
    expect(fm).toContain('status: rejected');
    const ledger = await readFile(path.join(dir, 'project-memory/ledger.jsonl'), 'utf8');
    expect(ledger).toContain('"to":"rejected"');
  });

  it('still refuses without the override on a feature branch', async () => {
    const dir = await createRepo('torchpass-decide-branch-');
    expect(setup(dir).code).toBe(0);
    gitSync('git checkout -b feat/bn', dir);
    const r = runTorchpass(['decide', 'accept', 'D-0001', '--no-allow-branch'], dir);
    expect(r.code).toBe(4);
    expect(r.stderr).toContain('--allow-branch');
    const fm = await readFile(path.join(dir, 'project-memory/decisions/D-0001.md'), 'utf8');
    expect(fm).toContain('status: proposed');
  });
});
