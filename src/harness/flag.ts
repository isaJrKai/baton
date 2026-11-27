// Phase H — harness_adapter feature flag.
//
// The whole phase (H1–H6) sits behind a flag, OFF until the owner enables it
// (addendum §0.2, §11). Torchpass has no policy-level flag system, and policy.yml
// is hash-locked per task — so the flag is a marker file:
//
//   .baton/harness/enabled
//
// `torchpass harness enable` (owner action) creates it. Every other harness
// command exits 4 while the marker is absent. Tests write/remove the marker
// directly. Nothing is auto-enabled, ever (§11).

import { access } from 'node:fs/promises';
import path from 'node:path';

export const HARNESS_DIR = '.baton/harness';
export const HARNESS_ENABLED_MARKER = `${HARNESS_DIR}/enabled`;

export async function harnessEnabled(repoRoot: string): Promise<boolean> {
  try {
    await access(path.join(repoRoot, HARNESS_ENABLED_MARKER));
    return true;
  } catch (error) {
    // Only an absent marker means OFF. Permission errors, invalid path types,
    // and other I/O failures must propagate so a damaged flag cannot disable
    // a security gate silently.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

/** Exit-code 4 error for "flag is off" (consistent with other Torchpass 4xx). */
export function flagOffError(): Error {
  const err = new Error(
    `harness_adapter flag is OFF. Nothing is written, ever, while the flag is off. ` +
    `To enable for this repo: torchpass harness enable (creates ${HARNESS_ENABLED_MARKER})`,
  );
  (err as Error & { exitCode?: number }).exitCode = 4;
  return err;
}

/** Guard helper for every harness command except `enable` itself. */
export async function requireHarnessEnabled(repoRoot: string): Promise<void> {
  if (!(await harnessEnabled(repoRoot))) throw flagOffError();
}
