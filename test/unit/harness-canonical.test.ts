// Phase H (H1) — unit tests: canonical rules parsing, schemas, Claude importer.

import { describe, it, expect } from 'vitest';
import { mkdtemp, writeFile, mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseRules, stripPointerBlocks } from '../../src/harness/rules.js';
import {
  HooksSchema, ToolsSchema, PermissionsSchema, ModelsSchema,
  TargetSpecSchema, AgentFrontmatterSchema, TargetsConfigSchema,
} from '../../src/harness/types.js';
import { importClaude } from '../../src/harness/import-claude.js';

describe('harness rules parsing', () => {
  it('parses bullets and strips severity tags', () => {
    const md = [
      '# Rules',
      '',
      '- Never commit secrets. [#critical]',
      '- Run tests before done.',
      '- Keep diffs small. [#advisory]',
    ].join('\n');
    const rules = parseRules(md);
    expect(rules).toHaveLength(3);
    expect(rules[0]).toMatchObject({ text: 'Never commit secrets.', severity: 'critical', tagged: true, line: 3 });
    expect(rules[1]).toMatchObject({ text: 'Run tests before done.', severity: 'important', tagged: false });
    expect(rules[2]).toMatchObject({ text: 'Keep diffs small.', severity: 'advisory', tagged: true });
  });

  it('defaults untagged rules to important (never advisory)', () => {
    const rules = parseRules('- one\n- two');
    expect(rules.every(r => r.severity === 'important' && !r.tagged)).toBe(true);
  });

  it('handles numbered lists and skips fenced code blocks', () => {
    const md = [
      '1. First rule',
      '```sh',
      '# not a rule [#critical]',
      'echo hi',
      '```',
      '* Second rule',
    ].join('\n');
    const rules = parseRules(md);
    expect(rules.map(r => r.text)).toEqual(['First rule', 'Second rule']);
  });

  it('appends continuation lines to the previous rule', () => {
    const md = '- Multi line rule\n  with continuation [#critical]\nprose ends it\n';
    const rules = parseRules(md);
    expect(rules).toHaveLength(1);
    expect(rules[0]?.text).toBe('Multi line rule with continuation');
    expect(rules[0]?.severity).toBe('critical');
  });

  it('strips torchpass pointer blocks before parsing', () => {
    const md = [
      '- real rule',
      '<!-- baton:start -->',
      '- torchpass pointer instruction',
      '<!-- baton:end -->',
      '- second real rule',
    ].join('\n');
    const stripped = stripPointerBlocks(md);
    const rules = parseRules(stripped);
    expect(rules.map(r => r.text)).toEqual(['real rule', 'second real rule']);
  });
});

