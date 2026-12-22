import { displayName } from "../app/identity-store";
import type { AvatarId } from "../../shared/player/avatar";
import type { AdProvider, FreeCoinsConfig, FreeCoinsService } from "../../shared/freecoins";
import type { LanguageCode } from "../../shared/vocabulary";
import { artText, artUrl } from "./art-text";
import { BACK_BUTTON, FACE, STAND, standIn, profileFace } from "./avatar-art";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { clockText, FC_BACK, FC_BALANCES, FC_CLAIM, FC_HEAD, FC_NAME, FC_PANEL_EDGE, FC_TIMER, FC_WATCH, FC_WATCH_LABEL } from "./free-coins-layout";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";

export interface FreeCoinsOptions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  readonly service: FreeCoinsService;
  readonly config: FreeCoinsConfig;
  /** No real ad network is connected yet: the default provider never shows or rewards anything. */
  readonly ads: AdProvider;
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");
const fill = (s: string, vars: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

/**
 * Free Coins: the approved art with one panel. Claim once per cooldown, then up to N ads until the next turn.
 * Every coin goes through the central wallet; time and used ads are saved by the service, so a reload keeps them.
 */
export function buildFreeCoinsScreen(o: FreeCoinsOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const num = (n: number): string => n.toLocaleString(o.lang === "fa" ? "fa-IR" : "en-US");
  const counters = buildCounters(o.wallet, FC_BALANCES);
  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let toastTimer = 0, tick = 0, busy = false;
  const say = (key: string): void => {
    toast.textContent = t(key); toast.classList.add("show");
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  };

  const coins = o.config.claimCoins;
  const minutes = String(o.config.cooldownMs / 60_000);
  const headline = el("div", { class: "art-text white fc-head", "data-fc": "headline", dir: "rtl", style: `${at(FC_HEAD)};font-size:2.9cqw` },
    el("span", {}, fill(t(coins === 1 ? "fcGetOne" : "fcGetMany"), { n: coins === null ? "?" : num(coins) })),
    el("span", {}, `${t("fcEvery")} `, el("b", { class: "fc-hl" }, fill(t("fcMinutes"), { n: num(Number(minutes)) }))));
  const timer = el("div", { class: "art-text gold fc-timer", "data-fc": "timer", dir: "ltr", "aria-live": "off", style: `${at(FC_TIMER)};font-size:3.7cqw` });
  const adsLabel = el("div", { class: "art-text white fc-ads", "data-fc": "ads", dir: "rtl", "aria-live": "polite", style: `${at(FC_WATCH_LABEL)};font-size:2.3cqw` });

  const claimBtn = el("button", { class: "hot fc-btn", "data-fc": "claim", style: at(FC_CLAIM), "aria-label": t("fcClaim"), onclick: () => void claim() }) as HTMLButtonElement;
  const watchBtn = el("button", { class: "hot fc-btn", "data-fc": "watch", style: at(FC_WATCH), "aria-label": t("fcWatch"), onclick: () => void watch() }) as HTMLButtonElement;

  const refresh = (): void => {
    const s = o.service.status();
    timer.textContent = clockText(s.remainingMs, o.lang);
    adsLabel.replaceChildren(el("span", {}, t("fcWatch")), el("small", {}, fill(t("fcAdsLeft"), { n: num(s.adsLeft), max: num(o.config.maxAds) })));
    claimBtn.disabled = busy || !s.canClaim;
    watchBtn.disabled = busy || !s.adsEnabled;
  };

  async function claim(): Promise<void> {
    if (busy) return;
    busy = true; refresh();
    const res = await o.service.claim();
    busy = false; refresh();
    say(res.ok ? "fcClaimed" : res.reason === "not_ready" ? "fcNotReady" : res.reason === "not_configured" ? "fcClaimNotSet" : "fcWalletFail");
  }

  async function watch(): Promise<void> {
    if (busy) return;
    const s = o.service.status();
    if (s.canClaim) { say("fcClaimFirst"); return; }
    if (!s.adsEnabled) { say("fcNoAds"); return; }
    // No real ad system yet: nothing is shown, no ad is used up and nothing is paid.
    if (!o.ads.available) { say("fcAdsOff"); return; }
    busy = true; refresh();
    const shown = await o.ads.show();
    const res = shown.completed ? await o.service.rewardAd() : null;
    busy = false; refresh();
    if (res) say(res.ok ? "fcAdDone" : res.reason === "not_configured" ? "fcAdNotSet" : res.reason === "no_ads_left" ? "fcNoAds" : "fcWalletFail");
  }

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("freeCoins") },
    profileFace(o.avatar, FACE.freeCoins),
    el("h1", { class: "sr-only" }, t("freeCoins")),
    ...artText(o.lang, "freeCoins"),
    el("div", { class: "pl shop-name", style: at(FC_NAME) }, displayName(t("player"))),
    ...counters.nodes,
    headline, timer, adsLabel,
    watchBtn, claimBtn,
    el("button", { class: "hot coin-back", style: at(FC_BACK), "aria-label": t("stBack"), onclick: o.onBack }),
    toast,
  );
  stage.prepend(...standIn(o.avatar, artUrl("freeCoins", o.lang), STAND.freeCoins, [BACK_BUTTON, [FC_PANEL_EDGE, 44]]));
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("freeCoins", o.lang)})` }, stage);

  refresh();
  tick = window.setInterval(refresh, 500); // the countdown and the buttons follow the real clock
  return { root, dispose: () => { window.clearInterval(tick); window.clearTimeout(toastTimer); counters.dispose(); } };
}
