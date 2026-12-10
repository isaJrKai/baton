import { describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { diffNameOnly, diffNameStatus, isValidRefName, lsFilesAtRef } from '../../src/io/git.js';

function gitSync(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

describe('Git wrapper hardening', () => {
  it('rejects option-like and malformed refs', () => {
    for (const ref of ['-upload-pack=evil', '--help', '../main', 'feature//x', 'feature/.hidden', 'feature/x.lock', 'feature/x.', 'feature/..']) {
      expect(isValidRefName(ref), ref).toBe(false);
    }
    expect(isValidRefName('main')).toBe(true);
    expect(isValidRefName('feature/valid-name_1')).toBe(true);
  });

  it('preserves supported unusual filenames in NUL-delimited file lists', async () => {
    const repo = await mkdtemp(path.join(tmpdir(), 'torchpass-git-nul-'));
    try {
      gitSync(repo, 'init', '-b', 'main');
      gitSync(repo, 'config', 'user.email', 'test@torchpass.local');
      gitSync(repo, 'config', 'user.name', 'Torchpass Test');
      await writeFile(path.join(repo, 'README.md'), 'base\n');
      gitSync(repo, 'add', '-A');
      gitSync(repo, 'commit', '-m', 'base');
      const base = gitSync(repo, 'rev-parse', 'HEAD').trim();

      // Windows filesystems reject control characters in filenames.
      // Windows filesystems reject control characters in filenames.
      const names = process.platform === 'win32'
        ? ['space name.txt', 'unicode-λ.txt']
        : ['tab\tname.txt', 'line\nbreak.txt', 'unicode-λ.txt'];
      for (const name of names) await writeFile(path.join(repo, name), 'content\n');
      gitSync(repo, 'add', '-A');
      gitSync(repo, 'commit', '-m', 'add unusual filenames');
      const head = gitSync(repo, 'rev-parse', 'HEAD').trim();

      expect((await diffNameOnly(repo, base, head)).sort()).toEqual([...names].sort());
      expect((await diffNameStatus(repo, base, head)).map(x => x.path).sort()).toEqual([...names].sort());
      expect((await lsFilesAtRef(repo, head)).sort()).toEqual(['README.md', ...names].sort());
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });
});
