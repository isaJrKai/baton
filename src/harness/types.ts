// Phase H — Harness Adapter. Canonical harness types and schemas.
//
// Constitution (Phase H addendum §2):
//   H1 one source of truth — canonical harness lives in .baton/harness/;
//      tool files are generated, never hand-edited.
//   H9 model-neutral — rules describe capabilities, never model names.
//   Severity sits on every rule, skill constraint and hook (§3).
//
// The whole phase sits behind the harness_adapter flag (default OFF): see
// flag.ts. Canonical files are validated with the same zod discipline as the
// rest of Warrantline (core/schemas.ts).

import { z } from 'zod';

// ---------- Severity (§3) ----------
export const SeveritySchema = z.enum(['critical', 'important', 'advisory']);
export type Severity = z.infer<typeof SeveritySchema>;
// Untagged rules default to `important`: never `advisory` (a forgotten tag must
// not silently weaken a rule), never `critical` (an accidental tag must not
// block builds). The import report states this explicitly (H10).
export const DEFAULT_SEVERITY: Severity = 'important';

// ---------- Capabilities (H9, T5) ----------
// Permission capabilities per T5: read, edit, shell, network, delete.
// `web` is carried for agent frontmatter; `unknown` is used for source
// constructs we cannot classify — the permission mapper then uses the stricter
// equivalent (ask), never allow (T5 / S9).
export const CapabilitySchema = z.enum(['read', 'edit', 'shell', 'network', 'web', 'delete', 'unknown']);
export type Capability = z.infer<typeof CapabilitySchema>;
export const AgentCapabilitiesSchema = z.array(z.enum(['read', 'edit', 'shell', 'web']));
export type AgentCapabilities = z.infer<typeof AgentCapabilitiesSchema>;
export const ALL_AGENT_CAPABILITIES: AgentCapabilities = ['read', 'edit', 'shell', 'web'];

// ---------- Permission mode ----------
export const PermissionModeSchema = z.enum(['allow', 'ask', 'deny']);
export type PermissionMode = z.infer<typeof PermissionModeSchema>;

// ---------- hooks.yaml ----------
export const HookEntrySchema = z.object({
  id: z.string().min(1).max(80),
  severity: SeveritySchema.default(DEFAULT_SEVERITY),
  /** Shell command executed at the lifecycle event. */
  run: z.string().min(1),
  description: z.string().max(300).optional(),
  /**
   * T3 ladder step 3 — repo-level enforcement wiring for critical hooks, e.g.
   * "ci:verify", "git:pre-push", "script:scripts/enforce-x.sh". Set by the
   * owner in the canonical file; the severity gate (H3) reads it.
   */
  repo_enforcement: z.string().max(200).optional(),
});
export type HookEntry = z.infer<typeof HookEntrySchema>;

export const HooksSchema = z.object({
  baton_version: z.literal(1),
  events: z.record(z.string(), z.array(HookEntrySchema).min(1)),
}).strict();
export type HooksConfig = z.infer<typeof HooksSchema>;

// Canonical hook lifecycle events. These are Warrantline's vocabulary; per-target
// emitters map them to native events (or fall back per the T3 ladder).
export const CANONICAL_EVENTS = [
  'session_start', 'prompt_submit', 'pre_tool_use', 'post_tool_use',
  'stop', 'subagent_stop', 'pre_compact', 'notification', 'session_end',
] as const;
export type CanonicalEvent = (typeof CANONICAL_EVENTS)[number];

// ---------- tools.yaml (external tool connections = MCP servers) ----------
// H5: configs reference environment variable NAMES, never values. The importer
// replaces literal values with `${VAR_NAME}` references; the build-time secret
// scan (T6) fails if a generated file would still contain a value.
export const McpServerSchema = z.object({
  command: z.string().min(1),
  args: z.array(z.string()).optional(),
  env: z.record(z.string(), z.string()).optional(),
}).strict();
export type McpServer = z.infer<typeof McpServerSchema>;

export const ToolsSchema = z.object({
  baton_version: z.literal(1),
  servers: z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/), McpServerSchema),
}).strict();
export type ToolsConfig = z.infer<typeof ToolsSchema>;

// ---------- permissions.yaml ----------
export const PermissionRuleSchema = z.object({
  capability: CapabilitySchema,
  /** Tool/path pattern, preserved verbatim from the source tool. */
  pattern: z.string().min(1).max(200),
  mode: PermissionModeSchema,
});
export type PermissionRule = z.infer<typeof PermissionRuleSchema>;

export const PermissionsSchema = z.object({
  baton_version: z.literal(1),
  /** Default mode per capability. Unset capabilities default to `ask` (H4).
   * zod 4: record() with an enum key schema infers a FULL record (all keys
   * required); partialRecord() restores the "any subset" semantics used here. */
  defaults: z.partialRecord(CapabilitySchema, PermissionModeSchema).optional(),
  rules: z.array(PermissionRuleSchema).optional(),
}).strict();
export type PermissionsConfig = z.infer<typeof PermissionsSchema>;

// `delete` is valid in permission defaults/rules (T5) even though agents do
// not list it as a capability — agents never delete; permission rules can.

