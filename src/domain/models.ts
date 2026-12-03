import type { EngineConfig, LastPrediction, Override } from '../engine/config';
import type { ImageSource } from '../engine/router';

export type SuggestionIcon = 'image' | 'pen' | 'bulb' | 'chart' | 'code' | 'globe' | 'book' | 'dollar';

export interface Brand {
  /** "Ask {assistantName}" in the composer. Use original branding. */
  pillLabel: string;
  userName: string;
  suggestions: { icon: SuggestionIcon; text: string }[];
  pastChats: string[];
}

export type SecretGesture = 'longpress-menu' | 'longpress-more' | 'triple-tap-header';

export interface Access {
  gesture: SecretGesture;
  /** Empty = no passcode. */
  pin: string;
  /** Long-press the send button to secretly pre-load a card ("QH") or number ("23"). */
  covertPreload: boolean;
}

export interface Behaviour {
  streamSpeed: 'slow' | 'normal' | 'fast';
  /** Pause (ms) with the pulsing dot before an answer starts. */
  responseDelayMs: number;
  /** How long the image "generation" takes. */
  imageSeconds: number;
  extractionMode: 'lift' | 'fade';
  /** Shows decode results under each prompt. Never leave on for a performance. */
  testingMode: boolean;
}

export interface AppConfig extends EngineConfig {
  version: 1;
  brand: Brand;
  access: Access;
  behaviour: Behaviour;
}

export type Part =
  | { type: 'thinking'; label: string; seconds: number }
  | { type: 'text'; md: string }
  | { type: 'pause'; seconds: number }
  | { type: 'image'; source: ImageSource; extraction: boolean; extracted?: boolean };

export interface UserMessage {
  id: string;
  role: 'user';
  text: string;
  debug?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'assistant';
  parts: Part[];
  createdAt: number;
}

export type Message = UserMessage | AssistantMessage;

export interface Session {
  id: string;
  seed: number;
  messages: Message[];
  lastPrediction: LastPrediction | null;
}

export interface Asset {
  id: string;
  name: string;
  type: string;
  width: number;
  height: number;
  size: number;
  blob: Blob;
  createdAt: number;
}

export type { Override };
