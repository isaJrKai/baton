import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createRepo } from '../helpers.js';
import { dashboardHtml } from '../../src/commands/dashboard-html.js';

let repoDir: string;

beforeEach(async () => {
  repoDir = await createRepo('dashboard-test-');
});

afterEach(() => {
  rmSync(repoDir, { recursive: true, force: true });
});

describe('torchpass dashboard export', () => {
  it('generates a self-contained read-only dashboard for an empty project', async () => {
    const result = await dashboardHtml(repoDir);
    const html = readFileSync(result.outputPath, 'utf8');
    expect(result.outputPath).toBe(path.join(repoDir, '.baton', 'dashboard.html'));
    expect(result.sizeBytes).toBe(Buffer.byteLength(html));
    expect(html).toContain('Torchpass · Control Centre');
    expect(html).toContain('No eligible task right now');
    expect(html).toContain('No ledger activity yet');
    expect(html).toContain('Read-only snapshot');
    expect(html).toContain("default-src 'none'");
    expect(html).not.toContain('<script');
  });

  it('escapes task content and supports a custom output path', async () => {
    const tasksDir = path.join(repoDir, 'project-memory', 'tasks');
    mkdirSync(tasksDir, { recursive: true });
    writeFileSync(path.join(tasksDir, 'T-0001.md'), [
      '---', 'id: T-0001', 'title: "<img src=x onerror=alert(1)>"', '---', '',
    ].join('\n'));
    const result = await dashboardHtml(repoDir, { out: 'reports/torchpass.html' });
    const html = readFileSync(result.outputPath, 'utf8');
    expect(result.outputPath).toBe(path.join(repoDir, 'reports', 'torchpass.html'));
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('T-0001');
  });
});
