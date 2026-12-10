import type { WalletBalance } from "../../shared/economy";
import { ROOM_CATALOG } from "../../shared/rooms/room-catalog";
import { el } from "./dom";
import { MENU_BALANCES, MENU_NAME, pos, ROOM_RECTS, SIDE_BUTTONS, type Rect } from "./layout";
import { makeT } from "./strings";
import type { LanguageCode } from "../../shared/vocabulary";

export interface MenuActions {
  readonly lang: LanguageCode;
  readonly onOffline: () => void;
  readonly onWheel: () => void;
  readonly onToggleLanguage: () => void;
  /** Opens Settings (the guide when started from How to Play). */
  readonly onSettings: (view?: "guide") => void;
  /** The ONE wallet: shown live on the coin, diamond and cup counters. */
  readonly balance: () => Promise<WalletBalance>;
}

const asset = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/${name}.webp`, document.baseURI).href;
const at = (r: Rect, i = 0): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";") + `;--i:${i}`;

/** Persian names of the rooms (same order as ROOM_CATALOG). */
export const FA_ROOMS = ["آفلاین", "آنلاین", "جام", "موضوعی", "شانسی", "پنالتی", "دوئل", "اتاق خصوصی", "بازی روزانه", "جام جهانی"];

/**
 * The approved art (castle, king, queen, logo, gold buttons) is the background; real accessible buttons
 * sit exactly on top of it. Active: Offline, Language, Settings and Wheel; the rest say "not available yet".
 */
export function buildMenu(a: MenuActions): HTMLElement {
  const t = makeT(a.lang);
  const fa = a.lang === "fa";
  const toast = el("div", { class: "toast", role: "status", "aria-live": "polite" });
  let timer: number | undefined;
  const soon = (): void => {
    toast.textContent = t("comingSoon");
    toast.classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const action: Record<string, () => void> = { language: a.onToggleLanguage, settings: () => a.onSettings(), wheel: a.onWheel };
  const plate = (r: Rect, text: string, cls: string, sub = ""): HTMLElement =>
    el("div", { class: `fa-plate ${cls}`, style: at(r), dir: "rtl", "aria-hidden": "true" }, el("span", {}, text), ...(sub ? [el("small", {}, sub)] : []));
  const live = MENU_BALANCES.map((r) => el("div", { class: "wl wl-bal", style: at(r) }));

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("mainMenu") },
    el("h1", { class: "sr-only" }, "Throne of Words"),
    el("div", { class: "wl wl-name", style: at(MENU_NAME) }, t("player")), ...live,
    ...(fa ? SIDE_BUTTONS.map(([id, , lr]) => plate(lr, t(id), "side")) : []),
    ...(fa ? ROOM_RECTS.map((r, i) => plate({ x0: r.x0 + (i % 2 ? 118 : 120), y0: r.y0 + 12, x1: r.x1 - 30, y1: r.y1 - 12 }, FA_ROOMS[i]!, i < 2 ? "room two" : "room", i === 0 ? "بازی با ربات" : i === 1 ? "۲ بازیکن" : "")) : []),
    el("nav", { "aria-label": "Menu" }, ...SIDE_BUTTONS.map(([id, r], i) =>
      el("button", { class: "hot hot-top", "data-id": id, style: at(r, i), "aria-label": t(id), onclick: action[id] ?? soon }))),
    ...ROOM_CATALOG.map((room, i) => {
      const isOffline = room.id === "offline";
      return el("button", { class: "hot hot-room", "data-room": room.id, style: at(ROOM_RECTS[i]!, 14 + i),
        "aria-label": isOffline ? `${t("offline")} ${t("playVsBot")}` : room.displayName, onclick: isOffline ? a.onOffline : soon });
    }),
    toast,
  );
  const num = (n: number): string => n.toLocaleString(fa ? "fa-IR" : "en-US");
  void a.balance().then((w) => { [w.coins, w.diamonds, w.cups].forEach((n, i) => { live[i]!.textContent = num(n); }); });
  return el("div", { class: "dk", style: `--bg:url(${asset("menu-bg")})` }, stage);
}

export { asset as menuAsset };
