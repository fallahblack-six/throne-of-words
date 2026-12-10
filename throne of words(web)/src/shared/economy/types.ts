export type Coins = number;
export type Cups = number;
export type Diamonds = number;

/** The ONE player wallet (coins, diamonds, cups). Every screen and reward reads and writes this, never a copy. */
export interface WalletBalance { coins: Coins; cups: Cups; diamonds: Diamonds }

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
  readonly diamondsDelta?: Diamonds;
  readonly reason: string;
  readonly at: number;
}

/** Port implemented on the server. Economy never lives in the UI. */
export type DebitResult =
  | { readonly ok: true; readonly balanceAfter: Coins }
  | { readonly ok: false; readonly reason: "insufficient_funds" };

export interface EconomyService {
  getBalance(playerId: string): Promise<WalletBalance>;
  record(entry: LedgerEntry): Promise<void>;
  /** Atomic: checks the balance and debits in one step (the server must not allow overdraft or double spend). */
  debitCoins(playerId: string, amount: Coins, reason: string, at: number): Promise<DebitResult>;
}