describe('harness canonical schemas', () => {
  it('hooks schema accepts a valid config and rejects bad shapes', () => {
    const ok = HooksSchema.safeParse({
      baton_version: 1,
      events: { pre_tool_use: [{ id: 'pre_tool_use-01', run: 'npm test' }] },
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.events.pre_tool_use?.[0]?.severity).toBe('important'); // default
    }
    const bad = HooksSchema.safeParse({ baton_version: 1, events: { pre_tool_use: [{ id: 'x' }] } });
    expect(bad.success).toBe(false); // run missing
    const badSev = HooksSchema.safeParse({
      baton_version: 1,
      events: { pre_tool_use: [{ id: 'x', run: 'y', severity: 'mandatory' }] },
    });
    expect(badSev.success).toBe(false);
  });

  it('tools schema accepts env var references (names, not values)', () => {
    const ok = ToolsSchema.safeParse({
      baton_version: 1,
      servers: {
        github: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-github'], env: { GITHUB_TOKEN: '${GITHUB_TOKEN}' } },
      },
    });
    expect(ok.success).toBe(true);
  });

  it('permissions schema validates capability/mode pairs', () => {
    expect(PermissionsSchema.safeParse({ baton_version: 1, defaults: { read: 'allow', delete: 'deny' }, rules: [] }).success).toBe(true);
    expect(PermissionsSchema.safeParse({ baton_version: 1, defaults: { read: 'maybe' } }).success).toBe(false);
  });

  it('models schema fills missing tiers with empty defaults (owner fills later)', () => {
    const ok = ModelsSchema.safeParse({ baton_version: 1, tiers: { high: [], mid: [], low: [] } });
    expect(ok.success).toBe(true);
    const partial = ModelsSchema.safeParse({ baton_version: 1, tiers: { high: ['model-a'] } });
    expect(partial.success).toBe(true);
    if (partial.success) {
      expect(partial.data.tiers.mid).toEqual([]); // default
      expect(partial.data.tiers.low).toEqual([]);
    }
    const empty = ModelsSchema.safeParse({ baton_version: 1, tiers: {} });
    expect(empty.success).toBe(true); // valid "not filled yet" state
    if (empty.success) {
      expect(empty.data.tiers.high).toEqual([]);
    }
    expect(ModelsSchema.safeParse({ baton_version: 1 }).success).toBe(false); // tiers required
    expect(ModelsSchema.safeParse({ baton_version: 1, tiers: { high: 'nope' } }).success).toBe(false);
  });

  it('target spec schema carries paths as data (never logic)', () => {
    const ok = TargetSpecSchema.safeParse({
      baton_version: 1,
      tool: 'codex',
      files: { rules: 'AGENTS.md', skills_dir: '.agents/skills', config: '.codex/config.toml' },
      native: { hooks: false, agents: true, permissions: 'approximated', mcp: true },
      docs_url: 'https://developers.openai.com/codex/local-config',
      docs_verified: 'never',
    });
    expect(ok.success).toBe(true);
    // H6: the extended targets parse like any other target (paths stay data).
    for (const tool of ['gemini', 'cursor', 'glm'] as const) {
      const spec = TargetSpecSchema.safeParse({
        baton_version: 1, tool,
        files: { rules: 'x', skills_dir: 'y' },
        native: { hooks: false, agents: false, permissions: 'unsupported', mcp: true },
        docs_url: 'x', docs_verified: 'never',
      });
      expect(spec.success).toBe(true);
    }
    // Unknown tools are still rejected.
    expect(TargetSpecSchema.safeParse({ baton_version: 1, tool: 'warp', files: { rules: 'x', skills_dir: 'y' }, native: { hooks: false, agents: false, permissions: 'unsupported', mcp: false }, docs_url: 'x', docs_verified: 'never' }).success).toBe(false);
  });

  it('agent frontmatter enforces neutral capabilities and tiers', () => {
    expect(AgentFrontmatterSchema.safeParse({
      name: 'reviewer', description: 'Reviews diffs', capabilities: ['read'], model_tier: 'high',
    }).success).toBe(true);
    expect(AgentFrontmatterSchema.safeParse({
      name: 'reviewer', description: 'Reviews diffs', capabilities: ['delete'],
    }).success).toBe(false);
    expect(AgentFrontmatterSchema.safeParse({
      name: 'reviewer', description: 'Reviews diffs', model_tier: 'ultra',
    }).success).toBe(false);
  });

  it('targets config accepts the built + extended target set (H6)', () => {
    expect(TargetsConfigSchema.safeParse({ baton_version: 1, targets: ['claude', 'codex'], require_parity: true }).success).toBe(true);
    expect(TargetsConfigSchema.safeParse({ baton_version: 1, targets: ['claude', 'codex', 'gemini', 'cursor', 'glm'], require_parity: true }).success).toBe(true);
    expect(TargetsConfigSchema.safeParse({ baton_version: 1, targets: ['warp'] }).success).toBe(false);
  });
});

