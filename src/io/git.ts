// Git wrapper. G6, G7, G9, P0-10.
// Allowlist: rev-parse [--verify], diff, log, show, ls-files, ls-tree, cat-file,
//             merge-base, for-each-ref, status --porcelain,
//             worktree add --detach, worktree remove --force, worktree list.
// Explicitly forbidden (G7): commit, push, merge, rebase, reset, checkout, clean,
//                              stash, CONFIG, anything changing refs or hooks.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { realpathSync } from 'node:fs';
import { readFile, readdir, stat, unlink } from 'node:fs/promises';
import { killProcessTree } from './run-process.js';

const ALLOWED_TOP = new Set([
  'rev-parse', 'diff', 'log', 'show', 'ls-files', 'ls-tree',
  'cat-file', 'merge-base', 'for-each-ref', 'status', 'worktree',
]);

const ALLOWED_WORKTREE_SUB = new Set(['add', 'remove', 'list']);

/**
 * Resolve the git root directory from a given starting directory.
 * Uses `git rev-parse --show-toplevel` which returns the absolute path
 * of the top-level directory of the working tree.
 * Returns the starting directory if not in a git repo.
 */
export async function getGitRoot(startDir: string): Promise<string> {
  try {
    const r = await git(['rev-parse', '--show-toplevel'], { cwd: startDir });
    if (r.exitCode === 0) {
      return r.stdout.trim();
    }
  } catch {
    // Not a git repo — return startDir
  }
  return startDir;
}

/**
 * Canonical absolute form of a path for tree-ish math. On Windows this must
 * go through realpathSync.NATIVE: the JS realpath does NOT expand 8.3 short
 * names (RUNNER~1), while os.tmpdir() hands them out and git's --show-toplevel
 * reports the long form — path.relative then produces a bogus ../../ escape
 * across two spellings of the SAME directory. .native uses
 * GetFinalPathNameByHandle, which resolves to the long form (strip the
 * extended-length \\?\ prefix it may return).
 *
 * v1.6.2 (Windows CI root cause): the old fallback only canonicalized ONE
 * missing level (the file, via its parent). When BOTH the file and its parent
 * chain are missing from disk — the normal case when verify reads a report
 * from a worker branch ref while main is checked out — the whole missing tail
 * kept the short-name spelling and path.relative still crossed spellings.
 * Fix: walk UP from the path until an existing ancestor realpaths, then
 * re-append the canonicalized missing tail. Exported for unit tests.
 */
export function canonicalAbs(input: string): string {
  const probe0 = path.resolve(input);
  const tail: string[] = []; // missing components, deepest first
  let probe = probe0;
  for (;;) {
    try {
      const real = realpathSync.native(probe).replace(/^\\\\\?\\/, '');
      let out = real;
      for (let i = tail.length - 1; i >= 0; i--) {
        const component = tail[i];
        if (component !== undefined) out = path.join(out, component);
      }
      return out;
    } catch {
      const parent = path.dirname(probe);
      if (parent === probe) return probe0; // reached the filesystem root — give up
      tail.push(path.basename(probe));
      probe = parent;
    }
  }
}

/**
 * Repo-relative POSIX path for git tree-ish arguments (`git show ref:path`).
 * git tree paths are always slash-separated, even on Windows.
 */
function gitTreeRelative(gitRoot: string, absFile: string): string {
  return path.relative(canonicalAbs(gitRoot), canonicalAbs(absFile)).split(path.sep).join('/');
}

/**
 * Compute the relative path from the git root to a given absolute path.
 * Used when Torchpass is run from a subdirectory of the git repo.
 */
export function relativeToGitRoot(gitRoot: string, absPath: string): string {
  return path.relative(gitRoot, absPath);
}

// G7: explicitly forbidden commands. Even if a future contributor adds them to the
// allowlist, this check catches it.
const FORBIDDEN_TOP = new Set([
  'commit', 'push', 'merge', 'rebase', 'reset', 'checkout',
  'clean', 'stash', 'config', 'init', 'clone', 'fetch', 'pull',
  'remote', 'submodule', 'hook', 'reflog',
]);

export interface GitResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  outputTruncated: boolean;
}

const DEFAULT_GIT_TIMEOUT_MS = 30_000;
const DEFAULT_GIT_OUTPUT_BYTES = 8 * 1024 * 1024;

