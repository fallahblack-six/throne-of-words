import calendar from "../../../data/config/leaderboard.json";
import { systemClock } from "../../shared/engine/types";
import { remoteLeaderboard } from "./leaderboard-remote";
import type { LanguageCode } from "../../shared/vocabulary";
import { buildLeaderboardScreen } from "../ui/leaderboard-screen";
import { createCupHistory, loadName } from "./leaderboard-store";
import type { LocalEconomyService } from "./local-economy";

/** Top players: the shared server table. */
export function createLeaderboard(economy: LocalEconomyService, playerId: string) {
  const history = createCupHistory(economy, localStorage);
  return (lang: LanguageCode, onBack: () => void) => buildLeaderboardScreen({ lang, source: remoteLeaderboard(playerId, calendar, () => systemClock.now()), wallet: economy, playerId,
    playerName: loadName(localStorage), events: history.events, calendar, now: () => systemClock.now(), onBack });
}
