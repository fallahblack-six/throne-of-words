import type { AvatarId } from "../../shared/player/avatar";
import { el } from "./dom";
import { pos, type Rect } from "./layout";

export const avatarUrl = (id: AvatarId, face = false): string =>
  new URL(`${import.meta.env.BASE_URL}assets/avatars/${id}${face ? "-face" : ""}.webp`, document.baseURI).href;

/** Where each screen's art has its round profile picture (1672 x 941 grid). The same picture is drawn in every one. */
export const FACE = {
  play: { x0: 151, y0: 19, x1: 291, y1: 159 },
  wheel: { x0: 34, y0: 21, x1: 128, y1: 115 },
  shop: { x0: 44, y0: 30, x1: 144, y1: 128 },
  coins: { x0: 51, y0: 31, x1: 149, y1: 129 },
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
