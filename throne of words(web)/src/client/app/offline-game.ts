import type { Clock } from "../../shared/engine/types";
import { chargeOfflineEntry, type Coins, type EconomyService } from "../../shared/economy";
import { createOfflineMatch, type OfflineMatchConfig, type OfflineMatchSession } from "../../shared/offline";
import type { LanguageCode, VocabFile } from "../../shared/vocabulary";

export const HUMAN_ID = "player:local";

export interface StartOfflineOptions {
  readonly economy: EconomyService;
  readonly config: OfflineMatchConfig;
  readonly language: LanguageCode;
  readonly loadVocabulary: (language: LanguageCode) => Promise<VocabFile>;
  readonly clock: Clock;
  readonly seed: number;
}

export type StartOfflineResult =
  | { readonly ok: true; readonly session: OfflineMatchSession; readonly vocabulary: VocabFile; readonly balanceAfter: Coins }
  | { readonly ok: false; readonly reason: "insufficient_funds" | "load_failed" };

/**
 * Enters Offline: loads the bank first (a failed load never costs coins), creates the match,
 * then charges the entry fee (no charge when the match cannot be built). Finishing a match changes no coins or cups, so nothing is settled afterwards.
 */
export async function startOfflineGame(o: StartOfflineOptions): Promise<StartOfflineResult> {
  let vocabulary: VocabFile;
  try {
    vocabulary = await o.loadVocabulary(o.language);
  } catch {
    return { ok: false, reason: "load_failed" };
  }
  // the match is built first: if that fails, nothing has been charged
  let session: OfflineMatchSession;
  try {
    session = createOfflineMatch({ config: o.config, language: o.language, vocabulary, humanId: HUMAN_ID, seed: o.seed, clock: o.clock });
  } catch {
    return { ok: false, reason: "load_failed" };
  }
  const paid = await chargeOfflineEntry(o.economy, HUMAN_ID, o.config.entryFee, o.clock, `offline-entry:${o.clock.now()}:${o.seed}`);
  if (!paid.ok) return { ok: false, reason: "insufficient_funds" };
  return { ok: true, session, vocabulary, balanceAfter: paid.balanceAfter };
}
