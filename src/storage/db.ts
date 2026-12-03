/**
 * On-device storage. IndexedDB holds the configuration, the conversation and every
 * uploaded image. If IndexedDB can't be opened (some private-browsing modes) settings
 * fall back to localStorage and images are kept in memory for the session only.
 */
import type { Asset } from '../domain/models';

export interface Backend {
  getKV<T>(key: string): Promise<T | undefined>;
  setKV<T>(key: string, value: T): Promise<void>;
  getAssets(): Promise<Asset[]>;
  putAsset(asset: Asset): Promise<void>;
  deleteAsset(id: string): Promise<void>;
  clear(): Promise<void>;
  persistent: boolean;
}

const DB_NAME = 'ai-telepathy';

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function openIndexedDb(factory: IDBFactory = indexedDB): Promise<Backend> {
  return new Promise((resolve, reject) => {
    const open = factory.open(DB_NAME, 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
    };
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('IndexedDB blocked'));
    open.onsuccess = () => {
      const db = open.result;
      resolve({
        persistent: true,
        async getKV<T>(key: string) {
          return (await req(db.transaction('kv').objectStore('kv').get(key))) as T | undefined;
        },
        async setKV(key, value) {
          const tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(value, key);
          await done(tx);
        },
        async getAssets() {
          return (await req(db.transaction('assets').objectStore('assets').getAll())) as Asset[];
        },
        async putAsset(asset) {
          const tx = db.transaction('assets', 'readwrite');
          tx.objectStore('assets').put(asset);
          await done(tx);
        },
        async deleteAsset(id) {
          const tx = db.transaction('assets', 'readwrite');
          tx.objectStore('assets').delete(id);
          await done(tx);
        },
        async clear() {
          const tx = db.transaction(['kv', 'assets'], 'readwrite');
          tx.objectStore('kv').clear();
          tx.objectStore('assets').clear();
          await done(tx);
        },
      });
    };
  });
}

export function fallbackBackend(prefix = 'ai-telepathy:'): Backend {
  const assets = new Map<string, Asset>();
  return {
    persistent: false,
    async getKV<T>(key: string) {
      const raw = localStorage.getItem(prefix + key);
      return raw ? (JSON.parse(raw) as T) : undefined;
    },
    async setKV(key, value) {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    },
    async getAssets() {
      return [...assets.values()];
    },
    async putAsset(asset) {
      assets.set(asset.id, asset);
    },
    async deleteAsset(id) {
      assets.delete(id);
    },
    async clear() {
      assets.clear();
      Object.keys(localStorage)
        .filter((k) => k.startsWith(prefix))
        .forEach((k) => localStorage.removeItem(k));
    },
  };
}

export async function openBackend(): Promise<Backend> {
  try {
    if (typeof indexedDB === 'undefined') throw new Error('no IndexedDB');
    return await openIndexedDb();
  } catch {
    return fallbackBackend();
  }
}
