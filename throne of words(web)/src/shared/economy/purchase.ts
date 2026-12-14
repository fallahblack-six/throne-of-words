import type { Clock } from "../engine/types";
import type { ApplyResult, Coins, Diamonds, EconomyService } from "./types";

export interface ShopPack { readonly id: string; readonly coins?: Coins; readonly diamonds?: Diamonds }
/** Proof of payment from a payment provider. None is connected yet, so no screen calls this. */
export interface PurchaseReceipt { readonly receiptId: string; readonly packId: string; readonly verified: boolean }

/** The only way a shop pack reaches the wallet: verified receipts only, each receipt once. */
export async function creditPurchase(
  economy: EconomyService, playerId: string, packs: readonly ShopPack[], receipt: PurchaseReceipt, clock: Clock,
): Promise<ApplyResult> {
  const pack = packs.find((p) => p.id === receipt.packId);
  if (!receipt.verified || !receipt.receiptId || !pack) return { ok: false, reason: "invalid" };
  return economy.apply({ id: `purchase:${receipt.receiptId}`, playerId, coinsDelta: pack.coins ?? 0, diamondsDelta: pack.diamonds ?? 0,
    cupsDelta: 0, reason: "shop_purchase", at: clock.now() });
}
