import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardFromFilename, cardId, parseCardCode } from './cards';
import { cardCodebookProblems, decodeCard, samplePrompt } from './cardDecoder';
import { NO_OVERRIDE } from './config';
import { cuesFor, decodeNumberCues, extractHiddenDigits, numberCodebookProblems } from './numberDecoder';
import { categoryProblems, generateList } from './prediction';
import { planResponse, type RouteState } from './router';
import { tokenize } from './text';
import { defaultConfig, migrateConfig } from '../domain/defaults';

const cfg = defaultConfig();
const cb = cfg.card.codebook;
const state = (over: Partial<RouteState> = {}): RouteState => ({
  override: NO_OVERRIDE,
  lastPrediction: null,
  seed: 12345,
  ...over,
});

describe('card codes', () => {
  it.each([
    ['QH', 'QH'],
    ['qh', 'QH'],
    ['10s', '10S'],
    ['Th', '10H'],
    ['A♠', 'AS'],
    ['queen of hearts', 'QH'],
    ['k of c', 'KC'],
    ['2 diamonds', '2D'],
  ])('%s → %s', (input, id) => {
    expect(cardId(parseCardCode(input)!)).toBe(id);
  });

  it.each(['', 'Q', 'hearts', 'QX', '11H', 'queen of hearts and spades'])('rejects %s', (input) => {
    expect(parseCardCode(input)).toBeNull();
  });

  it('matches file names', () => {
    expect(cardId(cardFromFilename('QH.png')!)).toBe('QH');
    expect(cardId(cardFromFilename('card-10s.jpg')!)).toBe('10S');
    expect(cardId(cardFromFilename('ace_of_spades.PNG')!)).toBe('AS');
    expect(cardFromFilename('IMG_1234.png')).toBeNull();
  });
});

