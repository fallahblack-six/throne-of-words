import calendar from "../../../data/config/leaderboard.json";
import { systemClock } from "../../shared/engine/types";
import { NO_SERVER } from "../../shared/leaderboard";
import type { LanguageCode } from "../../shared/vocabulary";
import { buildLeaderboardScreen } from "../ui/leaderboard-screen";
import { createCupHistory, loadName } from "./leaderboard-store";
import type { LocalEconomyService } from "./local-economy";

/** Top players: the global table needs the shared server, which does not exist yet (NO_SERVER). */
export function createLeaderboard(economy: LocalEconomyService, playerId: string) {
  const history = createCupHistory(economy, localStorage);
  return (lang: LanguageCode, onBack: () => void) => buildLeaderboardScreen({ lang, source: NO_SERVER, wallet: economy, playerId,
    playerName: loadName(localStorage), events: history.events, calendar, now: () => systemClock.now(), onBack });
}
