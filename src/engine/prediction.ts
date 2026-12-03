/**
 * AI Prediction: category detection, force-item selection and list generation.
 * Pure functions, no UI.
 */
import { createRng, shuffleInPlace } from '../shared/rng';
import { distinctKeys, dropContained, findPhrases, normalize, overlaps, type Match } from './text';

export interface ForceItem {
  id: string;
  text: string;
  /** Optional secret words that select this item instead of the category's active item. */
  cues: string[];
  /** Object image pair used for the image / extraction ending. */
  pairId: string | null;
}

export interface Category {
  id: string;
  /** Shown in responses: "Here's a list of 50 fruits". */
  name: string;
  /** Words in a prompt that select this category ("fruit", "fruits"). */
  aliases: string[];
  /** Items the rest of the list is drawn from. */
  pool: string[];
  forceItems: ForceItem[];
  activeForceId: string | null;
  min: number;
  max: number;
  imageEnabled: boolean;
  extractionEnabled: boolean;
}

export type CategoryPick =
  | { status: 'ok'; category: Category; matches: Match<string>[] }
  | { status: 'none' | 'ambiguous'; reason: string; matches: Match<string>[] };

export function findCategory(tokens: string[], categories: Category[]): CategoryPick {
  const matches = dropContained(
    findPhrases(
      tokens,
      categories.map((c) => ({ key: c.id, phrases: [c.name, ...c.aliases] })),
    ),
  );
  const ids = distinctKeys(matches);
  if (ids.length === 0) return { status: 'none', reason: 'No category named.', matches };
  if (ids.length > 1) {
    const names = ids.map((id) => categories.find((c) => c.id === id)?.name ?? id);
    return { status: 'ambiguous', reason: `Several categories named: ${names.join(', ')}.`, matches };
  }
  return { status: 'ok', category: categories.find((c) => c.id === ids[0])!, matches };
}

export type ForcePick =
  | { status: 'ok'; item: ForceItem; via: 'cue' | 'active' | 'override'; matches: Match<string>[] }
  | { status: 'missing' | 'ambiguous'; reason: string; matches: Match<string>[] };

export function pickForceItem(
  tokens: string[],
  category: Category,
  exclude: { start: number; end: number }[] = [],
  overrideId: string | null = null,
): ForcePick {
  if (overrideId) {
    const item = category.forceItems.find((i) => i.id === overrideId);
    if (item) return { status: 'ok', item, via: 'override', matches: [] };
  }
  const matches = dropContained(
    findPhrases(
      tokens,
      category.forceItems.map((i) => ({ key: i.id, phrases: i.cues })),
    ).filter((m) => !exclude.some((e) => overlaps(e, m))),
  );
  const ids = distinctKeys(matches);
  if (ids.length > 1) return { status: 'ambiguous', reason: 'Several force-item cues in the prompt.', matches };
  if (ids.length === 1) {
    return { status: 'ok', item: category.forceItems.find((i) => i.id === ids[0])!, via: 'cue', matches };
  }
  const active = category.forceItems.find((i) => i.id === category.activeForceId);
  if (!active) return { status: 'missing', reason: `“${category.name}” has no active force item.`, matches };
  return { status: 'ok', item: active, via: 'active', matches };
}

/** Pool entries without blanks or duplicates (case-insensitive), excluding the force item. */
export function uniquePool(pool: string[], force: string): string[] {
  const seen = new Set<string>([normalize(force)]);
  const out: string[] = [];
  for (const raw of pool) {
    const text = raw.trim();
    const key = normalize(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

export interface ListRequest {
  pool: string[];
  force: string;
  /** 1-based position the force item must land on. */
  position: number;
  length: number;
  seed: number;
}

/** A shuffled, duplicate-free list with `force` at exactly `position`. Throws if impossible. */
export function generateList(req: ListRequest): string[] {
  const { force, position, length } = req;
  if (!Number.isInteger(length) || length < 1) throw new Error('List length must be at least 1.');
  if (!Number.isInteger(position) || position < 1 || position > length) {
    throw new Error(`Position ${position} is outside the list (1–${length}).`);
  }
  const others = uniquePool(req.pool, force);
  if (others.length < length - 1) {
    throw new Error(`Only ${others.length} other items available; ${length - 1} needed.`);
  }
  const picked = shuffleInPlace(others, createRng(req.seed)).slice(0, length - 1);
  picked.splice(position - 1, 0, force.trim());
  return picked;
}

/** Problems that would stop a category from forcing correctly. Empty = ready. */
export function categoryProblems(c: Category): string[] {
  const out: string[] = [];
  if (!c.name.trim()) out.push('The category needs a name.');
  if (!Number.isInteger(c.min) || c.min < 1) out.push('Minimum number must be 1 or more.');
  if (!Number.isInteger(c.max) || c.max < c.min) out.push('Maximum number must be at least the minimum.');
  if (c.forceItems.length === 0) out.push('Add at least one force item.');
  else if (!c.forceItems.some((i) => i.id === c.activeForceId)) out.push('Choose the active force item.');
  for (const item of c.forceItems) {
    if (!item.text.trim()) out.push('A force item is blank.');
    const available = uniquePool(c.pool, item.text).length;
    if (available < c.max - 1) {
      out.push(
        `List of ${c.max} with “${item.text || '…'}” needs ${c.max - 1} other items; the pool has ${available}.`,
      );
    }
  }
  return [...new Set(out)];
}
