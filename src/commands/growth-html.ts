// torchpass growth --html — single-file growth monitor (v1.5.0).
// Same rules as status --html: single static file, inline CSS, no JavaScript,
// no frameworks, every dynamic string HTML-escaped, deterministic output.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { computeGrowth, type Growth } from './growth.js';
import { loadConnectionInventory } from './connections.js';

function escapeHtml(text: string): string {
  return text
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const STYLES = `
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8f9fa; color: #1a1a1a; line-height: 1.6; max-width: 960px; margin: 0 auto; padding: 20px; }
h1 { font-size: 1.5rem; margin-bottom: 0.25rem; }
.meta { color: #6c757d; font-size: 0.875rem; margin-bottom: 1rem; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem; margin-bottom: 1.25rem; }
.card { background: #fff; border: 1px solid #dee2e6; border-radius: 6px; padding: 0.75rem 1rem; }
.card .kpi { font-size: 1.4rem; font-weight: 700; }
.card .label { color: #6c757d; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; }
table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #dee2e6; border-radius: 6px; overflow: hidden; margin-bottom: 1.25rem; }
th, td { text-align: left; padding: 0.4rem 0.75rem; border-bottom: 1px solid #f1f3f5; font-size: 0.875rem; }
th { background: #f1f3f5; font-weight: 600; }
section { margin-bottom: 1.5rem; }
h2 { font-size: 1.1rem; margin-bottom: 0.5rem; }
.badge { display: inline-block; padding: 0.05rem 0.5rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
.acc { background: #d3f9d8; color: #2b8a3e; }
.rej { background: #ffe3e3; color: #c92a2a; }
.open { background: #fff9db; color: #e67700; }
footer { color: #6c757d; font-size: 0.75rem; margin-top: 2rem; }
@media print { body { background: #fff; } .card, table { border-color: #ccc; } }
`;

function kpiCards(g: Growth): string {
  const cards: { kpi: string; label: string }[] = [
    { kpi: String(g.totals.accepted), label: 'Accepted tasks' },
    { kpi: `${Math.round(g.first_pass_rate * 100)}%`, label: 'First-pass rate' },
    { kpi: g.avg_failed_runs.toFixed(1), label: 'Avg failed verify runs' },
    { kpi: String(g.totals.rejected), label: 'Rejected' },
    { kpi: String(g.totals.escalated), label: 'Escalations' },
    { kpi: `${g.claims.verified}/${g.claims.filed}`, label: 'Claims verified' },
    { kpi: String(g.totals.open), label: 'Open tasks' },
  ];
  return `<div class="cards">${cards.map(c =>
    `<div class="card"><div class="kpi">${escapeHtml(c.kpi)}</div><div class="label">${escapeHtml(c.label)}</div></div>`
  ).join('')}</div>`;
}

function weeklyChart(g: Growth): string {
  const weeks = g.weeks;
  if (weeks.length === 0) return '';
  const w = 720, h = 160, pad = 28;
  const max = Math.max(1, ...weeks.map(b => Math.max(b.accepted, b.failed_runs)));
  const bw = Math.max(18, Math.floor((w - pad * 2) / weeks.length) - 6);
  let bars = '';
  weeks.forEach((b, i) => {
    const x = pad + i * (bw + 6);
    const ah = Math.round((b.accepted / max) * (h - pad * 2));
    const fh = Math.round((b.failed_runs / max) * (h - pad * 2));
    bars += `<rect x="${x}" y="${h - pad - ah}" width="${bw / 2 - 1}" height="${ah}" fill="#2b8a3e"><title>${escapeHtml(b.week)} accepted: ${b.accepted}</title></rect>`;
    bars += `<rect x="${x + bw / 2 + 1}" y="${h - pad - fh}" width="${bw / 2 - 1}" height="${fh}" fill="#c92a2a"><title>${escapeHtml(b.week)} failed verifies: ${b.failed_runs}</title></rect>`;
    bars += `<text x="${x + bw / 2}" y="${h - 8}" font-size="10" text-anchor="middle" fill="#6c757d">${escapeHtml(b.week.slice(2))}</text>`;
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="accepted tasks and failed verify runs per week">${bars}<line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#dee2e6"/></svg>`;
}

export async function growthHtml(repoRoot: string, opts: { out?: string } = {}): Promise<{ outputPath: string; sizeBytes: number }> {
  const [g, connections] = await Promise.all([computeGrowth(repoRoot), loadConnectionInventory(repoRoot)]);
  const outPath = opts.out ?? path.join(repoRoot, '.baton', 'growth.html');

  const workerRows = g.workers.length === 0
    ? '<tr><td colspan="4">No leases recorded — worker attribution unavailable.</td></tr>'
    : g.workers.map(w => `<tr><td>${escapeHtml(w.worker)}</td><td>${w.accepted}</td><td>${w.rejected}</td><td>${w.failed_runs}</td></tr>`).join('');

  const taskRows = g.tasks.length === 0
    ? '<tr><td colspan="5">No tasks recorded yet.</td></tr>'
    : g.tasks.map(t => {
        const cls = t.outcome === 'accepted' ? 'acc' : t.outcome === 'rejected' ? 'rej' : 'open';
        return `<tr><td>${escapeHtml(t.task)}</td><td><span class="badge ${cls}">${escapeHtml(t.outcome)}</span></td><td>${t.verify_runs}</td><td>${t.failed_runs}</td><td>${escapeHtml(t.worker ?? 'unattributed')}</td></tr>`;
      }).join('');

  const approvedConnections = connections.rows.filter(row => row.status === 'APPROVED').length;
  const notApprovedConnections = connections.rows.length - approvedConnections;
  const connectionSummary =
    '<section><h2>MCP admission posture</h2><div class="cards">' +
    '<div class="card"><div class="kpi">' + connections.rows.length + '</div><div class="label">Observed MCP clients</div></div>' +
    '<div class="card"><div class="kpi">' + approvedConnections + '</div><div class="label">Approved read-only</div></div>' +
    '<div class="card"><div class="kpi">' + notApprovedConnections + '</div><div class="label">Not approved</div></div>' +
    '<div class="card"><div class="kpi">' + connections.integrityIssues.length + '</div><div class="label">Ledger warnings</div></div>' +
    '</div><p class="meta">Local stdio MCP clients only. Client identity is peer-asserted, not vendor or binary attestation. Full approval expiry and denial details are in the Control Centre and status HTML. ' +
    (connections.integrityIssues.length > 0 ? 'Integrity warning: ' + escapeHtml(connections.integrityIssues.join('; ')) : 'No connection-inventory integrity issues reported.') +
    '</p></section>';
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Torchpass Growth</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>${STYLES}</style>
</head>
<body>
<h1>Torchpass Growth — verified-work monitor</h1>
<p class="meta">Derived from the hash-chained ledger at ${escapeHtml(g.head_event_id || 'empty')} (${escapeHtml(g.head_ts || 'no events')}). Every number is verified work, never self-reported.</p>
${kpiCards(g)}
${connectionSummary}
<section>
  <h2>Weekly cadence — accepted (green) vs failed verify runs (red)</h2>
  ${weeklyChart(g) || '<p class="meta">No ledger events yet.</p>'}
</section>
<section>
  <h2>Workers</h2>
  <table><thead><tr><th>Worker</th><th>Accepted</th><th>Rejected</th><th>Failed verify runs</th></tr></thead><tbody>${workerRows}</tbody></table>
</section>
<section>
  <h2>Tasks</h2>
  <table><thead><tr><th>Task</th><th>Outcome</th><th>Verify runs</th><th>Failed runs</th><th>Worker</th></tr></thead><tbody>${taskRows}</tbody></table>
</section>
<footer>Generated by torchpass growth --html. First-pass rate: ${Math.round(g.first_pass_rate * 100)}%. Report gaps: ${g.report_gaps}.</footer>
</body>
</html>`;

  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, html, 'utf8');
  return { outputPath: outPath, sizeBytes: Buffer.byteLength(html) };
}