describe('harness import (T1) — classification', () => {
  async function makeClaudeFixture(): Promise<string> {
    const dir = await mkdtemp(path.join(tmpdir(), 'harness-import-'));
    const p = (rel: string) => path.join(dir, rel);
    await mkdir(p('.claude/skills/deploy/scripts'), { recursive: true });
    await mkdir(p('.claude/commands'), { recursive: true });
    await mkdir(p('.claude/agents'), { recursive: true });
    await writeFile(p('CLAUDE.md'), [
      '# Rules',
      '',
      '- Never commit secrets to the repo. [#critical]',
      '- Run npm test before claiming done.',
      '',
      '<!-- baton:start -->',
      '- pointer block noise',
      '<!-- baton:end -->',
      '',
    ].join('\n'));
    await writeFile(p('.claude/skills/deploy/SKILL.md'), '---\nname: deploy\ndescription: Ship it\n---\n\nSteps here.\n');
    await writeFile(p('.claude/skills/deploy/scripts/run.sh'), '#!/bin/sh\n');
    await writeFile(p('.claude/commands/release.md'), '---\ndescription: Cut a release\n---\n\nRun the release checklist.\n');
    await writeFile(p('.claude/agents/reviewer.md'), [
      '---',
      'name: reviewer',
      'description: Reviews diffs',
      'tools: [Read, Grep, Bash]',
      'model: opus',
      '---',
      '',
      'Review carefully.',
      '',
    ].join('\n'));
    await writeFile(p('.claude/settings.json'), JSON.stringify({
      hooks: {
        PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'npm test' }] }],
        Notification: [{ hooks: [{ type: 'command', command: 'notify.sh' }] }],
      },
      permissions: {
        allow: ['Bash(npm run *)', 'mcp__github__create_issue'],
        deny: ['Read(./.env*)'],
      },
    }));
    await writeFile(p('.mcp.json'), JSON.stringify({
      mcpServers: {
        github: { command: 'npx', args: ['-y', 'server-github'], env: { GITHUB_TOKEN: 'ghp_' + 'A'.repeat(36) } },
      },
    }));
    return dir;
  }

  it('classifies a real-ish Claude setup into portable/approximated/unsupported', async () => {
    const dir = await makeClaudeFixture();
    const result = await importClaude(dir);

    // 2 portable rules from CLAUDE.md (pointer noise stripped)
    const ruleItems = result.items.filter(i => i.source_kind === 'rule' && i.source !== '(none)');
    expect(ruleItems).toHaveLength(2);
    expect(ruleItems[0]).toMatchObject({ classification: 'portable', severity: 'critical' });

    // skill + command portable
    expect(result.items.find(i => i.id === 'skill-deploy')?.classification).toBe('portable');
    const cmd = result.items.find(i => i.id === 'command-release');
    expect(cmd?.classification).toBe('portable');

    // agent: tools map to capabilities; model opus → high tier
    const agent = result.items.find(i => i.id === 'agent-reviewer');
    expect(agent?.classification).toBe('portable');
    const agentWrite = result.canonicalWrites.find(w => w.relPath === 'agents/reviewer.md');
    expect(agentWrite?.content).toContain('capabilities: [read, shell]');
    expect(agentWrite?.content).toContain('model_tier: high');

    // hooks: PreToolUse portable; Notification carried as approximation (canonical
    // event exists, but other targets' event sets are narrower — T3 step 2, flagged)
    const hooks = result.items.filter(i => i.source_kind === 'hook');
    expect(hooks.find(h => h.title.startsWith('PreToolUse'))?.classification).toBe('portable');
    const notif = hooks.find(h => h.title.startsWith('Notification'));
    expect(notif?.classification).toBe('approximated');
    expect(notif?.note).toContain('narrower');

    // permissions: mcp__github__create_issue allow → capability unknown → downgraded to ask (T5/S9)
    const permDown = result.items.find(i => i.title.includes('mcp__github__create_issue'));
    expect(permDown?.classification).toBe('approximated');
    expect(permDown?.note).toContain('downgraded to ask');
    const permWrite = result.canonicalWrites.find(w => w.relPath === 'permissions.yaml');
    expect(permWrite?.content).toContain('capability: unknown, pattern: "mcp__github__create_issue", mode: ask');

    // MCP env: literal credential replaced by ${VAR} reference + critical severity
    const envItem = result.items.find(i => i.id === 'mcp-github-env-GITHUB_TOKEN');
    expect(envItem?.classification).toBe('approximated');
    expect(envItem?.severity).toBe('critical');
    const toolsWrite = result.canonicalWrites.find(w => w.relPath === 'tools.yaml');
    expect(toolsWrite?.content).toContain('${GITHUB_TOKEN}');
    expect(toolsWrite?.content).not.toContain('ghp_');

    // owner configs scaffolded
    expect(result.canonicalWrites.find(w => w.relPath === 'targets.yaml')).toBeTruthy();
    expect(result.canonicalWrites.find(w => w.relPath === 'models.yaml')).toBeTruthy();
    expect(result.canonicalWrites.find(w => w.relPath === 'parity/tasks.yaml')).toBeTruthy();
  });

  it('writes nothing itself (caller decides)', async () => {
    const dir = await makeClaudeFixture();
    await importClaude(dir);
    // .baton/harness must not exist — the importer never writes
    await expect(readFile(path.join(dir, '.baton/harness/rules.md'), 'utf8')).rejects.toThrow();
  });

  it('empty repo → owner scaffolds only, zero source items', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'harness-empty-'));
    const result = await importClaude(dir);
    expect(result.detected).toHaveLength(0);
    const sourceItems = result.items.filter(i => i.source !== '(none)');
    expect(sourceItems).toHaveLength(0);
    expect(result.canonicalWrites.map(w => w.relPath)).toEqual(
      expect.arrayContaining(['targets.yaml', 'models.yaml', 'parity/tasks.yaml']),
    );
  });
});

describe('harness scanGenerated (T6 for emitted files)', () => {
  it('permits ${VAR} / $VAR env-name references (H5) without tripping the scanner', async () => {
    const { scanGenerated } = await import('../../src/harness/build.js');
    const toml = 'FILES_TOKEN = "${FILES_TOKEN}"\nOTHER = $OTHER\n';
    expect(scanGenerated(toml)).toHaveLength(0);
  });

  it('still catches literal credentials on the same line as a reference', async () => {
    const { scanGenerated } = await import('../../src/harness/build.js');
    const line = 'FILES_TOKEN = "${FILES_TOKEN}", fallback = ghp_' + 'Zx8wQ2' + 'aBcDeFgHiJkLmNoPqRsTuVwXyZ' + '0123456789';
    const findings = scanGenerated(line);
    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0]?.name).toBe('github');
  });
});
