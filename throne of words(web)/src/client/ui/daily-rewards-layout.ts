/** Geometry of the approved Daily Rewards art (1672 x 941 px). No DOM, so tests can read it. */
import type { Rect } from "./layout";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const DR_NAME = r(150, 45, 326, 85);
export const DR_BALANCES: readonly Rect[] = [r(1158, 30, 1236, 68), r(1370, 30, 1430, 68), r(1556, 30, 1604, 68)];
export const DR_BACK = r(20, 827, 265, 919);
/** The seven painted cards, Day 1 to Day 7. */
export const DR_CARDS: readonly Rect[] = [
  r(215, 307, 388, 699), r(407, 307, 570, 699), r(588, 307, 751, 699), r(770, 307, 929, 699),
  r(947, 307, 1106, 699), r(1124, 307, 1286, 699), r(1305, 307, 1472, 699),
];
/** The line inside the bottom pill. */
export const DR_NOTE = r(600, 740, 1184, 788);

export type PrizeKind = "coins" | "diamonds";
/** The prizes of a day, in the order they are shown (coins first). */
export const prizeParts = (d: { coins: number; diamonds: number }): { kind: PrizeKind; n: number }[] => [
  ...(d.coins > 0 ? [{ kind: "coins" as const, n: d.coins }] : []),
  ...(d.diamonds > 0 ? [{ kind: "diamonds" as const, n: d.diamonds }] : []),
];
