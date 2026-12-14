/** Geometry of the approved Wheel of Fortune art (1672 x 941 px). No DOM. */
import type { Rect } from "./layout";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
export const DISC = r(570, 207, 1106, 743);
export const HUB = r(742, 379, 934, 571);
export const SEGMENT_DEG = 45;
export const SPIN_MS = 5200;
export const W_NAME = r(150, 46, 320, 86);
export const W_BACK = r(22, 828, 218, 915);
export const W_STATUS = r(1215, 830, 1622, 905);
/** Three spin buttons of the art: [method, button, label, counter]. */
export const W_BUTTONS = [
  ["free", r(1213, 390, 1625, 522), r(1358, 408, 1610, 462), r(1390, 468, 1550, 504)],
  ["ad", r(1213, 533, 1622, 668), r(1358, 551, 1610, 605), r(1390, 610, 1550, 646)],
  ["paid", r(1213, 677, 1622, 812), r(1358, 694, 1610, 757), r(1390, 761, 1550, 797)],
] as const;

/** Rotation (deg) that stops segment `k` under the top pointer after `turns` full turns from `from`. */
export function targetRotation(from: number, k: number, turns: number, jitter: number): number {
  const want = (360 - k * SEGMENT_DEG) % 360;
  return Math.ceil(from / 360) * 360 + turns * 360 + want + Math.max(-15, Math.min(15, jitter));
}
export const segmentAt = (rotation: number): number =>
  Math.floor((((-rotation % 360) + 360 + SEGMENT_DEG / 2) % 360) / SEGMENT_DEG) % 8;

export function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}
