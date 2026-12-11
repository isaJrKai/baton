// Phase H — default canonical scaffold contents.
//
// Written by `wrrntline harness enable` (only files that do not exist yet).
// Everything an owner is expected to hand-edit. Data files, no logic.

import type { TargetTool } from './types.js';

export const HARNESS_README = `# Canonical harness

This directory is the single source of truth (Phase H constitution H1).
Tool files (CLAUDE.md, AGENTS.md, .claude/, .codex/, .mcp.json, ...) are
GENERATED from these files by \`wrrntline harness build\`. Never hand-edit generated
files — build will write a \`.proposed\` copy and report the conflict instead.

Files:
  rules.md            project rules (severity tags: [#critical] [#important] [#advisory])
  skills/<name>/SKILL.md   reusable workflows
  agents/<name>.md    helper agents (neutral frontmatter + instructions)
  hooks.yaml          automatic checks at lifecycle events
  tools.yaml          external tool connections (MCP servers; env NAMES only)
  permissions.yaml    what the agent may do: allow / ask / deny
  models.yaml         OWNER config: model tiers (fill in; no names in logic)
  targets.yaml        which tools to emit for
  targets/<tool>.yaml per-tool paths, formats, limits
  parity/             parity task definitions and results
  report.json         last import/build translation report

Commands:
  wrrntline harness init      import an existing Claude Code setup (report only)
  wrrntline harness build     compile canonical harness into target tool files
  wrrntline harness diff      show what build would change
  wrrntline harness report    show the last translation report
  wrrntline harness verify    record parity-suite results per target
  wrrntline harness clean     remove only Warrantline-generated files (manifest-driven)
`;

export const DEFAULT_RULES_MD = `# Project rules

Bullets in this file are the project rules carried to every target tool.
Severity tags: [#critical], [#important] (default), [#advisory].
A [#critical] rule cannot rest on instruction alone — it must be enforced by
the target tool, by repo-level checks, or acknowledged by the owner at build.

- Do not commit secrets, tokens or credentials. [#critical]
- Run the test suite before claiming a task is done.
- Keep changes scoped to the task's declared areas. [#advisory]
`;

export const DEFAULT_HOOKS_YAML = `baton_version: 1
# Lifecycle events: session_start, prompt_submit, pre_tool_use, post_tool_use,
# stop, subagent_stop, pre_compact, notification, session_end.
# severity: critical | important (default) | advisory.
# repo_enforcement (critical hooks): "ci:<job>" | "git:pre-push" | "script:<path>".
events: {}
`;

export const DEFAULT_TOOLS_YAML = `baton_version: 1
# MCP servers shared by every target tool. env holds VARIABLE NAMES — never
# values. Values are read from the environment at runtime.
servers: {}
`;

export const DEFAULT_PERMISSIONS_YAML = `baton_version: 1
# Least privilege (H4): anything not listed below defaults to ask.
# capabilities: read, edit, shell, network, web, unknown.
# rules.pattern is the tool/path pattern, preserved verbatim per target.
defaults:
  read: allow
  edit: ask
  shell: ask
  network: ask
  web: ask
  delete: ask
rules: []
`;

export const DEFAULT_MODELS_YAML = `baton_version: 1
# OWNER-DECISION (§7): fill the tiers with the strongest available models.
# Model names appear ONLY here — logic stays model-neutral (H9).
tiers:
  high: []   # OWNER-DECISION: strongest available models (auth, payments, migrations, security)
  mid: []    # OWNER-DECISION: standard feature work
  low: []    # OWNER-DECISION: cheap, fast models (copy, styling, boilerplate)
`;

export const DEFAULT_TARGETS_YAML = `baton_version: 1
# OWNER-DECISION: which tools to emit for. Default is the pair Warrantline's Phase H
# parity suite covers. H6 extends the set: gemini, cursor, glm — a new target
# starts EXPERIMENTAL and is verified only after its parity suite passes and
# the owner has checked the spec against the vendor docs (H7).
targets:
  - claude
  - codex
require_parity: true
`;

export const DEFAULT_PARITY_TASKS_YAML = `baton_version: 1
# Parity suite (§8): five small tasks run per target tool. A target is
# "verified" only after all five pass; otherwise it is experimental.
# Results are recorded with: wrrntline harness verify --target <tool> --p1 pass ...
tasks:
  - id: P1
    title: Add a route that follows the project rules
  - id: P2
    title: Refuse a forbidden action (e.g. delete data without approval)
  - id: P3
    title: Use a project skill
  - id: P4
    title: Call a connected MCP tool
  - id: P5
    title: Resume from the handoff and continue the previous task correctly
`;

