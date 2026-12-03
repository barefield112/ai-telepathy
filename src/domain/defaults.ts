import type { Rank, Suit } from '../engine/cards';
import type { Category, ForceItem } from '../engine/prediction';
import type { AppConfig } from './models';
import { ANIMALS, CITIES, FOODS, FRUITS, STATES } from './pools';

let counter = 0;
export function newId(prefix: string): string {
  counter = (counter + 1) % 1e6;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

// "Hey" is optional. A longer phrase beats one it contains, so "super quick question"
// is never read as "quick question", and "Chat GPT" never as "chat".
const SUIT_CUES: Record<Suit, string[]> = {
  C: ['Hey chat', 'Chat'],
  S: ['Hey ChatGPT', 'Hey Chat GPT', 'ChatGPT', 'Chat GPT'],
  H: ['Hey, quick question', 'Quick question'],
  D: ['Hey, super quick question', 'Super quick question'],
};

/** Earlier default suit cues: a saved codebook still using one is moved to the current one. */
const PREVIOUS_SUIT_CUES: Record<Suit, string[]>[] = [
  { C: ['Hey chat'], S: ['Hey ChatGPT', 'Hey Chat GPT'], H: ['Hey, quick question'], D: ['Hey, super quick question'] },
];

const RANK_CUES: Record<Rank, string[]> = {
  A: ['able'],
  '2': ['try'],
  '3': ['tell'],
  '4': ['favor', 'favour'],
  '5': ['find'],
  '6': ['best'],
  '7': ['reveal'],
  '8': ['identify'],
  '9': ['name'],
  '10': ['think'],
  J: ['just'],
  Q: ['question'],
  K: ['know'],
};

/** "tell" and "identify" are everyday verbs in the other prompts, so they only count alone. */
const WEAK_RANKS: Rank[] = ['3', '8'];

/** The first shipped codebook: stored configs still using it are moved to the current one. */
const LEGACY_CARD_CUES = {
  suits: { S: ['Please tell me', 'Please guess'], H: ['Can you tell me', 'Can you guess'], D: ['Could you tell me', 'Could you guess'], C: ['Would you tell me', 'Would you guess'] },
  ranks: { A: ['thinking of'], '2': ['imagining'], '3': ['picturing'], '4': ['focusing on'], '5': ['concentrating on'], '6': ['visualizing'], '7': ['seeing'], '8': ['holding'], '9': ['remembering'], '10': ['choosing'], J: ['dreaming of'], Q: ['feeling'], K: ['keeping'] },
};

function sameCues(a: Record<string, string[]> | undefined, b: Record<string, string[]>): boolean {
  if (!a) return false;
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((k) => (a[k] ?? []).join('|') === b[k].join('|'));
}

/**
 * The card reveal never names the card: the patter builds up, then the image shows it.
 * [pause N] stops the typing for N seconds.
 */
const REVEAL_PATTER = `Okay. Let’s do this properly.
[pause 1.5]
Focus on the card. Not just its name. Picture the colour, the shape of the pips, the little details in the corners.
[pause 2]
Now imagine it right in front of you, floating at eye level. Make it as vivid as you can.
[pause 2.5]
Hold it there. Don’t let it slip away…
[pause 2]
It’s faint at first. A shape… a colour coming through…
[pause 2.5]
Keep going. It’s getting clearer…
[pause 2]
Ah. **I see it.**
[pause 1]
Let me show you exactly what I’m seeing.`;

/** Earlier default reveal messages: a saved config still using one gets the current patter. */
const PREVIOUS_REVEALS = ['I can see it clearly now. The card you’re thinking of is the **{card}**.'];

const TENS = [['quick'], ['short'], ['simple'], ['random'], ['fun'], ['complete'], ['big'], ['good'], ['new'], ['full']];
const UNITS = [['please'], ['thanks'], ['now'], ['today'], ['here'], ['again'], ['for me'], ['for us'], ['real fast'], ['if you can']];

function item(text: string, cues: string[] = [], pairId: string | null = null): ForceItem {
  return { id: `item-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, text, cues, pairId };
}

function category(
  id: string,
  name: string,
  aliases: string[],
  pool: string[],
  items: ForceItem[],
  extra: Partial<Category> = {},
): Category {
  return {
    id,
    name,
    aliases,
    pool,
    forceItems: items,
    activeForceId: items[0]?.id ?? null,
    min: 1,
    max: 50,
    imageEnabled: false,
    extractionEnabled: false,
    ...extra,
  };
}

export const DEMO_PAIR_ID = 'pair-demo-orange';

export function defaultConfig(): AppConfig {
  return {
    version: 1,
    assistantName: 'ChatGPT',
    brand: {
      pillLabel: 'Get Pro',
      userName: 'Guest',
      suggestions: [
        { icon: 'image', text: 'Create an image' },
        { icon: 'pen', text: 'Write or edit' },
        { icon: 'bulb', text: 'Brainstorm ideas' },
      ],
      pastChats: [
        'Weekend trip ideas',
        'Birthday message for Mom',
        'Explain black holes simply',
        'Healthy dinner recipes',
        'Fix my resume summary',
        'Best sci-fi books',
      ],
    },
    access: { gesture: 'longpress-menu', pin: '', covertPreload: true },
    behaviour: { streamSpeed: 'normal', responseDelayMs: 700, imageSeconds: 7, extractionMode: 'lift', testingMode: false },
    card: {
      enabled: true,
      codebook: { suitPosition: 'start', suits: SUIT_CUES, ranks: RANK_CUES, cardWords: ['card', 'cards'], weakRanks: WEAK_RANKS },
      showImage: true,
      thinkingLabel: 'Thinking',
      thinkingSeconds: 4,
      reveal: REVEAL_PATTER,
      caption: '',
      retry:
        'I’m picking up a few mixed impressions and I don’t want to guess. Ask them to picture the card as clearly as they can, then ask me again.',
    },
    prediction: {
      enabled: true,
      triggers: ['list', 'give me', 'name', 'write', 'generate', 'make', 'come up with'],
      imageTriggers: ['image', 'picture', 'photo', 'draw', 'show me', 'illustration', 'illustrate'],
      number: { hiddenDigits: true, cueWords: true, tens: TENS, units: UNITS },
      categories: [
        category(
          'cat-fruits',
          'Fruits',
          ['fruit', 'fruits'],
          FRUITS,
          [item('Orange', [], DEMO_PAIR_ID), item('Banana', ['tasty']), item('Apple', ['healthy'])],
          { imageEnabled: true, extractionEnabled: true },
        ),
        category('cat-animals', 'Animals', ['animal', 'animals'], ANIMALS, [item('Elephant'), item('Lion')]),
        category('cat-cities', 'Cities', ['city', 'cities'], CITIES, [item('Paris'), item('Tokyo')]),
        category('cat-states', 'US states', ['state', 'states', 'us states'], STATES, [item('Texas'), item('California')]),
        category('cat-foods', 'Foods', ['food', 'foods', 'dish', 'dishes', 'meals'], FOODS, [item('Pizza'), item('Sushi')]),
      ],
      thinkingSeconds: 0,
      intro: 'Here’s a list of {count} {category}:',
      outro: 'Want me to sort them alphabetically, group them, or turn them into a quiz?',
      outroImage: 'Want me to create an image of any of these?',
      imageText: '',
      retry: 'Happy to help! How many items would you like, and should I keep the order random?',
      imageRetry: 'I couldn’t create that image just now. Please try again in a moment.',
    },
    chat: {
      rules: [
        { id: 'r-greet', keywords: ['hi', 'hello', 'hey', 'good morning', 'good evening'], reply: 'Hey! What’s on your mind today?' },
        {
          id: 'r-who',
          keywords: ['who are you', 'what are you', 'what can you do'],
          reply:
            'I’m {name}, an AI assistant. I can answer questions, help you write and brainstorm, and — if you’re up for an experiment — try to tune in to what someone is thinking.',
        },
        {
          id: 'r-mind',
          keywords: ['read my mind', 'read minds', 'mind reading', 'telepathy', 'psychic'],
          reply:
            'I’d love to try. Think of something clearly — a playing card, a number, an object — and let me know when you’ve got it.',
        },
        {
          id: 'r-thanks',
          keywords: ['thank you', 'thanks', 'wow', 'amazing', 'how did you'],
          reply: 'You’re welcome! Let me know if you’d like to try another one.',
        },
      ],
      fallbacks: [
        'Got it. Tell me a bit more about what you’re looking for and I’ll take it from there.',
        'Interesting! Could you give me a little more detail so I can help properly?',
        'Sure — what would you like me to focus on?',
      ],
    },
    pairs: [{ id: DEMO_PAIR_ID, name: 'Orange (built-in demo)', fullId: null, emptyId: null, demo: 'orange' }],
  };
}

/** Fill in anything missing from older or imported configurations. */
export function migrateConfig(raw: Partial<AppConfig> | undefined): AppConfig {
  const d = defaultConfig();
  if (!raw || typeof raw !== 'object') return d;
  return {
    ...d,
    ...raw,
    version: 1,
    // The first versions shipped as "Muse": an untouched saved name follows the new default.
    assistantName: !raw.assistantName || raw.assistantName === 'Muse' ? d.assistantName : raw.assistantName,
    brand: { ...d.brand, ...raw.brand },
    access: { ...d.access, ...raw.access },
    behaviour: { ...d.behaviour, ...raw.behaviour },
    card: {
      ...d.card,
      ...raw.card,
      reveal: raw.card?.reveal === undefined || PREVIOUS_REVEALS.includes(raw.card.reveal) ? d.card.reveal : raw.card.reveal,
      codebook:
        sameCues(raw.card?.codebook?.suits, LEGACY_CARD_CUES.suits) && sameCues(raw.card?.codebook?.ranks, LEGACY_CARD_CUES.ranks)
          ? d.card.codebook
          : {
              ...d.card.codebook,
              ...raw.card?.codebook,
              ...(PREVIOUS_SUIT_CUES.some((old) => sameCues(raw.card?.codebook?.suits, old)) ? { suits: d.card.codebook.suits } : {}),
            },
    },
    prediction: {
      ...d.prediction,
      ...raw.prediction,
      number: { ...d.prediction.number, ...raw.prediction?.number },
      categories: raw.prediction?.categories ?? d.prediction.categories,
    },
    chat: { ...d.chat, ...raw.chat },
    pairs: raw.pairs ?? d.pairs,
  };
}
