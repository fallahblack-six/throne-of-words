import type { AvatarId } from "../../shared/player/avatar";
import { FACE, STAND, standIn, profileFace, type Cover } from "./avatar-art";
import { buildCounters, type WalletView } from "./counters";
import { ROOM_CATALOG } from "../../shared/rooms/room-catalog";
import { el } from "./dom";
import { PROFILE_TEXT } from "./profile-strings";
import { displayName } from "../app/identity-store";
import { MENU_BALANCES, MENU_NAME, pos, ROOM_RECTS, SIDE_BUTTONS, type Rect } from "./layout";
import { makeT } from "./strings";
import { artText, artUrl } from "./art-text";
import type { LanguageCode } from "../../shared/vocabulary";

export interface MenuActions {
  readonly lang: LanguageCode;
  /** The profile picture (top left) follows the chosen avatar; the rest of the menu art stays as approved. */
  readonly avatar: AvatarId;
  readonly onOffline: () => void;
  readonly onOnline: () => void;
  readonly onWheel: () => void;
  readonly onShop: () => void;
  readonly onVip: () => void;
  readonly onProfile: () => void;
  readonly onFreeCoins: () => void;
  readonly onDailyRewards: () => void;
  readonly onAchievements: () => void;
  readonly onLeaderboard: () => void;
  readonly onFriends: () => void;
  readonly onExit: () => void;
  readonly onToggleLanguage: () => void;
  /** Opens Settings (the guide when started from How to Play). */
  readonly onSettings: (view?: "guide") => void;
  /** The ONE wallet, shown live in the top bar. */
  readonly wallet: WalletView;
}

const asset = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/${name}.webp`, document.baseURI).href;
const at = (r: Rect, i = 0): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";") + `;--i:${i}`;

/**
 * The approved art (castle, king, queen, logo, gold buttons) is the background; real accessible buttons
 * sit exactly on top of it. Active: Offline, Language, Settings and Wheel; the rest say "not available yet".
 */
export function buildMenu(a: MenuActions): { root: HTMLElement; dispose: () => void } {
  const counters = buildCounters(a.wallet, MENU_BALANCES);
  const t = makeT(a.lang);
  const toast = el("div", { class: "toast", role: "status", "aria-live": "polite" });
  let timer: number | undefined;
  const soon = (): void => {
    toast.textContent = t("comingSoon");
    toast.classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const action: Record<string, () => void> = { language: a.onToggleLanguage, settings: () => a.onSettings(), wheel: a.onWheel, freeCoins: a.onFreeCoins, dailyRewards: a.onDailyRewards, achievements: a.onAchievements, leaderboard: a.onLeaderboard, shop: a.onShop, vip: a.onVip };
  action.friends = a.onFriends;
  action.exit = a.onExit;

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("mainMenu") },
    el("h1", { class: "sr-only" }, "Throne of Words"),
    ...artText(a.lang, "menu"),
    profileFace(a.avatar, FACE.menu),
    el("div", { class: "pl shop-name", style: at(MENU_NAME) }, el("bdi", {}, displayName(t("player")))),
    ...counters.nodes,
    el("button", { class: "hot", "data-id": "profile", style: at(FACE.menu), "aria-label": PROFILE_TEXT[a.lang === "en" ? "en" : "fa"].title, onclick: a.onProfile }),
    el("nav", { "aria-label": "Menu" }, ...SIDE_BUTTONS.map(([id, r], i) =>
      el("button", { class: "hot hot-top", "data-id": id, style: at(r, i), "aria-label": t(id), onclick: action[id] ?? soon }))),
    ...ROOM_CATALOG.map((room, i) => {
      const isOffline = room.id === "offline";
      return el("button", { class: "hot hot-room", "data-room": room.id, style: at(ROOM_RECTS[i]!, 14 + i),
        "aria-label": isOffline ? `${t("offline")} ${t("playVsBot")}` : room.displayName, onclick: isOffline ? a.onOffline : room.id === "online-2-players" ? a.onOnline : soon });
    }),
    toast,
  );
  const left: Cover[] = [...SIDE_BUTTONS.slice(0, 4).map(([, r]) => [r, 52] as Cover),
    ...ROOM_RECTS.filter((_, i) => i % 2 === 0).map((r) => [r, 40] as Cover), [{ x0: 10, y0: 748, x1: 192, y1: 932 }, 92]];
  stage.prepend(...standIn(a.avatar, artUrl("menu", a.lang), STAND.menu, left));
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("menu", a.lang)})` }, stage);
  return { root, dispose: () => { window.clearTimeout(timer); counters.dispose(); } };
}

export { asset as menuAsset };
