import type { AchievementsService, AchievementView } from "../../shared/achievements";
import type { LanguageCode } from "../../shared/vocabulary";
import { ACH_BACK, ACH_BACK_TEXT, ACH_BALANCES, ACH_CARDS, ACH_TITLE } from "./achievements-layout";
import { achKey } from "./achievements-strings";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";

export interface AchievementsOptions {
  readonly lang: LanguageCode;
  readonly service: AchievementsService;
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");
const sprite = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/achievements/${name}.png`, document.baseURI).href;
const bgUrl = (): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/achievements-bg.webp`, document.baseURI).href;
const fmt = (n: number): string => n.toLocaleString("en-US");

/**
 * Achievements: the approved art with eight live cards. Names, progress, rewards and states come from the real totals kept by
 * AchievementsService; a reward is received only by pressing its button and goes through the central wallet.
 */
export function buildAchievementsScreen(o: AchievementsOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const dir = o.lang === "fa" ? "rtl" : "ltr";
  const counters = buildCounters(o.wallet, ACH_BALANCES);
  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let toastTimer = 0, busy = false;
  const say = (key: string): void => {
    toast.textContent = t(key); toast.classList.add("show");
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  };

  const cards = ACH_CARDS.map((layout, i) => ({ layout, host: el("div", { class: "ach-card", "data-index": String(i) }) }));

  async function claim(id: string): Promise<void> {
    if (busy) return;
    busy = true; refresh();
    const res = await o.service.claim(id);
    busy = false; refresh();
    say(res.ok ? "achDone" : res.reason === "wallet" ? "achWalletFail" : "achNotReady");
  }

  function paint(host: HTMLElement, layout: (typeof ACH_CARDS)[number], v: AchievementView): void {
    const shown = Math.min(v.progress, v.target);
    const pct = Math.max(0, Math.min(100, (shown / v.target) * 100));
    const rewardKind = v.coins > 0 ? "coins" : "diamonds";
    const rewardN = v.coins > 0 ? v.coins : v.diamonds;
    const status = v.state === "ready"
      ? el("button", { class: "ach-btn ready", "data-ach": "claim", "data-id": v.id, disabled: busy, onclick: () => void claim(v.id) }, t("achClaim"))
      : el("div", { class: `ach-btn ${v.state === "completed" ? "done" : "wait"}`, "data-ach": "status" }, t(v.state === "completed" ? "achReceived" : "achInProgress"));
    host.dataset.state = v.state;
    host.dataset.id = v.id;
    host.replaceChildren(
      el("div", { class: t(achKey(v.id, "achName")).length > 15 ? "ach-name long" : "ach-name", style: at(layout.name), dir }, t(achKey(v.id, "achName"))),
      el("div", { class: t(achKey(v.id, "achDesc")).length > 22 ? "ach-desc long" : "ach-desc", style: at(layout.desc), dir }, t(achKey(v.id, "achDesc"))),
      el("div", { class: "ach-progress", "data-ach": "progress", style: at(layout.progress), dir: "ltr" }, `${fmt(shown)} / ${fmt(v.target)}`),
      el("div", { class: "ach-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(v.target), "aria-valuenow": String(shown), style: at(layout.bar) },
        el("div", { class: "ach-fill", style: `width:${pct}%` })),
      el("div", { class: "ach-reward", "data-ach": "reward", "data-kind": rewardKind, style: at(layout.reward), dir: "ltr",
        role: "img", "aria-label": t("achReward").replace("{n}", fmt(rewardN)).replace("{kind}", t(rewardKind === "coins" ? "achKindCoins" : "achKindDiamonds")) },
        el("img", { src: sprite(rewardKind === "coins" ? "coin" : "diamond"), alt: "", draggable: "false" }), el("span", {}, `+${fmt(rewardN)}`)),
      el("div", { class: "ach-status", style: at(layout.button) }, status),
    );
  }

  function refresh(): void {
    o.service.recordLogin();
    const views = o.service.status();
    cards.forEach((c, i) => paint(c.host, c.layout, views[i]!));
  }

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("achievements") },
    el("h1", { class: o.lang === "en" ? "ach-title en" : "ach-title", style: at(ACH_TITLE), dir }, t("achievements")),
    ...counters.nodes,
    ...cards.map((c) => c.host),
    el("button", { class: "hot coin-back ach-back", style: at(ACH_BACK), "aria-label": t("stBack"), onclick: o.onBack }),
    el("span", { class: "ach-back-text", style: at(ACH_BACK_TEXT), dir, "aria-hidden": "true" }, t("stBack")),
    toast,
  );
  const root = el("div", { class: "dk", style: `--bg:url(${bgUrl()})` }, stage);
  refresh();
  return { root, dispose: () => { window.clearTimeout(toastTimer); counters.dispose(); } };
}
