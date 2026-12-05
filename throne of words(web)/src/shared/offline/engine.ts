import type { ActionResult, Clock, MatchEngine } from "../engine/types";
import { dealCard, type CardPool } from "./card-pool";
import type { OfflineMatchConfig } from "./config";
import type { OfflineAction, OfflineMatchResult, OfflineMatchState, RoundRecord } from "./types";
import type { WordValidator } from "./word-validator";

export interface OfflineEngineDeps {
  readonly config: OfflineMatchConfig;
  readonly pool: CardPool;
  readonly validator: WordValidator;
  /** Seed for card dealing. The server picks it; tests fix it. */
  readonly seed: number;
}

const fail = (code: string, message: string): ActionResult<OfflineMatchState> => ({ ok: false, violation: { code, message } });
const ok = (state: OfflineMatchState): ActionResult<OfflineMatchState> => ({ ok: true, state });

/**
 * Pure, deterministic Offline match rules (player vs bot). No coins, no UI, no timers:
 * time comes from the injected Clock, cards from the seeded dealer.
 * Both participants use the same `submit_word` action and the same validator.
 */
export function createOfflineEngine(deps: OfflineEngineDeps): MatchEngine<OfflineMatchState, OfflineAction> {
  const { config, pool, validator } = deps;

  const startCard = (s: OfflineMatchState, now: number): OfflineMatchState => {
    const dealt = dealCard(pool, s.rngState, s.rounds.length > 0 ? s.card : undefined);
    return {
      ...s, card: dealt.card, rngState: dealt.rngState, round: s.rounds.length + 1,
      cardStartedAt: now, cardDeadline: now + config.cardTimeMs,
    };
  };

  const finish = (s: OfflineMatchState, reason: OfflineMatchResult["reason"], winner: string | null): OfflineMatchState => ({
    ...s, phase: "finished", result: { winnerPlayerId: winner, reason, scores: s.scores },
  });

  /** Records a decided card, then ends the match or deals the next card. */
  const resolveRound = (s: OfflineMatchState, record: RoundRecord, now: number): OfflineMatchState => {
    const rounds = [...s.rounds, record];
    const scores = record.winnerId
      ? { ...s.scores, [record.winnerId]: (s.scores[record.winnerId] ?? 0) + config.pointsPerCard }
      : s.scores;
    const base = { ...s, rounds, scores };
    if (rounds.length < config.cardsPerMatch) return startCard(base, now);
    const lead = (scores[s.humanId] ?? 0) - (scores[s.botId] ?? 0);
    if (lead !== 0) return finish(base, "completed", lead > 0 ? s.humanId : s.botId);
    if (rounds.length - config.cardsPerMatch >= config.maxSuddenDeathCards) return finish(base, "completed", null);
    return startCard({ ...base, suddenDeath: true }, now);
  };

  return {
    roomId: "offline",

    createInitialState(playerIds, clock) {
      if (playerIds.length !== 2) throw new Error("Offline needs exactly [humanId, botId].");
      const [humanId, botId] = playerIds as [string, string];
      const skeleton: OfflineMatchState = {
        phase: "playing", humanId, botId, scores: { [humanId]: 0, [botId]: 0 }, round: 0,
        suddenDeath: false, card: pool.cards[0]!, cardStartedAt: 0, cardDeadline: 0,
        rngState: deps.seed >>> 0, rounds: [], result: null,
      };
      return startCard(skeleton, clock.now());
    },

    applyAction(state, playerId, action, clock: Clock) {
      if (state.phase === "finished") {
        return action.type === "tick" ? ok(state) : fail("MATCH_FINISHED", "The match is over.");
      }
      const now = clock.now();
      switch (action.type) {
        case "tick":
          return ok(now >= state.cardDeadline
            ? resolveRound(state, { round: state.round, card: state.card, winnerId: null, word: null, reason: "timeout" }, now)
            : state);
        case "forfeit":
          if (playerId !== state.humanId) return fail("NOT_ALLOWED", "Only the player can quit.");
          return ok(finish(state, "forfeit", state.botId));
        case "submit_word": {
          if (playerId !== state.humanId && playerId !== state.botId) return fail("UNKNOWN_PLAYER", "Not in this match.");
          if (action.round !== state.round) return fail("STALE_CARD", "That card was already decided.");
          if (now >= state.cardDeadline) return fail("CARD_EXPIRED", "Time is up for this card.");
          const v = validator.validate(state.card, action.word);
          if (!v.ok) return fail(v.code, `Word rejected: ${v.code}`);
          return ok(resolveRound(state, { round: state.round, card: state.card, winnerId: playerId, word: v.canonicalWord, reason: "answered" }, now));
        }
      }
    },

    isFinished: (state) => state.phase === "finished",

    getResult(state) {
      if (!state.result) throw new Error("Match is not finished.");
      return state.result;
    },
  };
}
