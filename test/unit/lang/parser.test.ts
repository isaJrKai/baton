// LOCKED TEST for T-0012 (BN parser + lowering). The worker must not edit this file.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parse } from '../../../src/lang/parser.js';

const join = (...lines: string[]) => lines.join('\n') + '\n';

const TASK = join(
  'bn 1',
  '',
  'task T-0010 "Add --limit flag"',
  '  touches   src/commands/task.ts, src/cli.ts',
  '  reads     src/cli.ts, project-memory/decisions/D-0002.md',
  '  decides   D-0002',
  '  after     T-0009',
  '  never     "No changes to task show"; "No changes to task lint"',
  '  allow-protected',
  '  check scope   diff_scope src/commands/task.ts, src/cli.ts',
  '                note "only these may change"',
  '  check types   cmd "npx vitest run test/unit/globs.test.ts"',
  '                covers cli.task.list.limit, cli.other',
  '                watch src/cli.ts',
  '                note "existing tests pass"',
  '  check argv    cmd ["npx", "vitest", "-t", "a b"]',
  '  check g1      grep src/cli.ts "limit" must-not',
  '  check g2      grep src/cli.ts "limit"',
  '  check f1      file_exists docs/x.md absent',
  '  check f2      file_exists docs/y.md',
  '  check c1      contract src/core/schemas.ts changed',
  '  check c2      contract src/core/schemas.ts',
  '  check secrets no_secrets',
  '  goal """',
  '    Add a --limit flag.',
  '    Keep default behaviour.',
  '  """',
  '  done """',
  '    - prints at most N',
  '  """',
);

describe('parse: task block', () => {
  const r = parse(TASK);

  it('has no errors and one task block', () => {
    expect(r.errors).toEqual([]);
    expect(r.blocks).toHaveLength(1);
    expect(r.blocks[0]).toMatchObject({ kind: 'task', id: 'T-0010', line: 3 });
  });

  it('lowers to the shape TaskSchema expects', () => {
    expect(r.blocks[0]!.value).toEqual({
      baton_version: 1,
      id: 'T-0010',
      title: 'Add --limit flag',
      touches: ['src/commands/task.ts', 'src/cli.ts'],
      reads: ['src/cli.ts', 'project-memory/decisions/D-0002.md'],
      decisions: ['D-0002'],
      depends_on: ['T-0009'],
      non_goals: ['No changes to task show', 'No changes to task lint'],
      allow_protected: true,
      checks: [
        { id: 'scope', type: 'diff_scope', allow: ['src/commands/task.ts', 'src/cli.ts'], description: 'only these may change' },
        { id: 'types', type: 'cmd', run: 'npx vitest run test/unit/globs.test.ts', covers: ['cli.task.list.limit', 'cli.other'], watch: ['src/cli.ts'], description: 'existing tests pass' },
        { id: 'argv', type: 'cmd', run: ['npx', 'vitest', '-t', 'a b'] },
        { id: 'g1', type: 'grep', file: 'src/cli.ts', pattern: 'limit', mode: 'must_not_match' },
        { id: 'g2', type: 'grep', file: 'src/cli.ts', pattern: 'limit', mode: 'must_match' },
        { id: 'f1', type: 'file_exists', path: 'docs/x.md', exists: false },
        { id: 'f2', type: 'file_exists', path: 'docs/y.md', exists: true },
        { id: 'c1', type: 'contract', file: 'src/core/schemas.ts', expect: 'changed' },
        { id: 'c2', type: 'contract', file: 'src/core/schemas.ts', expect: 'either' },
        { id: 'secrets', type: 'no_secrets' },
      ],
    });
  });

  it('keeps goal and done text in body, dedented', () => {
    expect(r.blocks[0]!.body).toEqual({
      objective: 'Add a --limit flag.\nKeep default behaviour.',
      definition_of_done: '- prints at most N',
    });
  });

  it('omits id from value when the block uses T-next', () => {
    const t = parse(join('bn 1', 'task T-next "x"', '  touches a.ts', '  check s no_secrets'));
    expect(t.errors).toEqual([]);
    expect(t.blocks[0]!.id).toBe('T-next');
    expect(t.blocks[0]!.value).not.toHaveProperty('id');
  });

  it('parses cmd strings with unsafe characters without judging them (validation is a later step)', () => {
    const t = parse(join('bn 1', 'task T-next "x"', '  touches a.ts', '  check x cmd "npm test; ls"'));
    expect(t.errors).toEqual([]);
    expect((t.blocks[0]!.value as { checks: { run: string }[] }).checks[0]!.run).toBe('npm test; ls');
  });
});

