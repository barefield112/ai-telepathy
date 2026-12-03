/** Configuration the engine reads. Pure data: stored as JSON and editable without a rebuild. */
import type { CardCodebook } from './cardDecoder';
import type { NumberCodebook } from './numberDecoder';
import type { Category } from './prediction';

export interface CardSettings {
  enabled: boolean;
  codebook: CardCodebook;
  /** Show the generated illustration after the reveal text. */
  showImage: boolean;
  thinkingLabel: string;
  /** 0 = no "Thinking" phase. */
  thinkingSeconds: number;
  /** Markdown. {card} {rank} {suit} {symbol} {name} */
  reveal: string;
  /** Markdown shown after the image (optional). */
  caption: string;
  /** Shown when the signal is incomplete or ambiguous. Never reveals a card. */
  retry: string;
}

export interface PredictionSettings {
  enabled: boolean;
  /** Words that, together with a category name, mark a list request. */
  triggers: string[];
  /** Words that ask for an image after the list has been shown. */
  imageTriggers: string[];
  number: NumberCodebook;
  categories: Category[];
  thinkingSeconds: number;
  /** Markdown. {count} {category} {name} */
  intro: string;
  outro: string;
  /** Used instead of `outro` when the category's image ending is on. */
  outroImage: string;
  /** Markdown after the generated image. {item} {name} */
  imageText: string;
  retry: string;
  imageRetry: string;
}

export interface ChatRule {
  id: string;
  keywords: string[];
  reply: string;
}

export interface ChatSettings {
  rules: ChatRule[];
  fallbacks: string[];
}

/** Two images of the same scene: with the object, and with the object removed. */
export interface ObjectPair {
  id: string;
  name: string;
  fullId: string | null;
  emptyId: string | null;
  /** Built-in artwork used when no images are uploaded. */
  demo?: 'orange';
}

export interface EngineConfig {
  assistantName: string;
  card: CardSettings;
  prediction: PredictionSettings;
  chat: ChatSettings;
  pairs: ObjectPair[];
}

/** Pending outcomes set by the performer (dashboard or covert pre-load). Used once. */
export interface Override {
  card: string | null;
  number: number | null;
  categoryId: string | null;
  forceItemId: string | null;
}

export const NO_OVERRIDE: Override = { card: null, number: null, categoryId: null, forceItemId: null };

/** What the last list forced: the image ending refers back to it. */
export interface LastPrediction {
  categoryId: string;
  itemId: string;
  item: string;
  number: number;
}
