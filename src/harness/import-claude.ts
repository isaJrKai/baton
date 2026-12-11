// Phase H — T1 import from Claude Code.
//
// Parses an existing Claude Code setup and classifies every item:
//   portable | approximated | enforced_elsewhere | unsupported
// and produces the canonical files it would write to .baton/harness/.
//
// Writes NOTHING outside the caller's control: the function returns the
// proposed canonical file contents; the command layer decides what to write.
// Tool folders (.claude/, .mcp.json) are read-only here (addendum §6 T1).
//
// Vendor-format notes: Claude Code formats below reflect the formats Warrantline's
// own repo already carries (AGENTS.md/CLAUDE.md pointer blocks) plus the
// documented settings schema. Anything the vendor changes breaks this parser
// loudly (validation errors), never silently (H10).

import { readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { readText } from '../io/fs-safe.js';
import { scan } from '../core/secrets.js';
import {
  ALL_AGENT_CAPABILITIES, DEFAULT_SEVERITY,
  type AgentCapabilities, type TranslationItem,
} from './types.js';
import { parseRules, stripPointerBlocks } from './rules.js';
import {
  DEFAULT_MODELS_YAML, DEFAULT_PARITY_TASKS_YAML, DEFAULT_TARGETS_YAML,
} from './scaffold.js';

export interface CanonicalWrite {
  relPath: string;
  content: string;
}

export interface ImportResult {
  sourceTool: string;
  items: TranslationItem[];
  /** Proposed canonical files (written only where missing by the caller). */
  canonicalWrites: CanonicalWrite[];
  /** Canonical files that already exist and will NOT be overwritten. */
  skippedExisting: string[];
  /** Source files detected in the repo. */
  detected: string[];
  problems: string[];
}

async function exists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}

// Claude tool name → capability (T5). Unmapped tools → 'unknown'.
const TOOL_CAPABILITY: Record<string, 'read' | 'edit' | 'shell' | 'network' | 'web'> = {
  Read: 'read', Grep: 'read', Glob: 'read', LS: 'read', NotebookRead: 'read',
  Edit: 'edit', Write: 'edit', MultiEdit: 'edit', NotebookEdit: 'edit',
  Bash: 'shell', Task: 'shell',
  WebFetch: 'network', WebSearch: 'network',
};

function toolToCapability(tool: string): 'read' | 'edit' | 'shell' | 'network' | 'web' | 'unknown' {
  if (TOOL_CAPABILITY[tool]) return TOOL_CAPABILITY[tool];
  if (tool.startsWith('mcp__')) return 'unknown'; // MCP tools: capability depends on the server (T5)
  return 'unknown';
}

// Claude model names → neutral tiers (H9: the tier, never the name, is stored).
function modelToTier(model: string | undefined): 'high' | 'mid' | 'low' | undefined {
  if (!model) return undefined;
  const m = model.toLowerCase();
  if (m.includes('opus')) return 'high';
  if (m.includes('sonnet')) return 'mid';
  if (m.includes('haiku')) return 'low';
  return undefined; // inherit / unknown → unset (advisory routing only)
}

// Canonical hook event vocabulary (§3). Claude-only events still map onto the
// canonical vocabulary; classification records which are portable per target.
const CLAUDE_EVENT_MAP: Record<string, { event: string; portable: boolean }> = {
  PreToolUse: { event: 'pre_tool_use', portable: true },
  PostToolUse: { event: 'post_tool_use', portable: true },
  SessionStart: { event: 'session_start', portable: true },
  SessionEnd: { event: 'session_end', portable: true },
  UserPromptSubmit: { event: 'prompt_submit', portable: false },
  Stop: { event: 'stop', portable: false },
  SubagentStop: { event: 'subagent_stop', portable: false },
  PreCompact: { event: 'pre_compact', portable: false },
  Notification: { event: 'notification', portable: false },
};

interface ClaudeHookDef { type: string; command: string }
interface ClaudeHookMatcher { matcher?: string; hooks?: ClaudeHookDef[] }

