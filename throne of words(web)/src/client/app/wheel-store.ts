import type { WheelState, WheelStore } from "../../shared/wheel";

export const WHEEL_KEY = "tow.wheel.v1";

/** Browser-local wheel state (free spins used today + the unclaimed prize). Survives refresh and re-entry. */
export const localWheelStore = (storage: Pick<Storage, "getItem" | "setItem">): WheelStore => ({
  load: () => { try { const r = storage.getItem(WHEEL_KEY); return r ? JSON.parse(r) as WheelState : null; } catch { return null; } },
  save: (s) => { try { storage.setItem(WHEEL_KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } },
});

/** Cryptographic uniform number in [0, 1) (falls back to Math.random only where crypto is missing). */
export const secureRandom = (): number => {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0]! / 4294967296;
  return Math.random();
};
