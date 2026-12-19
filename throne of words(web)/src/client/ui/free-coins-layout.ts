/** Geometry of the approved Free Coins art (1672 x 941 px). No DOM, so tests can read it. */
import type { Rect } from "./layout";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const FC_NAME = r(150, 45, 326, 85);
export const FC_BALANCES: readonly Rect[] = [r(1158, 30, 1236, 68), r(1370, 30, 1430, 68), r(1556, 30, 1604, 68)];
export const FC_BACK = r(36, 840, 242, 915);
/** The two lines "Get N Free Coin / Every M Minutes!" */
export const FC_HEAD = r(1105, 350, 1572, 478);
export const FC_TIMER = r(1270, 560, 1525, 622);
/** The two painted buttons (the label of each is live). */
export const FC_WATCH = r(552, 645, 1065, 790);
export const FC_CLAIM = r(1085, 645, 1578, 790);
export const FC_WATCH_LABEL = r(750, 676, 1012, 768);
/** The panel edge the full-body avatar may touch: redrawn from the art on top of it. */
export const FC_PANEL_EDGE = r(490, 240, 700, 830);

/** hh:mm:ss, digits of the chosen language. */
export const clockText = (ms: number, lang: string): string => {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  const f = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { minimumIntegerDigits: 2, useGrouping: false });
  return `${f.format(Math.floor(s / 3600))}:${f.format(Math.floor((s % 3600) / 60))}:${f.format(s % 60)}`;
};
