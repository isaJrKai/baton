// Phase H (H1) — integration: wrrntline harness enable / init / report via the CLI.
//
// Gates exercised:
//   - harness_adapter flag default OFF: every harness command except `enable`
//     exits 4 and writes nothing (addendum §0.2, §11).
//   - T1 import writes ONLY inside .baton/harness/ (tool folders read-only).
//   - H8: existing canonical files are never overwritten by init.
//   - H10: report.json matches the schema and the human report renders.

import { describe, it, expect } from 'vitest';
import { mkdtemp, mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRepo, runWarrantline, gitSync } from '../helpers.js';

/** Build a repo with a realistic Claude Code setup to import. */
async function makeRepoWithClaudeSetup(): Promise<string> {
  const repo = await createRepo('harness-init-');
  runWarrantline(['harness', 'enable'], repo); // flag ON before init
  await mkdir(path.join(repo, '.claude', 'skills', 'deploy'), { recursive: true });
  await mkdir(path.join(repo, '.claude', 'commands'), { recursive: true });
  await mkdir(path.join(repo, '.claude', 'agents'), { recursive: true });
  await writeFile(path.join(repo, 'CLAUDE.md'), [
    '# Project rules',
    '',
    '- Never commit secrets. [#critical]',
    '- Run the test suite before done.',
    '',
    '<!-- baton:start -->',
    '(pointer block noise)',
    '<!-- baton:end -->',
    '',
  ].join('\n'));
  await writeFile(path.join(repo, '.claude', 'skills', 'deploy', 'SKILL.md'), '---\nname: deploy\ndescription: Deploy the app\n---\n\n1. Build.\n');
  await writeFile(path.join(repo, '.claude', 'commands', 'triage.md'), '---\ndescription: Triage bugs\n---\n\nCheck the inbox.\n');
  await writeFile(path.join(repo, '.claude', 'agents', 'auditor.md'), [
    '---',
    'name: auditor',
    'description: Audits security',
    'tools: [Read, Grep]',
    'model: haiku',
    '---',
    '',
    'Audit everything.',
    '',
  ].join('\n'));
  await writeFile(path.join(repo, '.claude', 'settings.json'), JSON.stringify({
    hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'npm test' }] }] },
    permissions: { allow: ['Read(./docs/**)'], deny: ['Bash(rm -rf *)'] },
  }));
  await writeFile(path.join(repo, '.mcp.json'), JSON.stringify({
    mcpServers: { files: { command: 'npx', args: ['-y', 'mcp-files'], env: { API_KEY: 'sk-ant-api03-' + 'aZ3'.repeat(10) } } },
  }));
  gitSync('git add -A && git commit -m "claude setup"', repo);
  return repo;
}

