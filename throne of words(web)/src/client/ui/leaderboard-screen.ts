import { cupTotals, PERIODS, type CalendarConfig, type CupEvent, type LeaderboardSource, type Period, type RankedPlayer } from "../../shared/leaderboard";
import type { LanguageCode } from "../../shared/vocabulary";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";

export interface LeaderboardOptions {
  readonly lang: LanguageCode;
  readonly source: LeaderboardSource;
  readonly wallet: WalletView;
  readonly playerId: string;
  readonly playerName: string | null;
  readonly events: () => readonly CupEvent[];
  readonly calendar: CalendarConfig;
  readonly now: () => number;
  readonly onBack: () => void;
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const at = (x: Rect): string => Object.entries(pos(x)).map(([k, v]) => `${k}:${v}`).join(";");
/** Geometry of the approved art (1672 x 941). */
const BALANCES = [r(1262, 30, 1362, 66), r(1262, 94, 1362, 130), r(1498, 30, 1568, 66)];
const TABS: Record<Period, Rect> = { week: r(452, 255, 772, 334), month: r(794, 255, 1130, 334), all: r(1154, 255, 1500, 334) };
const SUB: Record<Period, "lbSubWeek" | "lbSubMonth" | "lbSubAll"> = { week: "lbSubWeek", month: "lbSubMonth", all: "lbSubAll" };
const TAB_TEXT: Record<Period, "lbWeek" | "lbMonth" | "lbAll"> = { week: "lbWeek", month: "lbMonth", all: "lbAll" };

export function buildLeaderboardScreen(o: LeaderboardOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const dir = o.lang === "fa" ? "rtl" : "ltr";
  const counters = buildCounters(o.wallet, BALANCES);
  let current: Period = "week", request = 0;

  const text = (cls: string, rect: Rect, value: string): HTMLElement => el("div", { class: `lb-text ${cls}`, style: at(rect), dir }, value);
  const sub = text("lb-sub", r(640, 180, 1028, 230), "");
  const body = el("div", { class: "lb-body", style: at(r(448, 424, 1560, 718)) });
  const me = el("div", { class: "lb-row lb-me", style: at(r(448, 722, 1560, 784)), "data-lb": "me" });
  const tabs = PERIODS.map((p) => el("button", { class: "lb-tab", "data-period": p, style: at(TABS[p]), dir, onclick: () => void select(p) }, t(TAB_TEXT[p])));

  const row = (p: { rank: string; name: string; cups: number; cls?: string }): HTMLElement => el("div", { class: `lb-row ${p.cls ?? ""}` },
    el("span", { class: "lb-rank" }, p.rank), el("bdi", { class: "lb-name" }, p.name), el("span", { class: "lb-cups" }, `🏆 ${p.cups}`));

  function paintMe(rows: readonly RankedPlayer[] | null): void {
    const mine = rows?.find((x) => x.playerId === o.playerId);
    // without a server there is no rank: only this device's own count, clearly labelled
    const cups = rows ? mine?.cups ?? 0 : cupTotals(o.events(), current, o.now(), o.calendar).get(o.playerId) ?? 0;
    const name = o.playerName ?? t("lbPlayer");
    me.replaceChildren(el("span", { class: "lb-rank" }, mine ? String(mine.rank) : "—"),
      el("span", { class: "lb-name", dir }, rows ? name : `${name} · ${t("lbMine")}`), el("span", { class: "lb-cups" }, `🏆 ${cups}`));
  }

  async function select(period: Period): Promise<void> {
    current = period;
    const mine = ++request;
    for (const b of tabs) b.setAttribute("aria-pressed", String(b.dataset.period === period));
    sub.textContent = t(SUB[period]);
    body.replaceChildren(el("p", { class: "lb-note", dir }, t("lbLoading")));
    paintMe(null);
    const rows = await o.source.fetch(period).catch(() => null);
    if (mine !== request) return; // an older tab answered late
    paintMe(rows);
    if (!rows?.length) { body.replaceChildren(el("p", { class: "lb-note", dir, role: "status" }, t(rows ? "lbEmpty" : "lbNoServer"))); return; }
    body.replaceChildren(...rows.map((p) => row({ rank: String(p.rank), name: p.name, cups: p.cups, cls: p.rank <= 3 ? `lb-top${p.rank}` : "" })));
  }

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("leaderboard") },
    el("h1", { class: "lb-text lb-title", style: at(r(640, 62, 1028, 158)), dir }, t("leaderboard")),
    sub, ...tabs,
    text("lb-head", r(1340, 356, 1500, 416), t("lbCups")), text("lb-head", r(800, 356, 1150, 416), t("lbName")), text("lb-head", r(520, 356, 660, 416), t("lbRank")),
    body, me,
    text("lb-hint", r(540, 836, 1470, 896), t("lbHint")),
    ...counters.nodes,
    el("button", { class: "hot coin-back", style: at(r(28, 820, 382, 910)), "aria-label": t("stBack"), onclick: o.onBack }),
    text("lb-back", r(140, 840, 350, 892), t("stBack")),
  );
  const bg = new URL(`${import.meta.env.BASE_URL}assets/desktop/leaderboard-bg.webp`, document.baseURI).href;
  const root = el("div", { class: "dk", style: `--bg:url(${bg})` }, stage);
  void select("week");
  return { root, dispose: () => { request++; counters.dispose(); } };
}
