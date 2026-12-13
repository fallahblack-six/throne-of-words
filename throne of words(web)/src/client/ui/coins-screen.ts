import packsJson from "../../../data/config/coin-packs.json";
import type { LanguageCode } from "../../shared/vocabulary";
import { artText, artUrl } from "./art-text";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { COIN_BACK, COIN_BALANCES, COIN_CARDS, coinAmount } from "./coins-layout";
import { SHOP_NAME } from "./shop-layout";
import { makeT } from "./strings";

export interface CoinsOptions {
  readonly lang: LanguageCode;
  /** Read-only view of the central wallet: this page only displays it. */
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/** Coin packs page: display only; choosing a pack says that buying comes later. */
export function buildCoinsScreen(o: CoinsOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const counters = buildCounters(o.wallet, COIN_BALANCES);
  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let timer: number | undefined;
  const soon = (): void => {
    toast.textContent = t("buySoon");
    toast.classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const cards = packsJson.packs.flatMap((p, i) => {
    const c = COIN_CARDS[i]!;
    const name = `${coinAmount(p.coins, o.lang)} ${t("shopCoins")}`;
    return [
      el("div", { class: "pl coin-amount", dir: o.lang === "fa" ? "rtl" : "ltr", style: at(c.amount) }, name),
      el("div", { class: "pl coin-price", dir: "ltr", style: at(c.price) }, p.price),
      el("button", { class: "hot", "data-pack": p.id, style: at(c.card), "aria-label": `${name} ${p.price}`, onclick: soon }),
    ];
  });
  const stage = el("div", { class: "stage", role: "region", "aria-label": t("shopCoins") },
    el("h1", { class: "sr-only" }, t("shopCoins")),
    ...artText(o.lang, "coins"),
    el("div", { class: "pl shop-name", style: at(SHOP_NAME) }, t("player")),
    ...counters.nodes,
    ...cards,
    el("button", { class: "hot coin-back", style: at(COIN_BACK), "aria-label": t("backToShop"), onclick: o.onBack }),
    toast,
  );
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("coins", o.lang)})` }, stage);
  return { root, dispose: () => { window.clearTimeout(timer); counters.dispose(); } };
}
