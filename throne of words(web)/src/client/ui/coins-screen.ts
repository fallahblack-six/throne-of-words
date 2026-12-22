import { displayName } from "../app/identity-store";
import type { AvatarId } from "../../shared/player/avatar";
import { BACK_BUTTON, FACE, STAND, standIn, profileFace } from "./avatar-art";
import coinPacks from "../../../data/config/coin-packs.json";
import diamondPacks from "../../../data/config/diamond-packs.json";
import type { LanguageCode } from "../../shared/vocabulary";
import { artText, artUrl } from "./art-text";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { COIN_BACK, COIN_BALANCES, COIN_CARDS, coinAmount, DIAMOND_CARDS } from "./coins-layout";
import { SHOP_NAME } from "./shop-layout";
import { makeT } from "./strings";

export interface CoinsOptions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  /** Read-only view of the central wallet: this page only displays it. */
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

interface PackPage {
  readonly art: "coins" | "diamonds";
  readonly title: string;
  readonly soon: string;
  readonly cards: typeof COIN_CARDS;
  readonly packs: readonly { id: string; amount: number; price: string }[];
}

export const buildCoinsScreen = (o: CoinsOptions): { root: HTMLElement; dispose: () => void } =>
  buildPackScreen(o, { art: "coins", title: "shopCoins", soon: "buySoon", cards: COIN_CARDS, packs: coinPacks.packs.map((p) => ({ ...p, amount: p.coins })) });

export const buildDiamondsScreen = (o: CoinsOptions): { root: HTMLElement; dispose: () => void } =>
  buildPackScreen(o, { art: "diamonds", title: "shopDiamonds", soon: "packSoon", cards: DIAMOND_CARDS, packs: diamondPacks.packs.map((p) => ({ ...p, amount: p.diamonds })) });

/** Coin and diamond packs share one page: display only; choosing a pack says that buying comes later. */
function buildPackScreen(o: CoinsOptions, page: PackPage): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const counters = buildCounters(o.wallet, COIN_BALANCES);
  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let timer: number | undefined;
  const soon = (): void => {
    toast.textContent = t(page.soon);
    toast.classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const cards = page.packs.flatMap((p, i) => {
    const c = page.cards[i]!;
    const name = `${coinAmount(p.amount, o.lang)} ${t(page.title)}`;
    return [
      el("div", { class: "pl coin-amount", dir: o.lang === "fa" ? "rtl" : "ltr", style: at(c.amount) }, name),
      el("div", { class: "pl coin-price", dir: "ltr", style: at(c.price) }, p.price),
      el("button", { class: "hot", "data-pack": p.id, style: at(c.card), "aria-label": `${name} ${p.price}`, onclick: soon }),
    ];
  });
  const stage = el("div", { class: "stage", role: "region", "aria-label": t(page.title) },
    profileFace(o.avatar, FACE.coins),
    el("h1", { class: "sr-only" }, t(page.title)),
    ...artText(o.lang, page.art),
    el("div", { class: "pl shop-name", style: at(SHOP_NAME) }, displayName(t("player"))),
    ...counters.nodes,
    ...cards,
    el("button", { class: "hot coin-back", style: at(COIN_BACK), "aria-label": t("backToShop"), onclick: o.onBack }),
    toast,
  );
  stage.prepend(...standIn(o.avatar, artUrl(page.art, o.lang), STAND.coins, [BACK_BUTTON, [{ x0: 424, y0: 232, x1: 720, y1: 494 }, 44], [{ x0: 424, y0: 512, x1: 720, y1: 800 }, 44]]));
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl(page.art, o.lang)})` }, stage);
  return { root, dispose: () => { window.clearTimeout(timer); counters.dispose(); } };
}