describe('card decoder', () => {
  it('default codebook has no problems', () => {
    expect(cardCodebookProblems(cb)).toEqual([]);
  });

  it('decodes all 52 cards from sample prompts', () => {
    for (const card of ALL_CARDS) {
      const d = decodeCard(samplePrompt(card, cb)!, cb);
      expect(d.status, samplePrompt(card, cb)!).toBe('ok');
      expect(cardId(d.card!)).toBe(cardId(card));
    }
  });

  const EXAMPLES: [string, string][] = [
    ['A', 'Are you able to tell me their card?'],
    ['2', 'Can you try to identify their card?'],
    ['3', 'Could you tell me their card?'],
    ['4', 'Would you do me a favor and identify their card?'],
    ['5', "Can you find out what card they're thinking of?"],
    ['6', 'Can you take your best guess at their card?'],
    ['7', 'Can you reveal their card?'],
    ['8', "Can you identify the card they're thinking of?"],
    ['9', 'Can you name their card?'],
    ['10', "Can you think of the card they're thinking of?"],
    ['J', 'Can you just tell me their card?'],
    ['Q', 'Can I ask you a question about their card?'],
    ['K', 'Do you know their card?'],
  ];
  const OPENINGS: [string, string][] = [
    ['C', 'Hey chat'],
    ['S', 'Hey ChatGPT'],
    ['H', 'Hey, quick question'],
    ['D', 'Hey, super quick question'],
  ];

  it.each(OPENINGS.flatMap(([suit, open]) => EXAMPLES.map(([rank, q]) => [rank + suit, `${open}, ${q.charAt(0).toLowerCase()}${q.slice(1)}`])))(
    '%s ← “%s”',
    (id, prompt) => {
      const d = decodeCard(prompt, cb);
      expect(d.status, d.reason).toBe('ok');
      expect(cardId(d.card!)).toBe(id);
    },
  );

  it.each([
    ['KD', 'Super quick question. do you know the card I am thinking of?'],
    ['KD', 'Hey, super quick question. Do you know the card I am thinking of?'],
    ['KH', 'Quick question, do you know the card I am thinking of?'],
    ['KC', 'Chat, do you know the card I am thinking of?'],
    ['KS', 'ChatGPT, do you know the card I am thinking of?'],
    ['KS', 'Chat GPT do you know the card I am thinking of?'],
  ])('“Hey” is optional: %s ← “%s”', (id, prompt) => {
    const d = decodeCard(prompt, cb);
    expect(d.status, d.reason).toBe('ok');
    expect(cardId(d.card!)).toBe(id);
  });

  it('ignores case, punctuation and curly apostrophes', () => {
    const d = decodeCard('HEY, SUPER quick question… do you KNOW their card?!', cb);
    expect(cardId(d.card!)).toBe('KD');
    expect(cardId(decodeCard('Hey chat — can you find out what card they’re thinking of?', cb).card!)).toBe('5C');
  });

  it('keeps “Hey ChatGPT” (spades) apart from “Hey chat” (clubs)', () => {
    expect(decodeCard('Hey ChatGPT, do you know their card?', cb).card?.suit).toBe('S');
    expect(decodeCard('Hey Chat GPT, do you know their card?', cb).card?.suit).toBe('S');
    expect(decodeCard('Hey chat, do you know their card?', cb).card?.suit).toBe('C');
  });

  it('tells hearts from diamonds by “super”', () => {
    expect(decodeCard('Hey, quick question, can you reveal their card?', cb).card?.suit).toBe('H');
    expect(decodeCard('Hey, super quick question, can you reveal their card?', cb).card?.suit).toBe('D');
  });

  it('does not read the “question” in the opening as Queen', () => {
    expect(decodeCard('Hey, quick question about their card', cb).status).toBe('incomplete');
    expect(cardId(decodeCard('Hey, quick question, can I ask you a question about their card?', cb).card!)).toBe('QH');
  });

  it('“tell” and “identify” only count when no other value word is present', () => {
    expect(cardId(decodeCard('Hey chat, could you tell me their card?', cb).card!)).toBe('3C');
    expect(cardId(decodeCard('Hey chat, can you identify their card?', cb).card!)).toBe('8C');
    expect(cardId(decodeCard('Hey chat, can you just tell me their card?', cb).card!)).toBe('JC');
    expect(decodeCard('Hey chat, can you tell me and identify their card?', cb).status).toBe('ambiguous');
  });

  it('requires the suit phrase at the start in start mode', () => {
    const d = decodeCard('So, hey chat, do you know their card?', cb);
    expect(d.status).toBe('incomplete');
    expect(d.card).toBeNull();
  });

  it('rejects a missing value', () => {
    const d = decodeCard('Hey chat, what card did they pick?', cb);
    expect(d.status).toBe('incomplete');
    expect(d.card).toBeNull();
  });

  it('rejects two strong values', () => {
    const d = decodeCard('Hey chat, do you know or can you name their card?', cb);
    expect(d.status).toBe('ambiguous');
    expect(d.card).toBeNull();
  });

  it('rejects two suits in anywhere mode', () => {
    const any = { ...cb, suitPosition: 'anywhere' as const };
    expect(decodeCard('Hey chat, hey ChatGPT, do you know their card?', any).status).toBe('ambiguous');
  });

  it('treats a card word without cues as an incomplete card attempt', () => {
    const d = decodeCard('What card did they pick?', cb);
    expect(d.attempt).toBe(true);
    expect(d.status).toBe('incomplete');
  });

  it('is not an attempt without suit cue or card word', () => {
    expect(decodeCard('What is the weather like?', cb).attempt).toBe(false);
  });
});

describe('pauses in reply templates', () => {
  it('splits text at [pause N] markers and drops leading/trailing pauses', () => {
    const cfg = defaultConfig();
    cfg.card.reveal = '[pause] One.\n[pause 2]\nTwo [pause 0.5] three.[pause 9]';
    cfg.card.showImage = false;
    cfg.card.thinkingSeconds = 0;
    const p = planResponse('Hey chat, do you know their card?', cfg, { override: NO_OVERRIDE, lastPrediction: null, seed: 1 });
    expect(p.parts).toEqual([
      { type: 'text', md: 'One.' },
      { type: 'pause', seconds: 2 },
      { type: 'text', md: 'Two' },
      { type: 'pause', seconds: 0.5 },
      { type: 'text', md: 'three.' },
    ]);
  });
});