function assertCompleteGitResult(result: GitResult, operation: string): void {
  if (result.timedOut) throw new Error(`${operation} timed out`);
  if (result.outputTruncated) throw new Error(`${operation} output exceeded the configured limit`);
}

function parseNulRecords(output: string): string[] {
  if (output.length === 0) return [];
  if (!output.endsWith('\0')) throw new Error('malformed NUL-delimited Git output');
  return output.slice(0, -1).split('\0');
}

/**
 * Run a git command. Args passed as argv array, never through a shell. G9.
 * Branch/commit names from user input must match ^[A-Za-z0-9._/-]+$ — caller responsibility.
 */
export function git(args: string[], opts: { cwd: string; timeoutMs?: number; maxOutputBytes?: number }): Promise<GitResult> {
  const [cmd, ...rest] = args;
  if (!cmd) return Promise.reject(new Error('git: no command provided'));
  if (FORBIDDEN_TOP.has(cmd)) return Promise.reject(new Error(`git ${cmd} is forbidden by G7`));
  if (!ALLOWED_TOP.has(cmd)) return Promise.reject(new Error(`git ${cmd} is not in the allowlist (G6)`));
  if (cmd === 'worktree') {
    const sub = rest[0];
    if (!sub || !ALLOWED_WORKTREE_SUB.has(sub)) {
      return Promise.reject(new Error(`git worktree ${sub ?? '<none>'} is not allowed`));
    }
  }
  if (cmd === 'status' && rest[0] !== '--porcelain') {
    return Promise.reject(new Error('git status only allowed with --porcelain'));
  }

  const timeoutMs = opts.timeoutMs ?? DEFAULT_GIT_TIMEOUT_MS;
  const maxOutputBytes = opts.maxOutputBytes ?? DEFAULT_GIT_OUTPUT_BYTES;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    return Promise.reject(new Error('git timeout must be a positive safe integer'));
  }
  if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1) {
    return Promise.reject(new Error('git output limit must be a positive safe integer'));
  }

  return new Promise<GitResult>((resolve, reject) => {
    const p = spawn('git', args, {
      cwd: opts.cwd,
      shell: false,
      detached: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    let stdout = '';
    let stderr = '';
    let capturedBytes = 0;
    let timedOut = false;
    let outputTruncated = false;
    let settled = false;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    let forcedFinish: ReturnType<typeof setTimeout> | undefined;

    const finish = (exitCode: number) => {
      if (settled) return;
      settled = true;
      if (timeoutHandle) clearTimeout(timeoutHandle);
      if (forcedFinish) clearTimeout(forcedFinish);
      resolve({ stdout, stderr, exitCode, timedOut, outputTruncated });
    };
    const capture = (target: 'stdout' | 'stderr', chunk: Buffer | string) => {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      const remaining = Math.max(0, maxOutputBytes - capturedBytes);
      if (remaining > 0) {
        const kept = bytes.subarray(0, remaining);
        if (target === 'stdout') stdout += kept.toString('utf8');
        else stderr += kept.toString('utf8');
        capturedBytes += kept.length;
      }
      if (bytes.length > remaining && !outputTruncated) {
        outputTruncated = true;
        if (p.pid) killProcessTree(p.pid);
      }
    };
    p.stdout?.on('data', (d: Buffer) => capture('stdout', d));
    p.stderr?.on('data', (d: Buffer) => capture('stderr', d));
    p.on('error', err => {
      if (timeoutHandle) clearTimeout(timeoutHandle);
      if (forcedFinish) clearTimeout(forcedFinish);
      if (!settled) {
        settled = true;
        reject(new Error(`git spawn error: ${err.message}`));
      }
    });
    p.on('close', code => finish(code ?? -1));

    timeoutHandle = setTimeout(() => {
      timedOut = true;
      if (p.pid) killProcessTree(p.pid);
      forcedFinish = setTimeout(() => finish(-1), 250);
    }, timeoutMs);
  });
}

/**
 * Validate branch/commit name. G9: must match ^[A-Za-z0-9._/-]+$.
 */
export function isValidRefName(name: string): boolean {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name) || name.includes('..') || name.includes('//') || name.includes('@{')) return false;
  return name.split('/').every(segment =>
    segment.length > 0 &&
    segment !== '.' &&
    segment !== '..' &&
    !segment.startsWith('.') &&
    !segment.endsWith('.') &&
    !segment.endsWith('.lock')
  );
}

/**
 * Get the current commit SHA of a branch (or HEAD).
 */
