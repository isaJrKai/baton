#!/usr/bin/env node
// guard-cycles — zero-dependency import-cycle detector for src/.
// Bailo runs madge --circular; we own the tooling instead (zero new deps).
// Conservative: every static import or re-export edge counts (type-only
// imports are erased at compile time, so they are ignored).
import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve(process.cwd(), 'src');
if (!fs.existsSync(srcDir)) {
  console.error('guard-cycles: src/ not found (run from repo root)');
  process.exit(2);
}

// Collect every .ts file under src/.
const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.ts')) files.push(full);
  }
})(srcDir);

// Static import / re-export specifiers. type-only forms are erased by tsc and
// cannot create runtime cycles, so they are deliberately not edges.
const IMPORT_RE = [
  /^\s*import\s+(?!type\b)[^'"]*?from\s*['"]([^'"]+)['"]/gm,
  /^\s*import\s*['"]([^'"]+)['"]/gm, // side-effect imports
  /^\s*export\s+(?!type\b)[^'"]*?from\s*['"]([^'"]+)['"]/gm,
];

function resolveSpec(fromFile, spec) {
  if (!spec.startsWith('.')) return null; // bare package specifier: not our graph
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [];
  if (base.endsWith('.js')) {
    const tsBase = base.slice(0, -3); // source imports use .js suffix compiled from .ts
    candidates.push(`${tsBase}.ts`, path.join(tsBase, 'index.ts'));
  } else {
    candidates.push(base, `${base}.ts`, path.join(base, 'index.ts'));
  }
  return candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) || null;
}

const graph = new Map(); // file -> Set<file>
for (const file of files) {
  const txt = fs.readFileSync(file, 'utf8');
  const edges = new Set();
  for (const re of IMPORT_RE) {
    for (const m of txt.matchAll(re)) {
      const target = resolveSpec(file, m[1]);
      if (target && target !== file) edges.add(target);
    }
  }
  graph.set(file, edges);
}

// Iterative DFS with colors; report the first cycle with its full path.
const WHITE = 0, GRAY = 1, BLACK = 2;
const color = new Map(files.map((f) => [f, WHITE]));
let cycle = null;

function findCycle(start) {
  const stack = [[start, []]];
  while (stack.length) {
    const [node, trail] = stack.pop();
    if (color.get(node) === BLACK) continue;
    if (color.get(node) === GRAY) {
      const at = trail.indexOf(node);
      return at === -1 ? [node, node] : [...trail.slice(at), node];
    }
    color.set(node, GRAY);
    const nextTrail = [...trail, node];
    const edges = [...graph.get(node)].sort(); // deterministic order
    for (let i = edges.length - 1; i >= 0; i--) {
      const next = edges[i];
      if (color.get(next) !== BLACK) stack.push([next, nextTrail]);
    }
  }
  return null;
}

// GRAY marks must be reset per-root for a trail-based search above; simpler
// correct approach: per-root recursive-style search with local visited trail.
color.clear();
for (const f of files) color.set(f, WHITE);

for (const root of files.sort()) {
  if (color.get(root) !== WHITE) continue;
  const stack = [[root, [root]]];
  while (stack.length && !cycle) {
    const [node, trail] = stack.pop();
    for (const next of [...graph.get(node)].sort()) {
      if (next === root) { cycle = [...trail, root]; break; }
      if (color.get(next) === WHITE && !trail.includes(next)) {
        stack.push([next, [...trail, next]]);
      }
    }
    color.set(node, BLACK);
  }
  if (cycle) break;
}

if (cycle) {
  const rel = cycle.map((f) => path.relative(srcDir, f));
  console.error('guard-cycles: FAIL — import cycle detected:');
  console.error('  ' + rel.join(' -> '));
  console.error('Break the cycle: extract shared types or invert the dependency.');
  process.exit(1);
}
console.log(`guard-cycles: OK — ${files.length} files, no import cycles.`);
