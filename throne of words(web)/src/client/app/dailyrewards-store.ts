import type { DailyRewardsState, DailyRewardsStore } from "../../shared/dailyrewards";

export const DAILY_REWARDS_KEY = "tow.dailyrewards.v1";
type Store = Pick<Storage, "getItem" | "setItem">;

/** Week progress and the day of the last claim, kept in the browser so a reload never resets them. */
export function localDailyRewardsStore(storage: Store): DailyRewardsStore {
  let memory: DailyRewardsState | null = null; // only when storage refuses to save
  return {
    load: () => { if (memory) return memory; try { const r = storage.getItem(DAILY_REWARDS_KEY); return r ? JSON.parse(r) as DailyRewardsState : null; } catch { return null; } },
    save: (s) => { try { storage.setItem(DAILY_REWARDS_KEY, JSON.stringify(s)); memory = null; } catch { memory = s; } },
  };
}
