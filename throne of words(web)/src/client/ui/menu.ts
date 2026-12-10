import { ROOM_CATALOG } from "../../shared/rooms/room-catalog";
import { el } from "./dom";
import { HOW, JOIN, WHEEL_PILL, pos, ROOM_RECTS, SLOGAN, TOP_CENTERS, topRect, type Rect } from "./layout";
import { isRtl, makeT } from "./strings";
import type { LanguageCode } from "../../shared/vocabulary";

export interface MenuActions {
  readonly lang: LanguageCode;
  readonly onOffline: () => void;
  readonly onWheel: () => void;
  readonly onToggleLanguage: () => void;
  /** Opens Settings (the guide when started from How to Play). */
  readonly onSettings: (view?: "guide") => void;
}

const asset = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/${name}.webp`, document.baseURI).href;
const at = (r: Rect, i: number): string =>
  Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";") + `;--i:${i}`;

const TOP = ["language", "settings", "statistics", "achievements", "exit"] as const;

/** The art has English text painted on it; in Persian these plates cover it. [text, second line, x0, y0, x1, y1] */
export const FA_PLATES: readonly (readonly [string, string, number, number, number, number])[] = [
  ...["زبان", "تنظیمات", "آمار", "دستاوردها", "خروج"].map((n, i) => [n, "", TOP_CENTERS[i]! - 42, 81, TOP_CENTERS[i]! + 42, 104] as const),
  ...["آفلاین", "آنلاین", "جام", "موضوعی", "شانسی", "پنالتی", "دوئل", "اتاق خصوصی", "بازی روزانه", "جام جهانی"].map((n, i) => {
    const [y0, y1] = ([[350, 413], [442, 506], [531, 591], [618, 678], [707, 767]] as const)[Math.floor(i / 2)]!;
    const [x0, x1] = i % 2 ? [962, 1178] : [588, 800];
    return [n, i === 0 ? "بازی با ربات" : i === 1 ? "۲ بازیکن" : "", x0!, y0, x1!, y1] as const;
  }),
  ["به ماجراجویی بپیوندید!", "بازی • برد • لذت", 190, 812, 428, 876],
  ["بازی کلمات", "بی‌همتا!", 1436, 814, 1630, 874],
  ["", "", 420, 814, 439, 839], // the English "!" beside the join arrow
];
const faPlates = (): HTMLElement[] => FA_PLATES.map(([main, sub, x0, y0, x1, y1], i) =>
  el("div", { class: `fa-plate${i < 5 ? " top" : i >= 15 ? " small" : ""}`, style: Object.entries(pos({ x0, y0, x1, y1 })).map(([k, v]) => `${k}:${v}`).join(";"), dir: "rtl", "aria-hidden": "true" },
    el("span", {}, main), ...(sub ? [el("small", {}, sub)] : [])));

/**
 * The approved art (castle, king, queen, logo, gold buttons) is the background; real accessible buttons
 * sit exactly on top of it. Only Offline (and the language switch) are active in this phase.
 */
export function buildMenu(a: MenuActions): HTMLElement {
  const t = makeT(a.lang);
  const toast = el("div", { class: "toast", role: "status", "aria-live": "polite" });
  let timer: number | undefined;
  const soon = (): void => {
    toast.textContent = t("comingSoon");
    toast.classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  };

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("mainMenu") },
    el("div", { class: "vext vext-t", "aria-hidden": "true" }), el("div", { class: "vext vext-b", "aria-hidden": "true" }),
    el("h1", { class: "sr-only" }, "Throne of Words"),
    el("nav", { "aria-label": "Top menu" }, ...TOP.map((id, i) =>
      el("button", { class: "hot hot-top", style: at(topRect(TOP_CENTERS[i]!), i), "aria-label": t(id),
        onclick: id === "language" ? a.onToggleLanguage : id === "settings" ? () => a.onSettings() : soon }))),
    ...ROOM_CATALOG.map((room, i) => {
      const isOffline = room.id === "offline";
      return el("button", { class: "hot hot-room", "data-room": room.id, style: at(ROOM_RECTS[i]!, 4 + i),
        "aria-label": isOffline ? `${t("offline")} ${t("playVsBot")}` : room.displayName, onclick: isOffline ? a.onOffline : soon });
    }),
    el("button", { class: "hot hot-join", style: at(JOIN, 15), "aria-label": t("joinAdventure"), onclick: a.onOffline }),
    el("button", { class: "pill-how", style: at(HOW, 16), dir: isRtl(a.lang) ? "rtl" : "ltr", onclick: () => a.onSettings("guide") }, t("howToPlay")),
    el("button", { class: "pill-how", style: at(WHEEL_PILL, 18), dir: isRtl(a.lang) ? "rtl" : "ltr", onclick: a.onWheel }, t("wheel")),
    el("p", { class: "slogan", style: at(SLOGAN, 17), dir: isRtl(a.lang) ? "rtl" : "ltr" }, t("slogan")),
    ...(a.lang === "fa" ? faPlates() : []),
    toast,
  );
  return el("div", { class: "dk", style: `--bg:url(${asset("menu-bg")});--edge-l:url(${asset("menu-edge-left")});--edge-r:url(${asset("menu-edge-right")});--edge-t:url(${asset("menu-edge-top")});--edge-b:url(${asset("menu-edge-bottom")})` }, stage);
}

export { asset as menuAsset };
