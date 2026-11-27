import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

interface ActionMetadata {
  inputs: Record<string, { default?: string }>;
  runs: {
    steps: Array<{
      name?: string;
      env?: Record<string, string>;
      run?: string;
    }>;
  };
}

describe('GitHub Action metadata', () => {
  it('keeps npm staging protected by OIDC and maintainer review', () => {
    const source = readFileSync(path.join(process.cwd(), '.github', 'workflows', 'publish.yml'), 'utf8');
    const workflow = parse(source) as {
      on: { push: { tags: string[] } };
      permissions: Record<string, string>;
      jobs: { stage: { steps: Array<{ name?: string; run?: string; uses?: string; with?: Record<string, string> }> } };
    };
    const steps = workflow.jobs.stage.steps;
    const scripts = steps.map(step => step.run ?? '').join('\n');

    expect(workflow.on.push.tags).toContain('v*');
    expect(workflow.permissions.contents).toBe('read');
    expect(workflow.permissions['id-token']).toBe('write');
    expect(steps.some(step => step.uses === 'actions/setup-node@v5' && step.with?.['node-version'] === '24')).toBe(true);
    expect(scripts).toContain('npm run preflight');
    expect(scripts).toContain('npm stage publish');
    expect(scripts).toContain('npm install --global --prefix \"$install_dir\"');
    expect(scripts).toContain('\"$install_dir/bin/torchpass\" --version');
    expect(scripts).toContain('npm install --global \"npm@^11.15.0\"');
    expect(scripts).not.toMatch(/\bnpm publish\b/);
    expect(scripts).toContain('git merge-base --is-ancestor');
  });

  it('installs Torchpass using the declared input names', () => {
    const source = readFileSync(path.join(process.cwd(), 'action.yml'), 'utf8');
    const action = parse(source) as ActionMetadata;
    const step = action.runs.steps.find(item => item.name === 'Install torchpass');

    expect(step).toBeDefined();
    expect(action.inputs['torchpass-source']).toBeDefined();
    expect(action.inputs['torchpass-version']?.default).toBe('latest');
    expect(action.inputs['torchpass-repo']?.default).toBe('isaJrKai/baton');
    expect(action.inputs['torchpass-ref']?.default).toBe('main');
    expect(step?.env?.TORCHPASS_SOURCE).toBe('${{ inputs.torchpass-source }}');
    expect(step?.env?.TORCHPASS_VERSION).toBe('${{ inputs.torchpass-version }}');
    expect(step?.env?.TORCHPASS_REPO).toBe('${{ inputs.torchpass-repo }}');
    expect(step?.env?.TORCHPASS_REF).toBe('${{ inputs.torchpass-ref }}');
    expect(step?.run).toContain('case "$TORCHPASS_SOURCE"');
    expect(step?.run).toContain('github:$TORCHPASS_REPO#$TORCHPASS_REF');
    expect(step?.run).toContain('torchpass@$TORCHPASS_VERSION');
    expect(step?.run).not.toContain('inputs.baton-');
  });
});
