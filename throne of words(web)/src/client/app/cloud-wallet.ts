import type { Transaction, WalletBalance } from "../../shared/economy";
import { BACKEND_CONFIGURED, supabase } from "./supabase";

/** Set only while this device uses a server wallet. TEST VERSION: see 0002_test_wallet.sql. */
export const ACCOUNT_KEY = "tow.account";
export type Remote = { readonly balance: WalletBalance } | { readonly error: "insufficient" | "unavailable" };

export function accountId(storage: Pick<Storage, "getItem">): string | null {
  try { return storage.getItem(ACCOUNT_KEY); } catch { return null; }
}

export async function remoteApply(tx: Pick<Transaction, "id" | "coinsDelta" | "diamondsDelta" | "reason">): Promise<Remote> {
  if (!BACKEND_CONFIGURED) return { error: "unavailable" };
  try {
    const db = await supabase();
    const { data, error } = await db.rpc("test_wallet_tx", { p_key: tx.id, p_coins: tx.coinsDelta, p_diamonds: tx.diamondsDelta ?? 0, p_reason: tx.reason });
    if (error || !data) return { error: error?.message.includes("insufficient") ? "insufficient" : "unavailable" };
    const w = data as WalletBalance;
    return { balance: { coins: w.coins, diamonds: w.diamonds, cups: w.cups } };
  } catch { return { error: "unavailable" }; }
}
