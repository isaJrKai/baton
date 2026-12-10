#!/usr/bin/env node
// Static import-boundary guard. Keep cross-trust-domain dependencies explicit.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('src');

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile() && entry.name.endsWith('.ts')) files.push(full);
  }
  return files;
}

function sourceTarget(importer, specifier) {
  if (!specifier.startsWith('.')) return null;
  let target = path.resolve(path.dirname(importer), specifier);
  if (target.endsWith('.js')) target = target.slice(0, -3) + '.ts';
  return path.normalize(target);
}

function within(file, directory) {
  const rel = path.relative(path.join(root, directory), file);
  return rel === '' || (!rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel));
}

function violationsFor(importer, target, specifier) {
  const issues = [];
  if (!target) return issues;
  if (within(importer, 'core') && (within(target, 'commands') || within(target, 'mcp') || within(target, 'harness'))) {
    issues.push('core must not depend on commands, MCP or harness');
  }
  if (within(importer, 'io') && (within(target, 'commands') || within(target, 'mcp') || within(target, 'harness'))) {
    issues.push('IO must not depend on commands, MCP or harness');
  }
  if (within(importer, 'harness') && (within(target, 'commands') || within(target, 'mcp'))) {
    issues.push('harness must not depend on commands or MCP');
  }
  if (within(importer, 'mcp') && target === path.join(root, 'commands', 'verify.ts')) {
    issues.push('MCP must not import the verification command');
  }
  if (within(importer, 'commands') && within(target, 'mcp')) {
    issues.push('commands must not depend on MCP');
  }
  if (within(importer, 'commands') && (
    target === path.join(root, 'io', 'git.ts') ||
    target === path.join(root, 'io', 'ledger-file.ts')
  )) {
    issues.push('commands must use the service boundary, not import Git or ledger IO directly');
  }
  return issues.map(reason => ({ importer, target, specifier, reason }));
}

const files = await walk(root);
const failures = [];
const importPattern = /\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|\bimport\s*['"]([^'"]+)['"]/g;

for (const file of files) {
  const content = await readFile(file, 'utf8');
  let match;
  while ((match = importPattern.exec(content)) !== null) {
    const specifier = match[1] ?? match[2] ?? match[3];
    if (!specifier) continue;
    const target = sourceTarget(file, specifier);
    failures.push(...violationsFor(file, target, specifier));
  }
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`ARCHITECTURE VIOLATION: ${path.relative(process.cwd(), failure.importer)} -> ${failure.specifier}: ${failure.reason}`);
  }
  console.error(`\\n${failures.length} architecture boundary violation(s).`);
  process.exitCode = 1;
} else {
  console.log(`Architecture boundary guard passed (${files.length} source files checked).`);
}