describe('parse: decision block', () => {
  const src = join(
    'bn 1',
    'decision D-0001 "Commands follow pattern"',
    '  key        core.commands.pattern',
    '  areas      src/commands/**, src/cli.ts',
    '  status     accepted',
    '  date       2026-09-30',
    '  supersedes D-0003',
    '  statement """',
    '    One file per command.',
    '  """',
    '  why """',
    '    Avoids circular imports.',
    '  """',
    '  alternatives """',
    '    - everything in cli.ts',
    '  """',
  );
  it('lowers to the shape DecisionSchema expects', () => {
    const r = parse(src);
    expect(r.errors).toEqual([]);
    expect(r.blocks[0]).toMatchObject({ kind: 'decision', id: 'D-0001' });
    expect(r.blocks[0]!.value).toEqual({
      baton_version: 1, id: 'D-0001', title: 'Commands follow pattern',
      key: 'core.commands.pattern', areas: ['src/commands/**', 'src/cli.ts'],
      status: 'accepted', date: '2026-09-30', supersedes: 'D-0003',
    });
    expect(r.blocks[0]!.body).toEqual({
      decision: 'One file per command.', why: 'Avoids circular imports.', alternatives: '- everything in cli.ts',
    });
  });
});

describe('parse: report block', () => {
  const src = join(
    'bn 1',
    'report T-0010 by glm5',
    '  branch   torchpass/T-0010-limit',
    '  base     a1b2c3d',
    '  head     9f8e7d6',
    '  claim    "limit flag added"  key cli.task.list.limit',
    '           evidence "test/x.test.ts"',
    '  claim    "no other changes"',
    '  changed  src/commands/task.ts, src/cli.ts',
    '  notdone  "help text"; "docs"',
    '  ask      "Apply to log too?"',
    '  proposes "D-new: limit policy"',
    '  notes """',
    '    Short note.',
    '  """',
  );
  it('lowers to the shape ReportSchema expects', () => {
    const r = parse(src);
    expect(r.errors).toEqual([]);
    expect(r.blocks[0]).toMatchObject({ kind: 'report', id: 'T-0010' });
    expect(r.blocks[0]!.value).toEqual({
      baton_version: 1, task: 'T-0010', worker: 'glm5',
      branch: 'torchpass/T-0010-limit', base_commit: 'a1b2c3d', head_commit: '9f8e7d6',
      claims: [
        { statement: 'limit flag added', key: 'cli.task.list.limit', evidence: 'test/x.test.ts' },
        { statement: 'no other changes' },
      ],
      changed_files: ['src/commands/task.ts', 'src/cli.ts'],
      not_done: ['help text', 'docs'],
      questions: ['Apply to log too?'],
      decisions_proposed: ['D-new: limit policy'],
    });
    expect(r.blocks[0]!.body).toEqual({ notes: 'Short note.' });
  });
});

describe('parse: structure', () => {
  it('returns several blocks in order with their line numbers', () => {
    const r = parse(join(
      'bn 1', '', 'decision D-0001 "a"', '  key a.b', '  areas src/**', '  status proposed',
      '  date 2026-01-01', '', 'task T-0002 "b"', '  touches src/**', '  check s no_secrets',
    ));
    expect(r.errors).toEqual([]);
    expect(r.blocks.map((b) => [b.kind, b.line])).toEqual([['decision', 3], ['task', 9]]);
  });

  it('accepts a file with only the version line', () => {
    expect(parse('bn 1\n')).toEqual({ blocks: [], errors: [] });
  });

  it('is deterministic', () => {
    expect(parse(TASK)).toEqual(parse(TASK));
  });

  it('handles 3000 blocks (about 160 KB) in under 1.5 seconds', () => {
    const one = 'task T-next "t"\n  touches src/**\n  check s no_secrets\n';
    const t0 = performance.now();
    const r = parse('bn 1\n' + one.repeat(3000));
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(r.errors).toEqual([]);
    expect(r.blocks).toHaveLength(3000);
  });
});

