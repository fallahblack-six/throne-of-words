import type { Card, CardPool } from "./card-pool";
import type { BotProfile } from "./config";
import { nextRandom, randomInt } from "./rng";

/** What the bot intends to do on one card: submit `word` at absolute clock time `atMs`. */
export interface BotPlan {
  readonly round: number;
  readonly atMs: number;
  readonly word: string;
}

/**
 * Independent participant. It only *plans* an answer; the plan is submitted through the same
 * `submit_word` action and validator as a human's, so the bot has no privileged path.
 */
export interface OfflineBot {
  readonly playerId: string;
  planForCard(card: Card, round: number, cardStartedAt: number): BotPlan | null;
}

export interface OfflineBotDeps {
  readonly playerId: string;
  readonly profile: BotProfile;
  readonly pool: Pick<CardPool, "wordsFor">;
  readonly seed: number;
}

export function createOfflineBot(deps: OfflineBotDeps): OfflineBot {
  let rng = deps.seed >>> 0;
  return {
    playerId: deps.playerId,
    planForCard(card, round, cardStartedAt) {
      const chance = nextRandom(rng);
      rng = chance.state;
      const words = deps.pool.wordsFor(card);
      if (words.length === 0 || chance.value >= deps.profile.answerChance) return null;
      const delay = randomInt(rng, deps.profile.maxDelayMs - deps.profile.minDelayMs + 1);
      const pick = randomInt(delay.state, words.length);
      rng = pick.state;
      return { round, atMs: cardStartedAt + deps.profile.minDelayMs + delay.value, word: words[pick.value]! };
    },
  };
}
