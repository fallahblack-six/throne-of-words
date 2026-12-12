import type { ApplyResult, Transaction, WalletBalance } from "./types";

/**
 * Pure wallet rules shared by every implementation. Coins and diamonds can never be overdrawn;
 * a cup loss stops at zero.
 */
export function computeBalance(balance: WalletBalance, tx: Transaction, alreadyApplied: boolean): ApplyResult {
  if (!tx.id || ![tx.coinsDelta, tx.diamondsDelta, tx.cupsDelta].every(Number.isInteger)) return { ok: false, reason: "invalid" };
  if (alreadyApplied) return { ok: false, reason: "duplicate" };
  const coins = balance.coins + tx.coinsDelta;
  const diamonds = balance.diamonds + tx.diamondsDelta;
  if (coins < 0 || diamonds < 0) return { ok: false, reason: "insufficient_funds" };
  return { ok: true, balance: { coins, diamonds, cups: Math.max(0, balance.cups + tx.cupsDelta) } };
}
