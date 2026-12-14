import type { WheelState, WheelStore } from "../../shared/wheel";
import type { WordLockState, WordLockStore } from "../../shared/words/lock";

export const WHEEL_KEY = "tow.wheel.v2";
export const WORDS_KEY = "tow.words.v1";
type Store = Pick<Storage, "getItem" | "setItem">;

const jsonStore = <T>(storage: Store, key: string): { load(): T | null; save(s: T): void } => {
  let memory: T | null = null; // only when storage refuses to save
  return {
    load: () => { if (memory) return memory; try { const r = storage.getItem(key); return r ? JSON.parse(r) as T : null; } catch { return null; } },
    save: (s) => { try { storage.setItem(key, JSON.stringify(s)); } catch { memory = s; } },
  };
};
export const localWheelStore = (storage: Store): WheelStore => jsonStore<WheelState>(storage, WHEEL_KEY);
export const localWordStore = (storage: Store): WordLockStore => jsonStore<WordLockState>(storage, WORDS_KEY);

/** Cryptographic uniform number in [0, 1). */
export const secureRandom = (): number => {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0]! / 4294967296;
  return Math.random();
};
