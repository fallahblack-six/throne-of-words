import type { MatchResult } from "../engine/types";
import type { Card } from "./card-pool";

export type OfflineAction =
  /** `round` is the round the player saw; stale submissions (card already decided) are rejected. */
  | { readonly type: "submit_word"; readonly word: string; readonly round: number }
  /** Lets the engine notice that the current card's time ran out. */
  | { readonly type: "tick" }
  /** Only the human can quit; quitting is a loss. */
  | { readonly type: "forfeit" };

export interface RoundRecord {
  readonly round: number;
  readonly card: Card;
  readonly winnerId: string | null;
  readonly word: string | null;
  readonly reason: "answered" | "timeout";
}

export interface OfflineMatchResult extends MatchResult {
  /** null winner = draw. */
  readonly reason: "completed" | "forfeit";
  readonly scores: Readonly<Record<string, number>>;
}

export interface OfflineMatchState {
  readonly phase: "playing" | "finished";
  readonly humanId: string;
  readonly botId: string;
  readonly scores: Readonly<Record<string, number>>;
  /** 1-based number of the current card. */
  readonly round: number;
  readonly suddenDeath: boolean;
  readonly card: Card;
  readonly cardStartedAt: number;
  readonly cardDeadline: number;
  readonly rngState: number;
  readonly rounds: readonly RoundRecord[];
  readonly result: OfflineMatchResult | null;
}
