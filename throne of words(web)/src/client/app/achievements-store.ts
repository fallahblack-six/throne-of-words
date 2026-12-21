import type { AchievementsState, AchievementsStore } from "../../shared/achievements";

export const ACHIEVEMENTS_KEY = "tow.achievements.v1";
type Store = Pick<Storage, "getItem" | "setItem">;

/** Lifetime totals and received tiers, kept in the browser so a reload or leaving the game never loses them. */
export function localAchievementsStore(storage: Store): AchievementsStore {
  let memory: AchievementsState | null = null; // only when storage refuses to save
  return {
    load: () => { if (memory) return memory; try { const r = storage.getItem(ACHIEVEMENTS_KEY); return r ? JSON.parse(r) as AchievementsState : null; } catch { return null; } },
    save: (s) => { try { storage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(s)); memory = null; } catch { memory = s; } },
  };
}
