/** The statistics an achievement can follow. Each one is fed by a real game event (see service.ts). */
export const METRICS = ["wins", "validWords", "coinsEarned", "loginDays", "cupsEarned", "diamondsEarned", "matchesPlayed", "categories"] as const;
export type Metric = (typeof METRICS)[number];

export interface Tier { readonly target: number; readonly coins: number; readonly diamonds: number }
export interface AchievementDef { readonly id: string; readonly metric: Metric; readonly tiers: readonly Tier[] }
export interface AchievementsConfig {
  readonly achievements: readonly AchievementDef[];
  /** Wallet transactions whose `reason` starts with one of these do not count as "earned" coins/diamonds/cups. */
  readonly excludeReasonPrefixes: readonly string[];
}

export const TIER_COUNT = 4;

const whole = (v: unknown, name: string, min: number): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) throw new Error(`achievements.json: ${name} must be a whole number >= ${min}`);
  return v;
};

/** Editable table (data/config/achievements.json). Fails loudly on a malformed table. */
export function parseAchievementsConfig(raw: unknown): AchievementsConfig {
  const r = (raw ?? {}) as { achievements?: unknown; excludeReasonPrefixes?: unknown };
  if (!Array.isArray(r.achievements) || r.achievements.length === 0) throw new Error("achievements.json: achievements must be a non-empty list");
  const ids = new Set<string>();
  const achievements = r.achievements.map((a: unknown, i): AchievementDef => {
    const d = (a ?? {}) as Record<string, unknown>;
    const id = typeof d.id === "string" && d.id ? d.id : "";
    if (!id || ids.has(id)) throw new Error(`achievements.json: achievement ${i + 1} needs a unique id`);
    ids.add(id);
    if (!METRICS.includes(d.metric as Metric)) throw new Error(`achievements.json: ${id} has an unknown metric`);
    if (!Array.isArray(d.tiers) || d.tiers.length !== TIER_COUNT) throw new Error(`achievements.json: ${id} must have exactly ${TIER_COUNT} tiers`);
    let last = 0;
    const tiers = d.tiers.map((t: unknown, j): Tier => {
      const x = (t ?? {}) as Record<string, unknown>;
      const target = whole(x.target, `${id} tier ${j + 1} target`, 1);
      if (target <= last) throw new Error(`achievements.json: ${id} targets must increase`);
      last = target;
      const coins = x.coins === undefined ? 0 : whole(x.coins, `${id} tier ${j + 1} coins`, 0);
      const diamonds = x.diamonds === undefined ? 0 : whole(x.diamonds, `${id} tier ${j + 1} diamonds`, 0);
      if (coins + diamonds === 0) throw new Error(`achievements.json: ${id} tier ${j + 1} pays nothing`);
      return { target, coins, diamonds };
    });
    return { id, metric: d.metric as Metric, tiers };
  });
  const ex = r.excludeReasonPrefixes ?? [];
  if (!Array.isArray(ex) || !ex.every((x) => typeof x === "string")) throw new Error("achievements.json: excludeReasonPrefixes must be a list of text");
  return { achievements, excludeReasonPrefixes: ex as string[] };
}
