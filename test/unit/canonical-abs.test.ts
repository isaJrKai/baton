// canonicalAbs — path canonicalization for git tree-ish math (git.ts).
// Linux cannot reproduce the Windows 8.3 short-name spelling mismatch that
// broke CI (RUNNER~1 vs runneradmin), but the walk-up contract is testable
// everywhere: existing paths realpath (possibly through symlinks), missing
// tails keep their components and attach to the deepest EXISTING ancestor,
// however deep that chain goes. The v1.6.1 code only handled one missing
// level; two or more (report file inside a reports/ dir that exists only on
// the worker branch) produced wrong tree-ish paths on case/spelling-differing
// filesystems — see CHANGELOG 1.6.2.
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { canonicalAbs } from '../../src/io/git.js';

describe('canonicalAbs (v1.6.2 walk-up fix)', () => {
  let root: string;
  let dirs: string[] = [];

  async function freshRoot(): Promise<string> {
    const dir = await mkdtemp(path.join(tmpdir(), 'torchpass-canonical-abs-'));
    dirs.push(dir);
    return dir;
  }

  afterEach(async () => {
    for (const dir of dirs.splice(0)) {
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('existing file: resolves through symlinks to the native real path', async () => {
    root = await freshRoot();
    const file = path.join(root, 'existing.txt');
    await writeFile(file, 'x\n');
    // tmpdir() is itself a symlink on macOS (/var -> /private/var); the
    // contract is "same file as the OS sees it", i.e. identical realpath.
    expect(canonicalAbs(file)).toBe(realpathSync.native(file));
  });

  it('missing file, existing parent: tail is re-appended to the realpathed parent', async () => {
    root = await freshRoot();
    const parent = path.join(root, 'reports');
    await mkdir(parent);
    const missing = path.join(parent, 'R-9999.md');
    expect(canonicalAbs(missing)).toBe(path.join(realpathSync.native(parent), 'R-9999.md'));
  });

  it('missing file inside a MISSING parent chain (the Windows CI shape): walks up to the deepest existing ancestor', async () => {
    root = await freshRoot();
    // reports/ and R-0001.md never touch disk — exactly what the working
    // tree looks like on main when the report was committed only on the
    // worker branch.
    const missing = path.join(root, 'project-memory', 'reports', 'R-0001.md');
    const expected = path.join(
      realpathSync.native(root), 'project-memory', 'reports', 'R-0001.md',
    );
    expect(canonicalAbs(missing)).toBe(expected);
  });

  it('deeply missing chain (three levels) still resolves against the existing root', async () => {
    root = await freshRoot();
    await mkdir(path.join(root, 'a'));
    const missing = path.join(root, 'a', 'b', 'c', 'd.txt');
    expect(canonicalAbs(missing)).toBe(path.join(realpathSync.native(path.join(root, 'a')), 'b', 'c', 'd.txt'));
  });
});