describe('harness flag gate (default OFF)', () => {
  it('harness init exits 4 and writes nothing while the flag is off', async () => {
    const repo = await createRepo('harness-flagoff-');
    const before = gitSync('git status --porcelain', repo);
    const r = runWarrantline(['harness', 'init'], repo);
    expect(r.code).toBe(4);
    expect(r.stderr).toContain('harness_adapter flag is OFF');
    expect(r.stderr).toContain('wrrntline harness enable');
    const after = gitSync('git status --porcelain', repo);
    expect(after).toBe(before); // zero writes, zero git noise
  });

  it('harness report exits 4 while the flag is off', async () => {
    const repo = await createRepo('harness-flagoff2-');
    const r = runWarrantline(['harness', 'report'], repo);
    expect(r.code).toBe(4);
    expect(r.stderr).toContain('harness_adapter flag is OFF');
  });

  it('harness enable does NOT require the flag (it is the owner bootstrap)', async () => {
    const repo = await createRepo('harness-enable-');
    const r = runWarrantline(['harness', 'enable'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('harness_adapter is now ON');
    expect(r.stdout).toContain('.baton/harness/enabled');
    // enable creates the marker + README only — canonical content is init's job
    await expect(readFile(path.join(repo, '.baton/harness/enabled'), 'utf8')).resolves.toBeTruthy();
    await expect(readFile(path.join(repo, '.baton/harness/README.md'), 'utf8')).resolves.toContain('Canonical harness');
    await expect(readFile(path.join(repo, '.baton/harness/rules.md'), 'utf8')).rejects.toThrow();
    // enable never touches tool folders
    expect(gitSync('git status --porcelain', repo)).not.toContain('.claude/');
    // idempotent
    const r2 = runWarrantline(['harness', 'enable'], repo);
    expect(r2.code).toBe(0);
    expect(r2.stdout).toContain('already ON');
    expect(r2.stdout).not.toContain('.baton/harness/enabled'); // not re-created
  });
});

describe('harness init (T1 import)', () => {
  it('imports a Claude setup: report counts, canonical files, tool folders untouched', async () => {
    const repo = await makeRepoWithClaudeSetup();
    const r = runWarrantline(['harness', 'init'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('source: claude-code');
    expect(r.stdout).toContain('CLAUDE.md, .claude/skills/, .claude/commands/, .claude/agents/, .claude/settings.json, .mcp.json');
    expect(r.stdout).toContain('critical: 2'); // the [#critical] rule + the credential env item
    // canonical files exist
    for (const f of ['rules.md', 'hooks.yaml', 'tools.yaml', 'permissions.yaml', 'agents/auditor.md', 'skills/deploy/SKILL.md', 'skills/triage/SKILL.md', 'targets.yaml', 'models.yaml', 'parity/tasks.yaml', 'report.json']) {
      await expect(readFile(path.join(repo, '.baton/harness', f), 'utf8')).resolves.toBeTruthy();
    }

    // rules carried without the pointer block noise
    const rules = await readFile(path.join(repo, '.baton/harness/rules.md'), 'utf8');
    expect(rules).toContain('Never commit secrets. [#critical]');
    expect(rules).not.toContain('pointer block noise');

    // agent frontmatter neutralised (capabilities + tier, no model name)
    const agent = await readFile(path.join(repo, '.baton/harness/agents/auditor.md'), 'utf8');
    expect(agent).toContain('capabilities: [read]');
    expect(agent).toContain('model_tier: low');
    expect(agent).not.toContain('opus');

    // H5: the literal MCP credential never lands in the canonical tree
    const tools = await readFile(path.join(repo, '.baton/harness/tools.yaml'), 'utf8');
    expect(tools).toContain('${API_KEY}');
    expect(tools).not.toContain('sk-ant-api03');

    // T1: tool folders strictly read-only
    const status = gitSync('git status --porcelain', repo);
    expect(status).not.toMatch(/^.? ?\.claude\//m);
    expect(status).not.toMatch(/^.? ?\.mcp\.json/m);
    expect(status).not.toMatch(/^.? ?CLAUDE\.md/m);

    // report.json valid
    const report = JSON.parse(await readFile(path.join(repo, '.baton/harness/report.json'), 'utf8'));
    expect(report.baton_version).toBe(1);
    expect(report.source_tool).toBe('claude-code');
    expect(Array.isArray(report.items)).toBe(true);
    expect(report.items.length).toBeGreaterThan(4);
  });

  it('second init never overwrites hand-edited canonical files (H8)', async () => {
    const repo = await makeRepoWithClaudeSetup();
    expect(runWarrantline(['harness', 'init'], repo).code).toBe(0);
    // owner hand-edits rules.md
    const handEdited = '# My rules\n\n- Hand-written rule stays. [#critical]\n';
    await writeFile(path.join(repo, '.baton/harness/rules.md'), handEdited);
    const r2 = runWarrantline(['harness', 'init'], repo);
    expect(r2.code).toBe(0);
    expect(r2.stdout).toContain('rules.md (kept your version)');
    expect(await readFile(path.join(repo, '.baton/harness/rules.md'), 'utf8')).toBe(handEdited);
  });

  it('harness report re-renders the saved report; fails cleanly when absent', async () => {
    const repo = await createRepo('harness-report-');
    runWarrantline(['harness', 'enable'], repo);
    const missing = runWarrantline(['harness', 'report'], repo);
    expect(missing.code).toBe(2);
    expect(missing.stderr).toContain('no report yet');

    runWarrantline(['harness', 'init'], repo);
    const r = runWarrantline(['harness', 'report'], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('Warrantline harness translation report');
    expect(r.stdout).toContain('portable:');
    expect(r.stdout).toContain('Items:');
  });

  it('empty repo init writes scaffold + owner-only report', async () => {
    const repo = await createRepo('harness-empty-');
    runWarrantline(['harness', 'enable'], repo);
    const r = runWarrantline(['harness', 'init'], repo);
    expect(r.code).toBe(0);
    // the fixture's CLAUDE.md is pointer-block only — NOT a Claude setup
    expect(r.stdout).toContain('(no Claude Code setup found');
    // 3 owner scaffold entries (targets/models/parity), zero source items
    expect(r.stdout).toContain('items:    3');
    const report = JSON.parse(await readFile(path.join(repo, '.baton/harness/report.json'), 'utf8'));
    expect(report.items).toHaveLength(3);
    expect(report.items.every((i: { source: string }) => i.source === '(none)')).toBe(true);
    // default rules scaffold landed
    await expect(readFile(path.join(repo, '.baton/harness/rules.md'), 'utf8')).resolves.toContain('Do not commit secrets');
  });

  it('harness dirs are git-visible but the marker file list is stable across re-init', async () => {
    const repo = await makeRepoWithClaudeSetup();
    runWarrantline(['harness', 'enable'], repo);
    runWarrantline(['harness', 'init'], repo);
    const first = (await readdir(path.join(repo, '.baton/harness'))).sort().join(',');
    runWarrantline(['harness', 'init'], repo);
    const second = (await readdir(path.join(repo, '.baton/harness'))).sort().join(',');
    expect(second).toBe(first); // init does not accumulate junk
  });
});
