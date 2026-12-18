import type { AvatarId } from "../../shared/player/avatar";
import { el } from "./dom";
import { pos, type Rect } from "./layout";

export const avatarUrl = (id: AvatarId, face = false): string =>
  new URL(`${import.meta.env.BASE_URL}assets/avatars/${id}${face ? "-face" : ""}.webp`, document.baseURI).href;

/** Where each screen's art has its round profile picture (1672 x 941 grid). The same picture is drawn in every one. */
/** Where the player's full-body avatar stands on each screen (the old painted characters were removed from the art). */
export const BODY = {
  menu: { x0: 110, y0: 95, x1: 480, y1: 880 },
  wheel: { x0: 40, y0: 95, x1: 515, y1: 900 },
  shop: { x0: 0, y0: 125, x1: 432, y1: 935 },
  coins: { x0: 0, y0: 125, x1: 432, y1: 925 },
} as const satisfies Record<string, Rect>;

/** The painted Back button: the avatar stands behind it, so it is cut out of the avatar's picture. */
export const BACK_BUTTON: Rect = { x0: 15, y0: 815, x1: 255, y1: 925 };


export const FACE = {
  play: { x0: 151, y0: 19, x1: 291, y1: 159 },
  wheel: { x0: 33, y0: 25, x1: 131, y1: 123 },
  shop: { x0: 40, y0: 28, x1: 148, y1: 136 },
  coins: { x0: 46, y0: 30, x1: 154, y1: 138 },
  menu: { x0: 39, y0: 25, x1: 137, y1: 123 },
  vs: { x0: 262, y0: 150, x1: 522, y1: 410 },
} as const satisfies Record<string, Rect>;

const css = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/** The player's chosen avatar as the round profile picture. */
export const profileFace = (id: AvatarId, r: Rect): HTMLElement =>
  el("img", { class: "pf-face", "data-profile": "", src: avatarUrl(id, true), alt: "", style: css(r) });

/** The player's chosen avatar, full body, standing in `r`. */
export const fullBody = (id: AvatarId, r: Rect, cut?: Rect): HTMLElement => {
  const w = r.x1 - r.x0, h = r.y1 - r.y0, f = (v: number): string => `${(v * 100).toFixed(2)}%`;
  const clip = cut
    ? `;clip-path:polygon(0 0,100% 0,100% 100%,${f((cut.x1 - r.x0) / w)} 100%,${f((cut.x1 - r.x0) / w)} ${f((cut.y0 - r.y0) / h)},0 ${f((cut.y0 - r.y0) / h)})`
    : "";
  return el("img", { class: "pf-body", "data-fullbody": "", src: avatarUrl(id), alt: "", style: css(r) + clip });
};
