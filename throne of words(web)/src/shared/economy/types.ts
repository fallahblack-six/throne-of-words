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
 */
export const OFFLINE_ECONOMY_RULE = {
  chargesEntryFee: true,
  rewardCoins: 0,
  rewardCups: 0,
} as const;

/** One change of the wallet. `id` is unique: the same id is never applied twice. */
export interface Transaction {
  readonly id: string;
  readonly playerId: string;
  readonly coinsDelta: Coins;
  readonly diamondsDelta: Diamonds;
  readonly cupsDelta: Cups;
  readonly reason: string;
  readonly at: number;
}

export type ApplyResult =
  | { readonly ok: true; readonly balance: WalletBalance }
  | { readonly ok: false; readonly reason: "duplicate" | "insufficient_funds" | "invalid" };

/**
 * The only door to the wallet. Online play needs a server implementation of this port:
 * the server validates and applies every transaction; client data is never trusted.
 */
export interface EconomyService {
  getBalance(playerId: string): Promise<WalletBalance>;
  /** Atomic: duplicate check, funds check and balance change happen in one step. */
  apply(tx: Transaction): Promise<ApplyResult>;
}
