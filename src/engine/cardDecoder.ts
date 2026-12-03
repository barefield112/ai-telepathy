/**
 * Two-person telepathy decoder for playing cards.
 *
 * The performer's prompt carries two signals:
 *   • a SUIT cue — by default an opening phrase ("Can you tell me…" = Hearts)
 *   • a VALUE cue — a word anywhere else in the prompt ("…what she's feeling" = Queen)
 *
 * The decoder never guesses: zero or several distinct suits/values is reported as
 * incomplete/ambiguous and no card is returned.
 */
import { RANKS, RANK_NAMES, SUITS, SUIT_NAMES, type Card, type Rank, type Suit } from './cards';
import {
  conflictingPhrases,
  distinctKeys,
  dropContained,
  findPhrases,
  overlaps,
  tokenize,
  type CueGroup,
  type Match,
} from './text';

export interface CardCodebook {
  /** 'start': the suit phrase must open the prompt. 'anywhere': it can appear anywhere. */
  suitPosition: 'start' | 'anywhere';
  suits: Record<Suit, string[]>;
  ranks: Record<Rank, string[]>;
  /** Words that mark a prompt as being about a card even when no suit cue is present. */
  cardWords: string[];
  /**
   * Low-priority values: their keywords count only when no other value keyword is in the
   * prompt ("Can you just TELL me…" = Jack, while "Could you TELL me…" alone = 3).
   */
  weakRanks?: Rank[];
}

export type CardDecodeStatus = 'none' | 'ok' | 'incomplete' | 'ambiguous';

export interface CardDecode {
  status: CardDecodeStatus;
  card: Card | null;
  /** Plain-language explanation for the performer's test panel. */
  reason: string;
  suitMatches: Match<Suit>[];
  rankMatches: Match<Rank>[];
  /** True when the prompt looks like a card request (suit cue or card word). */
  attempt: boolean;
}

function suitGroups(cb: CardCodebook): CueGroup<Suit>[] {
  return SUITS.map((s) => ({ key: s, phrases: cb.suits[s] ?? [] }));
}

function rankGroups(cb: CardCodebook): CueGroup<Rank>[] {
  return RANKS.map((r) => ({ key: r, phrases: cb.ranks[r] ?? [] }));
}

export function decodeCard(prompt: string, cb: CardCodebook): CardDecode {
  const tokens = tokenize(prompt);
  let suitMatches = dropContained(findPhrases(tokens, suitGroups(cb)));
  if (cb.suitPosition === 'start') suitMatches = suitMatches.filter((m) => m.start === 0);
  const allRanks = dropContained(
    findPhrases(tokens, rankGroups(cb)).filter((m) => !suitMatches.some((s) => overlaps(s, m))),
  );
  const weak = new Set(cb.weakRanks ?? []);
  const strong = allRanks.filter((m) => !weak.has(m.key));
  const rankMatches = strong.length ? strong : allRanks;
  const cardWord = findPhrases(tokens, [{ key: 0, phrases: cb.cardWords }]).length > 0;
  const suits = distinctKeys(suitMatches);
  const ranks = distinctKeys(rankMatches);
  const attempt = suits.length > 0 || cardWord;
  const base = { suitMatches, rankMatches, attempt, card: null };

  if (!attempt) return { ...base, status: 'none', reason: 'No suit cue and no card word: not a card prompt.' };
  if (suits.length > 1) {
    return { ...base, status: 'ambiguous', reason: `Several suit cues: ${suits.map((s) => SUIT_NAMES[s]).join(', ')}.` };
  }
  if (suits.length === 0) {
    return {
      ...base,
      status: 'incomplete',
      reason:
        cb.suitPosition === 'start' ? 'No suit cue at the start of the prompt.' : 'No suit cue in the prompt.',
    };
  }
  if (ranks.length > 1) {
    return { ...base, status: 'ambiguous', reason: `Several value cues: ${ranks.map((r) => RANK_NAMES[r]).join(', ')}.` };
  }
  if (ranks.length === 0) return { ...base, status: 'incomplete', reason: 'Suit found but no value cue.' };
  const card = { rank: ranks[0], suit: suits[0] };
  return { ...base, status: 'ok', card, reason: 'Decoded.' };
}

/** Problems with the codebook itself. Empty = every card can be signalled unambiguously. */
export function cardCodebookProblems(cb: CardCodebook): string[] {
  const out: string[] = [];
  for (const s of SUITS) if (!(cb.suits[s] ?? []).some((p) => tokenize(p).length)) out.push(`${SUIT_NAMES[s]} has no cue.`);
  for (const r of RANKS) if (!(cb.ranks[r] ?? []).some((p) => tokenize(p).length)) out.push(`${RANK_NAMES[r]} has no cue.`);
  out.push(...conflictingPhrases(suitGroups(cb), (s) => SUIT_NAMES[s]));
  out.push(...conflictingPhrases(rankGroups(cb), (r) => RANK_NAMES[r]));
  return out;
}

/** A prompt that should decode to `card` using the first cue of each list (for self-tests). */
export function samplePrompt(card: Card, cb: CardCodebook): string | null {
  const suit = (cb.suits[card.suit] ?? []).find((p) => tokenize(p).length);
  const rank = (cb.ranks[card.rank] ?? []).find((p) => tokenize(p).length);
  if (!suit || !rank) return null;
  return `${suit} what card my friend is ${rank} right now?`;
}
