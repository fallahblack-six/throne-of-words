import type { Effect, WordLockService } from "../words/lock";

export interface VipProduct extends Effect { readonly id: "h1" | "h24" | "all" | "bundle"; readonly price: string }
export type PaymentResult = { status: "verified"; receiptId: string } | { status: "cancelled" | "failed" | "unavailable" };
/** A real gateway implements this and returns "verified" only after the server has confirmed the payment. */
export interface PaymentProvider { purchase(productId: string): Promise<PaymentResult> }
export const NO_PAYMENT_PROVIDER: PaymentProvider = { purchase: async () => ({ status: "unavailable" }) };

export async function buyVip(provider: PaymentProvider, words: WordLockService, product: VipProduct): Promise<PaymentResult["status"] | "duplicate"> {
  let res: PaymentResult;
  try { res = await provider.purchase(product.id); } catch { return "failed"; }
  if (res.status !== "verified") return res.status;
  return words.applyPurchase(product, res.receiptId) ? "verified" : "duplicate";
}
