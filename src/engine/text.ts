/**
 * Text helpers shared by every decoder. Matching is whole-word and ignores case,
 * punctuation, accents and apostrophes, so "I’m", "I'm" and "Im" all match "im".
 */

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function tokenize(input: string): string[] {
  const n = normalize(input);
  return n ? n.split(' ') : [];
}

/** A phrase found in a prompt. start/end are word indices, end exclusive. */
export interface Match<K> {
  key: K;
  phrase: string;
  start: number;
  end: number;
}

export interface CueGroup<K> {
  key: K;
  phrases: string[];
}

/** Every whole-word occurrence of every phrase. */
export function findPhrases<K>(tokens: string[], groups: CueGroup<K>[]): Match<K>[] {
  const out: Match<K>[] = [];
  for (const g of groups) {
    for (const phrase of g.phrases) {
      const pw = tokenize(phrase);
      if (pw.length === 0) continue;
      for (let i = 0; i + pw.length <= tokens.length; i++) {
        let ok = true;
        for (let j = 0; j < pw.length; j++) {
          if (tokens[i + j] !== pw[j]) {
            ok = false;
            break;
          }
        }
        if (ok) out.push({ key: g.key, phrase, start: i, end: i + pw.length });
      }
    }
  }
  return out;
}

export function overlaps(a: { start: number; end: number }, b: { start: number; end: number }): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Drop matches that sit inside a longer match, so "thinking of" wins over "thinking". */
export function dropContained<K>(matches: Match<K>[]): Match<K>[] {
  return matches.filter(
    (m) =>
      !matches.some(
        (o) => o !== m && o.start <= m.start && o.end >= m.end && o.end - o.start > m.end - m.start,
      ),
  );
}

export function distinctKeys<K>(matches: Match<K>[]): K[] {
  return [...new Set(matches.map((m) => m.key))];
}

export function hasPhrase(tokens: string[], phrases: string[]): boolean {
  return findPhrases(tokens, [{ key: 0, phrases }]).length > 0;
}

/** Fill {placeholders} in a response template. Unknown placeholders are left as typed. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}

/** Split "a, b ,c" into trimmed, non-empty phrases. */
export function splitList(input: string): string[] {
  return input
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Small stable string hash (FNV-1a). */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Phrases that appear under more than one key: they make decoding ambiguous. */
export function conflictingPhrases<K>(groups: CueGroup<K>[], label: (k: K) => string): string[] {
  const owners = new Map<string, Set<string>>();
  for (const g of groups) {
    for (const p of g.phrases) {
      const n = normalize(p);
      if (!n) continue;
      if (!owners.has(n)) owners.set(n, new Set());
      owners.get(n)!.add(label(g.key));
    }
  }
  return [...owners.entries()].filter(([, s]) => s.size > 1).map(([p, s]) => `“${p}” is used for ${[...s].join(' and ')}`);
}
