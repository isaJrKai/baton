// wrrntline bn (T-0013): Baton Notation commands. `bn check` is read-only —
// it parses, validates and lints a BN file and writes nothing (constitution
// B1: no second store; only Warrantline writes results, and this writes none).
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { parse } from '../lang/parser.js';
import { validate } from '../lang/validate.js';
import { readLedger } from '../services/ledger.js';
import { replay } from '../core/ledger-replay.js';

const TASK_FILE_RE = /^T-\d{4}\.md$/;
const DECISION_FILE_RE = /^D-\d{4}\.md$/;

async function listIds(repoRoot: string, dir: string, re: RegExp): Promise<string[]> {
  let files: string[] = [];
  try {
    files = await readdir(path.join(repoRoot, dir));
  } catch {
    return [];
  }
  return files.filter(f => re.test(f)).map(f => f.replace(/\.md$/, ''));
}

/**
 * Validate a BN file against the repo's real ids and print plain-English
 * results. Returns the process exit code: 0 ok (warnings allowed),
 * 1 errors, 2 unreadable file. Writes nothing to the repo.
 */
export async function bnCheck(repoRoot: string, fileArg: string): Promise<number> {
  const filePath = path.resolve(repoRoot, fileArg);
  let source: string;
  try {
    source = await readFile(filePath, 'utf8');
  } catch {
    console.error(`ERROR: cannot read '${fileArg}' — file not found`);
    return 2;
  }

  // Context from the repo: ids on disk plus everything the ledger knows;
  // locked tasks come from the replay (task_locked and after).
  const [taskFiles, decisionFiles, ledger] = await Promise.all([
    listIds(repoRoot, 'project-memory/tasks', TASK_FILE_RE),
    listIds(repoRoot, 'project-memory/decisions', DECISION_FILE_RE),
    readLedger(repoRoot),
  ]);
  const state = replay(ledger.events);
  const taskIds = [...new Set([...taskFiles, ...state.tasks.keys()])];
  const lockedTaskIds = [...state.tasks.entries()]
    .filter(([, t]) => t.status !== 'draft')
    .map(([id]) => id);

  const parsed = parse(source);
  const result = validate(parsed, {
    decisionIds: decisionFiles,
    taskIds,
    lockedTaskIds,
  });

  for (const e of result.errors) {
    console.log(`ERROR ${e.code} ${e.message}`);
    if (e.hint) console.log(`  hint: ${e.hint}`);
  }
  for (const w of result.warnings) {
    console.log(`WARN ${w.code} ${w.message}`);
  }

  if (result.errors.length > 0) {
    console.log(`FAILED: ${result.errors.length} error(s)`);
    return 1;
  }
  const counts = { task: 0, decision: 0, report: 0 };
  for (const b of parsed.blocks) counts[b.kind]++;
  console.log(`OK ${fileArg}: ${counts.task} task(s), ${counts.decision} decision(s), ${counts.report} report(s)`);
  return 0;
}