export async function getCommitSha(repoRoot: string, ref: string = 'HEAD'): Promise<string> {
  if (!isValidRefName(ref) && ref !== 'HEAD') {
    throw new Error(`invalid ref name: ${ref}`);
  }
  const r = await git(['rev-parse', '--verify', ref], { cwd: repoRoot });
  if (r.exitCode !== 0) {
    throw new Error(`rev-parse --verify ${ref} failed: ${r.stderr}`);
  }
  return r.stdout.trim();
}

/**
 * Get the current short commit SHA.
 */
export async function getShortSha(repoRoot: string, ref: string = 'HEAD'): Promise<string> {
  const full = await getCommitSha(repoRoot, ref);
  return full.slice(0, 7);
}

/**
 * List files changed between two commits (name-only, no renames).
 */
export async function diffNameOnly(repoRoot: string, base: string, head: string): Promise<string[]> {
  if (!isValidRefName(base) || !isValidRefName(head)) throw new Error('invalid diff ref');
  const r = await git(['diff', '-z', '--name-only', '--no-renames', base, head], { cwd: repoRoot });
  assertCompleteGitResult(r, 'git diff --name-only');
  if (r.exitCode !== 0) throw new Error(`git diff --name-only failed: ${r.stderr}`);
  return parseNulRecords(r.stdout);
}

/**
 * List changed files with status (added/modified/deleted).
 */
export async function diffNameStatus(repoRoot: string, base: string, head: string): Promise<{status: string; path: string}[]> {
  if (!isValidRefName(base) || !isValidRefName(head)) throw new Error('invalid diff ref');
  const r = await git(['diff', '-z', '--name-status', '--no-renames', base, head], { cwd: repoRoot });
  assertCompleteGitResult(r, 'git diff --name-status');
  if (r.exitCode !== 0) throw new Error(`git diff --name-status failed: ${r.stderr}`);
  const fields = parseNulRecords(r.stdout);
  if (fields.length % 2 !== 0) throw new Error('malformed NUL-delimited git diff --name-status output');
  const changes: { status: string; path: string }[] = [];
  for (let i = 0; i < fields.length; i += 2) {
    changes.push({ status: fields[i] ?? '?', path: fields[i + 1] ?? '' });
  }
  return changes;
}

/**
 * Verify the repo is a git repo.
 */
export async function isGitRepo(repoRoot: string): Promise<boolean> {
  try {
    // --git-dir works on repos with zero commits (unborn HEAD), where
    // `rev-parse --verify HEAD` would fail. Spec §5.4: exit 7 only when
    // not inside a git repository at all.
    const r = await git(['rev-parse', '--git-dir'], { cwd: repoRoot });
    return r.exitCode === 0;
  } catch {
    return false;
  }
}

/**
 * Get the list of files tracked by git at a ref.
 * Auto-resolves git root so it works when cwd is a subdirectory.
 */
export async function lsFilesAtRef(repoRoot: string, ref: string, prefix?: string): Promise<string[]> {
  if (!isValidRefName(ref)) throw new Error(`invalid ref name: ${ref}`);
  const gitRoot = await getGitRoot(repoRoot);
  const args = ['ls-tree', '-r', '-z', '--name-only', ref];
  if (prefix) {
    const gitRelativePrefix = gitTreeRelative(gitRoot, path.resolve(repoRoot, prefix));
    args.push('--', gitRelativePrefix);
  }
  const r = await git(args, { cwd: gitRoot });
  assertCompleteGitResult(r, 'git ls-tree');
  if (r.exitCode !== 0) throw new Error(`git ls-tree failed: ${r.stderr}`);
  return parseNulRecords(r.stdout);
}

/**
 * Read a file's content from a specific git ref. Used by verify to read
 * the task file from the base branch (G17).
 * Auto-resolves git root so it works when cwd is a subdirectory of the git repo.
 */
export async function readFileAtRef(repoRoot: string, ref: string, filePath: string): Promise<string> {
  if (!isValidRefName(ref)) throw new Error(`invalid ref name: ${ref}`);
  const gitRoot = await getGitRoot(repoRoot);
  const gitRelativePath = gitTreeRelative(gitRoot, path.resolve(repoRoot, filePath));
  const r = await git(['show', `${ref}:${gitRelativePath}`], { cwd: gitRoot });
  assertCompleteGitResult(r, 'git show');
  if (r.exitCode !== 0) throw new Error(`git show ${ref}:${gitRelativePath} failed: ${r.stderr}`);
  return r.stdout;
}

