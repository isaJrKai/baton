// Phase H — canonical harness loader (H1).
//
// Loads and validates .baton/harness/ — the single source of truth (H1).
// Canonical files are hand-edited; validation problems are collected and
// reported, never silently ignored (H10). Nothing here writes.

import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { readText } from '../io/fs-safe.js';
import {
  HooksSchema, ToolsSchema, PermissionsSchema, ModelsSchema,
  TargetsConfigSchema, TargetSpecSchema, AgentFrontmatterSchema,
  ALL_TARGET_TOOLS,
  type HooksConfig, type ToolsConfig, type PermissionsConfig,
  type ModelsConfig, type TargetsConfig, type TargetSpec, type AgentFrontmatter,
  type TargetTool,
} from './types.js';
import { parseRules, type ParsedRule } from './rules.js';

export interface CanonicalAgent {
  name: string;
  relPath: string;
  frontmatter: AgentFrontmatter;
  body: string;
}

export interface CanonicalSkill {
  name: string;
  relPath: string;
  body: string;
  hasScripts: boolean;
}

export interface CanonicalHarness {
  /** Absolute path of .baton/harness. */
  root: string;
  /** Repo-relative paths of every file present under the harness root. */
  filesPresent: string[];
  rules?: ParsedRule[];
  hooks?: HooksConfig;
  tools?: ToolsConfig;
  permissions?: PermissionsConfig;
  models?: ModelsConfig;
  targets?: TargetsConfig;
  targetSpecs: Partial<Record<TargetTool, TargetSpec>>;
  agents: CanonicalAgent[];
  skills: CanonicalSkill[];
  /** Human-readable validation problems. Never silently dropped (H10). */
  problems: string[];
}

async function exists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}

function yamlProblem(file: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return `${file}: invalid — ${msg}`;
}

