import { displayName } from "../app/identity-store";
import type { AvatarId } from "../../shared/player/avatar";
import type { DailyRewardsConfig, DailyRewardsService } from "../../shared/dailyrewards";
import type { LanguageCode } from "../../shared/vocabulary";
import { artText, artUrl } from "./art-text";
import { FACE, profileFace } from "./avatar-art";
import { buildCounters, type WalletView } from "./counters";
import { DR_BACK, DR_BALANCES, DR_CARDS, DR_NAME, DR_NOTE, prizeParts } from "./daily-rewards-layout";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";

export interface DailyRewardsOptions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  readonly service: DailyRewardsService;
  readonly config: DailyRewardsConfig;
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");
const fill = (s: string, vars: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
const sprite = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/daily/${name}.png`, document.baseURI).href;

/**
 * Daily Rewards: the approved art with seven live cards (Day 1 to Day 7). Symbols and amounts come from
 * data/config/daily-rewards.json, every claim goes through the central wallet, and progress is saved by the service.
 */
export function buildDailyRewardsScreen(o: DailyRewardsOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const num = (n: number): string => n.toLocaleString(o.lang === "fa" ? "fa-IR" : "en-US");
  const counters = buildCounters(o.wallet, DR_BALANCES);
  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let toastTimer = 0, busy = false;
  const say = (key: string): void => {
    toast.textContent = t(key); toast.classList.add("show");
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  };

  const note = el("div", { class: "art-text white dr-note", "data-dr": "note", dir: o.lang === "fa" ? "rtl" : "ltr", "aria-live": "polite", style: `${at(DR_NOTE)};font-size:2.15cqw` });
  const cardNodes = DR_CARDS.map((rect, i) => el("div", { class: "dr-card", "data-day": String(i + 1), style: at(rect) }));

  const prize = (day: number): HTMLElement => {
    const parts = prizeParts(o.config.days[day - 1]!);
    return el("div", { class: `dr-prize n${parts.length}`, "data-dr": "prize" }, ...parts.map((p) =>
      el("div", { class: "dr-item", "data-kind": p.kind, role: "img", "aria-label": fill(t(p.kind === "coins" ? "drCoins" : "drDiamonds"), { n: num(p.n) }) },
        el("div", { class: "dr-pic" }, el("img", { src: sprite(p.kind === "coins" ? "coins" : "diamond"), alt: "", draggable: "false" })),
        el("span", { class: "dr-amount", dir: "ltr" }, num(p.n)))));
  };

  async function claim(): Promise<void> {
    if (busy) return;
    busy = true; refresh();
    const res = await o.service.claim();
    busy = false; refresh();
    say(res.ok ? "drDone" : res.reason === "not_ready" ? "drNotReady" : "drWalletFail");
  }

  function refresh(): void {
    const s = o.service.status();
    cardNodes.forEach((card, i) => {
      const day = i + 1, state = s.days[i]!;
      card.className = `dr-card ${state}`;
      const status = state === "claimed"
        ? el("div", { class: "dr-status" }, el("img", { src: sprite("check"), alt: "", draggable: "false" }), el("span", {}, t("drClaimed")))
        : state === "today"
          ? el("button", { class: "dr-claim", "data-dr": "claim", disabled: busy, onclick: () => void claim() }, t("drClaim"))
          : el("div", { class: "dr-status", onclick: () => say("drLockedMsg") }, el("img", { src: sprite("lock"), alt: "", draggable: "false" }), el("span", {}, t("drLocked")));
      card.replaceChildren(
        el("div", { class: "dr-day art-text white", dir: o.lang === "fa" ? "rtl" : "ltr" }, fill(t("drDay"), { n: num(day) })),
        prize(day), status);
    });
    note.textContent = t(s.canClaim ? "drReady" : "drComeBack");
  }

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("dailyRewards") },
    profileFace(o.avatar, FACE.dailyRewards),
    el("h1", { class: "sr-only" }, t("dailyRewards")),
    ...artText(o.lang, "dailyRewards"),
    el("div", { class: "pl shop-name", style: at(DR_NAME) }, displayName(t("player"))),
    ...counters.nodes,
    ...cardNodes, note,
    el("button", { class: "hot coin-back", style: at(DR_BACK), "aria-label": t("stBack"), onclick: o.onBack }),
    toast,
  );
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("dailyRewards", o.lang)})` }, stage);

  refresh();
  return { root, dispose: () => { window.clearTimeout(toastTimer); counters.dispose(); } };
}
