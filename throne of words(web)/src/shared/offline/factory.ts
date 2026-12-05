import type { Clock } from "../engine/types";
import type { LanguageCode } from "../vocabulary/languages";
import type { VocabFile } from "../vocabulary/types";
import { createOfflineBot } from "./bot";
import { buildCardPool } from "./card-pool";
import type { OfflineMatchConfig } from "./config";
import { createOfflineEngine } from "./engine";
import { OfflineMatchSession } from "./session";
import { createWordValidator } from "./word-validator";

export const OFFLINE_BOT_ID = "bot:offline";

export interface OfflineMatchOptions {
  readonly config: OfflineMatchConfig;
  readonly language: LanguageCode;
  readonly vocabulary: VocabFile;
  readonly humanId: string;
  readonly seed: number;
  readonly clock: Clock;
}

/** Wires pool + validator + engine + bot into a ready session. (Charging the entry fee is done before, by the economy module.) */
export function createOfflineMatch(o: OfflineMatchOptions): OfflineMatchSession {
  const pool = buildCardPool(o.vocabulary, { level: o.config.cardLevel, minWordsPerCard: o.config.minWordsPerCard });
  const engine = createOfflineEngine({ config: o.config, pool, validator: createWordValidator(o.language, o.vocabulary), seed: o.seed });
  const bot = createOfflineBot({ playerId: OFFLINE_BOT_ID, profile: o.config.bot, pool, seed: (o.seed ^ 0x9e3779b9) >>> 0 });
  return new OfflineMatchSession(engine, bot, o.clock, o.humanId);
}
