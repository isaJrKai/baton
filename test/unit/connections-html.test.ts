import { describe, expect, it } from 'vitest';
import { renderConnectionInventoryHtml } from '../../src/commands/connections-html.js';
import type { ConnectionInventory } from '../../src/commands/connections.js';

const baseRow = {
  icon: '🔌',
  connectionId: 'mcp_' + 'a'.repeat(64),
  connectionType: 'mcp_client' as const,
  fingerprint: 'b'.repeat(64),
  clientName: 'Operator MCP',
  clientVersion: '1.2.3',
  protocolVersion: '2025-06-18',
  identitySource: 'peer_asserted_mcp_client_info' as const,
  status: 'APPROVED' as const,
  lastSeen: '2026-11-28T10:00:00.000Z',
  credentialFingerprint: 'credential-fingerprint-must-not-be-rendered',
  approvedUntil: '2026-11-28T18:00:00.000Z',
  reason: 'Read-only inspection only',
};

describe('read-only MCP connection HTML', () => {
  it('escapes peer-controlled fields and never renders credentials or credential fingerprints', () => {
    const inventory: ConnectionInventory = {
      integrityIssues: [],
      rows: [{
        ...baseRow,
        clientName: '<img src=x onerror=alert(1)>\u202e',
        clientVersion: '<script>alert(1)</script>',
        lastDenialReason: '<svg onload=alert(2)>',
        lastDeniedAt: '2026-11-28T10:01:00.000Z',
        lastDeniedMethod: 'tools/call',
        lastDeniedTool: 'status',
      }],
    };
    const html = renderConnectionInventoryHtml(inventory);
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;svg onload=alert(2)&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('\u202e');
    expect(html).not.toContain('credential-fingerprint-must-not-be-rendered');
    expect(html).not.toContain('TORCHPASS_CONNECTION_TOKEN');
    expect(html).toContain('MCP read-only');
    expect(html).toContain('Approval expiry');
    expect(html).toContain('2026-11-28T18:00:00.000Z');
    expect(html).toContain('Peer-asserted MCP identity');
  });

  it('surfaces fail-closed integrity issues and suspicious state', () => {
    const inventory: ConnectionInventory = {
      integrityIssues: ['E_LEDGER_SIGNATURE_INVALID: ledger signature is invalid'],
      rows: [{ ...baseRow, status: 'SUSPICIOUS', warning: 'ledger signature is invalid' }],
    };
    const html = renderConnectionInventoryHtml(inventory);
    expect(html).toContain('Integrity warning — access remains fail-closed.');
    expect(html).toContain('connection-suspicious');
    expect(html).toContain('ledger signature is invalid');
  });

  it('separates observation-cache warnings from signed-ledger integrity warnings', () => {
    const html = renderConnectionInventoryHtml({
      rows: [],
      integrityIssues: [],
      observationWarnings: ['MCP observation cache is malformed'],
    });
    expect(html).toContain('Observation-cache warning — signed admission decisions remain ledger-governed.');
    expect(html).toContain('MCP observation cache is malformed');
    expect(html).toContain('Ledger integrity checks reported no connection-inventory issues.');
  });

  it('shows an explicit empty state instead of implying that a client was verified', () => {
    const html = renderConnectionInventoryHtml({ rows: [], integrityIssues: [] });
    expect(html).toContain('No MCP clients have been observed');
    expect(html).toContain('peer-asserted, not vendor or binary attestation');
    expect(html).toContain('local stdio MCP clients only');
    expect(html).toContain('credential enrollment and approval require an active Ed25519 key');
    expect(html).not.toContain('APPROVED');
  });
});
