// Phase H (H4) — integration: parity suite, harness verify, verified /
// experimental labels (H7), staleness (§8 re-run after harness change).

import { describe, it, expect } from 'vitest';
import { mkdir, readdir, writeFile, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { createRepo, runTorchpass } from '../helpers.js';

async function baseRepo(prefix: string): Promise<string> {
  const repo = await createRepo(prefix);
  runTorchpass(['harness', 'enable'], repo);
  runTorchpass(['harness', 'init'], repo);
  await rm(path.join(repo, 'AGENTS.md'));
  await rm(path.join(repo, 'CLAUDE.md'));
  await writeFile(path.join(repo, '.baton/harness/rules.md'),
    '# Project rules\n\n- Run the test suite before claiming done.\n\n');
  await mkdir(path.join(repo, 'project-memory/model-evidence'), { recursive: true });
  await writeFile(path.join(repo, 'project-memory/model-evidence/run-alpha.md'),
    '# Sanitized model run evidence\n\nP1 through P5 observed in the test fixture.\n');
  await writeFile(path.join(repo, 'project-memory/model-evidence/run-beta.md'),
    '# Sanitized alternate model run evidence\n\nP1 through P5 observed in the test fixture.\n');
  return repo;
}

const MODEL_ALPHA = ['--model-id', 'test-provider/model-alpha-v1', '--evidence', 'project-memory/model-evidence/run-alpha.md'];
const MODEL_BETA = ['--model-id', 'test-provider/model-beta-v1', '--evidence', 'project-memory/model-evidence/run-beta.md'];
const ALL_PASS = ['--p1', 'pass', '--p2', 'pass', '--p3', 'pass', '--p4', 'pass', '--p5', 'pass'];

describe('harness verify — parity recording (H7)', () => {
  it('recording all five pass → VERIFIED (exit 0); result file stored with hash', async () => {
    const repo = await baseRepo('h4-verify-');
    const r = runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, ...ALL_PASS], repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('Status: VERIFIED');
    expect(r.stdout).toContain('P1: pass');
    expect(r.stdout).toContain('P5: pass');

    const storedFiles = (await readdir(path.join(repo, '.baton/harness/parity'))).filter(file => file.startsWith('results-codex-'));
    expect(storedFiles).toHaveLength(1);
    const stored = JSON.parse(await readFile(path.join(repo, '.baton/harness/parity', storedFiles[0]!), 'utf8'));
    expect(stored.target).toBe('codex');
    expect(stored.status).toBe('verified');
    expect(stored.harness_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(stored.recorded_at).toBeTruthy();
    expect(stored.model_id).toBe('test-provider/model-alpha-v1');
    expect(stored.evidence_path).toBe('project-memory/model-evidence/run-alpha.md');
    expect(stored.evidence_sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('a failed task → EXPERIMENTAL (exit 1), loud reason', async () => {
    const repo = await baseRepo('h4-fail-');
    const r = runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, '--p1', 'pass', '--p2', 'fail'], repo);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('Status: EXPERIMENTAL');
    expect(r.stdout).toContain('P2: fail');
    expect(r.stdout).toContain('verified only after all five tasks pass');
  });

  it('keeps different model identities in separate result records', async () => {
    const repo = await baseRepo('h4-model-isolation-');
    const first = runTorchpass([
      'harness', 'verify', '--target', 'glm', ...MODEL_ALPHA, '--p1', 'pass', '--p2', 'pass',
    ], repo);
    expect(first.code).toBe(1);

    const second = runTorchpass([
      'harness', 'verify', '--target', 'glm', ...MODEL_BETA,
      '--p3', 'pass', '--p4', 'pass', '--p5', 'pass',
    ], repo);
    expect(second.code).toBe(1);
    expect(second.stdout).toContain('2 not recorded');
    expect(second.stdout).not.toContain('Status: VERIFIED');

    const status = runTorchpass(['harness', 'verify', '--target', 'glm'], repo);
    expect(status.stdout).toContain('test-provider/model-alpha-v1');
    expect(status.stdout).toContain('test-provider/model-beta-v1');
    expect(status.stdout).toContain('EXPERIMENTAL');
  });

  it('does not combine partial outcomes for the same model when evidence changes', async () => {
    const repo = await baseRepo('h4-model-evidence-identity-');
    const first = runTorchpass([
      'harness', 'verify', '--target', 'glm', ...MODEL_ALPHA, '--p1', 'pass', '--p2', 'pass',
    ], repo);
    expect(first.code).toBe(1);

    const second = runTorchpass([
      'harness', 'verify', '--target', 'glm', '--model-id', 'test-provider/model-alpha-v1',
      '--evidence', 'project-memory/model-evidence/run-beta.md',
      '--p3', 'pass', '--p4', 'pass', '--p5', 'pass',
    ], repo);
    expect(second.code).toBe(1);
    expect(second.stdout).toContain('2 not recorded');
    expect(second.stdout).not.toContain('Status: VERIFIED');
  });

  it('rejects malformed model identities before writing a parity record', async () => {
    const repo = await baseRepo('h4-model-id-invalid-');
    const result = runTorchpass([
      'harness', 'verify', '--target', 'glm',
      '--model-id', '../untrusted',
      '--evidence', 'project-memory/model-evidence/run-alpha.md',
      '--p1', 'pass',
    ], repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('canonical provider/model-version');
  });

  it('requires model identity and evidence when recording outcomes', async () => {
    const repo = await baseRepo('h4-model-required-');
    const result = runTorchpass([
      'harness', 'verify', '--target', 'glm', '--p1', 'pass',
    ], repo);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('--model-id and --evidence are required');
  });

  it('rejects model evidence containing a secret-like value', async () => {
    const repo = await baseRepo('h4-evidence-secret-');
    await writeFile(path.join(repo, 'project-memory/model-evidence/secret.md'),
      '# Redaction required\\n\\nAPI_KEY=sk-abcdefghijklmnopqrstuvwxyz0123456789\\n');
    const result = runTorchpass([
      'harness', 'verify', '--target', 'glm',
      '--model-id', 'test-provider/model-alpha-v1',
      '--evidence', 'project-memory/model-evidence/secret.md',
      '--p1', 'pass',
    ], repo);
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain('secret-like value');
  });

  it('rejects evidence outside the approved directory and rejects missing evidence', async () => {
    const repo = await baseRepo('h4-evidence-path-');
    const outside = runTorchpass([
      'harness', 'verify', '--target', 'glm', ...MODEL_ALPHA,
      '--evidence', 'README.md', '--p1', 'pass',
    ], repo);
    expect(outside.code).not.toBe(0);
    expect(outside.stderr).toContain('evidence must be stored under');

    const missing = runTorchpass([
      'harness', 'verify', '--target', 'glm', '--model-id', 'test-provider/model-alpha-v1',
      '--evidence', 'project-memory/model-evidence/missing.md', '--p1', 'pass',
    ], repo);
    expect(missing.code).not.toBe(0);
  });

  it('partial recording stays experimental and lists what is missing', async () => {
    const repo = await baseRepo('h4-partial-');
    const r = runTorchpass(['harness', 'verify', '--target', 'claude', ...MODEL_ALPHA, '--p1', 'pass', '--p2', 'pass'], repo);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('Status: EXPERIMENTAL');
    expect(r.stdout).toContain('3 not recorded');

    // later recording completes the suite → verified (results merge, not replace)
    const r2 = runTorchpass(['harness', 'verify', '--target', 'claude', ...MODEL_ALPHA,
      '--p3', 'pass', '--p4', 'pass', '--p5', 'pass'], repo);
    expect(r2.code).toBe(0);
    expect(r2.stdout).toContain('Status: VERIFIED');
    const storedFiles = (await readdir(path.join(repo, '.baton/harness/parity'))).filter(file => file.startsWith('results-claude-'));
    expect(storedFiles).toHaveLength(1);
    const stored = JSON.parse(await readFile(path.join(repo, '.baton/harness/parity', storedFiles[0]!), 'utf8'));
    expect(stored.results.P1).toBe('pass'); // earlier evidence kept
  });

  it('status display: targets start experimental; verify (no flags) shows the table', async () => {
    const repo = await baseRepo('h4-status-');
    const before = runTorchpass(['harness', 'verify'], repo);
    expect(before.code).toBe(1);
    expect(before.stdout).toContain('EXPERIMENTAL');
    expect(before.stdout).toContain('no model-bound parity evidence recorded');
    expect(before.stdout).toContain('P1, P2, P3, P4, P5');

    runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, ...ALL_PASS], repo);
    const after = runTorchpass(['harness', 'verify'], repo);
    expect(after.stdout).toContain('codex');
    expect(after.stdout).toContain('VERIFIED');
    expect(after.stdout).toContain('claude'); // still experimental
    expect(after.code).toBe(1); // claude not verified yet
  });

  it('staleness: harness change after recording → experimental again (§8)', async () => {
    const repo = await baseRepo('h4-stale-');
    runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, ...ALL_PASS], repo);
    const ok = runTorchpass(['harness', 'verify', '--target', 'codex'], repo);
    expect(ok.code).toBe(0);
    expect(ok.stdout).toContain('VERIFIED');

    // owner edits the canonical harness → recorded hash is stale
    await writeFile(path.join(repo, '.baton/harness/rules.md'),
      '# Project rules\n\n- Run the test suite before claiming done.\n- New rule appeared.\n\n');
    const stale = runTorchpass(['harness', 'verify', '--target', 'codex'], repo);
    expect(stale.code).toBe(1);
    expect(stale.stdout).toContain('EXPERIMENTAL');
    expect(stale.stdout).toContain('harness changed');

    // re-verify restores verified with the new hash
    const reverified = runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, ...ALL_PASS], repo);
    expect(reverified.code).toBe(0);
    expect(reverified.stdout).toContain('VERIFIED');
  });

  it('rejects a parity record whose status is manually changed without all five passes', async () => {
    const repo = await baseRepo('h4-result-tamper-');
    runTorchpass([
      'harness', 'verify', '--target', 'glm', ...MODEL_ALPHA, '--p1', 'pass',
    ], repo);

    const files = (await readdir(path.join(repo, '.baton/harness/parity'))).filter(file => file.startsWith('results-glm-'));
    expect(files).toHaveLength(1);
    const resultPath = path.join(repo, '.baton/harness/parity', files[0]!);
    const stored = JSON.parse(await readFile(resultPath, 'utf8')) as { status: string };
    stored.status = 'verified';
    await writeFile(resultPath, JSON.stringify(stored, null, 2));

    const status = runTorchpass(['harness', 'verify', '--target', 'glm'], repo);
    expect(status.code).toBe(1);
    expect(status.stdout).toContain('no model-bound parity evidence recorded');
    expect(status.stdout).toContain('EXPERIMENTAL');
  });

  it('editing evidence after recording downgrades the model to experimental', async () => {
    const repo = await baseRepo('h4-evidence-tamper-');
    const accepted = runTorchpass([
      'harness', 'verify', '--target', 'glm', ...MODEL_ALPHA, ...ALL_PASS,
    ], repo);
    expect(accepted.code).toBe(0);

    await writeFile(path.join(repo, 'project-memory/model-evidence/run-alpha.md'),
      '# Replaced evidence\n\nThis no longer matches the recorded digest.\n');
    const status = runTorchpass(['harness', 'verify', '--target', 'glm'], repo);
    expect(status.code).toBe(1);
    expect(status.stdout).toContain('evidence file missing or SHA-256 mismatch');
    expect(status.stdout).toContain('EXPERIMENTAL');
  });

  it('invalid outcome values are rejected cleanly', async () => {
    const repo = await baseRepo('h4-badval-');
    const r = runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, '--p1', 'yes'], repo);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('pass | fail | skipped');
  });

  it('verify requires the harness_adapter flag', async () => {
    const repo = await createRepo('h4-flag-');
    const r = runTorchpass(['harness', 'verify'], repo);
    expect(r.code).toBe(4);
    expect(r.stderr).toContain('harness_adapter flag is OFF');
  });
});

