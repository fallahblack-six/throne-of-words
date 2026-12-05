export type Coins = number;
export type Cups = number;

/**
 * FINAL economy rule for the Offline room (owner-approved):
 * - the player pays an entry fee in coins (deducted from balance),
 * - beating the bot grants NO coins and NO cups,
 * - Offline is ordinary practice play.
 * The entry fee AMOUNT is intentionally absent: it is not specified yet.
 */
export const OFFLINE_ECONOMY_RULE = {
  chargesEntryFee: true,
  rewardCoins: 0,
  rewardCups: 0,
} as const;

export interface LedgerEntry {
  readonly playerId: string;
  readonly coinsDelta: Coins;
  readonly cupsDelta: Cups;
  readonly reason: string;
  readonly at: number;
}

/** Port implemented on the server. Economy never lives in the UI. */
export interface EconomyService {
  getBalance(playerId: string): Promise<{ coins: Coins; cups: Cups }>;
  record(entry: LedgerEntry): Promise<void>;
}
