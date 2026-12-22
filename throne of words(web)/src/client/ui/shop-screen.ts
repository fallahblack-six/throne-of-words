import { displayName } from "../app/identity-store";
import type { AvatarId } from "../../shared/player/avatar";
import { FACE, STAND, standIn, profileFace } from "./avatar-art";
import type { LanguageCode } from "../../shared/vocabulary";
import { artText, artUrl } from "./art-text";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { SHOP_BACK, SHOP_BALANCES, SHOP_CATEGORIES, SHOP_NAME } from "./shop-layout";
import { makeT } from "./strings";

export interface ShopOptions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  /** Read-only view of the central wallet: the Shop only displays it. */
  readonly wallet: WalletView;
  readonly onBack: () => void;
  readonly onCoins: () => void;
  readonly onDiamonds: () => void;
  readonly onAvatars: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/** Shop main page: approved art, five category cards ("Coming Soon" for now) and Back. */
export function buildShopScreen(o: ShopOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const counters = buildCounters(o.wallet, SHOP_BALANCES);
  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let timer: number | undefined;
  const soon = (name: string): void => {
    toast.textContent = `${name}: ${t("shopSoon")}`;
    toast.classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const stage = el("div", { class: "stage", role: "region", "aria-label": t("shopTitle") },
    profileFace(o.avatar, FACE.shop),
    el("h1", { class: "sr-only" }, t("shopTitle")),
    ...artText(o.lang, "shop"),
    el("div", { class: "pl shop-name", style: at(SHOP_NAME) }, displayName(t("player"))),
    ...counters.nodes,
    ...SHOP_CATEGORIES.map(([id, key, r]) =>
      el("button", { class: "hot", "data-category": id, style: at(r), "aria-label": t(key), onclick: id === "coins" ? o.onCoins : id === "diamonds" ? o.onDiamonds : id === "avatars" ? o.onAvatars : () => soon(t(key)) })),
    el("button", { class: "gbtn alt shop-back", style: at(SHOP_BACK), onclick: o.onBack }, t("back")),
    toast,
  );
  stage.prepend(...standIn(o.avatar, artUrl("shop", o.lang), STAND.shop, [[{ x0: 416, y0: 205, x1: 780, y1: 505 }, 44], [{ x0: 444, y0: 508, x1: 950, y1: 795 }, 44]]));
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("shop", o.lang)})` }, stage);
  return { root, dispose: () => { window.clearTimeout(timer); counters.dispose(); } };
}
