/** One day of the weekly reward table. A day pays coins, diamonds, or both (day 7). */
export interface DailyReward { readonly coins: number; readonly diamonds: number }
export interface DailyRewardsConfig { readonly days: readonly DailyReward[] }

export const DAILY_DAYS = 7;

const amount = (v: unknown, name: string): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0) throw new Error(`daily-rewards.json: ${name} must be a whole number, 0 or more`);
  return v;
};

/** Editable table (data/config/daily-rewards.json): exactly 7 days, every day pays something. */
export function parseDailyRewardsConfig(raw: unknown): DailyRewardsConfig {
  const days = (raw as { days?: unknown } | null)?.days;
  if (!Array.isArray(days) || days.length !== DAILY_DAYS) throw new Error(`daily-rewards.json: days must have exactly ${DAILY_DAYS} entries`);
  return {
    days: days.map((d, i) => {
      const r = (d ?? {}) as Record<string, unknown>;
      const coins = amount(r.coins, `day ${i + 1} coins`), diamonds = amount(r.diamonds, `day ${i + 1} diamonds`);
      if (coins + diamonds === 0) throw new Error(`daily-rewards.json: day ${i + 1} pays nothing`);
      return { coins, diamonds };
    }),
  };
}
