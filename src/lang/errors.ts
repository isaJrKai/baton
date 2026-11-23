// BN (Baton Notation) error helpers — plain-English errors per spec §9.
// Every error carries a 1-based line and column, a human message, and an
// optional hint saying what to write instead. Task T-0011.

export type BnErrorCode =
  | 'E_SYNTAX'
  | 'E_UNKNOWN_KEYWORD'
  | 'E_UNKNOWN_CHECK_TYPE'
  | 'E_OUTPUT_ONLY'
  | 'E_RESERVED'
  | 'E_VERSION'
  | 'E_DUPLICATE'
  | 'E_BAD_ID'
  | 'E_HIDDEN_CHAR'
  | 'E_TOO_LARGE'
  | 'E_LINE_TOO_LONG'
  | 'E_UNTERMINATED_STRING'
  | 'E_UNTERMINATED_TEXT'
  | 'E_DANGLING_REF'
  | 'E_FORBIDDEN_CHAR'
  | 'E_BAD_PATH'
  | 'E_MISSING'
  | 'E_SCHEMA'
  | 'E_ID_IN_USE'
  | 'E_LOCKED';

export interface BnError {
  code: BnErrorCode;
  message: string;
  line: number;
  col: number;
  hint?: string;
}

/** Build a BnError. The message is exactly `Line {line}, column {col}: {text}`. */
export function bnError(code: BnErrorCode, line: number, col: number, text: string, hint?: string): BnError {
  const err: BnError = {
    code,
    message: `Line ${line}, column ${col}: ${text}`,
    line,
    col,
  };
  if (hint !== undefined) err.hint = hint;
  return err;
}

/**
 * Levenshtein edit distance with an early bailout once the distance exceeds
 * `max` (used by suggest() so we only ever compute distance <= 2 fully).
 */
function editDistanceWithinMax(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  const INF = max + 1; // sentinel: anything above max is "too far"
  let prev: number[] = new Array(b.length + 1);
  let curr: number[] = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const up = (prev[j] ?? INF) + 1;
      const left = (curr[j - 1] ?? INF) + 1;
      const diag = (prev[j - 1] ?? INF) + ((a[i - 1] ?? '') === (b[j - 1] ?? '') ? 0 : 1);
      const d = Math.min(up, left, diag);
      curr[j] = d;
      if (d < rowMin) rowMin = d;
    }
    if (rowMin > max) return false;
    [prev, curr] = [curr, prev];
  }
  return (prev[b.length] ?? INF) <= max;
}

/**
 * The closest candidate within edit distance 2, ties broken alphabetically.
 * Returns undefined when nothing is close enough or when `word` is already an
 * exact candidate (nothing to suggest).
 */
export function suggest(word: string, candidates: readonly string[]): string | undefined {
  if (candidates.includes(word)) return undefined;
  let best: string | undefined;
  for (const c of candidates) {
    if (!editDistanceWithinMax(word, c, 2)) continue;
    if (best === undefined || c < best) best = c;
  }
  return best;
}