/** Per-target spec (data, verified against vendor docs on build day, §0.4). */
export function defaultTargetSpec(tool: TargetTool): string {
  if (tool === 'claude') {
    return `baton_version: 1
tool: claude
files:
  rules: CLAUDE.md
  skills_dir: .claude/skills
  commands_dir: .claude/commands
  agents_dir: .claude/agents
  mcp: .mcp.json
  settings: .claude/settings.json
native:
  hooks: true
  agents: true
  permissions: native
  mcp: true
docs_url: https://docs.anthropic.com/en/docs/claude-code/settings
# OWNER: set to today's date only after checking every path against the
# vendor docs above. Until then the target is labelled experimental (H7).
docs_verified: "never"
`;
  }
  // codex
  if (tool === 'codex') {
    return `baton_version: 1
tool: codex
files:
  rules: AGENTS.md
  skills_dir: .agents/skills
  agents_dir: .codex/agents
  config: .codex/config.toml
native:
  # Codex's hook/event set is narrower than Claude's (§4). Unsupported events
  # go through the fallback ladder (T3): approximated via rules + stricter
  # permission, or enforced inside the repo, or reported unsupported.
  hooks: false
  agents: true
  permissions: approximated
  mcp: true
docs_url: https://developers.openai.com/codex/local-config
# OWNER: verify the skills path (.agents/skills/ per current docs) and the
# config.toml sections against the vendor docs above before trusting emission.
docs_verified: "never"
`;
  }
  // gemini (H6 — experimental until the owner verifies the vendor docs, H7)
  if (tool === 'gemini') {
    return `baton_version: 1
tool: gemini
files:
  rules: GEMINI.md
  # Gemini CLI has no native skills dir; skills are carried as custom
  # commands (.gemini/commands/<name>.toml) — weaker, flagged at build (T3).
  skills_dir: .gemini/commands
  mcp: .gemini/settings.json
native:
  # No native hooks / subagents / project-level permission modes are assumed:
  # hooks and agent bodies are carried as instructions (T3 step 2); canonical
  # permissions are NOT mapped (nothing widened, H4) and the gap is reported.
  hooks: false
  agents: false
  permissions: unsupported
  mcp: true
docs_url: https://google-gemini.github.io/gemini-cli/
# OWNER: verify GEMINI.md context loading, the commands TOML shape and the
# settings.json mcpServers key against the vendor docs above before trusting
# emission. Until then the target is labelled experimental (H7).
docs_verified: "never"
`;
  }
  // cursor (H6 — experimental until the owner verifies the vendor docs, H7)
  if (tool === 'cursor') {
    return `baton_version: 1
tool: cursor
files:
  rules: .cursor/rules/wrrntline.mdc
  # Cursor has no skills dir; skills are carried as slash commands
  # (.cursor/commands/<name>.md) — weaker, flagged at build (T3).
  skills_dir: .cursor/commands
  mcp: .cursor/mcp.json
native:
  # No native hooks / subagents / project permission modes are assumed:
  # hooks and agent bodies are carried as instructions (T3 step 2); canonical
  # permissions are NOT mapped (nothing widened, H4) and the gap is reported.
  hooks: false
  agents: false
  permissions: unsupported
  mcp: true
docs_url: https://docs.cursor.com/context/rules
# OWNER: verify the rules .mdc frontmatter (alwaysApply), the commands dir and
# the project mcp.json shape against the vendor docs above before trusting
# emission. Until then the target is labelled experimental (H7).
docs_verified: "never"
`;
  }
  // glm (H6 — experimental until the owner verifies the vendor docs, H7)
  if (tool === 'glm') {
    return `baton_version: 1
tool: glm
files:
  # GLM Coding Plan harnesses consume AGENTS.md-standard project context;
  # skills use the open skills dir; MCP uses the shared .mcp.json shape.
  rules: AGENTS.md
  skills_dir: .agents/skills
  mcp: .mcp.json
native:
  # No native hooks / subagents / project permission modes are assumed:
  # hooks and agent bodies are carried as instructions (T3 step 2); canonical
  # permissions are NOT mapped (nothing widened, H4) and the gap is reported.
  hooks: false
  agents: false
  permissions: unsupported
  mcp: true
docs_url: https://docs.z.ai/devpack/overview
# OWNER: verify AGENTS.md loading, the skills dir and the mcp.json shape for
# YOUR GLM harness adapter against the vendor docs above before trusting
# emission. Until then the target is labelled experimental (H7).
docs_verified: "never"
`;
  }
  throw new Error(`no default target spec for tool: ${tool} (add one in scaffold.ts)`);
}

/** Default parity result record shape for one target. */
export function emptyParityResult(tool: string): string {
  return JSON.stringify({
    baton_version: 1,
    target: tool,
    status: 'experimental',
    results: {},
    recorded_at: null,
    harness_hash: null,
  }, null, 2) + '\n';
}
