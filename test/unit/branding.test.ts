import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const packageJson = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
) as { name: string; version: string; bin: Record<string, string> };

const lockfile = JSON.parse(
  readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'),
) as { name: string; version: string; packages: { '': { name: string; version: string; bin: Record<string, string> } } };

describe('Warrantline package identity', () => {
  it('publishes under the canonical npm package and CLI names', () => {
    expect(packageJson.name).toBe('wrrntline');
    expect(packageJson.bin).toEqual({ wrrntline: 'dist/cli.js' });
  });

  it('keeps package metadata and lockfile in sync', () => {
    expect(lockfile.name).toBe(packageJson.name);
    expect(lockfile.version).toBe(packageJson.version);
    expect(lockfile.packages[''].name).toBe(packageJson.name);
    expect(lockfile.packages[''].version).toBe(packageJson.version);
    expect(lockfile.packages[''].bin).toEqual(packageJson.bin);
  });
});
