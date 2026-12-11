// Phase H (H2) — .generated.json manifest.
//
// H1: tool files are generated; H8: Warrantline removes only files it generated.
// The manifest is the receipt of every generated file: path → sha256 at
// generation time. Conflict handling (T7) and `clean` (H8) both read it.

import { readFile, access, unlink } from 'node:fs/promises';
import path from 'node:path';
import { atomicWrite } from '../io/fs-safe.js';
import { sha256Sync } from '../io/hash.js';

export const MANIFEST_REL = '.baton/harness/.generated.json';

export interface ManifestEntry {
  sha256: string;
  source: string;
  target: string;
  at: string;
}

export interface HarnessManifest {
  baton_version: 1;
  generated_at: string;
  files: Record<string, ManifestEntry>;
  /** T4 owner acknowledgements: critical item id → when it was acknowledged. */
  acks?: Record<string, { at: string }>;
}

export function emptyManifest(): HarnessManifest {
  return { baton_version: 1, generated_at: new Date().toISOString(), files: {} };
}

export async function manifestPath(repoRoot: string): Promise<string> {
  return path.join(repoRoot, MANIFEST_REL);
}

export async function loadManifest(repoRoot: string): Promise<HarnessManifest> {
  try {
    const raw = JSON.parse(await readFile(await manifestPath(repoRoot), 'utf8')) as HarnessManifest;
    if (raw && raw.baton_version === 1 && typeof raw.files === 'object' && raw.files !== null) {
      return raw;
    }
  } catch {
    // absent or corrupt → treat as empty; build rebuilds it from what it writes
  }
  return emptyManifest();
}

export async function saveManifest(repoRoot: string, manifest: HarnessManifest): Promise<void> {
  manifest.generated_at = new Date().toISOString();
  await atomicWrite(await manifestPath(repoRoot), JSON.stringify(manifest, null, 2) + '\n');
}

/** sha256 of a file's current bytes on disk, or null when absent/unreadable. */
export async function diskHash(repoRoot: string, relPath: string): Promise<string | null> {
  try {
    const buf = await readFile(path.join(repoRoot, relPath));
    return sha256Sync(buf);
  } catch {
    return null;
  }
}

/**
 * T7 conflict check for one planned write.
 *   absent            → 'write' (fresh)
 *   disk == manifest  → 'write' (regeneration of our own file)
 *   disk != manifest  → 'conflict' (hand-edited generated file — never overwrite)
 *   no manifest entry → 'conflict' (pre-existing file Warrantline did not generate)
 */
export async function classifyWrite(
  repoRoot: string,
  relPath: string,
  manifest: HarnessManifest,
): Promise<'write' | 'conflict'> {
  const onDisk = await diskHash(repoRoot, relPath);
  if (onDisk === null) return 'write';
  const recorded = manifest.files[relPath];
  if (!recorded) return 'conflict';
  return recorded.sha256 === onDisk ? 'write' : 'conflict';
}

/** Delete a manifest-tracked file; refuse when hand-edited since generation. */
export async function cleanOne(
  repoRoot: string,
  relPath: string,
  manifest: HarnessManifest,
): Promise<'removed' | 'kept_hand_edited' | 'already_absent'> {
  const onDisk = await diskHash(repoRoot, relPath);
  if (onDisk === null) return 'already_absent';
  const recorded = manifest.files[relPath];
  if (recorded && recorded.sha256 !== onDisk) return 'kept_hand_edited';
  const p = path.join(repoRoot, relPath);
  try {
    await unlink(p);
    return 'removed';
  } catch {
    return 'kept_hand_edited';
  }
}

export async function fileExists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}
