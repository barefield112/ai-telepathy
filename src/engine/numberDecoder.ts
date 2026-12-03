/**
 * Secret number signals for the prediction effect.
 *
 * Two independent channels, both optional:
 *   • Hidden digits — the performer starts the prompt with the number ("23 give me a list…").
 *     The digits are removed before the message is shown, so the chat only shows the clean prompt.
 *   • Cue words — one TENS word and one UNITS word hidden in an ordinary sentence
 *     ("Give me a simple list of fifty fruits today" = 2 tens + 3 units = 23).
 *
 * Both a tens cue and a units cue are required. Missing or conflicting cues are rejected.
 */
import { conflictingPhrases, distinctKeys, dropContained, findPhrases, overlaps, tokenize, type Match } from './text';

export interface NumberCodebook {
  hiddenDigits: boolean;
  cueWords: boolean;
  /** tens[i] = phrases meaning a tens digit of i (index 10 = 100–109, and so on). */
  tens: string[][];
  /** units[i] = phrases meaning a units digit of i (0–9). */
  units: string[][];
}

export interface HiddenDigits {
  value: number | null;
  /** The prompt with the hidden digits removed, as it should appear in the chat. */
  display: string;
}

/** Leading digits followed by more text: "23 give me…", "23. Give me…". */
export function extractHiddenDigits(raw: string): HiddenDigits {
  const m = /^\s*(\d{1,4})(?:[.,:;)\-]\s*|\s+)(?=\S)/.exec(raw);
  if (!m) return { value: null, display: raw.trim() };
  const rest = raw.slice(m[0].length).trim();
  return { value: parseInt(m[1], 10), display: rest.charAt(0).toUpperCase() + rest.slice(1) };
}

export type NumberDecode =
  | { status: 'ok'; value: number; source: 'hidden' | 'cues'; matches: Match<string>[] }
  | { status: 'none' | 'incomplete' | 'ambiguous'; reason: string; matches: Match<string>[] };

/** Decode tens/units cue words. `exclude` spans (e.g. category or force-item words) are ignored. */
export function decodeNumberCues(
  tokens: string[],
  cb: NumberCodebook,
  exclude: { start: number; end: number }[] = [],
): NumberDecode {
  const groups = [
    ...cb.tens.map((phrases, i) => ({ key: `t${i}`, phrases })),
    ...cb.units.map((phrases, i) => ({ key: `u${i}`, phrases })),
  ];
  const matches = dropContained(findPhrases(tokens, groups).filter((m) => !exclude.some((e) => overlaps(e, m))));
  const tens = distinctKeys(matches.filter((m) => m.key.startsWith('t'))).map((k) => parseInt(k.slice(1), 10));
  const units = distinctKeys(matches.filter((m) => m.key.startsWith('u'))).map((k) => parseInt(k.slice(1), 10));
  if (tens.length === 0 && units.length === 0) return { status: 'none', reason: 'No number cue words.', matches };
  if (tens.length > 1) return { status: 'ambiguous', reason: `Several tens cues (${tens.join(', ')}).`, matches };
  if (units.length > 1) return { status: 'ambiguous', reason: `Several units cues (${units.join(', ')}).`, matches };
  if (tens.length === 0) return { status: 'incomplete', reason: 'Units cue found but no tens cue.', matches };
  if (units.length === 0) return { status: 'incomplete', reason: 'Tens cue found but no units cue.', matches };
  return { status: 'ok', value: tens[0] * 10 + units[0], source: 'cues', matches };
}

export function numberCodebookProblems(cb: NumberCodebook): string[] {
  const out: string[] = [];
  if (!cb.hiddenDigits && !cb.cueWords) out.push('No number signal is switched on.');
  if (cb.cueWords) {
    cb.units.forEach((p, i) => {
      if (!p.some((x) => tokenize(x).length)) out.push(`Units digit ${i} has no cue.`);
    });
    cb.tens.forEach((p, i) => {
      if (!p.some((x) => tokenize(x).length)) out.push(`Tens digit ${i} has no cue.`);
    });
    out.push(
      ...conflictingPhrases(
        [
          ...cb.tens.map((phrases, i) => ({ key: `tens ${i}`, phrases })),
          ...cb.units.map((phrases, i) => ({ key: `units ${i}`, phrases })),
        ],
        (k) => k,
      ),
    );
  }
  return out;
}

/** Which cue words signal `n` (first phrase of each), or null if it can't be signalled. */
export function cuesFor(n: number, cb: NumberCodebook): { tens: string; units: string } | null {
  const t = Math.floor(n / 10);
  const u = n % 10;
  const tens = cb.tens[t]?.find((p) => tokenize(p).length);
  const units = cb.units[u]?.find((p) => tokenize(p).length);
  return tens && units ? { tens, units } : null;
}