describe('parse: errors', () => {
  const taskWith = (...lines: string[]) => join('bn 1', 'task T-0001 "x"', ...lines);

  it('suggests the right keyword for a typo', () => {
    const r = parse(taskWith('  touchs a.ts'));
    const e = r.errors.find((x) => x.code === 'E_UNKNOWN_KEYWORD');
    expect(e).toMatchObject({ line: 3 });
    expect(e!.message).toContain('Did you mean');
    expect(e!.message).toContain('touches');
  });

  it.each(['accepted', 'rejected', 'verdict', 'verified', 'locked', 'escalated', 'blocked', 'check_result', 'claim_status'])(
    'refuses to let anyone author the result keyword %s',
    (kw) => {
      const r = parse(join('bn 1', 'report T-0001 by w', `  ${kw} T-0001`));
      expect(r.errors[0]).toMatchObject({ code: 'E_OUTPUT_ONLY', line: 3 });
      expect(r.errors[0]!.message).toMatch(/only Torchpass/i);
    },
  );

  it.each(['risk', 'review', 'tier', 'lease'])('reserves the keyword %s', (kw) => {
    const r = parse(taskWith(`  ${kw} high`));
    expect(r.errors[0]).toMatchObject({ code: 'E_RESERVED', line: 3 });
  });

  it('requires the version line', () => {
    expect(parse('').errors[0]?.code).toBe('E_VERSION');
    expect(parse('task T-0001 "x"\n').errors[0]?.code).toBe('E_VERSION');
    expect(parse('bn 2\n').errors[0]?.code).toBe('E_VERSION');
    expect(parse('').errors[0]!.message).toContain('bn 1');
  });

  it('flags a duplicate statement on the second occurrence', () => {
    const r = parse(taskWith('  touches a.ts', '  touches b.ts'));
    expect(r.errors[0]).toMatchObject({ code: 'E_DUPLICATE', line: 4 });
  });

  it('flags an unknown check type and names the closest one', () => {
    const r = parse(taskWith('  check x diffscope a.ts'));
    const e = r.errors.find((x) => x.code === 'E_UNKNOWN_CHECK_TYPE');
    expect(e).toMatchObject({ line: 3 });
    expect(e!.message).toContain('diff_scope');
  });

  it('flags a trailing comma', () => {
    const r = parse(taskWith('  touches a.ts,', '  check s no_secrets'));
    expect(r.errors.some((e) => e.code === 'E_SYNTAX' && e.line === 3)).toBe(true);
  });

  it('flags a bad id and a missing title', () => {
    expect(parse('bn 1\ntask T-12 "x"\n').errors[0]).toMatchObject({ code: 'E_BAD_ID', line: 2 });
    expect(parse('bn 1\ntask T-0001\n').errors[0]).toMatchObject({ code: 'E_SYNTAX', line: 2 });
  });

  it('reports every bad line, and still returns later good blocks (blocks with errors are dropped)', () => {
    const r = parse(join(
      'bn 1',
      'task T-0001 "bad"', '  touchs a.ts', '  checkk x no_secrets',
      'task T-0002 "good"', '  touches a.ts', '  check s no_secrets',
    ));
    expect(r.errors.length).toBeGreaterThanOrEqual(2);
    expect(r.blocks.map((b) => b.id)).toEqual(['T-0002']);
  });

  it('passes lexer errors through', () => {
    const r = parse(taskWith('  touches a.ts', '  check s cmd "npx tsc'));
    expect(r.errors.some((e) => e.code === 'E_UNTERMINATED_STRING')).toBe(true);
  });
});

describe('house rules', () => {
  it('keeps every src/lang file at or under 300 lines', () => {
    const dir = fileURLToPath(new URL('../../../src/lang/', import.meta.url));
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.ts'))) {
      const lines = readFileSync(path.join(dir, f), 'utf8').split('\n').length;
      expect(lines, f).toBeLessThanOrEqual(300);
    }
  });
});
