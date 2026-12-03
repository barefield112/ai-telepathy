/**
 * Decides how the "AI" answers a prompt. Deterministic: the same prompt, configuration,
 * pending override and seed always give the same answer.
 *
 * Order:
 *   1. Image request after a forced list (image ending)
 *   2. List request (category + trigger word)          → AI Prediction
 *   3. Card request (suit cue or card word)             → AI Card Telepathy
 *   4. Small talk rules, then a neutral fallback
 */
import { cardFromId, cardId, cardName, cardShort, RANK_NAMES, SUIT_NAMES, SUIT_SYMBOLS, type Card } from './cards';
import { decodeCard } from './cardDecoder';
import type { EngineConfig, LastPrediction, Override } from './config';
import { decodeNumberCues, extractHiddenDigits } from './numberDecoder';
import { findCategory, generateList, pickForceItem } from './prediction';
import { fill, findPhrases, hashString, tokenize } from './text';

export type ImageSource = { kind: 'card'; cardId: string } | { kind: 'pair'; pairId: string; item: string };

export type PartPlan =
  | { type: 'thinking'; label: string; seconds: number }
  | { type: 'text'; md: string }
  | { type: 'pause'; seconds: number }
  | { type: 'image'; source: ImageSource; extraction: boolean };

export type RouteKind =
  | 'card'
  | 'card-retry'
  | 'prediction'
  | 'prediction-retry'
  | 'image'
  | 'image-retry'
  | 'chat';

export interface Plan {
  kind: RouteKind;
  /** The user's message as it appears in the chat (hidden digits removed). */
  display: string;
  parts: PartPlan[];
  /** One line for the performer's testing mode. */
  debug: string;
  /** Which pending override values this answer used up. */
  consumed: Partial<Record<keyof Override, true>>;
  /** undefined = leave the previous value alone. */
  lastPrediction?: LastPrediction | null;
}

export interface RouteState {
  override: Override;
  lastPrediction: LastPrediction | null;
  /** Per-conversation seed for list shuffles. */
  seed: number;
}

/** `[pause]` or `[pause 2.5]` in a reply template: stop typing for that many seconds. */
const PAUSE = /\[pause(?:\s+(\d+(?:\.\d+)?))?\]/gi;
const DEFAULT_PAUSE = 1.5;

/** Strips pause markers, for previews that show a template as plain text. */
export function withoutPauses(md: string): string {
  return md.replace(PAUSE, '').replace(/\n{3,}/g, '\n\n').trim();
}

function text(md: string): PartPlan[] {
  const out: PartPlan[] = [];
  let last = 0;
  const push = (chunk: string) => {
    if (chunk.trim()) out.push({ type: 'text', md: chunk.trim() });
  };
  for (const m of md.matchAll(PAUSE)) {
    push(md.slice(last, m.index));
    const seconds = Math.min(30, m[1] ? Number(m[1]) : DEFAULT_PAUSE);
    if (seconds > 0) out.push({ type: 'pause', seconds });
    last = m.index! + m[0].length;
  }
  push(md.slice(last));
  // A pause before any text, or after the last text, would only look like a hang.
  while (out.length && out[0].type === 'pause') out.shift();
  while (out.length && out[out.length - 1].type === 'pause') out.pop();
  return out;
}

function thinking(label: string, seconds: number): PartPlan[] {
  return seconds > 0 ? [{ type: 'thinking', label: label || 'Thinking', seconds }] : [];
}

export function cardVars(card: Card, name: string): Record<string, string> {
  return {
    card: cardName(card),
    rank: RANK_NAMES[card.rank],
    suit: SUIT_NAMES[card.suit],
    symbol: SUIT_SYMBOLS[card.suit],
    short: cardShort(card),
    name,
  };
}

export function cardRevealParts(card: Card, cfg: EngineConfig): PartPlan[] {
  const c = cfg.card;
  const vars = cardVars(card, cfg.assistantName);
  return [
    ...thinking(c.thinkingLabel, c.thinkingSeconds),
    ...text(fill(c.reveal, vars)),
    ...(c.showImage ? [{ type: 'image', source: { kind: 'card', cardId: cardId(card) }, extraction: false } as PartPlan] : []),
    ...text(fill(c.caption, vars)),
  ];
}

export function listMarkdown(lines: string[], intro: string, outro: string): string {
  const list = lines.map((l, i) => `${i + 1}. ${l}`).join('\n');
  return [intro.trim(), list, outro.trim()].filter(Boolean).join('\n\n');
}

