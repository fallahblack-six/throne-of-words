import { pos, type Rect } from "./layout";

/** Geometry of the approved Wheel of Fortune art (1672 x 941 px). Live elements sit exactly over it. */
export const WHEEL_CENTER = { x: 1332, y: 507 } as const;
/** Radius of the rotating disc (the six segments and the crown hub); the gold rim and the pointer stay fixed. */
export const WHEEL_R = 260;
export const DISC: Rect = { x0: WHEEL_CENTER.x - WHEEL_R, y0: WHEEL_CENTER.y - WHEEL_R, x1: WHEEL_CENTER.x + WHEEL_R, y1: WHEEL_CENTER.y + WHEEL_R };
/** Segment k is centred at k * 60 degrees clockwise from the top pointer (art order: 500 coins at the top). */
export const SEGMENT_DEG = 60;
export const SPIN_MS = 5200;

export const W_NAME: Rect = { x0: 165, y0: 40, x1: 318, y1: 84 };
export const W_COINS: Rect = { x0: 1160, y0: 32, x1: 1256, y1: 68 };
export const W_DIAMONDS: Rect = { x0: 1372, y0: 32, x1: 1442, y1: 68 };
export const W_CUPS: Rect = { x0: 1555, y0: 32, x1: 1615, y1: 68 };
export const W_COUNTER: Rect = { x0: 728, y0: 612, x1: 872, y1: 676 };
export const W_SPIN: Rect = { x0: 555, y0: 722, x1: 1020, y1: 850 };
/** The art's own Back button (bottom-left). */
export const W_BACK: Rect = { x0: 25, y0: 838, x1: 218, y1: 918 };

/** Persian plates over the English art text: [key, x0, y0, x1, y1, font cqw, background]. */
export const W_FA_PLATES: readonly (readonly [string, number, number, number, number, number, string])[] = [
  ["wheelTitle", 566, 118, 926, 262, 3.4, "#4a0f78"], ["wheelTag", 572, 386, 914, 478, 1.2, "#2a0848"],
  ["freeToday", 592, 552, 898, 598, 1.6, "#2a0848"], ["spinNow", 606, 738, 916, 818, 2.9, "#6a14b8"],
];
/** Segment label plates in disc coordinates (0..516), same order as the config segments. */
export const SEG_LABELS: readonly (readonly [string, number, number, number, number, boolean])[] = [
  ["segCoins500", 214, 84, 300, 156, true], ["segDiamonds200", 360, 146, 488, 218, false], ["segChest", 396, 334, 490, 400, false],
  ["segCoins1000", 218, 446, 320, 516, true], ["segDiamonds500", 24, 326, 148, 398, false], ["segCoins100", 56, 151, 132, 218, false],
];
/** Icon crops from the art: coin pile, diamonds, treasure chest. */
export const ICONS: Record<"coins" | "diamonds" | "chest", Rect> = {
  coins: { x0: 1275, y0: 615, x1: 1385, y1: 695 }, diamonds: { x0: 1435, y0: 320, x1: 1550, y1: 395 }, chest: { x0: 1450, y0: 490, x1: 1565, y1: 580 },
};

export const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/** Final rotation (deg) that stops segment `k` under the pointer after `turns` extra full turns from `from`. */
export function targetRotation(from: number, k: number, turns: number, jitter: number): number {
  const want = ((360 - k * SEGMENT_DEG) % 360 + 360) % 360;
  const base = Math.ceil(from / 360) * 360;
  return base + turns * 360 + want + Math.max(-20, Math.min(20, jitter));
}

/** Which segment sits under the top pointer for a given rotation (deg). */
export function segmentAt(rotation: number): number {
  const a = ((-rotation % 360) + 360 + SEGMENT_DEG / 2) % 360;
  return Math.floor(a / SEGMENT_DEG) % 6;
}