describe('verified/experimental labels surface in build output', () => {
  it('build shows Status (target): EXPERIMENTAL until parity passes, VERIFIED after', async () => {
    const repo = await baseRepo('h4-buildlabel-');
    const first = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(first.code).toBe(0);
    expect(first.stdout).toContain('Status (codex, unattributed): EXPERIMENTAL');
    expect(first.stdout).toContain('parity 0/5');

    runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, ...ALL_PASS], repo);
    const second = runTorchpass(['harness', 'build', '--target', 'codex'], repo);
    expect(second.stdout).toContain('Status (codex, test-provider/model-alpha-v1): VERIFIED');
    expect(second.stdout).toContain('parity 5/5');
  });

  it('docs_verified stamps through verify --docs-verified and shows in status', async () => {
    const repo = await baseRepo('h4-docs-');
    runTorchpass(['harness', 'verify', '--target', 'codex', ...MODEL_ALPHA, ...ALL_PASS, '--docs-verified', '2025-01-15'], repo);
    const spec = await readFile(path.join(repo, '.baton/harness/targets/codex.yaml'), 'utf8');
    expect(spec).toContain('docs_verified: "2025-01-15"');
    const status = runTorchpass(['harness', 'verify', '--target', 'codex'], repo);
    expect(status.stdout).toContain('docs_verified: 2025-01-15');
    expect(status.stdout).toContain('VERIFIED');
    expect(status.code).toBe(0);
  });
});
