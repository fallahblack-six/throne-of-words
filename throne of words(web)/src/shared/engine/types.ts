import type { RoomId } from "../rooms/room-catalog";

/** Time source injected into the engine, so the server (not the browser) owns match time. */
export interface Clock {
  /** Milliseconds since epoch. */
  now(): number;
}

export const systemClock: Clock = { now: () => Date.now() };

export interface RuleViolation {
  readonly code: string;
  readonly message: string;
}

export type ActionResult<TState> =
  | { readonly ok: true; readonly state: TState }
  | { readonly ok: false; readonly violation: RuleViolation };

export interface MatchResult {
  readonly winnerPlayerId: string | null;
}

/**
 * Contract of the shared match engine. One engine, many rooms: the room-specific part
 * comes from RoomRules. Implementations must be pure and deterministic
 * (all time comes from Clock, all randomness from an injected source).
 */
export interface MatchEngine<TState, TAction> {
  readonly roomId: RoomId;
  createInitialState(playerIds: readonly string[], clock: Clock): TState;
  applyAction(state: TState, playerId: string, action: TAction, clock: Clock): ActionResult<TState>;
  isFinished(state: TState): boolean;
  getResult(state: TState): MatchResult;
}
