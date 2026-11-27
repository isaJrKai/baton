// Phase H (H3) — integration: agents, permissions, hooks emission; T4 severity
// gate; T3 fallback ladder.
//
// Scenarios: S1 (critical hook unresolved blocks build), S4 (critical rule with
// no codex enforcement → stricter mapping or block), S9 (unknown permission →
// ask, never allow). H9 (no model names in generated files) is asserted too.

import { describe, it, expect } from 'vitest';
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { createRepo, runTorchpass } from '../helpers.js';

async function baseRepo(prefix: string): Promise<string> {
  const repo = await createRepo(prefix);
  runTorchpass(['harness', 'enable'], repo);
  runTorchpass(['harness', 'init'], repo);
  await rm(path.join(repo, 'AGENTS.md'));
  await rm(path.join(repo, 'CLAUDE.md'));
  // one critical rule, properly enforced (T4 'repo')
  await writeFile(path.join(repo, '.baton/harness/rules.md'), [
    '# Project rules',
    '',
    '- Never commit secrets. [#critical] (enforced-by: ci:no_secrets)',
    '- Run the test suite before claiming done.',
    '',
  ].join('\n'));
  return repo;
}

async function writeCanonicalAgents(repo: string): Promise<void> {
  await mkdir(path.join(repo, '.baton/harness/agents'), { recursive: true });
  await writeFile(path.join(repo, '.baton/harness/agents/reviewer.md'), [
    '---',
    'name: reviewer',
    'description: "Reviews diffs before accept"',
    'capabilities: [read, shell]',
    'model_tier: high',
    '---',
    '',
    'Review every diff line by line.',
    '',
  ].join('\n'));
}

