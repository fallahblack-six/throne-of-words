import type { OfflineMatchState } from "../../shared/offline";
import { el } from "./dom";

export interface ResultActions {
  readonly t: (k: string) => string;
  readonly balance: number;
  readonly entryFee: number;
  readonly onAgain: () => void;
  readonly onMenu: () => void;
}

/** Final screen: outcome, score, per-card history and the coin balance. Offline never adds coins or cups. */
export function buildResult(s: OfflineMatchState, a: ResultActions): HTMLElement {
  const { t } = a;
  const r = s.result!;
  const title = r.reason === "forfeit" ? t("quitLoss") : r.winnerPlayerId === null ? t("draw") : r.winnerPlayerId === s.humanId ? t("won") : t("lost");
  const who = (id: string | null): string => (id === s.humanId ? t("you") : id === s.botId ? t("bot") : t("noAnswer"));
  const rows = s.rounds.map((rd, i) =>
    el("li", {}, `${t("card")} ${i + 1}: ${rd.card.letter} — ${rd.winnerId ? `${who(rd.winnerId)} ${t("answered")}: ${rd.word}` : t("noAnswer")}`));
  return el("div", { class: "result" },
    el("h2", {}, title),
    el("p", { class: "final" }, `${t("finalScore")}: ${t("you")} ${s.scores[s.humanId] ?? 0} — ${s.scores[s.botId] ?? 0} ${t("bot")}`),
    el("ul", { class: "rounds" }, ...rows),
    el("p", { class: "muted" }, `${t("coins")}: ${a.balance}`),
    el("div", { class: "row" },
      el("button", { class: "gbtn", onclick: a.onAgain }, `${t("playAgain")} (${t("entryFee")}: ${a.entryFee})`),
      el("button", { class: "gbtn alt", onclick: a.onMenu }, t("back"))),
  );
}
