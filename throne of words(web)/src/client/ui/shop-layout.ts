/** Geometry of the approved shop art (1672 x 941 px). No DOM, so tests can read it. */
import type { Rect } from "./layout";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

/** [id, string key, card rect]: exactly these five categories. */
export const SHOP_CATEGORIES = [
  ["coins", "shopCoins", r(435, 232, 772, 512)],
  ["diamonds", "shopDiamonds", r(784, 232, 1134, 512)],
  ["avatars", "shopAvatars", r(1150, 232, 1518, 512)],
  ["stickers", "shopStickers", r(458, 528, 934, 802)],
  ["special-cards", "shopCards", r(974, 528, 1486, 802)],
] as const;
export const SHOP_NAME = r(165, 42, 328, 86);
export const SHOP_BALANCES: readonly Rect[] = [r(1167, 30, 1243, 64), r(1375, 30, 1436, 64), r(1552, 30, 1603, 64)];
export const SHOP_BACK = r(1508, 858, 1658, 922);
