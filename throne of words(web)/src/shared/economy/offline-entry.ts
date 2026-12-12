import type { Clock } from "../engine/types";
import { OFFLINE_ECONOMY_RULE, type Coins, type Cups, type EconomyService } from "./types";

let entries = 0;

export type OfflineEntryResult =
  | { readonly ok: true; readonly balanceAfter: Coins }
  | { readonly ok: false; readonly reason: "insufficient_funds" };

/**
 * Charges the Offline entry fee. Intended to run on the server, atomically, BEFORE a match is created.
 * Knows nothing about the match engine (the fee amount is passed in from config).
 */
export async function chargeOfflineEntry(
  economy: EconomyService, playerId: string, entryFee: Coins, clock: Clock,
  txId: string = `offline-entry:${clock.now()}:${++entries}`,
): Promise<OfflineEntryResult> {
  if (!Number.isInteger(entryFee) || entryFee <= 0) throw new Error("Entry fee must be a positive integer.");
  const res = await economy.apply({ id: txId, playerId, coinsDelta: -entryFee, diamondsDelta: 0, cupsDelta: 0, reason: "offline_entry_fee", at: clock.now() });
  return res.ok ? { ok: true, balanceAfter: res.balance.coins } : { ok: false, reason: "insufficient_funds" };
}

export interface OfflineSettlement {
  readonly coinsDelta: Coins;
  readonly cupsDelta: Cups;
}

/**
 * Final Offline rule: whatever the outcome (win, loss, draw, quit) there is no coin or cup change.
 * The entry fee was already paid and is not refunded; quitting costs no cups.
 */
export function settleOfflineMatch(): OfflineSettlement {
  return { coinsDelta: OFFLINE_ECONOMY_RULE.rewardCoins, cupsDelta: OFFLINE_ECONOMY_RULE.rewardCups };
}
