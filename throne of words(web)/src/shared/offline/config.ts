export interface BotProfile {
  /** Probability (0..1) that the bot attempts an answer on a card. */
  readonly answerChance: number;
  readonly minDelayMs: number;
  readonly maxDelayMs: number;
}

/** Every tunable Offline setting. Values live in data/config/offline.json, never in engine code. */
export interface OfflineMatchConfig {
  /** Coins charged by the economy module before the match; the engine itself never touches coins. */
  readonly entryFee: number;
  /** Number of cards (rounds) in the regular part of a match. */
  readonly cardsPerMatch: number;
  readonly cardTimeMs: number;
  readonly pointsPerCard: number;
  /** Extra cards played when tied after the regular rounds; still tied afterwards = draw. */
  readonly maxSuddenDeathCards: number;
  readonly cardLevel: "category" | "subcategory";
  readonly minWordsPerCard: number;
  readonly bot: BotProfile;
}

const int = (v: unknown, min: number, name: string): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) throw new Error(`Offline config: "${name}" must be an integer >= ${min}`);
  return v;
};

/** Validates raw JSON (the "meta" key is ignored). Throws with a clear message on bad input. */
export function parseOfflineConfig(raw: unknown): OfflineMatchConfig {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== "object") throw new Error("Offline config must be an object");
  const bot = r.bot as Record<string, unknown> | undefined;
  if (!bot) throw new Error('Offline config: "bot" is missing');
  const chance = bot.answerChance;
  if (typeof chance !== "number" || chance < 0 || chance > 1) throw new Error('Offline config: "bot.answerChance" must be 0..1');
  const minDelayMs = int(bot.minDelayMs, 0, "bot.minDelayMs");
  const maxDelayMs = int(bot.maxDelayMs, minDelayMs, "bot.maxDelayMs");
  if (r.cardLevel !== "category" && r.cardLevel !== "subcategory") throw new Error('Offline config: "cardLevel" invalid');
  return {
    entryFee: int(r.entryFee, 1, "entryFee"),
    cardsPerMatch: int(r.cardsPerMatch, 1, "cardsPerMatch"),
    cardTimeMs: int(r.cardTimeMs, 1, "cardTimeMs"),
    pointsPerCard: int(r.pointsPerCard, 1, "pointsPerCard"),
    maxSuddenDeathCards: int(r.maxSuddenDeathCards, 0, "maxSuddenDeathCards"),
    cardLevel: r.cardLevel,
    minWordsPerCard: int(r.minWordsPerCard, 1, "minWordsPerCard"),
    bot: { answerChance: chance, minDelayMs, maxDelayMs },
  };
}