/** Parse a YAML file and validate it against a zod schema. */
async function loadYaml<T>(
  abs: string, rel: string, schema: { safeParse(v: unknown): { success: boolean; data?: T; error?: { issues: { message: string; path: (string | number | symbol)[] }[] } } },
  problems: string[],
): Promise<T | undefined> {
  if (!(await exists(abs))) return undefined;
  let raw: unknown;
  try {
    raw = parseYaml(await readText(abs));
  } catch (err) {
    problems.push(yamlProblem(rel, err));
    return undefined;
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const detail = (parsed.error?.issues ?? []).map(i => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
    problems.push(`${rel}: schema invalid — ${detail}`);
    return undefined;
  }
  return parsed.data ?? undefined;
}

/** Load the canonical harness from <repoRoot>/.baton/harness. */
export async function loadCanonical(repoRoot: string): Promise<CanonicalHarness> {
  const root = path.join(repoRoot, '.baton', 'harness');
  const result: CanonicalHarness = {
    root, filesPresent: [], targetSpecs: {}, agents: [], skills: [], problems: [],
  };

  if (!(await exists(root))) {
    result.problems.push('.baton/harness/ does not exist — run: torchpass harness enable');
    return result;
  }

  // Walk the harness dir (2 levels is enough for the canonical format).
  const walk = async (dir: string, prefix: string): Promise<void> => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDirectory()) {
        await walk(path.join(dir, e.name), rel);
      } else {
        result.filesPresent.push(rel);
      }
    }
  };
  await walk(root, '');

  const abs = (rel: string) => path.join(repoRoot, '.baton', 'harness', rel);

  // rules.md
  if (await exists(abs('rules.md'))) {
    try {
      result.rules = parseRules(await readText(abs('rules.md')));
    } catch (err) {
      result.problems.push(yamlProblem('rules.md', err));
    }
  }

  // YAML configs
  result.hooks = await loadYaml(abs('hooks.yaml'), '.baton/harness/hooks.yaml', HooksSchema, result.problems);
  result.tools = await loadYaml(abs('tools.yaml'), '.baton/harness/tools.yaml', ToolsSchema, result.problems);
  result.permissions = await loadYaml(abs('permissions.yaml'), '.baton/harness/permissions.yaml', PermissionsSchema, result.problems);
  result.models = await loadYaml(abs('models.yaml'), '.baton/harness/models.yaml', ModelsSchema, result.problems);
  result.targets = await loadYaml(abs('targets.yaml'), '.baton/harness/targets.yaml', TargetsConfigSchema, result.problems);

  // Target specs (H6: every built target; specs are data files, presence is
  // optional — build refuses targets without a spec).
  for (const tool of ALL_TARGET_TOOLS) {
    const spec = await loadYaml(
      abs(path.join('targets', `${tool}.yaml`)),
      `.baton/harness/targets/${tool}.yaml`,
      TargetSpecSchema,
      result.problems,
    );
    if (spec) result.targetSpecs[tool] = spec;
  }

  // Agents: agents/<name>.md with neutral frontmatter
  const agentsDir = abs('agents');
  if (await exists(agentsDir)) {
    const entries = (await readdir(agentsDir)).filter(f => f.endsWith('.md')).sort();
    for (const f of entries) {
      const rel = `agents/${f}`;
      try {
        const text = await readText(path.join(agentsDir, f));
        const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
        if (!m) {
          result.problems.push(`.baton/harness/${rel}: missing frontmatter block`);
          continue;
        }
        let fmRaw: unknown;
        try {
          fmRaw = parseYaml(m[1] ?? '');
        } catch (err) {
          result.problems.push(yamlProblem(`.baton/harness/${rel} (frontmatter)`, err));
          continue;
        }
        const parsedFm = AgentFrontmatterSchema.safeParse(fmRaw);
        if (!parsedFm.success) {
          const detail = parsedFm.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ');
          result.problems.push(`.baton/harness/${rel}: frontmatter invalid — ${detail}`);
          continue;
        }
        const body = text.slice(m[0].length).trim();
        result.agents.push({ name: parsedFm.data.name, relPath: rel, frontmatter: parsedFm.data, body });
      } catch (err) {
        result.problems.push(yamlProblem(`.baton/harness/${rel}`, err));
      }
    }
  }

  // Skills: skills/<name>/SKILL.md (+ optional scripts/)
  const skillsDir = abs('skills');
  if (await exists(skillsDir)) {
    const dirs = await readdir(skillsDir);
    for (const d of dirs.sort()) {
      const skillDir = path.join(skillsDir, d);
      const skillFile = path.join(skillDir, 'SKILL.md');
      if (!(await exists(skillFile))) {
        // Skip non-directories / dirs without SKILL.md — report if it looks wrong
        result.problems.push(`.baton/harness/skills/${d}: no SKILL.md (canonical skills must live at skills/<name>/SKILL.md)`);
        continue;
      }
      try {
        const body = await readText(skillFile);
        result.skills.push({
          name: d,
          relPath: `skills/${d}/SKILL.md`,
          body,
          hasScripts: (await readdir(skillDir)).some(f => f === 'scripts'),
        });
      } catch (err) {
        result.problems.push(yamlProblem(`.baton/harness/skills/${d}/SKILL.md`, err));
      }
    }
  }

  return result;
}

/** Ids of hooks declared in the canonical harness (event/id pairs). */
export function canonicalHookIds(hooks?: HooksConfig): string[] {
  if (!hooks) return [];
  return Object.entries(hooks.events).flatMap(([event, entries]) => entries.map(e => `${event}/${e.id}`));
}

/**
 * Contents of every canonical file (repo-relative name → text). Used for the
 * parity staleness hash (H4): results recorded against a different canonical
 * state are stale → experimental.
 *
 * Generated bookkeeping inside .baton/harness/ (the manifest, the import
 * report, parity RESULT files) is excluded — the hash covers owner-authored
 * canonical content only, otherwise every run would look like a harness change.
 */
const GENERATED_BOOKKEEPING = /^(\.generated\.json|report\.json|parity\/results-.*\.json)$/;

export async function canonicalContents(repoRoot: string): Promise<Record<string, string>> {
  const c = await loadCanonical(repoRoot);
  const contents: Record<string, string> = {};
  for (const rel of c.filesPresent) {
    if (GENERATED_BOOKKEEPING.test(rel)) continue;
    try {
      contents[rel] = await readText(path.join(repoRoot, '.baton', 'harness', rel));
    } catch {
      contents[rel] = '';
    }
  }
  return contents;
}
