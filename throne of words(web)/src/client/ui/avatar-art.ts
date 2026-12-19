import type { AvatarId } from "../../shared/player/avatar";
import { el } from "./dom";
import { pos, type Rect } from "./layout";

export const avatarUrl = (id: AvatarId, face = false): string =>
  new URL(`${import.meta.env.BASE_URL}assets/avatars/${id}${face ? "-face" : ""}.webp`, document.baseURI).href;

/** Where each screen's art has its round profile picture (1672 x 941 grid). The same picture is drawn in every one. */
export const FACE = {
  play: { x0: 151, y0: 19, x1: 291, y1: 159 },
  wheel: { x0: 33, y0: 25, x1: 131, y1: 123 },
  shop: { x0: 40, y0: 28, x1: 148, y1: 136 },
  coins: { x0: 46, y0: 30, x1: 154, y1: 138 },
  freeCoins: { x0: 30, y0: 22, x1: 136, y1: 128 },
  dailyRewards: { x0: 30, y0: 22, x1: 136, y1: 128 },
  menu: { x0: 39, y0: 25, x1: 137, y1: 123 },
  vs: { x0: 262, y0: 150, x1: 522, y1: 410 },
} as const satisfies Record<string, Rect>;

const css = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/** The player's chosen avatar as the round profile picture. */
export const profileFace = (id: AvatarId, r: Rect, grid?: { readonly w: number; readonly h: number }): HTMLElement =>
  el("img", { class: "pf-face", "data-profile": "", src: avatarUrl(id, true), alt: "",
    style: grid ? `left:${(r.x0 / grid.w) * 100}%;top:${(r.y0 / grid.h) * 100}%;width:${((r.x1 - r.x0) / grid.w) * 100}%;height:${((r.y1 - r.y0) / grid.h) * 100}%` : css(r) });

/** Where the avatar stands on a screen: horizontal centre, floor line and height, in the 1672 x 941 grid. Every avatar gets the same height. */
export interface Stand { readonly cx: number; readonly bottom: number; readonly height: number }
export const STAND = {
  menu: { cx: 305, bottom: 870, height: 740 },
  play: { cx: 235, bottom: 868, height: 700 },
  wheel: { cx: 275, bottom: 885, height: 760 },
  shop: { cx: 210, bottom: 935, height: 800 },
  coins: { cx: 210, bottom: 925, height: 790 },
  freeCoins: { cx: 210, bottom: 925, height: 790 },
} as const satisfies Record<string, Stand>;

/** Painted buttons and panels the avatar stands behind: [rect, corner radius]. They are redrawn from the art on top of the avatar. */
export type Cover = readonly [Rect, number];
export const BACK_BUTTON: Cover = [{ x0: 15, y0: 818, x1: 257, y1: 927 }, 46];

const REF_W = 1672, REF_H = 941;
const pct = (v: number, of: number): string => `${(v / of) * 100}%`;

/** The player's chosen avatar, full body, behind the painted buttons given in `covers`. Add these nodes first so live text stays on top. */
export function standIn(id: AvatarId, art: string, s: Stand, covers: readonly Cover[] = [], grid: { readonly w: number; readonly h: number } = { w: REF_W, h: REF_H }): HTMLElement[] {
  const REF_W = grid.w, REF_H = grid.h; // eslint-disable-line @typescript-eslint/no-shadow
  const pos = (r: Rect): Record<string, string> => ({ left: pct(r.x0, REF_W), top: pct(r.y0, REF_H), width: pct(r.x1 - r.x0, REF_W), height: pct(r.y1 - r.y0, REF_H) });
  const body = el("img", { class: "pf-body", "data-fullbody": "", src: avatarUrl(id), alt: "",
    style: `left:${pct(s.cx, REF_W)};top:${pct(s.bottom - s.height, REF_H)};height:${pct(s.height, REF_H)}` });
  const redraw = covers.map(([r, rad]) => {
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    return el("div", { class: "pf-cover", style: `${Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";")};background-image:url(${art});`
      + `background-size:${(REF_W / w) * 100}% ${(REF_H / h) * 100}%;background-position:${(r.x0 / (REF_W - w)) * 100}% ${(r.y0 / (REF_H - h)) * 100}%;`
      + `border-radius:${(rad / w) * 100}% / ${(rad / h) * 100}%` });
  });
  return [body, ...redraw];
}
