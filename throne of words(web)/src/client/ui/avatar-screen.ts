import { AVATAR_IDS, type AvatarId } from "../../shared/player/avatar";
import { buyAvatar, isOwned, type AvatarPrices } from "../../shared/player/avatar-shop";
import type { EconomyService } from "../../shared/economy";
import type { LanguageCode } from "../../shared/vocabulary";
import { loadAvatar, loadOwned, saveAvatar, saveOwned } from "../app/profile-store";
import { AVATAR_EN, AVATAR_FA } from "./avatar-strings";
import { avatarUrl } from "./avatar-art";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";

const ICON = { free: "🎁", coins: "🪙", diamonds: "💎" } as const;
const box = (x0: number, y0: number, x1: number, y1: number): string =>
  Object.entries(pos({ x0, y0, x1, y1 } as Rect)).map(([k, v]) => `${k}:${v}`).join(";");

export interface AvatarScreenOptions {
  readonly lang: LanguageCode;
  readonly wallet: WalletView & EconomyService;
  readonly playerId: string;
  readonly prices: AvatarPrices;
  readonly storage: Pick<Storage, "getItem" | "setItem">;
  readonly onClose: () => void;
  /** Called after an avatar was really saved (the profile uses it to come back). */
  readonly onSelected?: () => void;
  readonly onCoins: () => void;
  readonly onDiamonds: () => void;
}

/** Avatar selection, laid out on the approved reference (1672 x 941). */
export function buildAvatarScreen(o: AvatarScreenOptions): { root: HTMLElement; dispose: () => void } {
  const s = o.lang === "fa" ? AVATAR_FA : AVATAR_EN;
  const counters = buildCounters(o.wallet, [
    { x0: 724, y0: 32, x1: 862, y1: 78 }, { x0: 1032, y0: 32, x1: 1160, y1: 78 }, { x0: 1340, y0: 32, x1: 1478, y1: 78 }]);
  let saved = loadAvatar(o.storage);
  let shown: AvatarId = saved;
  let busy = false;

  const full = el("img", { class: "av-full", alt: "", draggable: false, style: box(40, 115, 710, 925) });
  const profile = el("img", { class: "av-round", alt: "", style: box(50, 26, 142, 118) });
  const toast = el("div", { class: "toast", role: "status", "aria-live": "polite" });
  const dialog = el("div", { class: "av-dialog", role: "dialog" });
  const say = (m: string): void => { toast.textContent = m; toast.classList.add("show"); };
  const owned = (id: AvatarId): boolean => isOwned(id, o.prices, loadOwned(o.storage));

  const cards = AVATAR_IDS.map((id, i) => el("button", { class: "av-card", "data-avatar": id, "aria-label": `${s.avatar} ${i + 1}`,
    onclick: () => { shown = id; toast.classList.remove("show"); draw(); } },
    el("img", { src: avatarUrl(id, true), alt: "", loading: "lazy" }), el("span", { class: "av-tag" })));

  const draw = (): void => {
    full.src = avatarUrl(shown);
    profile.src = avatarUrl(saved, true);
    AVATAR_IDS.forEach((id, i) => {
      const p = o.prices[id];
      const tag = cards[i]!.lastElementChild!;
      tag.textContent = !p ? s.unpriced : p.currency === "free" ? `${ICON.free} ${s.free}`
        : owned(id) ? s.owned : `${ICON[p.currency]} ${s[p.currency]} ${p.price.toLocaleString("en-US")}`;
      cards[i]!.classList.toggle("on", id === shown);
      cards[i]!.setAttribute("aria-pressed", String(id === shown));
    });
  };
  const use = (id: AvatarId): void => { saveAvatar(o.storage, id); saved = id; draw(); say(s.saved); o.onSelected?.(); };

  const select = (): void => {
    const id = shown;
    if (owned(id)) return use(id);
    const p = o.prices[id];
    if (!p || p.currency === "free") return say(s.unpriced);
    const confirm = async (): Promise<void> => {
      if (busy) return;
      busy = true;
      const res = await buyAvatar(o.wallet, o.playerId, id, o.prices, Date.now());
      busy = false;
      dialog.classList.remove("show");
      if (res !== "ok") return say(res === "insufficient_funds" ? s.short : s.unpriced);
      saveOwned(o.storage, id);
      use(id);
    };
    dialog.replaceChildren(el("p", {}, `${s[p.currency]}: ${p.price} ${ICON[p.currency]}`),
      el("button", { class: "gbtn", "data-act": "buy", onclick: () => void confirm() }, s.buy),
      el("button", { class: "gbtn alt", onclick: () => dialog.classList.remove("show") }, s.cancel));
    dialog.classList.add("show");
  };

  const hot = (rect: string, label: string, onclick: () => void): HTMLElement =>
    el("button", { class: "hot", style: rect, "aria-label": label, onclick });
  // the art has Persian lettering baked in; English replaces it in place
  const english = o.lang === "en" ? [el("div", { class: "av-plate", style: box(958, 130, 1366, 196) }, s.title)] : [];
  const stage = el("div", { class: "stage av-stage", role: "region", "aria-label": s.title },
    el("h1", { class: "sr-only" }, s.title), full, profile,
    el("div", { class: "av-name", style: box(150, 40, 298, 82) }, makeT(o.lang)("player")),
    ...counters.nodes, ...english,
    el("div", { class: "av-grid", dir: "ltr", style: box(752, 212, 1582, 750) }, ...cards),
    el("button", { class: "av-select", style: box(964, 772, 1366, 862), onclick: select }, s.select),
    hot(box(870, 30, 926, 82), s.coins, o.onCoins), hot(box(1167, 30, 1224, 82), s.diamonds, o.onDiamonds),
    hot(box(1564, 16, 1650, 102), s.close, o.onClose), dialog, toast);
  draw();
  const art = new URL(`${import.meta.env.BASE_URL}assets/desktop/avatar-bg.webp`, document.baseURI).href;
  return { root: el("div", { class: "dk", style: `--bg:url(${art})` }, stage), dispose: counters.dispose };
}
