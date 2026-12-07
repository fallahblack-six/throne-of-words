import { ROOM_CATALOG } from "../../shared/rooms/room-catalog";
import { el } from "./dom";
import { HOW, JOIN, pos, ROOM_RECTS, SLOGAN, TOP_CENTERS, topRect, type Rect } from "./layout";
import { isRtl, makeT } from "./strings";
import type { LanguageCode } from "../../shared/vocabulary";

export interface MenuActions {
  readonly lang: LanguageCode;
  readonly onOffline: () => void;
  readonly onToggleLanguage: () => void;
  /** Opens Settings (the guide when started from How to Play). */
  readonly onSettings: (view?: "guide") => void;
}

const asset = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/${name}.webp`, document.baseURI).href;
const at = (r: Rect, i: number): string =>
  Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";") + `;--i:${i}`;

const TOP = ["language", "settings", "statistics", "achievements", "exit"] as const;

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
    el("p", { class: "slogan", style: at(SLOGAN, 17), dir: isRtl(a.lang) ? "rtl" : "ltr" }, t("slogan")),
    toast,
  );
  return el("div", { class: "dk", style: `--bg:url(${asset("menu-bg")});--edge-l:url(${asset("menu-edge-left")});--edge-r:url(${asset("menu-edge-right")});--edge-t:url(${asset("menu-edge-top")});--edge-b:url(${asset("menu-edge-bottom")})` }, stage);
}

export { asset as menuAsset };
