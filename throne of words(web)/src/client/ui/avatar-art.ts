import type { AvatarId } from "../../shared/player/avatar";
import { el } from "./dom";
import { pos, type Rect } from "./layout";

export const avatarUrl = (id: AvatarId, face = false): string =>
  new URL(`${import.meta.env.BASE_URL}assets/avatars/${id}${face ? "-face" : ""}.webp`, document.baseURI).href;

/** Where each screen's art has its round profile picture (1672 x 941 grid). The same picture is drawn in every one. */
/** Where the player's full-body avatar stands on each screen (the old painted characters were removed from the art). */
export const BODY = {
  menu: { x0: 140, y0: 120, x1: 470, y1: 860 },
  wheel: { x0: 100, y0: 110, x1: 500, y1: 830 },
  shop: { x0: 10, y0: 140, x1: 410, y1: 900 },
  coins: { x0: 20, y0: 130, x1: 410, y1: 820 },
} as const satisfies Record<string, Rect>;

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
export const fullBody = (id: AvatarId, r: Rect): HTMLElement =>
  el("img", { class: "pf-body", "data-fullbody": "", src: avatarUrl(id), alt: "", style: css(r) });
