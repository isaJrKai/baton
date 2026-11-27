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
