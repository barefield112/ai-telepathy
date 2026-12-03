export const SUITS = ['S', 'H', 'D', 'C'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
  rank: Rank;
  suit: Suit;
}

export const SUIT_NAMES: Record<Suit, string> = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
export const SUIT_SINGULAR: Record<Suit, string> = { S: 'Spade', H: 'Heart', D: 'Diamond', C: 'Club' };
export const SUIT_SYMBOLS: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_NAMES: Record<Rank, string> = {
  A: 'Ace',
  '2': 'Two',
  '3': 'Three',
  '4': 'Four',
  '5': 'Five',
  '6': 'Six',
  '7': 'Seven',
  '8': 'Eight',
  '9': 'Nine',
  '10': 'Ten',
  J: 'Jack',
  Q: 'Queen',
  K: 'King',
};

export const ALL_CARDS: Card[] = SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));

export function isRed(suit: Suit): boolean {
  return suit === 'H' || suit === 'D';
}

/** "QH", "10S", "AD" */
export function cardId(c: Card): string {
  return c.rank + c.suit;
}

export function cardFromId(id: string): Card | null {
  const m = /^(A|[2-9]|10|J|Q|K)([SHDC])$/.exec(id);
  return m ? { rank: m[1] as Rank, suit: m[2] as Suit } : null;
}

export function cardName(c: Card): string {
  return `${RANK_NAMES[c.rank]} of ${SUIT_NAMES[c.suit]}`;
}

export function cardShort(c: Card): string {
  return c.rank + SUIT_SYMBOLS[c.suit];
}

const RANK_WORDS: Record<string, Rank> = {
  a: 'A', ace: 'A', '1': 'A', one: 'A',
  '2': '2', two: '2', deuce: '2',
  '3': '3', three: '3', trey: '3',
  '4': '4', four: '4',
  '5': '5', five: '5',
  '6': '6', six: '6',
  '7': '7', seven: '7',
  '8': '8', eight: '8',
  '9': '9', nine: '9',
  '10': '10', t: '10', ten: '10',
  j: 'J', jack: 'J', knave: 'J',
  q: 'Q', queen: 'Q',
  k: 'K', king: 'K',
};

const SUIT_WORDS: Record<string, Suit> = {
  s: 'S', spade: 'S', spades: 'S',
  h: 'H', heart: 'H', hearts: 'H',
  d: 'D', diamond: 'D', diamonds: 'D',
  c: 'C', club: 'C', clubs: 'C',
};

/**
 * Parse a card typed by the performer: "QH", "qh", "10h", "Th", "Q♥", "queen of hearts", "q of h".
 * Returns null for anything else — never a guess.
 */
export function parseCardCode(input: string): Card | null {
  const s = input
    .trim()
    .toLowerCase()
    .replace(/[♠♤]/g, ' s ')
    .replace(/[♥♡]/g, ' h ')
    .replace(/[♦♢]/g, ' d ')
    .replace(/[♣♧]/g, ' c ')
    .replace(/️/g, '')
    .replace(/\bof\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!s) return null;
  const parts = s.split(' ');
  let rankWord: string;
  let suitWord: string;
  if (parts.length === 2) {
    [rankWord, suitWord] = parts;
  } else if (parts.length === 1) {
    const m = /^(10|[a-z]+|\d)([shdc])$/.exec(parts[0]) ?? /^(10|\d|[ajqkt])([a-z]+)$/.exec(parts[0]);
    if (!m) return null;
    [, rankWord, suitWord] = m;
  } else {
    return null;
  }
  const rank = RANK_WORDS[rankWord];
  const suit = SUIT_WORDS[suitWord];
  return rank && suit ? { rank, suit } : null;
}

/** Match an uploaded file name to a card: "QH.png", "card-10s.jpg", "queen_of_hearts.png". */
export function cardFromFilename(name: string): Card | null {
  const base = name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/^(card|playing card)[\s_-]*/, '')
    .replace(/[\s_-]+/g, ' ')
    .trim();
  return parseCardCode(base);
}
