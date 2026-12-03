/**
 * Application store: in-memory state with write-through persistence.
 * UI reads with useApp() and changes state only through `actions`.
 */
import { useSyncExternalStore } from 'react';
import { randomSeed } from '../shared/rng';
import { cardFromId, cardId, parseCardCode, type Card } from '../engine/cards';
import { NO_OVERRIDE, type Override } from '../engine/config';
import { planResponse, type ImageSource } from '../engine/router';
import { cardArtUrl } from '../art/cardArt';
import { demoPairUrls } from '../art/demoObject';
import { defaultConfig, migrateConfig, newId } from '../domain/defaults';
import type { AppConfig, Asset, AssistantMessage, Session, UserMessage } from '../domain/models';
import { openBackend, type Backend } from '../storage/db';
import { blobToDataUrl, dataUrlToBlob, prepareImage } from '../storage/images';

export interface AssetInfo extends Omit<Asset, 'blob'> {
  url: string;
}

export interface AppState {
  config: AppConfig;
  session: Session;
  override: Override;
  assets: Record<string, AssetInfo>;
  /** The assistant message currently animating (not persisted). */
  liveId: string | null;
  /** Bumped by the stop button: the live message jumps to its end. */
  skipToken: number;
  persistent: boolean;
}

let backend: Backend | null = null;
let state: AppState | null = null;
const blobs = new Map<string, Blob>();
const listeners = new Set<() => void>();
let queue: Promise<unknown> = Promise.resolve();

function emit() {
  listeners.forEach((l) => l());
}

function set(patch: Partial<AppState>) {
  state = { ...must(), ...patch };
  emit();
}

function must(): AppState {
  if (!state) throw new Error('Store not loaded');
  return state;
}

function persist(fn: (b: Backend) => Promise<unknown>) {
  const b = backend;
  if (!b) return;
  queue = queue.then(() => fn(b)).catch((e) => console.error('persist failed', e));
}

function freshSession(): Session {
  return { id: newId('chat'), seed: randomSeed(), messages: [], lastPrediction: null };
}

function info(a: Asset): AssetInfo {
  const { blob, ...rest } = a;
  blobs.set(a.id, blob);
  return { ...rest, url: URL.createObjectURL(blob) };
}

export async function loadStore(): Promise<void> {
  backend = await openBackend();
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* best effort */
  }
  const [config, session, override, assets] = await Promise.all([
    backend.getKV<AppConfig>('config'),
    backend.getKV<Session>('session'),
    backend.getKV<Override>('override'),
    backend.getAssets().catch(() => [] as Asset[]),
  ]);
  state = {
    config: migrateConfig(config),
    session: session ?? freshSession(),
    override: { ...NO_OVERRIDE, ...override },
    assets: Object.fromEntries(assets.map((a) => [a.id, info(a)])),
    liveId: null,
    skipToken: 0,
    persistent: backend.persistent,
  };
  if (!config) persist((b) => b.setKV('config', state!.config));
}

/** Test helper: start from defaults without IndexedDB. */
export function loadMemoryStore(config: AppConfig = defaultConfig()) {
  backend = null;
  state = {
    config,
    session: freshSession(),
    override: NO_OVERRIDE,
    assets: {},
    liveId: null,
    skipToken: 0,
    persistent: false,
  };
}

export function getState(): AppState | null {
  return state;
}

export function useApp(): AppState | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

function saveSession(session: Session) {
  set({ session });
  persist((b) => b.setKV('session', session));
}

function saveOverride(override: Override) {
  set({ override });
  persist((b) => b.setKV('override', override));
}

function saveConfig(config: AppConfig) {
  set({ config });
  persist((b) => b.setKV('config', config));
}

export const CARD_ASSET = (c: Card | string) => `card:${typeof c === 'string' ? c : cardId(c)}`;

/** Where to load an image from: an upload if there is one, else the built-in art. */
export function imageUrl(source: ImageSource, variant: 'full' | 'empty' = 'full'): string | null {
  const s = must();
  if (source.kind === 'card') {
    const uploaded = s.assets[CARD_ASSET(source.cardId)];
    if (uploaded) return uploaded.url;
    const card = cardFromId(source.cardId);
    return card ? cardArtUrl(card) : null;
  }
  return pairUrl(source.pairId, variant);
}

export function pairUrl(pairId: string, variant: 'full' | 'empty'): string | null {
  const s = must();
  const pair = s.config.pairs.find((p) => p.id === pairId);
  if (!pair) return null;
  const id = variant === 'full' ? pair.fullId : pair.emptyId;
  if (id && s.assets[id]) return s.assets[id].url;
  if (pair.demo === 'orange' && !pair.fullId && !pair.emptyId) return demoPairUrls()[variant];
  return null;
}

