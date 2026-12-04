import type { ConnectionInventory, ConnectionStatus } from './connections.js';

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function statusClass(status: ConnectionStatus): string {
  switch (status) {
    case 'APPROVED': return 'connection-approved';
    case 'SUSPICIOUS': return 'connection-suspicious';
    case 'REVOKED': return 'connection-revoked';
    case 'EXPIRED': return 'connection-expired';
    case 'ENROLLED': return 'connection-enrolled';
    case 'UNVERIFIED': return 'connection-unverified';
  }
}

export function renderConnectionInventoryHtml(inventory: ConnectionInventory): string {
  const integrity = inventory.integrityIssues.length > 0
    ? '<div class="connection-integrity"><strong>Integrity warning — access remains fail-closed.</strong><ul>'
      + inventory.integrityIssues.map(issue => '<li>' + escapeHtml(issue) + '</li>').join('')
      + '</ul></div>'
    : '<p class="connection-integrity-ok">Ledger integrity checks reported no connection-inventory issues.</p>';

  const observationWarnings = inventory.observationWarnings && inventory.observationWarnings.length > 0
    ? '<div class="connection-integrity"><strong>Observation-cache warning — signed admission decisions remain ledger-governed.</strong><ul>'
      + inventory.observationWarnings.map(issue => '<li>' + escapeHtml(issue) + '</li>').join('')
      + '</ul></div>'
    : '';

  const rows = inventory.rows.length > 0
    ? '<div class="connection-table-wrap"><table class="connection-table"><thead><tr>'
      + '<th>Client</th><th>Claimed version</th><th>Admission</th><th>Permission</th><th>Approval expiry</th><th>Last seen</th><th>Connection ID</th><th>Last denied request</th>'
      + '</tr></thead><tbody>'
      + inventory.rows.map(row => {
        const permission = row.status === 'APPROVED' ? 'MCP read-only' : 'No tool access';
        const denial = row.lastDeniedAt
          ? escapeHtml(row.lastDeniedMethod || 'Request') + (row.lastDeniedTool ? ' · ' + escapeHtml(row.lastDeniedTool) : '')
            + '<br>' + escapeHtml(row.lastDenialReason || 'Denied') + '<br><small>' + escapeHtml(row.lastDeniedAt) + '</small>'
          : '<span class="connection-muted">No denied request recorded</span>';
        const detail = row.warning || row.reason;
        return '<tr><td><strong>' + escapeHtml(row.clientName) + '</strong><br><small>Peer-asserted MCP identity</small></td>'
          + '<td>' + escapeHtml(row.clientVersion) + '<br><small>Protocol ' + escapeHtml(row.protocolVersion) + '</small></td>'
          + '<td><span class="connection-state ' + statusClass(row.status) + '">' + escapeHtml(row.status) + '</span>'
          + (detail ? '<br><small>' + escapeHtml(detail) + '</small>' : '') + '</td>'
          + '<td>' + permission + '</td>'
          + '<td>' + escapeHtml(row.approvedUntil || '—') + '</td>'
          + '<td>' + escapeHtml(row.lastSeen) + '</td>'
          + '<td><code>' + escapeHtml(row.connectionId) + '</code></td>'
          + '<td>' + denial + '</td></tr>';
      }).join('')
      + '</tbody></table></div>'
    : '<p class="connection-empty">No MCP clients have been observed in the local cache or signed ledger.</p>';

  return '<section class="connection-inventory" id="connections">'
    + '<div class="connection-heading"><h2>MCP connections</h2><span>Read-only inventory</span></div>'
    + '<p class="connection-note">Coverage: local stdio MCP clients only; this is not an inventory of model providers, local runtimes, arbitrary executables, plugins, containers or remote services. Client names and versions are peer-asserted, not vendor or binary attestation. Only an enrolled credential with a valid, unexpired approval receives the fixed MCP read-only scope. This page never displays credentials or bearer tokens.</p>'
    + integrity + observationWarnings + rows
    + '<p class="connection-footnote">Inventory source: bounded local observation cache plus signed ledger · credential enrollment and approval require an active Ed25519 key and signed ledger events · Use the CLI to enroll, approve or revoke a connection.</p>'
    + '</section>';
}