/** Parse `---\n<yaml>\n---` frontmatter; returns null when absent/invalid. */
function splitFrontmatter(text: string): { fm: Record<string, unknown>; body: string } | null {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return null;
  try {
    const fm = parseYaml(m[1] ?? '');
    if (fm && typeof fm === 'object' && !Array.isArray(fm)) {
      return { fm: fm as Record<string, unknown>, body: text.slice(m[0].length).trim() };
    }
    return null;
  } catch {
    return null;
  }
}

export async function importClaude(repoRoot: string): Promise<ImportResult> {
  const items: TranslationItem[] = [];
  const canonicalWrites: CanonicalWrite[] = [];
  const skippedExisting: string[] = [];
  const detected: string[] = [];
  const problems: string[] = [];

  // ---------- 1. Rules from CLAUDE.md (fallback AGENTS.md) ----------
  // A file that only carries Warrantline's pointer block (wrrntline init) is NOT a
  // Claude setup — skip it rather than re-importing Warrantline's own instructions.
  const ruleCandidates = [
    ...(await exists(path.join(repoRoot, 'CLAUDE.md'))) ? ['CLAUDE.md'] : [],
    ...(await exists(path.join(repoRoot, 'AGENTS.md'))) ? ['AGENTS.md'] : [],
  ];
  let rulesSrc: string | null = null;
  let rulesText = '';
  for (const candidate of ruleCandidates) {
    const stripped = stripPointerBlocks(await readText(path.join(repoRoot, candidate)));
    if (stripped.trim().length > 0) {
      rulesSrc = candidate;
      rulesText = stripped;
      break;
    }
  }
  let ruleCount = 0;
  if (rulesSrc) {
    detected.push(rulesSrc);
    const rules = parseRules(rulesText);
    const rendered = rules
      .map(r => `- ${r.text}${r.tagged ? ` [#${r.severity}]` : ''}`)
      .join('\n');
    canonicalWrites.push({
      relPath: 'rules.md',
      content: `# Project rules\n\nImported from ${rulesSrc}.\n\n${rendered}\n`,
    });
    for (const r of rules) {
      ruleCount++;
      items.push({
        id: `rule-${String(ruleCount).padStart(3, '0')}`,
        source: `${rulesSrc}:${r.line}`,
        source_kind: 'rule',
        title: r.text.slice(0, 200),
        classification: 'portable',
        severity: r.severity,
        destination: '.baton/harness/rules.md',
        note: r.tagged ? undefined : 'untagged in source — defaulted to important',
      });
    }
  }

  // ---------- 2. Skills (.claude/skills/<name>/SKILL.md) ----------
  const claudeSkillsDir = path.join(repoRoot, '.claude', 'skills');
  if (await exists(claudeSkillsDir)) {
    detected.push('.claude/skills/');
    for (const d of (await readdir(claudeSkillsDir)).sort()) {
      const skillFile = path.join(claudeSkillsDir, d, 'SKILL.md');
      if (!(await exists(skillFile))) continue;
      const text = await readText(skillFile);
      canonicalWrites.push({ relPath: `skills/${d}/SKILL.md`, content: text });
      const fm = splitFrontmatter(text);
      items.push({
        id: `skill-${d}`,
        source: `.claude/skills/${d}/SKILL.md`,
        source_kind: 'skill',
        title: (typeof fm?.fm.description === 'string' ? fm.fm.description : d).slice(0, 200),
        classification: 'portable',
        severity: DEFAULT_SEVERITY,
        destination: `.baton/harness/skills/${d}/SKILL.md`,
        note: 'skills are a shared open standard',
      });
    }
  }

  // ---------- 3. Commands (.claude/commands/*.md → canonical skills) ----------
  const commandsDir = path.join(repoRoot, '.claude', 'commands');
  if (await exists(commandsDir)) {
    detected.push('.claude/commands/');
    for (const f of (await readdir(commandsDir)).filter(x => x.endsWith('.md')).sort()) {
      const name = f.replace(/\.md$/, '');
      const text = await readText(path.join(commandsDir, f));
      const fm = splitFrontmatter(text);
      const description = typeof fm?.fm.description === 'string' ? fm.fm.description : `Imported command ${name}`;
      const body = fm ? fm.body : text;
      canonicalWrites.push({
        relPath: `skills/${name}/SKILL.md`,
        content: `---\nname: ${name}\ndescription: ${JSON.stringify(description.slice(0, 300))}\n---\n\n${body}\n`,
      });
      items.push({
        id: `command-${name}`,
        source: `.claude/commands/${f}`,
        source_kind: 'command',
        title: description.slice(0, 200),
        classification: 'portable',
        severity: DEFAULT_SEVERITY,
        destination: `.baton/harness/skills/${name}/SKILL.md`,
        note: 'Claude command emitted as a canonical skill (commands are skills, §4)',
      });
    }
  }

  // ---------- 4. Helper agents (.claude/agents/<name>.md) ----------
  const agentsDir = path.join(repoRoot, '.claude', 'agents');
  if (await exists(agentsDir)) {
    detected.push('.claude/agents/');
    for (const f of (await readdir(agentsDir)).filter(x => x.endsWith('.md')).sort()) {
      const text = await readText(path.join(agentsDir, f));
      const fm = splitFrontmatter(text);
      if (!fm) {
        items.push({
          id: `agent-${f.replace(/\.md$/, '')}`,
          source: `.claude/agents/${f}`,
          source_kind: 'agent',
          title: `${f} (unparsable frontmatter)`,
          classification: 'unsupported',
          severity: DEFAULT_SEVERITY,
          note: 'agent file has no parseable YAML frontmatter — skipped rather than guessed',
        });
        problems.push(`.claude/agents/${f}: no parseable frontmatter`);
        continue;
      }
      const name = typeof fm.fm.name === 'string' && fm.fm.name.length > 0
        ? fm.fm.name
        : f.replace(/\.md$/, '');
      const description = typeof fm.fm.description === 'string' ? fm.fm.description : name;
      // tools → capabilities. mcp__* tools cannot be expressed as capabilities.
      const tools = Array.isArray(fm.fm.tools) ? fm.fm.tools.map(String) : null;
      const mcpToolRefs = tools?.filter(t => t.startsWith('mcp__')) ?? [];
      const capabilities: AgentCapabilities = tools
        ? [...new Set(tools.map(toolToCapability).filter(c => c !== 'unknown'))] as AgentCapabilities
        : ALL_AGENT_CAPABILITIES;
      const tier = modelToTier(typeof fm.fm.model === 'string' ? fm.fm.model : undefined);
      const fmLines = [
        '---',
        `name: ${name}`,
        `description: ${JSON.stringify(description.slice(0, 300))}`,
        `capabilities: [${capabilities.join(', ')}]`,
        ...(tier ? [`model_tier: ${tier}`] : []),
        '---',
        '',
        fm.body,
        '',
      ];
      canonicalWrites.push({ relPath: `agents/${name}.md`, content: fmLines.join('\n') });
      const hasUnknown = tools ? tools.map(toolToCapability).some(c => c === 'unknown') : false;
      items.push({
        id: `agent-${name}`,
        source: `.claude/agents/${f}`,
        source_kind: 'agent',
        title: description.slice(0, 200),
        classification: mcpToolRefs.length > 0 ? 'approximated' : 'portable',
        severity: DEFAULT_SEVERITY,
        destination: `.baton/harness/agents/${name}.md`,
        note: mcpToolRefs.length > 0
          ? `tool list included MCP tools (${mcpToolRefs.join(', ')}) — MCP connections are carried in tools.yaml, not agent capabilities`
          : (hasUnknown ? 'unknown tools in source list were dropped from capabilities (T5)' : undefined),
      });
    }
  }

  // ---------- 5. Hooks + permissions (.claude/settings.json) ----------
  const settingsPath = path.join(repoRoot, '.claude', 'settings.json');
  if (await exists(settingsPath)) {
    detected.push('.claude/settings.json');
    let settings: Record<string, unknown>;
    try {
      settings = JSON.parse(await readText(settingsPath)) as Record<string, unknown>;
    } catch (err) {
      problems.push(`.claude/settings.json: invalid JSON — ${err instanceof Error ? err.message : err}`);
      settings = {};
    }

    // Hooks
    const hooks = settings.hooks as Record<string, ClaudeHookMatcher[]> | undefined;
    if (hooks && typeof hooks === 'object') {
      const events: Record<string, Array<{ id: string; run: string; description?: string }>> = {};
      let hookIdx = 0;
      for (const [claudeEvent, matchers] of Object.entries(hooks)) {
        if (!Array.isArray(matchers)) continue;
        const mapped = CLAUDE_EVENT_MAP[claudeEvent];
        if (!mapped) {
          items.push({
            id: `hook-${claudeEvent.toLowerCase()}`,
            source: `.claude/settings.json#hooks.${claudeEvent}`,
            source_kind: 'hook',
            title: `${claudeEvent} hook (${matchers.length} entr${matchers.length === 1 ? 'y' : 'ies'})`,
            classification: 'unsupported',
            severity: DEFAULT_SEVERITY,
            note: `event ${claudeEvent} has no canonical equivalent — carried nowhere rather than guessed`,
          });
          continue;
        }
        const entries: Array<{ id: string; run: string; description?: string }> = [];
        matchers.forEach((matcherObj, mi) => {
          for (const h of matcherObj.hooks ?? []) {
            if (h.type !== 'command' || typeof h.command !== 'string') {
              items.push({
                id: `hook-${mapped.event}-${entries.length}`,
                source: `.claude/settings.json#hooks.${claudeEvent}[${mi}]`,
                source_kind: 'hook',
                title: `${claudeEvent} hook of type ${h.type ?? '?'}`,
                classification: 'unsupported',
                severity: DEFAULT_SEVERITY,
                note: 'only command-type hooks have a canonical form',
              });
              continue;
            }
            hookIdx++;
            const id = `${mapped.event}-${String(hookIdx).padStart(2, '0')}`;
            entries.push({
              id,
              run: h.command,
              ...(matcherObj.matcher ? { description: `matcher: ${matcherObj.matcher}` } : {}),
            });
            items.push({
              id: `hook-${id}`,
              source: `.claude/settings.json#hooks.${claudeEvent}[${mi}]`,
              source_kind: 'hook',
              title: `${claudeEvent} → ${mapped.event}: ${h.command.slice(0, 120)}`,
              classification: mapped.portable ? 'portable' : 'approximated',
              severity: DEFAULT_SEVERITY,
              destination: `.baton/harness/hooks.yaml`,
              ...(mapped.portable ? {} : {
                note: 'event set is narrower in other targets — carried as approximation, re-tag severity/repo_enforcement in hooks.yaml if it must be enforced',
              }),
            });
          }
        });
        if (entries.length > 0) events[mapped.event] = entries;
      }
      const hooksYaml = renderHooksYaml(events);
      canonicalWrites.push({ relPath: 'hooks.yaml', content: hooksYaml });
    }

    // Permissions
    const perms = settings.permissions as { allow?: string[]; ask?: string[]; deny?: string[]; defaultMode?: string } | undefined;
    if (perms && typeof perms === 'object') {
      const rules: Array<{ capability: string; pattern: string; mode: string }> = [];
      const addRules = (list: string[] | undefined, mode: 'allow' | 'ask' | 'deny') => {
        for (const entry of list ?? []) {
          // Entry shape: "Tool(pattern)" (e.g. Bash(npm run *), Read(./docs/**)).
          // MCP tool ids keep their full shape: mcp__<server>__<tool>.
          const m = entry.match(/^([A-Za-z_][A-Za-z0-9_]*|mcp__[a-zA-Z0-9_-]+(?:__[a-zA-Z0-9_-]+)*)(?:\((.*)\))?$/);
          const tool = (m && m[1]) ? m[1] : entry;
          const pattern = m?.[2] ?? entry;
          const capability = toolToCapability(tool);
          // T5: unknown or unmappable permissions → ask or deny, never allow (S9).
          const effectiveMode: 'allow' | 'ask' | 'deny' =
            capability === 'unknown' && mode === 'allow' ? 'ask' : mode;
          rules.push({ capability, pattern, mode: effectiveMode });
          items.push({
            id: `permission-${rules.length}`,
            source: `.claude/settings.json#permissions.${mode}[${entry}]`,
            source_kind: 'permission',
            title: `${effectiveMode} ${entry}`,
            classification: capability === 'unknown' ? 'approximated' : 'portable',
            severity: DEFAULT_SEVERITY,
            destination: '.baton/harness/permissions.yaml',
            ...(effectiveMode !== mode
              ? { note: `capability unknown for ${tool} — allow downgraded to ask (T5, never widen)` }
              : {}),
          });
        }
      };
      addRules(perms.allow, 'allow');
      addRules(perms.ask, 'ask');
      addRules(perms.deny, 'deny');
      const permYaml = renderPermissionsYaml(rules);
      canonicalWrites.push({ relPath: 'permissions.yaml', content: permYaml });
      if (typeof perms.defaultMode === 'string') {
        items.push({
          id: 'permission-defaultmode',
          source: '.claude/settings.json#permissions.defaultMode',
          source_kind: 'permission',
          title: `defaultMode: ${perms.defaultMode}`,
          classification: 'unsupported',
          severity: DEFAULT_SEVERITY,
          note: 'Claude-specific permission mode has no neutral equivalent — set explicit defaults in permissions.yaml',
        });
      }
    }
  }

  // ---------- 6. MCP servers (.mcp.json) ----------
  const mcpPath = path.join(repoRoot, '.mcp.json');
  if (await exists(mcpPath)) {
    detected.push('.mcp.json');
    let mcp: { mcpServers?: Record<string, { command?: string; args?: string[]; env?: Record<string, string> }> };
    try {
      mcp = JSON.parse(await readText(mcpPath));
    } catch (err) {
      problems.push(`.mcp.json: invalid JSON — ${err instanceof Error ? err.message : err}`);
      mcp = {};
    }
    const servers: Record<string, { command: string; args?: string[]; env?: Record<string, string> }> = {};
    for (const [name, def] of Object.entries(mcp.mcpServers ?? {})) {
      if (!def || typeof def.command !== 'string') {
        items.push({
          id: `mcp-${name}`,
          source: `.mcp.json#${name}`,
          source_kind: 'mcp',
          title: `MCP server ${name} (no command)`,
          classification: 'unsupported',
          severity: DEFAULT_SEVERITY,
          note: 'non-command MCP definitions (remote/URL) have no canonical form yet — skipped rather than guessed',
        });
        continue;
      }
      const env: Record<string, string> = {};
      let envApproximated = false;
      for (const [envKey, envVal] of Object.entries(def.env ?? {})) {
        if (typeof envVal !== 'string') continue;
        if (/^\$\{[A-Za-z0-9_]+\}$/.test(envVal)) {
          env[envKey] = envVal; // already an env-name reference — portable (H5)
          continue;
        }
        // H5: never carry values. Replace with ${ENV_KEY} reference.
        env[envKey] = `\${${envKey}}`;
        const secretish = scan(`${envKey}=${envVal}`);
        envApproximated = true;
        items.push({
          id: `mcp-${name}-env-${envKey}`,
          source: `.mcp.json#${name}.env.${envKey}`,
          source_kind: 'mcp',
          title: `env ${envKey} for MCP server ${name}`,
          classification: 'approximated',
          severity: secretish.length > 0 ? 'critical' : 'important',
          destination: '.baton/harness/tools.yaml',
          note: secretish.length > 0
            ? 'literal value looked like a credential — replaced by ${' + envKey + '} reference; set it in the environment before use'
            : `literal value replaced by \${${envKey}} reference (H5: names, not values)`,
        });
      }
      servers[name] = { command: def.command, ...(def.args ? { args: def.args } : {}), ...(Object.keys(env).length > 0 ? { env } : {}) };
      if (!envApproximated) {
        items.push({
          id: `mcp-${name}`,
          source: `.mcp.json#${name}`,
          source_kind: 'mcp',
          title: `MCP server ${name}: ${def.command}`,
          classification: 'portable',
          severity: DEFAULT_SEVERITY,
          destination: '.baton/harness/tools.yaml',
        });
      }
    }
    canonicalWrites.push({ relPath: 'tools.yaml', content: renderToolsYaml(servers) });
  }

  // ---------- 7. Owner-only configs (never imported from a tool) ----------
  // targets.yaml / models.yaml / parity/tasks.yaml are owner decisions (§7):
  // they are scaffolded, not derived from Claude's setup.
  for (const f of [
    { relPath: 'targets.yaml', content: DEFAULT_TARGETS_YAML, reason: 'owner decision (which tools to emit for)' },
    { relPath: 'models.yaml', content: DEFAULT_MODELS_YAML, reason: 'owner config (model tiers — H9, OWNER-DECISION)' },
    { relPath: 'parity/tasks.yaml', content: DEFAULT_PARITY_TASKS_YAML, reason: 'parity suite definitions' },
  ]) {
    items.push({
      id: `owner-${f.relPath.replace(/[^a-z0-9]/gi, '-')}`,
      source: '(none)',
      source_kind: 'rule',
      title: `${f.relPath} scaffolded — ${f.reason}`,
      classification: 'portable',
      severity: DEFAULT_SEVERITY,
      destination: `.baton/harness/${f.relPath}`,
    });
    canonicalWrites.push({ relPath: f.relPath, content: f.content });
  }

  // Sort items for a stable, readable report.
  const kindOrder: Record<TranslationItem['source_kind'], number> = {
    rule: 0, skill: 1, command: 2, agent: 3, hook: 4, mcp: 5, permission: 6,
  };
  items.sort((a, b) => kindOrder[a.source_kind] - kindOrder[b.source_kind] || a.id.localeCompare(b.id));

  return { sourceTool: 'claude-code', items, canonicalWrites, skippedExisting, detected, problems };
}

// ---------- YAML renderers (stable, hand-editable output) ----------

function yamlScalar(v: string): string {
  return JSON.stringify(v);
}

function renderHooksYaml(events: Record<string, Array<{ id: string; run: string; description?: string }>>): string {
  const lines = [
    'baton_version: 1',
    '# Lifecycle events: session_start, prompt_submit, pre_tool_use, post_tool_use,',
    '# stop, subagent_stop, pre_compact, notification, session_end.',
    '# severity: critical | important (default) | advisory. Re-tag as needed.',
    'events:',
  ];
  const eventKeys = Object.keys(events);
  if (eventKeys.length === 0) {
    lines.push('  {}');
    return lines.join('\n') + '\n';
  }
  for (const event of eventKeys) {
    lines.push(`  ${event}:`);
    for (const e of events[event] ?? []) {
      lines.push(`    - id: ${e.id}`);
      lines.push(`      severity: important`);
      lines.push(`      run: ${yamlScalar(e.run)}`);
      if (e.description) lines.push(`      description: ${yamlScalar(e.description)}`);
    }
  }
  return lines.join('\n') + '\n';
}

function renderPermissionsYaml(rules: Array<{ capability: string; pattern: string; mode: string }>): string {
  const lines = [
    'baton_version: 1',
    '# Least privilege (H4). Unlisted capabilities default to ask.',
    'defaults:',
    '  read: allow',
    '  edit: ask',
    '  shell: ask',
    '  network: ask',
    '  web: ask',
    '  delete: ask',
    'rules:',
  ];
  if (rules.length === 0) {
    lines.push('  []');
    return lines.join('\n') + '\n';
  }
  for (const r of rules) {
    lines.push(`  - { capability: ${r.capability}, pattern: ${yamlScalar(r.pattern)}, mode: ${r.mode} }`);
  }
  return lines.join('\n') + '\n';
}

function renderToolsYaml(servers: Record<string, { command: string; args?: string[]; env?: Record<string, string> }>): string {
  const lines = [
    'baton_version: 1',
    '# env holds VARIABLE NAMES (${NAME} references) — never values (H5).',
    '# Set the variables in the environment; build fails if a literal value lands here.',
    'servers:',
  ];
  const names = Object.keys(servers);
  if (names.length === 0) {
    lines.push('  {}');
    return lines.join('\n') + '\n';
  }
  for (const name of names) {
    const s = servers[name] ?? { command: '' };
    lines.push(`  ${name}:`);
    lines.push(`    command: ${yamlScalar(s.command)}`);
    if (s.args && s.args.length > 0) {
      lines.push(`    args: [${s.args.map(yamlScalar).join(', ')}]`);
    }
    if (s.env && Object.keys(s.env).length > 0) {
      lines.push('    env:');
      for (const [k, v] of Object.entries(s.env)) lines.push(`      ${k}: ${yamlScalar(v)}`);
    }
  }
  return lines.join('\n') + '\n';
}

export { splitFrontmatter };
