// Phase H — harness_adapter feature flag.
//
// The whole phase (H1–H6) sits behind a flag, OFF until the owner enables it
// (addendum §0.2, §11). Warrantline has no policy-level flag system, and policy.yml
// is hash-locked per task — so the flag is a marker file:
//
//   .baton/harness/enabled
//
// `wrrntline harness enable` (owner action) creates it. Every other harness
// command exits 4 while the marker is absent. Tests write/remove the marker
// directly. Nothing is auto-enabled, ever (§11).

import { access, stat } from 'node:fs/promises';
import path from 'node:path';

export const HARNESS_DIR = '.baton/harness';
export const HARNESS_ENABLED_MARKER = `${HARNESS_DIR}/enabled`;

export async function harnessEnabled(repoRoot: string): Promise<boolean> {
  const batonDir = path.join(repoRoot, '.baton');
  const harnessDir = path.join(repoRoot, HARNESS_DIR);

  // Check each parent explicitly. Windows may map a child lookup beneath a
  // regular file to ENOENT rather than ENOTDIR; treating that as OFF would
  // silently bypass the high-risk gate. Missing directories are OFF, but an
  // existing non-directory parent is filesystem corruption and fails closed.
  for (const dir of [batonDir, harnessDir]) {
    let info;
    try {
      info = await stat(dir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
      throw error;
    }
    if (!info.isDirectory()) {
      const failure = new Error(`harness marker path parent is not a directory: ${dir}`) as NodeJS.ErrnoException;
      failure.code = 'ENOTDIR';
      throw failure;
    }
  }

  try {
    await access(path.join(repoRoot, HARNESS_ENABLED_MARKER));
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

/** Exit-code 4 error for "flag is off" (consistent with other Warrantline 4xx). */
export function flagOffError(): Error {
  const err = new Error(
    `harness_adapter flag is OFF. Nothing is written, ever, while the flag is off. ` +
    `To enable for this repo: wrrntline harness enable (creates ${HARNESS_ENABLED_MARKER})`,
  );
  (err as Error & { exitCode?: number }).exitCode = 4;
  return err;
}

/** Guard helper for every harness command except `enable` itself. */
export async function requireHarnessEnabled(repoRoot: string): Promise<void> {
  if (!(await harnessEnabled(repoRoot))) throw flagOffError();
}