// ---------- models.yaml (§7, OWNER config, H9) ----------
export const ModelsSchema = z.object({
  baton_version: z.literal(1),
  tiers: z.object({
    high: z.array(z.string()).default([]),
    mid: z.array(z.string()).default([]),
    low: z.array(z.string()).default([]),
  }).strict(),
}).strict();
export type ModelsConfig = z.infer<typeof ModelsSchema>;
export type ModelTier = keyof ModelsConfig['tiers'];

// ---------- targets.yaml + per-target specs ----------
// H6: the built target set. New targets enter as DATA (a targets/<tool>.yaml
// spec) and start experimental — parity + vendor-doc verification (H7) are
// per-target gates, so widening this enum widens nothing else.
export const TargetToolSchema = z.enum(['claude', 'codex', 'gemini', 'cursor', 'glm']);
export type TargetTool = z.infer<typeof TargetToolSchema>;
/** Every target the current build knows (specs are data; absence is fatal per target). */
export const ALL_TARGET_TOOLS: readonly TargetTool[] = ['claude', 'codex', 'gemini', 'cursor', 'glm'];

export const TargetSpecSchema = z.object({
  baton_version: z.literal(1),
  tool: TargetToolSchema,
  // Emission paths, repo-relative. Data here, never hardcoded in logic (§0.4).
  files: z.object({
    rules: z.string(),
    skills_dir: z.string(),
    commands_dir: z.string().optional(),
    agents_dir: z.string().optional(),
    mcp: z.string().optional(),
    settings: z.string().optional(),
    config: z.string().optional(),
  }).strict(),
  // What the target natively supports. Emission uses this; anything false or
  // "approximated" goes through the fallback ladder (T3) in H3.
  native: z.object({
    hooks: z.boolean(),
    agents: z.boolean(),
    permissions: z.enum(['native', 'approximated', 'unsupported']),
    mcp: z.boolean(),
  }).strict(),
  docs_url: z.string().min(1),
  // H7: verified only after the parity suite passes AND the owner has checked
  // the spec against vendor docs. "never" until then — the target is labelled
  // experimental (S8).
  docs_verified: z.string().min(1),
}).strict();
export type TargetSpec = z.infer<typeof TargetSpecSchema>;

export const TargetsConfigSchema = z.object({
  baton_version: z.literal(1),
  targets: z.array(TargetToolSchema),
  require_parity: z.boolean().default(true),
}).strict();
export type TargetsConfig = z.infer<typeof TargetsConfigSchema>;

// ---------- Neutral agent frontmatter (§3) ----------
export const AgentFrontmatterSchema = z.object({
  name: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/).min(1).max(60),
  description: z.string().min(1).max(300),
  capabilities: AgentCapabilitiesSchema.default(ALL_AGENT_CAPABILITIES),
  model_tier: z.enum(['high', 'mid', 'low']).optional(),
}).strict();
export type AgentFrontmatter = z.infer<typeof AgentFrontmatterSchema>;

// ---------- Translation report (T1, H10) ----------
export const ClassificationSchema = z.enum(['portable', 'approximated', 'enforced_elsewhere', 'unsupported']);
export type Classification = z.infer<typeof ClassificationSchema>;

export const TranslationItemSchema = z.object({
  id: z.string().min(1).max(120),
  /** Source location, e.g. ".claude/settings.json#hooks.PreToolUse[0]". */
  source: z.string().min(1),
  source_kind: z.enum(['rule', 'skill', 'command', 'agent', 'hook', 'mcp', 'permission']),
  title: z.string().min(1).max(200),
  classification: ClassificationSchema,
  severity: SeveritySchema,
  /** Canonical destination path (repo-relative) when the item was carried over. */
  destination: z.string().optional(),
  /** Honest weakness note (H10): what is weaker than the original and why. */
  note: z.string().optional(),
  /**
   * T4 severity gate, H3: how a `critical` item is enforced. native = target
   * enforces it; repo = enforced by CI/git hook/test; owner_ack = written
   * acknowledgement recorded on build. Absent on non-critical items.
   */
  enforcement: z.enum(['native', 'repo', 'owner_ack']).optional(),
}).strict();
export type TranslationItem = z.infer<typeof TranslationItemSchema>;

export const HarnessReportSchema = z.object({
  baton_version: z.literal(1),
  harness_adapter_version: z.literal(1),
  generated_at: z.string().min(1),
  source_tool: z.string().min(1),
  items: z.array(TranslationItemSchema),
}).strict();
export type HarnessReport = z.infer<typeof HarnessReportSchema>;

// ---------- Risk (H5, §7) ----------
export const RiskLevelSchema = z.enum(['high', 'medium', 'low']);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

// ---------- Verification record (H5, §7) ----------
export const VerificationRecordSchema = z.object({
  task: z.string().regex(/^T-\d{4}$/),
  /** Exact commit SHA that the independent reviewer assessed. */
  verified_commit: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i),
  model_used: z.string().min(1).max(120),
  reviewer_model: z.string().min(1).max(120),
  tests: z.array(z.object({
    name: z.string().min(1).max(200),
    result: z.enum(['pass', 'fail', 'skipped']),
  })).min(1),
  date: z.string().min(1),
  open_concerns: z.string().max(2000).optional(),
}).strict();
export type VerificationRecord = z.infer<typeof VerificationRecordSchema>;
