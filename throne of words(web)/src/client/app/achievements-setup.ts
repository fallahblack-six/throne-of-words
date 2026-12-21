import achievementsJson from "../../../data/config/achievements.json";
import { AchievementsService, parseAchievementsConfig } from "../../shared/achievements";
import type { Clock } from "../../shared/engine/types";
import { localAchievementsStore } from "./achievements-store";
import type { LocalEconomyService } from "./local-economy";

/**
 * Achievements follow real events only. Order matters: first the credits already in the wallet history are added (once),
 * then every newly applied credit is followed, and today's entry is recorded.
 */
export function createAchievements(economy: LocalEconomyService, playerId: string, clock: Clock, storage: Pick<Storage, "getItem" | "setItem"> = localStorage): AchievementsService {
  const service = new AchievementsService(parseAchievementsConfig(achievementsJson), localAchievementsStore(storage), economy, playerId, clock);
  service.backfill(economy.transactions());
  economy.onApplied((tx) => service.onTransaction(tx));
  service.recordLogin();
  return service;
}
