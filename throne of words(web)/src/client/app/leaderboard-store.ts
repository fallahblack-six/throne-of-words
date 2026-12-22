import { addCupEvents, type CupEvent } from "../../shared/leaderboard";
import type { Transaction } from "../../shared/economy";
import type { LocalEconomyService } from "./local-economy";

export const CUPS_KEY = "tow.cupevents.v1";
export const NAME_KEY = "tow.name";
type Store = Pick<Storage, "getItem" | "setItem">;

export const loadName = (storage: Pick<Storage, "getItem">): string | null => {
  try { return storage.getItem(NAME_KEY)?.trim() || null; } catch { return null; }
};

/**
 * This device's own cup history (NOT the global table). Fed by real wallet credits, kept apart from the balance,
 * so spending cups never lowers it. Offline play never earns cups.
 */
export function createCupHistory(economy: LocalEconomyService, storage: Store): { events: () => CupEvent[] } {
  let memory: CupEvent[] = [];
  const events = (): CupEvent[] => {
    try {
      const v: unknown = JSON.parse(storage.getItem(CUPS_KEY) ?? "[]");
      return addCupEvents(Array.isArray(v) ? (v as CupEvent[]) : [], memory);
    } catch { return memory; }
  };
  const record = (txs: readonly Transaction[]): void => {
    const next = addCupEvents(events(), txs.filter((t) => !t.reason.startsWith("offline"))
      .map((t) => ({ id: t.id, playerId: t.playerId, cups: t.cupsDelta, at: t.at })));
    try { storage.setItem(CUPS_KEY, JSON.stringify(next)); } catch { memory = next; }
  };
  record(economy.transactions());
  economy.onApplied((tx) => record([tx]));
  return { events };
}