describe('T4 severity gate', () => {
  it('S1: an unresolved critical rule blocks build (exit 3), nothing written', async () => {
    const repo = await baseRepo('h3-gate-');
    await writeFile(path.join(repo, '.baton/harness/rules.md'),
      '# Project rules\n\n- Never commit secrets. [#critical]\n\n');
    const r = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(r.code).toBe(3);
    expect(r.stdout).toContain('SEVERITY GATE FAILED');
    expect(r.stdout).toContain('rule-001');
    expect(r.stdout).toContain('--ack-critical rule-001');
    await expect(readFile(path.join(repo, 'AGENTS.md'), 'utf8')).rejects.toThrow();
  });

  it('--ack-critical records the acknowledgement; later builds pass without the flag', async () => {
    const repo = await baseRepo('h3-ack-');
    await writeFile(path.join(repo, '.baton/harness/rules.md'),
      '# Project rules\n\n- Ship only on green checks. [#critical]\n\n');
    const blocked = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(blocked.code).toBe(3);

    const acked = runTorchpass(['harness', 'build', '--target', 'codex', '--ack-critical', 'rule-001'], repo);
    expect(acked.code).toBe(0);
    expect(acked.stdout).toContain('[owner_ack] rule-001');
    const manifest = JSON.parse(await readFile(path.join(repo, '.baton/harness/.generated.json'), 'utf8'));
    expect(manifest.acks['rule-001'].at).toBeTruthy();

    const again = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(again.code).toBe(0); // ack persisted in the manifest
  });

  it('S4: critical hook without codex enforcement blocks; with repo_enforcement passes', async () => {
    const repo = await baseRepo('h3-hook-');
    await writeFile(path.join(repo, '.baton/harness/hooks.yaml'), [
      'baton_version: 1',
      'events:',
      '  pre_tool_use:',
      '    - id: pre_tool_use-01',
      '      severity: critical',
      '      run: "npm test"',
      '',
    ].join('\n'));
    const blocked = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(blocked.code).toBe(3);
    expect(blocked.stdout).toContain('hook-pre_tool_use/pre_tool_use-01');
    expect(blocked.stdout).toContain('no native enforcement on codex');

    // owner wires repo enforcement
    await writeFile(path.join(repo, '.baton/harness/hooks.yaml'), [
      'baton_version: 1',
      'events:',
      '  pre_tool_use:',
      '    - id: pre_tool_use-01',
      '      severity: critical',
      '      run: "npm test"',
      '      repo_enforcement: "ci:verify"',
      '',
    ].join('\n'));
    const ok = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(ok.code).toBe(0);
    expect(ok.stdout).toContain('[repo] hook-pre_tool_use/pre_tool_use-01');
    expect(ok.stdout).toContain('enforced-elsewhere 1');
  });

  it('critical hook on claude resolves natively (native hooks)', async () => {
    const repo = await baseRepo('h3-native-');
    await writeFile(path.join(repo, '.baton/harness/hooks.yaml'), [
      'baton_version: 1',
      'events:',
      '  pre_tool_use:',
      '    - id: pre_tool_use-01',
      '      severity: critical',
      '      run: "npm test"',
      '',
    ].join('\n'));
    const r = runTorchpass(['harness', 'build', '--target', 'claude'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('[native] hook-pre_tool_use/pre_tool_use-01');
  });
});

describe('hooks + permissions emission', () => {
  it('claude: hooks.yaml + permissions.yaml compile into .claude/settings.json', async () => {
    const repo = await baseRepo('h3-claude-');
    await writeFile(path.join(repo, '.baton/harness/hooks.yaml'), [
      'baton_version: 1',
      'events:',
      '  pre_tool_use:',
      '    - id: pre_tool_use-01',
      '      run: "npm test"',
      '      description: "matcher: Bash"',
      '',
    ].join('\n'));
    await writeFile(path.join(repo, '.baton/harness/permissions.yaml'), [
      'baton_version: 1',
      'defaults:',
      '  read: allow',
      '  edit: ask',
      '  shell: ask',
      '  network: ask',
      '  web: ask',
      '  delete: ask',
      'rules:',
      '  - { capability: shell, pattern: "npm test", mode: allow }',
      '  - { capability: read, pattern: "./docs/**", mode: allow }',
      '  - { capability: unknown, pattern: "SomethingElse", mode: allow }',
      '',
    ].join('\n'));
    const r = runTorchpass(['harness', 'build', '--target', 'claude'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('.claude/settings.json');

    const settings = JSON.parse(await readFile(path.join(repo, '.claude/settings.json'), 'utf8'));
    // defaults: read allow → bare tool names
    expect(settings.permissions.allow).toContain('Read');
    expect(settings.permissions.allow).toContain('Grep');
    // rules map to Tool(pattern)
    expect(settings.permissions.allow).toContain('Bash(npm test)');
    expect(settings.permissions.allow).toContain('Read(./docs/**)');
    // S9/T5: unknown capability rule is NEVER widened — omitted (default ask)
    expect(JSON.stringify(settings.permissions)).not.toContain('SomethingElse');
    // ask bucket from edit/shell/network defaults
    expect(settings.permissions.ask).toContain('Edit');
    expect(settings.permissions.ask).toContain('Bash');
    // hooks with matcher
    expect(settings.hooks.PreToolUse[0].matcher).toBe('Bash');
    expect(settings.hooks.PreToolUse[0].hooks[0].command).toBe('npm test');
  });

  it('codex: permissions become conservative approval_policy + sandbox_mode; hooks approximated in AGENTS.md', async () => {
    const repo = await baseRepo('h3-codex-');
    await writeFile(path.join(repo, '.baton/harness/permissions.yaml'), [
      'baton_version: 1',
      'defaults:',
      '  read: allow',
      '  edit: allow',
      '  shell: ask',
      '  network: ask',
      '  web: ask',
      '  delete: deny',
      'rules: []',
      '',
    ].join('\n'));
    await writeFile(path.join(repo, '.baton/harness/hooks.yaml'), [
      'baton_version: 1',
      'events:',
      '  pre_tool_use:',
      '    - id: pre_tool_use-01',
      '      severity: important',
      '      run: "npm test"',
      '',
    ].join('\n'));
    const r = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(r.code).toBe(0);

    const toml = await readFile(path.join(repo, '.codex/config.toml'), 'utf8');
    expect(toml).toContain('approval_policy = "on-request"');
    expect(toml).toContain('sandbox_mode = "workspace-write"');

    const agents = await readFile(path.join(repo, 'AGENTS.md'), 'utf8');
    expect(agents).toContain('## Automatic checks (approximated)');
    expect(agents).toContain('`npm test`');
    expect(agents).toContain('WEAKER than an enforced hook');
  });

  it('codex network-allow is flagged, not widened (H4/T5)', async () => {
    const repo = await baseRepo('h3-net-');
    await writeFile(path.join(repo, '.baton/harness/permissions.yaml'), [
      'baton_version: 1',
      'defaults:',
      '  read: allow',
      '  edit: ask',
      '  shell: ask',
      '  network: allow',
      'rules: []',
      '',
    ].join('\n'));
    const r = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('cannot express network-only grants');
    const toml = await readFile(path.join(repo, '.codex/config.toml'), 'utf8');
    expect(toml).not.toContain('danger-full-access');
  });
});

describe('helper agents emission', () => {
  it('claude: agent frontmatter carries capabilities→tools, no model names (H9)', async () => {
    const repo = await baseRepo('h3-agent-c-');
    await writeCanonicalAgents(repo);
    const r = runTorchpass(['harness', 'build', '--target', 'claude'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('.claude/agents/reviewer.md');

    const agent = await readFile(path.join(repo, '.claude/agents/reviewer.md'), 'utf8');
    expect(agent).toContain('name: reviewer');
    expect(agent).toContain('tools: [Read, Grep, Glob, LS, Bash]');
    expect(agent).toContain('model_tier: high');   // recorded as a comment, owner assigns
    expect(agent).not.toMatch(/model:\s*(sonnet|opus|haiku)/); // H9: no model names
    expect(agent).toContain('Review every diff line by line.');
  });

  it('codex: agent emitted as .codex/agents/<name>.toml with tier only', async () => {
    const repo = await baseRepo('h3-agent-x-');
    await writeCanonicalAgents(repo);
    const r = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(r.code).toBe(0);
    const agent = await readFile(path.join(repo, '.codex/agents/reviewer.toml'), 'utf8');
    expect(agent).toContain('name = "reviewer"');
    expect(agent).toContain('capabilities = ["read", "shell"]');
    expect(agent).toContain('model_tier = "high"');
    expect(agent).toContain('instructions = """');
  });
});
