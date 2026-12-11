import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { appendLedger, appendLedgerBatch, eventHash, readLedger } from '../../src/io/ledger-file.js';
import {
  exportActiveLedgerPublicKey,
  generateLedgerKey,
  trustLedgerPublicKeyFile,
  verifyLedgerSignatures,
} from '../../src/io/ledger-signing.js';
import { doctor, doctorFix } from '../../src/commands/doctor.js';

type AnyEvent = Record<string, unknown> & { id: string; type: string; ts: string; v: number };

function event(id: string, type: string, extra: Record<string, unknown> = {}): AnyEvent {
  return { v: 1, id, ts: '2026-11-28T00:00:00.000Z', type, ...extra };
}

describe('Ed25519 ledger signing', () => {
  let configDir: string;
  let repoDir: string;
  const previousConfigDir = process.env.TORCHPASS_CONFIG_DIR;

  beforeEach(async () => {
    configDir = await mkdtemp(path.join(tmpdir(), 'torchpass-signing-config-'));
    repoDir = await mkdtemp(path.join(tmpdir(), 'torchpass-signing-repo-'));
    process.env.TORCHPASS_CONFIG_DIR = configDir;
    await mkdir(path.join(repoDir, 'project-memory'), { recursive: true });
    await mkdir(path.join(repoDir, '.baton'), { recursive: true });
  });

  afterEach(async () => {
    if (previousConfigDir === undefined) delete process.env.TORCHPASS_CONFIG_DIR;
    else process.env.TORCHPASS_CONFIG_DIR = previousConfigDir;
    await rm(configDir, { recursive: true, force: true });
    await rm(repoDir, { recursive: true, force: true });
  });

  it('generates an Ed25519 keypair outside the repository with a private key restricted to the user', async () => {
    const generated = await generateLedgerKey();
    expect(generated.keyId).toMatch(/^[a-f0-9]{64}$/);
    expect(generated.privateKeyPath).toContain(configDir);
    expect(generated.privateKeyPath).not.toContain(repoDir);
    const privateInfo = await stat(generated.privateKeyPath);
    if (process.platform !== 'win32') expect(privateInfo.mode & 0o777).toBe(0o600);
    expect(await readFile(generated.publicKeyPath, 'utf8')).toContain('BEGIN PUBLIC KEY');
    await expect(generateLedgerKey()).rejects.toThrow('already exists');
  });

  it('refuses a private-key symlink on POSIX', async () => {
    if (process.platform === 'win32') return;
    const generated = await generateLedgerKey();
    const moved = generated.privateKeyPath + '.real';
    await rename(generated.privateKeyPath, moved);
    await symlink(moved, generated.privateKeyPath);
    await expect(
      appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never),
    ).rejects.toThrow();
  });

  it('warns when a non-empty ledger has not enabled signing', async () => {
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    const result = await doctor(repoDir);
    expect(result.findings.some(f => f.code === 'W_LEDGER_UNSIGNED')).toBe(true);
  });

  it('signs new entries after key generation while retaining unsigned legacy history', async () => {
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    await generateLedgerKey();
    await appendLedger(repoDir, event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'test' }) as never);

    const { events } = await readLedger(repoDir);
    expect((events[0] as AnyEvent & { signature?: unknown }).signature).toBeUndefined();
    expect((events[1] as AnyEvent & { signature?: { algorithm: string; key_id: string } }).signature?.algorithm).toBe('Ed25519');
    expect((events[1] as AnyEvent & { signature?: { key_id: string } }).signature?.key_id).toMatch(/^[a-f0-9]{64}$/);

    const report = await verifyLedgerSignatures(events);
    expect(report.signedEvents).toBe(1);
    expect(report.unsignedLegacyEvents).toBe(1);
    expect(report.issues).toHaveLength(0);
  });

  it('signs every entry in a batch and chains the signed entry hashes', async () => {
    await generateLedgerKey();
    await appendLedgerBatch(repoDir, [
      event('e-000001', 'task_locked', { task: 'T-0001' }) as never,
      event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'batch' }) as never,
    ]);
    const { events } = await readLedger(repoDir);
    expect(events).toHaveLength(2);
    expect((events[0] as AnyEvent & { signature?: unknown }).signature).toBeTruthy();
    expect((events[1] as AnyEvent & { signature?: unknown }).signature).toBeTruthy();
    expect((events[1] as AnyEvent & { prev_hash?: string }).prev_hash).toBe(eventHash(events[0]!));
    expect((await verifyLedgerSignatures(events)).issues).toHaveLength(0);
  });

  it('detects event-content tampering', async () => {
    await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_unlocked', { task: 'T-0001', reason: 'original' }) as never);
    const file = path.join(repoDir, 'project-memory', 'ledger.jsonl');
    const { events } = await readLedger(repoDir);
    const changed = { ...events[0]!, reason: 'tampered' };
    await writeFile(file, JSON.stringify(changed) + '\n');
    const report = await verifyLedgerSignatures([changed as never]);
    expect(report.issues.some(issue => issue.code === 'E_LEDGER_SIGNATURE_INVALID')).toBe(true);
    const doctorResult = await doctor(repoDir);
    expect(doctorResult.findings.some(f => f.code === 'E_LEDGER_SIGNATURE_INVALID')).toBe(true);
  });

  it('refuses to extend a hash-chain-broken ledger through either append path', async () => {
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001', title: 'original' }) as never);
    await appendLedger(repoDir, event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'second' }) as never);
    const file = path.join(repoDir, 'project-memory', 'ledger.jsonl');
    const { events } = await readLedger(repoDir);
    const tamperedFirst = { ...events[0]!, title: 'tampered' };
    await writeFile(file, JSON.stringify(tamperedFirst) + '\n' + JSON.stringify(events[1]) + '\n');

    await expect(
      appendLedger(repoDir, event('e-000003', 'task_unlocked', { task: 'T-0001', reason: 'must refuse' }) as never),
    ).rejects.toThrow('hash chain is broken');
    await expect(
      appendLedgerBatch(repoDir, [event('e-000003', 'task_unlocked', { task: 'T-0001', reason: 'must refuse' }) as never]),
    ).rejects.toThrow('hash chain is broken');
  });

  it('rejects non-string prev_hash values on append', async () => {
    const invalid = { ...event('e-000001', 'task_locked', { task: 'T-0001' }), prev_hash: 42 };
    await writeFile(path.join(repoDir, 'project-memory', 'ledger.jsonl'), JSON.stringify(invalid) + '\n');
    await expect(
      appendLedger(repoDir, event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'must refuse' }) as never),
    ).rejects.toThrow('hash chain is broken');
    await expect(
      appendLedgerBatch(repoDir, [event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'must refuse' }) as never]),
    ).rejects.toThrow('hash chain is broken');
    const doctorResult = await doctor(repoDir);
    expect(doctorResult.findings.some(f => f.code === 'E_LEDGER_CHAIN_BREAK')).toBe(true);
  });

  it('refuses to append after malformed ledger lines instead of silently extending partial history', async () => {
    await writeFile(path.join(repoDir, 'project-memory', 'ledger.jsonl'), '{"broken":\n');
    await expect(
      appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never),
    ).rejects.toThrow('malformed line');
    await expect(
      appendLedgerBatch(repoDir, [event('e-000001', 'task_locked', { task: 'T-0001' }) as never]),
    ).rejects.toThrow('malformed line');
  });

  it('propagates non-ENOENT ledger read failures instead of treating them as an empty ledger', async () => {
    await mkdir(path.join(repoDir, 'project-memory', 'ledger.jsonl'));
    await expect(readLedger(repoDir)).rejects.toThrow();
    await expect(
      appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never),
    ).rejects.toThrow();
    await expect(
      appendLedgerBatch(repoDir, [event('e-000001', 'task_locked', { task: 'T-0001' }) as never]),
    ).rejects.toThrow();
  });

  it('does not recommend rewriting a signed ledger when IDs or its hash chain are broken', async () => {
    await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001', title: 'first' }) as never);
    await appendLedger(repoDir, event('e-000001', 'task_unlocked', { task: 'T-0001', reason: 'duplicate ID' }) as never);
    const file = path.join(repoDir, 'project-memory', 'ledger.jsonl');
    const { events } = await readLedger(repoDir);
    const tamperedFirst = { ...events[0]!, title: 'tampered' };
    await writeFile(file, JSON.stringify(tamperedFirst) + '\n' + JSON.stringify(events[1]) + '\n');

    const result = await doctor(repoDir);
    const divergence = result.findings.find(item => item.code === 'E_SIGNED_LEDGER_DIVERGENCE');
    expect(divergence?.fix).toContain('Do not run doctor --fix');
    const chainBreak = result.findings.find(item => item.code === 'E_LEDGER_CHAIN_BREAK');
    expect(chainBreak?.fix).toContain('cannot be rewritten by doctor --fix');
  });

  it('requires the signer public key to be explicitly trusted on another machine', async () => {
    const generated = await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    const publicFile = path.join(repoDir, 'signer-public.pem');
    await exportActiveLedgerPublicKey(publicFile);
    const { events } = await readLedger(repoDir);

    const otherConfig = await mkdtemp(path.join(tmpdir(), 'torchpass-signing-other-'));
    try {
      process.env.TORCHPASS_CONFIG_DIR = otherConfig;
      const untrusted = await verifyLedgerSignatures(events);
      expect(untrusted.issues.some(issue => issue.code === 'E_LEDGER_UNTRUSTED_KEY')).toBe(true);
      const imported = await trustLedgerPublicKeyFile(publicFile);
      expect(imported.keyId).toBe(generated.keyId);
      const trusted = await verifyLedgerSignatures(events);
      expect(trusted.issues).toHaveLength(0);
    } finally {
      process.env.TORCHPASS_CONFIG_DIR = configDir;
      await rm(otherConfig, { recursive: true, force: true });
    }
  });

  it('does not trust a public-key symlink on POSIX', async () => {
    if (process.platform === 'win32') return;
    await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    const publicFile = path.join(repoDir, 'signer-public.pem');
    await exportActiveLedgerPublicKey(publicFile);
    const { events } = await readLedger(repoDir);
    // The exported PEM is the same key as the locally trusted key. Replace the
    // trusted path with a symlink to that PEM and require verification to fail.
    const keyId = (events[0]! as unknown as AnyEvent & { signature: { key_id: string } }).signature.key_id;
    const actualTrustedPath = path.join(configDir, 'trusted-keys', keyId + '.pem');
    const moved = actualTrustedPath + '.real';
    await rename(actualTrustedPath, moved);
    await symlink(publicFile, actualTrustedPath);
    const report = await verifyLedgerSignatures(events);
    expect(report.issues.some(issue => issue.code === 'E_LEDGER_UNTRUSTED_KEY')).toBe(true);
  });

  it('refuses to append unsigned data after a signed history if the private key is unavailable', async () => {
    const generated = await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    await rm(generated.privateKeyPath);
    await expect(
      appendLedger(repoDir, event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'downgrade' }) as never),
    ).rejects.toThrow('unsigned downgrade');
  });

  it('treats an explicit null signature as malformed instead of legacy unsigned data', async () => {
    await generateLedgerKey();
    const explicitNull = { ...event('e-000001', 'task_locked', { task: 'T-0001' }), signature: null };
    const report = await verifyLedgerSignatures([explicitNull as never]);
    expect(report.issues.some(issue => issue.code === 'E_LEDGER_SIGNATURE_INVALID')).toBe(true);
    await expect(appendLedger(repoDir, explicitNull as never)).rejects.toThrow('signatures are assigned by Warrantline');
  });

  it('rejects caller-supplied null signatures in batch appends', async () => {
    const explicitNull = { ...event('e-000001', 'task_locked', { task: 'T-0001' }), signature: null };
    await expect(appendLedgerBatch(repoDir, [explicitNull as never])).rejects.toThrow('signatures are assigned by Warrantline');
  });

  it('does not downgrade a ledger with an explicit null signature field', async () => {
    const damaged = { ...event('e-000001', 'task_locked', { task: 'T-0001' }), signature: null };
    await writeFile(path.join(repoDir, 'project-memory', 'ledger.jsonl'), JSON.stringify(damaged) + '\n');
    await expect(
      appendLedger(repoDir, event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'append' }) as never),
    ).rejects.toThrow('unsigned downgrade');
  });

  it('does not allow doctor repair to rewrite signature-bearing malformed history', async () => {
    const damaged = [
      { ...event('e-000001', 'task_locked', { task: 'T-0001' }), signature: null },
      event('e-000001', 'task_unlocked', { task: 'T-0001', reason: 'duplicate id' }),
    ];
    const file = path.join(repoDir, 'project-memory', 'ledger.jsonl');
    await writeFile(file, damaged.map(e => JSON.stringify(e)).join('\n') + '\n');
    const before = await readFile(file, 'utf8');
    await expect(doctorFix(repoDir)).rejects.toThrow('cannot --fix a signed ledger');
    expect(await readFile(file, 'utf8')).toBe(before);
  });

  it('reports unsigned entries after signed history as an integrity error', async () => {
    await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    const { events } = await readLedger(repoDir);
    const parent = eventHash(events[0]!);
    const unsigned = { ...event('e-000002', 'task_unlocked', { task: 'T-0001', reason: 'unsigned' }), prev_hash: parent };
    await writeFile(path.join(repoDir, 'project-memory', 'ledger.jsonl'), JSON.stringify(events[0]) + '\n' + JSON.stringify(unsigned) + '\n');
    const report = await verifyLedgerSignatures([events[0]!, unsigned as never]);
    expect(report.issues.some(issue => issue.code === 'E_LEDGER_UNSIGNED_AFTER_SIGNING')).toBe(true);
    const doctorResult = await doctor(repoDir);
    expect(doctorResult.findings.some(f => f.code === 'E_LEDGER_UNSIGNED_AFTER_SIGNING')).toBe(true);
  });

  it('signs the new repair marker without retroactively signing legacy events', async () => {
    await generateLedgerKey();
    const legacy = [
      event('e-000001', 'task_locked', { task: 'T-0001', hash: 'h', base_commit: 'b' }),
      event('e-000001', 'task_unlocked', { task: 'T-0001', reason: 'duplicate legacy ID' }),
    ];
    await writeFile(path.join(repoDir, 'project-memory', 'ledger.jsonl'), legacy.map(e => JSON.stringify(e)).join('\n') + '\n');

    const repaired = await doctorFix(repoDir);
    expect(repaired.changed).toBe(true);
    const { events } = await readLedger(repoDir);
    expect((events[0] as AnyEvent & { signature?: unknown }).signature).toBeUndefined();
    expect((events[1] as AnyEvent & { signature?: unknown }).signature).toBeUndefined();
    expect(events[2]?.type).toBe('ledger_repaired');
    expect((events[2] as AnyEvent & { signature?: { algorithm: string } }).signature?.algorithm).toBe('Ed25519');
    const verification = await verifyLedgerSignatures(events);
    expect(verification.unsignedLegacyEvents).toBe(2);
    expect(verification.issues).toHaveLength(0);
  });

  it('refuses to rewrite signed event IDs during automatic merge repair', async () => {
    await generateLedgerKey();
    await appendLedger(repoDir, event('e-000001', 'task_locked', { task: 'T-0001' }) as never);
    await appendLedger(repoDir, event('e-000001', 'task_unlocked', { task: 'T-0001', reason: 'duplicate id' }) as never);
    const file = path.join(repoDir, 'project-memory', 'ledger.jsonl');
    const before = await readFile(file, 'utf8');
    await expect(doctorFix(repoDir)).rejects.toThrow('cannot --fix a signed ledger');
    expect(await readFile(file, 'utf8')).toBe(before);
  });
});