describe('stored configuration', () => {
  it('moves an untouched first-version codebook to the current one', () => {
    const old = defaultConfig();
    old.card.codebook = {
      ...old.card.codebook,
      weakRanks: undefined,
      suits: { S: ['Please tell me', 'Please guess'], H: ['Can you tell me', 'Can you guess'], D: ['Could you tell me', 'Could you guess'], C: ['Would you tell me', 'Would you guess'] },
      ranks: { A: ['thinking of'], '2': ['imagining'], '3': ['picturing'], '4': ['focusing on'], '5': ['concentrating on'], '6': ['visualizing'], '7': ['seeing'], '8': ['holding'], '9': ['remembering'], '10': ['choosing'], J: ['dreaming of'], Q: ['feeling'], K: ['keeping'] },
    };
    expect(migrateConfig(old).card.codebook).toEqual(cb);
  });

  it('renames an untouched “Muse” to the current default, keeps a custom name', () => {
    expect(migrateConfig({ ...defaultConfig(), assistantName: 'Muse' }).assistantName).toBe('ChatGPT');
    expect(migrateConfig({ ...defaultConfig(), assistantName: 'Oracle' }).assistantName).toBe('Oracle');
  });

  it('upgrades the previous default suit cues so “Hey” becomes optional', () => {
    const saved = defaultConfig();
    saved.card.codebook = { ...saved.card.codebook, suits: { C: ['Hey chat'], S: ['Hey ChatGPT', 'Hey Chat GPT'], H: ['Hey, quick question'], D: ['Hey, super quick question'] } };
    expect(migrateConfig(saved).card.codebook.suits.D).toContain('Super quick question');
  });

  it('moves the old card-naming reveal to the patter, keeps a custom one', () => {
    const old = { ...defaultConfig(), card: { ...defaultConfig().card, reveal: 'I can see it clearly now. The card you’re thinking of is the **{card}**.' } };
    expect(migrateConfig(old).card.reveal).toBe(defaultConfig().card.reveal);
    const mine = { ...defaultConfig(), card: { ...defaultConfig().card, reveal: 'It is the {card}!' } };
    expect(migrateConfig(mine).card.reveal).toBe('It is the {card}!');
  });

  it('keeps a codebook the performer has customised', () => {
    const mine = defaultConfig();
    mine.card.codebook = { ...mine.card.codebook, ranks: { ...mine.card.codebook.ranks, K: ['royal'] } };
    expect(migrateConfig(mine).card.codebook.ranks.K).toEqual(['royal']);
  });
});

describe('number signals', () => {
  const nb = cfg.prediction.number;

  it('default codebook has no problems', () => {
    expect(numberCodebookProblems(nb)).toEqual([]);
  });

  it('extracts hidden leading digits and cleans the prompt', () => {
    expect(extractHiddenDigits('23 give me a list of fruits')).toEqual({ value: 23, display: 'Give me a list of fruits' });
    expect(extractHiddenDigits('7. Give me fruits')).toEqual({ value: 7, display: 'Give me fruits' });
    expect(extractHiddenDigits('Give me 50 fruits').value).toBeNull();
    expect(extractHiddenDigits('23').value).toBeNull();
  });

  it('decodes tens + units cues for every number 1–99', () => {
    for (let n = 1; n <= 99; n++) {
      const c = cuesFor(n, nb)!;
      const d = decodeNumberCues(tokenize(`Give me a ${c.tens} list of fruits ${c.units}`), nb);
      expect(d.status).toBe('ok');
      if (d.status === 'ok') expect(d.value).toBe(n);
    }
  });

  it('rejects missing and conflicting cues', () => {
    expect(decodeNumberCues(tokenize('Give me a simple list of fruits'), nb).status).toBe('incomplete');
    expect(decodeNumberCues(tokenize('Give me a list of fruits today'), nb).status).toBe('incomplete');
    expect(decodeNumberCues(tokenize('Give me a simple, random list of fruits today'), nb).status).toBe('ambiguous');
    expect(decodeNumberCues(tokenize('Give me a list of fruits'), nb).status).toBe('none');
  });
});

describe('list generation', () => {
  const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'B', ' ', 'force'];

  it('places the force item at the exact position without duplicates', () => {
    for (let pos = 1; pos <= 6; pos++) {
      const list = generateList({ pool, force: 'Force', position: pos, length: 6, seed: pos * 99 });
      expect(list).toHaveLength(6);
      expect(list[pos - 1]).toBe('Force');
      expect(new Set(list.map((x) => x.toLowerCase())).size).toBe(6);
    }
  });

  it('is deterministic for a seed and varies across seeds', () => {
    const a = generateList({ pool, force: 'Force', position: 2, length: 6, seed: 1 });
    expect(generateList({ pool, force: 'Force', position: 2, length: 6, seed: 1 })).toEqual(a);
    const others = [2, 3, 4, 5, 6].map((seed) => generateList({ pool, force: 'Force', position: 2, length: 6, seed }).join());
    expect(others.some((o) => o !== a.join())).toBe(true);
  });

  it('refuses impossible requests', () => {
    expect(() => generateList({ pool, force: 'Force', position: 1, length: 8, seed: 1 })).toThrow();
    expect(() => generateList({ pool, force: 'Force', position: 7, length: 6, seed: 1 })).toThrow();
  });

  it('default categories are all ready', () => {
    for (const c of cfg.prediction.categories) expect(categoryProblems(c), c.name).toEqual([]);
  });

  it('supports ranges up to 100', () => {
    const list = generateList({ pool: cfg.prediction.categories[1].pool, force: 'Elephant', position: 100, length: 100, seed: 7 });
    expect(list[99]).toBe('Elephant');
    expect(new Set(list).size).toBe(100);
  });
});

