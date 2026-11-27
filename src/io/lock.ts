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
  activeTokens: Set<symbol>;
  childQueues: Map<symbol, QueueState>;
}

interface LockScope {
  owner: Owner;
  token: symbol;
}

interface QueueState {
  tail: Promise<void>;
  pending: number;
}

const owners = new AsyncLocalStorage<Map<string, LockScope>>();
const localQueues = new Map<string, QueueState>();

/**
 * Acquire this process's FIFO mutex for a repository.
 * Separate async call chains must queue; nested calls in the same owner do not.
 */
async function acquireQueued<K>(queues: Map<K, QueueState>, key: K): Promise<() => void> {
  const previous = queues.get(key);
  let releaseTurn!: () => void;
  const turn = new Promise<void>(resolve => { releaseTurn = resolve; });
  const tail = previous ? previous.tail.then(() => turn) : turn;
  queues.set(key, { tail, pending: (previous?.pending ?? 0) + 1 });

  if (previous) await previous.tail;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    releaseTurn();

    const current = queues.get(key);
    if (!current) return;
    const pending = current.pending - 1;
    if (pending <= 0) queues.delete(key);
    else queues.set(key, { tail: current.tail, pending });
  };
}

/** Same-process top-level mutex for a repository. */
async function acquireLocal(repoKey: string): Promise<() => void> {
  return acquireQueued(localQueues, repoKey);
}

/** Serialize sibling nested transactions while allowing deeper re-entrancy. */
async function acquireNested(owner: Owner, parentToken: symbol): Promise<() => void> {
  return acquireQueued(owner.childQueues, parentToken);
}

/** Wait for all child lock scopes started within this scope to finish. */
async function drainNested(owner: Owner, token: symbol): Promise<void> {
  // A queued sibling may append another turn while the current tail is being
  // awaited. Keep draining until the queue removes itself after its last turn.
  while (true) {
    const queue = owner.childQueues.get(token);
    if (!queue) return;
    await queue.tail;
  }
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
  const inheritedScope = owners.getStore()?.get(repoKey);

  if (inheritedScope?.owner.active && inheritedScope.owner.activeTokens.has(inheritedScope.token)) {
    // A lock scope owns one child slot. Sibling nested calls must queue; the
    // child gets a fresh token so deeper nesting remains re-entrant.
    const releaseNested = await acquireNested(inheritedScope.owner, inheritedScope.token);
    const nestedToken = Symbol('nested-lock-scope');
    inheritedScope.owner.activeTokens.add(nestedToken);
    const nestedContext = new Map(owners.getStore() ?? []);
    nestedContext.set(repoKey, {
      owner: inheritedScope.owner,
      token: nestedToken,
    });
    try {
      return await owners.run(nestedContext, fn);
    } finally {
      // A child may have started nested work without awaiting it. Drain that
      // work before releasing this scope's queue slot.
      await drainNested(inheritedScope.owner, nestedToken);
      inheritedScope.owner.activeTokens.delete(nestedToken);
      releaseNested();
    }
  }

  const releaseLocal = await acquireLocal(repoKey);
  const lockPath = path.join(repoKey, '.baton', LOCK_FILE);
  let fileAcquired = false;
  const rootToken = Symbol('root-lock-scope');
  const owner: Owner = { active: true, activeTokens: new Set([rootToken]), childQueues: new Map() };
  const context = new Map(owners.getStore() ?? []);
  context.set(repoKey, { owner, token: rootToken });

  try {
    await acquireFile(lockPath);
    fileAcquired = true;
    return await owners.run(context, fn);
  } finally {
    // Hold the cross-process lock until every nested scope that was already
    // started in this owner has drained, even if its caller forgot to await it.
    await drainNested(owner, rootToken);
    owner.activeTokens.delete(rootToken);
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
