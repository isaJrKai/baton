// Repository lock. Serializes same-process transactions and uses O_EXCL for
// cross-process exclusion. Re-entrancy is scoped to the owning async call chain.
import { AsyncLocalStorage } from 'node:async_hooks';
import { open, unlink } from 'node:fs/promises';
import path from 'node:path';

const LOCK_FILE = 'lock';
const LOCK_ATTEMPTS = 50;
const LOCK_RETRY_MS = (attempt: number): number => Math.min(40 * (attempt + 1), 2000);

interface Owner {
  active: boolean;
}

interface QueueState {
  tail: Promise<void>;
  pending: number;
}

const owners = new AsyncLocalStorage<Map<string, Owner>>();
const localQueues = new Map<string, QueueState>();

/**
 * Acquire this process's FIFO mutex for a repository.
 * Separate async call chains must queue; nested calls in the same owner do not.
 */
async function acquireLocal(repoKey: string): Promise<() => void> {
  const previous = localQueues.get(repoKey);
  let releaseTurn!: () => void;
  const turn = new Promise<void>(resolve => { releaseTurn = resolve; });
  const tail = previous ? previous.tail.then(() => turn) : turn;
  localQueues.set(repoKey, { tail, pending: (previous?.pending ?? 0) + 1 });

  if (previous) await previous.tail;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    releaseTurn();

    const current = localQueues.get(repoKey);
    if (!current) return;
    const pending = current.pending - 1;
    if (pending <= 0) localQueues.delete(repoKey);
    else localQueues.set(repoKey, { tail: current.tail, pending });
  };
}

/** Acquire the filesystem lock used to coordinate separate processes. */
async function acquireFile(lockPath: string): Promise<void> {
  for (let attempt = 0; attempt < LOCK_ATTEMPTS; attempt++) {
    try {
      const handle = await open(lockPath, 'wx');
      await handle.close();
      return;
    } catch (error: unknown) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST') throw error;
      await new Promise(resolve => setTimeout(resolve, LOCK_RETRY_MS(attempt)));
    }
  }
  throw new Error(`could not acquire .baton/lock after ${LOCK_ATTEMPTS} attempts (file: ${lockPath})`);
}

/**
 * Run a function while holding .baton/lock.
 *
 * - Nested calls in the same active async call chain are re-entrant.
 * - Independent calls in this process are FIFO-serialized.
 * - Separate processes coordinate through the O_EXCL lock file.
 * - The lock is released on success or failure.
 */
export async function withLock<T>(repoRoot: string, fn: () => Promise<T>): Promise<T> {
  const repoKey = path.resolve(repoRoot);
  const inheritedOwner = owners.getStore()?.get(repoKey);
  if (inheritedOwner?.active) return fn();

  const releaseLocal = await acquireLocal(repoKey);
  const lockPath = path.join(repoKey, '.baton', LOCK_FILE);
  let fileAcquired = false;
  const owner: Owner = { active: true };
  const context = new Map(owners.getStore() ?? []);
  context.set(repoKey, owner);

  try {
    await acquireFile(lockPath);
    fileAcquired = true;
    return await owners.run(context, fn);
  } finally {
    owner.active = false;
    if (fileAcquired) {
      try {
        await unlink(lockPath);
      } catch {
        // The owner may have been interrupted after the lock was removed.
      }
    }
    releaseLocal();
  }
}
