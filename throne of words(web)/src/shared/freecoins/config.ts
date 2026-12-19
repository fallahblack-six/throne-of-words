/** Editable Free Coins rules (data/config/free-coins.json). Nothing about amounts is hard-coded in the code. */
export interface FreeCoinsConfig {
  readonly cooldownMs: number;
  /** Ads that can be watched after each free claim. */
  readonly maxAds: number;
  /** Coins per free claim; null = not set, claiming is refused. */
  readonly claimCoins: number | null;
  /** Coins per watched ad; null = not set, ads pay nothing. */
  readonly adCoins: number | null;
}

const posInt = (v: unknown, name: string): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v <= 0) throw new Error(`free-coins.json: ${name} must be a positive whole number`);
  return v;
};
const coinsOrNull = (v: unknown, name: string): number | null => (v === null || v === undefined ? null : posInt(v, name));

export function parseFreeCoinsConfig(raw: unknown): FreeCoinsConfig {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    cooldownMs: posInt(r.cooldownMinutes, "cooldownMinutes") * 60_000,
    maxAds: posInt(r.maxAdsPerCycle, "maxAdsPerCycle"),
    claimCoins: coinsOrNull(r.claimCoins, "claimCoins"),
    adCoins: coinsOrNull(r.adCoins, "adCoins"),
  };
}
