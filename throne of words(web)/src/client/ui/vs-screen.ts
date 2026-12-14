import type { AvatarId } from "../../shared/player/avatar";
import { avatarUrl } from "./avatar-art";
import { el } from "./dom";
import { artText, artUrl } from "./art-text";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";
import type { LanguageCode } from "../../shared/vocabulary";

/** Geometry of the approved VS art (1672 x 941 px, same grid as the menu art). Hotspots sit over the art's own buttons. */
export const VS_BACK: Rect = { x0: 28, y0: 18, x1: 245, y1: 95 };
export const VS_HOME: Rect = { x0: 1438, y0: 18, x1: 1648, y1: 95 };
export const VS_START: Rect = { x0: 600, y0: 800, x1: 1085, y1: 915 };

export interface VsActions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  readonly onStart: () => void;
  readonly onBack: () => void;
  readonly onHome: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/**
 * Stand-alone VS screen shown before an Offline match. The approved art is the background;
 * real accessible buttons (Back, Home, Start Game) sit exactly on top of it.
 */
export function buildVsScreen(a: VsActions): HTMLElement {
  const t = makeT(a.lang);
  const btn = (cls: string, r: Rect, key: string, onclick: () => void): HTMLElement =>
    el("button", { class: `hot ${cls}`, style: at(r), "aria-label": t(key), title: t(key), onclick });
  const stage = el("div", { class: "stage vs-stage", role: "region", "aria-label": t("vsScreen") },
    el("h1", { class: "sr-only" }, `${t("vsScreen")}: ${t("you")} / ${t("bot")}`),
    ...artText(a.lang, "vs"),
    // the default king is already painted into the art
    ...(a.avatar === "king" ? [] : [el("img", { class: "pf-face", src: avatarUrl(a.avatar, true), alt: "", style: at({ x0: 262, y0: 150, x1: 522, y1: 410 }) })]),
    btn("hot-back", VS_BACK, "vsBack", a.onBack),
    btn("hot-home", VS_HOME, "vsHome", a.onHome),
    btn("hot-start", VS_START, "vsStart", a.onStart));
  return el("div", { class: "dk", style: `--bg:url(${artUrl("vs", a.lang)})` }, stage);
}
