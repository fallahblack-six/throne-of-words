import type { FreeCoinsState, FreeCoinsStore } from "../../shared/freecoins";

export const FREE_COINS_KEY = "tow.freecoins.v1";
type Store = Pick<Storage, "getItem" | "setItem">;

/** Free-claim time and used ads, kept in the browser so a reload never resets them. */
export function localFreeCoinsStore(storage: Store): FreeCoinsStore {
  let memory: FreeCoinsState | null = null; // only when storage refuses to save
  return {
    load: () => { if (memory) return memory; try { const r = storage.getItem(FREE_COINS_KEY); return r ? JSON.parse(r) as FreeCoinsState : null; } catch { return null; } },
    save: (s) => { try { storage.setItem(FREE_COINS_KEY, JSON.stringify(s)); memory = null; } catch { memory = s; } },
  };
}
