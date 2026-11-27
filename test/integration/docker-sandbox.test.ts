import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { dockerWrap } from '../../src/core/check-engine.js';

const enabled = process.env.TORCHPASS_DOCKER_TESTS === '1';

describe.skipIf(!enabled)('real Docker execution sandbox', () => {
  it('enforces host isolation and runtime restrictions inside a real container', () => {
    const worktree = mkdtempSync(path.join(os.tmpdir(), 'torchpass-docker-wt-'));
    const hostSecretDirectory = mkdtempSync(path.join(os.tmpdir(), 'torchpass-host-only-'));
    const hostSecret = path.join(hostSecretDirectory, 'secret.txt');

    // The container has all Linux capabilities dropped, so it cannot bypass
    // host directory permissions. This isolated, synthetic fixture contains
    // no secrets and uses the sticky bit to permit container read/write access.
    chmodSync(worktree, 0o1777);
    writeFileSync(path.join(worktree, 'host-input.txt'), 'mounted-worktree', { mode: 0o644 });
    writeFileSync(hostSecret, 'must-not-be-visible-in-container', { mode: 0o600 });

    const probe = [
      "const fs = require('node:fs');",
      "const net = require('node:net');",
      "async function main() {",
      "const status = fs.readFileSync('/proc/self/status', 'utf8');",
      "const capEff = status.match(/^CapEff:\\s*([a-f0-9]+)$/mi)?.[1] ?? '';",
      "const noNewPrivs = status.match(/^NoNewPrivs:\\s*(\\d+)$/mi)?.[1] === '1';",
      "let rootFsReadOnly = false;",
      "try { fs.writeFileSync('/root/torchpass-read-only-probe', 'unexpected'); }",
      "catch (error) { rootFsReadOnly = error.code === 'EROFS'; }",
      "fs.writeFileSync('/tmp/torchpass-tmpfs-probe', 'tmpfs');",
      "fs.writeFileSync('container-output.txt', fs.readFileSync('host-input.txt', 'utf8'));",
      "const hostPathVisible = fs.existsSync(" + JSON.stringify(hostSecret) + ");",
      "const networkBlocked = await new Promise(resolve => {",
      "  const socket = net.createConnection({ host: '1.1.1.1', port: 80 });",
      "  let settled = false;",
      "  const finish = value => { if (settled) return; settled = true; socket.destroy(); resolve(value); };",
      "  socket.once('connect', () => finish(false));",
      "  socket.once('error', () => finish(true));",
      "  socket.setTimeout(1000, () => finish(true));",
      "});",
      "console.log(JSON.stringify({",
      "  rootFsReadOnly,",
      "  tmpWritable: fs.readFileSync('/tmp/torchpass-tmpfs-probe', 'utf8') === 'tmpfs',",
      "  worktreeWritable: fs.readFileSync('container-output.txt', 'utf8') === 'mounted-worktree',",
      "  hostPathHidden: !hostPathVisible,",
      "  capabilitiesDropped: capEff.length > 0 && BigInt('0x' + capEff) === 0n,",
      "  noNewPrivs,",
      "  networkBlocked,",
      "}));",
      "}",
      "main().catch(error => { console.error(error); process.exitCode = 1; });",
    ].join('\n');

    try {
      const args = dockerWrap(['node', '-e', probe], worktree, 'node:22-alpine');
      expect(args[0]).toBe('docker');
      const result = spawnSync('docker', args.slice(1), {
        encoding: 'utf8',
        timeout: 30_000,
        windowsHide: true,
        shell: false,
      });
      expect(result.error, result.stderr || result.error?.message).toBeUndefined();
      expect(result.status, result.stderr || result.stdout).toBe(0);

      const output = result.stdout.trim().split(/\r?\n/).at(-1) ?? '';
      const observed = JSON.parse(output) as Record<string, boolean>;
      expect(observed).toEqual({
        rootFsReadOnly: true,
        tmpWritable: true,
        worktreeWritable: true,
        hostPathHidden: true,
        capabilitiesDropped: true,
        noNewPrivs: true,
        networkBlocked: true,
      });
      expect(readFileSync(path.join(worktree, 'container-output.txt'), 'utf8')).toBe('mounted-worktree');
    } finally {
      rmSync(worktree, { recursive: true, force: true });
      rmSync(hostSecretDirectory, { recursive: true, force: true });
    }
  }, 45_000);
});