/**
 * Check if a file exists at a given ref.
 * Auto-resolves git root so it works when cwd is a subdirectory of the git repo.
 */
export async function fileExistsAtRef(repoRoot: string, ref: string, filePath: string): Promise<boolean> {
  try {
    if (!isValidRefName(ref)) return false;
    const gitRoot = await getGitRoot(repoRoot);
    const gitRelativePath = gitTreeRelative(gitRoot, path.resolve(repoRoot, filePath));
    const r = await git(['cat-file', '-e', `${ref}:${gitRelativePath}`], { cwd: gitRoot });
    assertCompleteGitResult(r, 'git cat-file');
    return r.exitCode === 0;
  } catch {
    return false;
  }
}

/**
 * Get last N commit subjects touching a path prefix.
 */
export async function recentCommits(
  repoRoot: string,
  count: number,
  pathPrefix?: string
): Promise<string[]> {
  const args = ['log', '-n', String(count), '--format=%h %s'];
  if (pathPrefix) args.push('--', pathPrefix);
  const r = await git(args, { cwd: repoRoot });
  if (r.exitCode !== 0) return [];
  return r.stdout.split('\n').filter(l => l.length > 0);
}

/**
 * v1.2 G8: On startup, remove stale worktrees Torchpass itself created.
 * Only removes worktrees whose path is under .baton/tmp/wt-*.
 * NEVER touches sibling worktrees (../wt-*) created by the worker checkout command (G45).
 */
export async function cleanupStaleWorktrees(repoRoot: string): Promise<string[]> {
  // Canonicalize on Windows: os.tmpdir() can return an 8.3 short path while
  // Git reports the same worktree using its long path. String equality on
  // path.resolve() alone would fail and leave Torchpass-owned stale worktrees.
  const root = canonicalAbs(repoRoot);
  const tmpRoot = path.join(root, '.baton', 'tmp');
  const wtRoot = path.join(tmpRoot, 'worktrees');
  const manifestRoot = path.join(tmpRoot, 'worktree-manifests');
  const listed = await git(['worktree', 'list', '--porcelain'], { cwd: repoRoot });
  assertCompleteGitResult(listed, 'git worktree list');
  if (listed.exitCode !== 0) return [];
  const registered = new Set(
    listed.stdout.split(/\\r?\\n\\r?\\n/).map(block => {
      const line = block.split(/\\r?\\n/).find(value => value.startsWith('worktree '));
      return line ? canonicalAbs(line.slice('worktree '.length)) : '';
    }).filter(Boolean),
  );
  let files: string[];
  try { files = await readdir(manifestRoot); } catch { return []; }
  const removed: string[] = [];

  for (const file of files.filter(name => name.endsWith('.json'))) {
    const manifestPath = path.join(manifestRoot, file);
    let manifest: Record<string, unknown>;
    try { manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, unknown>; }
    catch { continue; }

    if (
      manifest.version !== 1 || manifest.state !== 'active' ||
      typeof manifest.repoRoot !== 'string' || canonicalAbs(manifest.repoRoot) !== root ||
      typeof manifest.worktreePath !== 'string' || typeof manifest.createdAt !== 'string' ||
      typeof manifest.pid !== 'number' || !Number.isSafeInteger(manifest.pid) || manifest.pid <= 0
    ) continue;

    const wtPath = canonicalAbs(manifest.worktreePath);
    const relative = path.relative(wtRoot, wtPath);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) continue;
    const createdAt = Date.parse(manifest.createdAt);
    if (!Number.isFinite(createdAt) || Date.now() - createdAt < 60 * 60 * 1000) continue;

    // Live and permission-protected PIDs are active. PID reuse only delays
    // cleanup; it cannot cause a possibly active worktree to be removed.
    let pidAlive = true;
    try { process.kill(manifest.pid, 0); }
    catch (error) { pidAlive = (error as NodeJS.ErrnoException).code === 'EPERM'; }
    if (pidAlive) continue;

    if (registered.has(wtPath)) {
      const result = await git(['worktree', 'remove', '--force', wtPath], { cwd: repoRoot });
      if (result.exitCode !== 0) continue;
      removed.push(wtPath);
    } else {
      // Never recursively delete an unregistered path. Discard only an
      // expired manifest when its recorded worktree directory is absent.
      try { await stat(wtPath); continue; }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') continue;
      }
    }
    await unlink(manifestPath).catch(() => {});
  }
  return removed;
}