export const actions = {
  send(raw: string) {
    const s = must();
    if (!raw.trim()) return;
    const plan = planResponse(raw, s.config, {
      override: s.override,
      lastPrediction: s.session.lastPrediction,
      seed: s.session.seed,
    });
    const user: UserMessage = { id: newId('m'), role: 'user', text: plan.display, debug: plan.debug };
    const reply: AssistantMessage = {
      id: newId('m'),
      role: 'assistant',
      parts: plan.parts.map((p) => ({ ...p })),
      createdAt: Date.now(),
    };
    const session: Session = {
      ...s.session,
      messages: [...s.session.messages, user, reply],
      lastPrediction: plan.lastPrediction === undefined ? s.session.lastPrediction : plan.lastPrediction,
    };
    set({ liveId: reply.id });
    saveSession(session);
    if (Object.keys(plan.consumed).length) {
      const o = { ...s.override };
      for (const k of Object.keys(plan.consumed) as (keyof Override)[]) o[k] = null;
      saveOverride(o);
    }
  },

  finishLive(id: string) {
    if (must().liveId === id) set({ liveId: null });
  },

  skipLive() {
    set({ skipToken: must().skipToken + 1 });
  },

  newChat() {
    set({ liveId: null });
    saveSession(freshSession());
  },

  /**
   * Covert pre-load from the composer: "QH" / "10s" / "queen of hearts" arms the next
   * card reveal, "23" arms the next list. Returns what was armed, or null.
   */
  preload(text: string): 'card' | 'number' | null {
    const t = text.trim();
    if (/^\d{1,4}$/.test(t)) {
      saveOverride({ ...must().override, number: parseInt(t, 10) });
      return 'number';
    }
    const card = parseCardCode(t);
    if (card) {
      saveOverride({ ...must().override, card: cardId(card) });
      return 'card';
    }
    return null;
  },

  setOverride(patch: Partial<Override>) {
    saveOverride({ ...must().override, ...patch });
  },

  clearOverride() {
    saveOverride(NO_OVERRIDE);
  },

  /** Clear the conversation and every pending outcome. */
  clearPerformance() {
    set({ liveId: null });
    saveSession(freshSession());
    saveOverride(NO_OVERRIDE);
  },

  markExtracted(messageId: string, partIndex: number, extracted = true) {
    const s = must();
    const messages = s.session.messages.map((m) => {
      if (m.id !== messageId || m.role !== 'assistant') return m;
      return { ...m, parts: m.parts.map((p, i) => (i === partIndex && p.type === 'image' ? { ...p, extracted } : p)) };
    });
    saveSession({ ...s.session, messages });
  },

  updateConfig(update: (c: AppConfig) => AppConfig) {
    saveConfig(update(must().config));
  },

  async addAsset(file: Blob, name: string, id = newId('asset')): Promise<AssetInfo> {
    const prepared = await prepareImage(file);
    const asset: Asset = {
      id,
      name,
      type: prepared.type,
      width: prepared.width,
      height: prepared.height,
      size: prepared.blob.size,
      blob: prepared.blob,
      createdAt: Date.now(),
    };
    const old = must().assets[id];
    if (old) URL.revokeObjectURL(old.url);
    const i = info(asset);
    set({ assets: { ...must().assets, [id]: i } });
    persist((b) => b.putAsset(asset));
    return i;
  },

  removeAsset(id: string) {
    const s = must();
    const a = s.assets[id];
    if (!a) return;
    URL.revokeObjectURL(a.url);
    blobs.delete(id);
    const assets = { ...s.assets };
    delete assets[id];
    set({ assets });
    persist((b) => b.deleteAsset(id));
  },

  async exportBackup(includeImages: boolean): Promise<Blob> {
    const s = must();
    const images = includeImages
      ? await Promise.all(
          Object.values(s.assets).map(async (a) => ({ ...a, url: undefined, data: await blobToDataUrl(blobs.get(a.id)!) })),
        )
      : [];
    const json = { app: 'ai-telepathy', version: 1, exportedAt: new Date().toISOString(), config: s.config, images };
    return new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
  },

  async importBackup(file: Blob): Promise<{ images: number }> {
    const parsed = JSON.parse(await file.text());
    if (parsed?.app !== 'ai-telepathy' || !parsed.config) throw new Error('This is not an AI Telepathy backup.');
    saveConfig(migrateConfig(parsed.config));
    let count = 0;
    for (const img of (parsed.images ?? []) as (Omit<Asset, 'blob'> & { data: string })[]) {
      const blob = await dataUrlToBlob(img.data);
      const asset: Asset = { ...img, blob };
      delete (asset as unknown as { data?: string }).data;
      const old = must().assets[asset.id];
      if (old) URL.revokeObjectURL(old.url);
      set({ assets: { ...must().assets, [asset.id]: info(asset) } });
      persist((b) => b.putAsset(asset));
      count++;
    }
    return { images: count };
  },

  async eraseEverything() {
    const s = must();
    Object.values(s.assets).forEach((a) => URL.revokeObjectURL(a.url));
    blobs.clear();
    await queue;
    await backend?.clear();
    state = { ...s, config: defaultConfig(), session: freshSession(), override: NO_OVERRIDE, assets: {}, liveId: null };
    persist((b) => b.setKV('config', state!.config));
    emit();
  },
};