export function planResponse(raw: string, cfg: EngineConfig, state: RouteState): Plan {
  const name = cfg.assistantName;
  const plain = raw.trim();
  const tokens = tokenize(plain);
  const { override } = state;
  const pc = cfg.prediction;

  // 1. Image ending
  if (pc.enabled && state.lastPrediction && findPhrases(tokens, [{ key: 0, phrases: pc.imageTriggers }]).length) {
    const lp = state.lastPrediction;
    const cat = pc.categories.find((c) => c.id === lp.categoryId);
    if (cat?.imageEnabled) {
      const item = cat.forceItems.find((i) => i.id === lp.itemId);
      const pair = item?.pairId ? cfg.pairs.find((p) => p.id === item.pairId) : undefined;
      if (pair && (pair.demo || pair.fullId)) {
        return {
          kind: 'image',
          display: plain,
          parts: [
            { type: 'image', source: { kind: 'pair', pairId: pair.id, item: lp.item }, extraction: cat.extractionEnabled },
            ...text(fill(pc.imageText, { item: lp.item, name })),
          ],
          debug: `Image ✓ “${lp.item}” (${pair.name})${cat.extractionEnabled ? ' · extraction on' : ''}`,
          consumed: {},
        };
      }
      return {
        kind: 'image-retry',
        display: plain,
        parts: text(fill(pc.imageRetry, { name })),
        debug: `Image ✗ no image pair linked to “${lp.item}”`,
        consumed: {},
      };
    }
  }

  // 2. AI Prediction
  if (pc.enabled) {
    const hidden = pc.number.hiddenDigits ? extractHiddenDigits(plain) : { value: null, display: plain };
    const ptokens = tokenize(hidden.display);
    const cat = findCategory(ptokens, pc.categories);
    const trigger = findPhrases(ptokens, [{ key: 0, phrases: pc.triggers }]).length > 0;
    if (cat.status !== 'none' && trigger) {
      const display = hidden.display;
      const retry = (why: string): Plan => ({
        kind: 'prediction-retry',
        display,
        parts: text(fill(pc.retry, { name })),
        debug: `List ✗ ${why}`,
        consumed: {},
      });
      if (cat.status !== 'ok') return retry(cat.reason);
      const category = cat.category;
      const overrideItem = override.categoryId === category.id ? override.forceItemId : null;
      const force = pickForceItem(ptokens, category, cat.matches, overrideItem);
      if (force.status !== 'ok') return retry(force.reason);

      let number: number | null = null;
      let source = '';
      if (override.number !== null) {
        number = override.number;
        source = 'override';
      } else if (hidden.value !== null) {
        number = hidden.value;
        source = 'hidden digits';
      } else if (pc.number.cueWords) {
        const dec = decodeNumberCues(ptokens, pc.number, [...cat.matches, ...force.matches]);
        if (dec.status !== 'ok') return retry(dec.reason);
        number = dec.value;
        source = `cues ${dec.matches.map((m) => `“${m.phrase}”`).join(' + ')}`;
      }
      if (number === null) return retry('No number signal.');
      if (number < category.min || number > category.max) {
        return retry(`Number ${number} is outside ${category.min}–${category.max}.`);
      }
      let lines: string[];
      try {
        lines = generateList({
          pool: category.pool,
          force: force.item.text,
          position: number,
          length: category.max,
          seed: (state.seed ^ hashString(category.id + number)) >>> 0,
        });
      } catch (e) {
        return retry((e as Error).message);
      }
      const vars = { count: category.max, category: category.name.toLowerCase(), name };
      const outro = category.imageEnabled ? pc.outroImage : pc.outro;
      return {
        kind: 'prediction',
        display,
        parts: [...thinking('Thinking', pc.thinkingSeconds), ...text(listMarkdown(lines, fill(pc.intro, vars), fill(outro, vars)))],
        debug: `List ✓ ${category.name} · “${force.item.text}” (${force.via}) at #${number} (${source})`,
        consumed: {
          ...(source === 'override' ? { number: true as const } : {}),
          ...(force.via === 'override' ? { forceItemId: true as const, categoryId: true as const } : {}),
        },
        lastPrediction: { categoryId: category.id, itemId: force.item.id, item: force.item.text, number },
      };
    }
  }

  // 3. AI Card Telepathy
  if (cfg.card.enabled) {
    const dec = decodeCard(plain, cfg.card.codebook);
    const preset = override.card ? cardFromId(override.card) : null;
    if (dec.attempt) {
      if (preset) {
        return {
          kind: 'card',
          display: plain,
          parts: cardRevealParts(preset, cfg),
          debug: `Card ✓ ${cardShort(preset)} (override)`,
          consumed: { card: true },
        };
      }
      if (dec.status === 'ok' && dec.card) {
        const s = dec.suitMatches[0];
        const r = dec.rankMatches[0];
        return {
          kind: 'card',
          display: plain,
          parts: cardRevealParts(dec.card, cfg),
          debug: `Card ✓ ${cardShort(dec.card)} · suit “${s.phrase}” · value “${r.phrase}”`,
          consumed: {},
        };
      }
      return {
        kind: 'card-retry',
        display: plain,
        parts: text(fill(cfg.card.retry, { name })),
        debug: `Card ✗ ${dec.reason}`,
        consumed: {},
      };
    }
  }

  // 4. Small talk
  for (const rule of cfg.chat.rules) {
    if (findPhrases(tokens, [{ key: 0, phrases: rule.keywords }]).length) {
      return { kind: 'chat', display: plain, parts: text(fill(rule.reply, { name })), debug: `Chat · rule “${rule.keywords[0]}”`, consumed: {} };
    }
  }
  const fallbacks = cfg.chat.fallbacks.filter((f) => f.trim());
  const reply = fallbacks.length ? fallbacks[hashString(tokens.join(' ')) % fallbacks.length] : 'Got it.';
  return { kind: 'chat', display: plain, parts: text(fill(reply, { name })), debug: 'Chat · fallback', consumed: {} };
}
