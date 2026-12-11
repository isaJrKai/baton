// Phase H — rules.md parsing (canonical format, §3).
//
// Canonical rules are markdown bullets. Severity is carried by an explicit tag
// at the end of the bullet line: [#critical] / [#important] / [#advisory].
// Untagged rules default to `important` (never advisory — a forgotten tag must
// not silently weaken a rule; never critical — an accidental tag must not
// block builds). The report says which rules were untagged (H10).
//
// Bullet grammar:
//   - `- ` / `* ` / `+ ` bullets, any indentation depth
//   - `1. ` numbered list items
//   - fenced code blocks (```) are skipped entirely
//   - headings, blank lines and prose are not rules
//   - a continuation line (indented under a bullet) is appended to that bullet

import type { Severity } from './types.js';
import { DEFAULT_SEVERITY } from './types.js';

export const SEVERITY_TAG = /\[#(critical|important|advisory)\]\s*$/i;

/** T4: a critical rule may declare repo-level enforcement inline:
 *  `- Never commit secrets. [#critical] (enforced-by: ci:no_secrets)`.
 *  Free-form value; the gate treats its presence as the T3 'repo' step. */
export const ENFORCED_BY_TAG = /\(enforced-by:\s*([^)]+)\)\s*$/i;

export interface ParsedRule {
  /** Rule text with the severity tag stripped. */
  text: string;
  severity: Severity;
  /** True when the owner wrote an explicit [#...] tag on this rule. */
  tagged: boolean;
  /** 1-based line number in rules.md (first line of the rule). */
  line: number;
  /** Set when a critical rule declares (enforced-by: ...) — T4/T3 'repo'. */
  enforcedBy?: string;
}

export function parseRules(markdown: string): ParsedRule[] {
  const lines = markdown.split('\n');
  const rules: ParsedRule[] = [];
  let inFence = false;
  let current: { text: string; severity: Severity; tagged: boolean; line: number } | null = null;

  const bulletMatch = (l: string): RegExpMatchArray | null => l.match(/^\s*(?:[-*+]|\d+[.)])\s+/);

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? '';
    if (/^\s*```/.test(raw)) {
      inFence = !inFence;
      // Flush the pending rule — a fence must not swallow it.
      if (current) rules.push(current);
      current = null;
      continue;
    }
    if (inFence) continue;

    const m = bulletMatch(raw);
    if (m) {
      // Flush the previous rule before starting a new one.
      if (current) rules.push(current);
      let text = raw.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim();
      let severity: Severity = DEFAULT_SEVERITY;
      let tagged = false;
      let enforcedBy: string | undefined;
      const tag = text.match(SEVERITY_TAG);
      if (tag && tag[1]) {
        severity = tag[1].toLowerCase() as Severity;
        tagged = true;
        text = text.replace(SEVERITY_TAG, '').trim();
      }
      const eb = text.match(ENFORCED_BY_TAG);
      if (eb && eb[1]) {
        enforcedBy = eb[1].trim();
        text = text.replace(ENFORCED_BY_TAG, '').trim();
      }
      if (text.length === 0) {
        // Bare bullet — treat as prose, not a rule.
        current = null;
        continue;
      }
      current = { text, severity, tagged, line: i + 1, ...(enforcedBy ? { enforcedBy } : {}) };
      continue;
    }

    // Continuation line: indented, non-bullet, non-blank prose under a bullet.
    if (current && raw.trim().length > 0 && /^\s{2,}\S/.test(raw) && raw.search(/^\s{0,3}#/) === -1) {
      const cont = raw.trim();
      // A severity tag on the continuation line still counts (tag may wrap).
      const contTag = cont.match(SEVERITY_TAG);
      if (contTag && contTag[1] && !current.tagged) {
        current.severity = contTag[1].toLowerCase() as Severity;
        current.tagged = true;
        current.text = `${current.text} ${cont.replace(SEVERITY_TAG, '').trim()}`;
      } else {
        current.text = `${current.text} ${cont}`;
      }
      continue;
    }

    // Heading / blank / flush-left prose ends the current rule.
    if (current && (raw.trim().length === 0 || raw.search(/^\s{0,3}#/) !== -1 || raw.search(/^\S/) !== -1)) {
      rules.push(current);
      current = null;
    }
  }
  if (current) rules.push(current);
  return rules;
}

/** Re-render parsed rules back into canonical rules.md bullet form. */
export function renderRules(rules: ParsedRule[]): string {
  return rules
    .map(r => `- ${r.text}${r.tagged ? ` [#${r.severity}]` : ''}${r.enforcedBy ? ` (enforced-by: ${r.enforcedBy})` : ''}`)
    .join('\n');
}

/**
 * Strip Warrantline pointer blocks (wrrntline init markers) so importing CLAUDE.md does
 * not re-import Warrantline's own instructions as project rules.
 */
export function stripPointerBlocks(markdown: string): string {
  const start = '<!-- baton:start -->';
  const end = '<!-- baton:end -->';
  let out = markdown;
  while (out.includes(start) && out.includes(end)) {
    const s = out.indexOf(start);
    const e = out.indexOf(end) + end.length;
    out = out.slice(0, s) + out.slice(e);
  }
  return out;
}
