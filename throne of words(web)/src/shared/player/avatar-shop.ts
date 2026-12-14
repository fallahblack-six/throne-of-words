import type { EconomyService } from "../economy/types";
import type { AvatarId } from "./avatar";

export type AvatarPrice = { readonly currency: "free" } | { readonly currency: "coins" | "diamonds"; readonly price: number };
/** null or missing = the owner has not set a price yet. */
export type AvatarPrices = Readonly<Partial<Record<AvatarId, AvatarPrice | null>>>;

export const isOwned = (id: AvatarId, prices: AvatarPrices, owned: readonly AvatarId[]): boolean =>
  prices[id]?.currency === "free" || owned.includes(id);

export type BuyResult = "ok" | "insufficient_funds" | "not_for_sale";

/** Charges the central wallet. The fixed transaction id means an avatar is never paid for twice. */
export async function buyAvatar(economy: EconomyService, playerId: string, id: AvatarId, prices: AvatarPrices, at: number): Promise<BuyResult> {
  const p = prices[id];
  if (!p || p.currency === "free" || !Number.isInteger(p.price) || p.price <= 0) return "not_for_sale";
  const res = await economy.apply({ id: `avatar:${id}`, playerId, coinsDelta: p.currency === "coins" ? -p.price : 0,
    diamondsDelta: p.currency === "diamonds" ? -p.price : 0, cupsDelta: 0, reason: "avatar_purchase", at });
  if (res.ok || res.reason === "duplicate") return "ok"; // duplicate: already paid, ownership was not saved
  return res.reason === "insufficient_funds" ? "insufficient_funds" : "not_for_sale";
}