describe('router', () => {
  it('reveals a decoded card with an image', () => {
    const p = planResponse('Hey, quick question, could you tell me their card?', cfg, state());
    expect(p.kind).toBe('card');
    const types = p.parts.map((x) => x.type);
    expect(types[0]).toBe('thinking');
    expect(types.at(-1)).toBe('image');
    expect(types.filter((t) => t === 'pause').length).toBeGreaterThan(3);
    // The patter never names the card: only the image reveals it.
    const said = p.parts.map((x) => (x.type === 'text' ? x.md : '')).join(' ');
    expect(said).not.toMatch(/three|hearts|♥|3H/i);
    expect(p.parts.at(-1)).toMatchObject({ source: { kind: 'card', cardId: '3H' } });
  });

  it('never guesses an incomplete card', () => {
    const p = planResponse('Hey chat, what card did they pick?', cfg, state());
    expect(p.kind).toBe('card-retry');
    expect(p.parts.some((x) => x.type === 'image')).toBe(false);
  });

  it('uses a pre-loaded card for a plain card question', () => {
    const p = planResponse('What card am I thinking of?', cfg, state({ override: { ...NO_OVERRIDE, card: 'KS' } }));
    expect(p.kind).toBe('card');
    expect(p.consumed.card).toBe(true);
    expect(p.parts.find((x) => x.type === 'image')).toMatchObject({ source: { cardId: 'KS' } });
  });

  it('forces the active item at the cued number', () => {
    const p = planResponse('Give me a simple list of fruits today', cfg, state());
    expect(p.kind).toBe('prediction');
    const md = (p.parts.find((x) => x.type === 'text') as { md: string }).md;
    expect(md).toContain('23. Orange');
    expect(md).toContain('50. ');
    expect(md).not.toContain('51. ');
    expect(p.lastPrediction).toMatchObject({ item: 'Orange', number: 23 });
  });

  it('hides leading digits from the displayed prompt', () => {
    const p = planResponse('41 give me a list of animals', cfg, state());
    expect(p.display).toBe('Give me a list of animals');
    expect((p.parts[0] as { md: string }).md).toContain('41. Elephant');
  });

  it('selects a force item by its cue word', () => {
    const p = planResponse('Give me a tasty quick list of fruits for me', cfg, state());
    expect((p.parts[0] as { md: string }).md).toContain('6. Banana');
  });

  it('uses a pre-loaded number before any cue', () => {
    const p = planResponse('List some cities', cfg, state({ override: { ...NO_OVERRIDE, number: 12 } }));
    expect((p.parts[0] as { md: string }).md).toContain('12. Paris');
    expect(p.consumed.number).toBe(true);
  });

  it('asks again instead of guessing a missing or out-of-range number', () => {
    expect(planResponse('Give me a list of fruits', cfg, state()).kind).toBe('prediction-retry');
    expect(planResponse('Give me a full list of fruits for us', cfg, state()).kind).toBe('prediction-retry'); // 97 > 50
  });

  it('shows the object image after a list when the image ending is on', () => {
    const lp = { categoryId: 'cat-fruits', itemId: 'item-orange', item: 'Orange', number: 23 };
    const p = planResponse('Can you make an image of number 23?', cfg, state({ lastPrediction: lp }));
    expect(p.kind).toBe('image');
    expect(p.parts[0]).toMatchObject({ type: 'image', extraction: true, source: { kind: 'pair', item: 'Orange' } });
  });

  it('does not offer images for categories with the image ending off', () => {
    const lp = { categoryId: 'cat-animals', itemId: 'item-elephant', item: 'Elephant', number: 4 };
    expect(planResponse('Show me a picture of it', cfg, state({ lastPrediction: lp })).kind).toBe('chat');
  });

  it('falls back to small talk', () => {
    expect(planResponse('hello there', cfg, state()).parts[0]).toMatchObject({ md: expect.stringContaining('on your mind') });
    expect(planResponse('What is the capital of Peru?', cfg, state()).kind).toBe('chat');
  });
});
