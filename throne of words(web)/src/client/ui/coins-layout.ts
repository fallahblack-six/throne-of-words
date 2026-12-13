/** Geometry of the approved coins art (1672 x 941 px). No DOM, so tests can read it. */
import type { LanguageCode } from "../../shared/vocabulary";
import type { Rect } from "./layout";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const COLS: [number, number, number][] = [[438, 768, 603], [786, 1130, 957], [1146, 1522, 1333]];
const ROWS: [number, number, number, number][] = [[252, 510, 270, 444], [528, 794, 541, 727]];

/** Six cards, row by row, in the order of the price table. */
export const COIN_CARDS = ROWS.flatMap(([y0, y1, ay, py], row) => COLS.map(([x0, x1, cx], col) => {
  const ax = row === 0 && col === 2 ? cx - 27 : cx; // the "Most Popular" ribbon takes the right corner
  return { card: r(x0, y0, x1, y1), amount: r(ax - 115, ay, ax + 115, ay + 40), price: r(cx - 105, py, cx + 105, py + 56) };
}));
export const COIN_BALANCES: readonly Rect[] = [r(1180, 30, 1250, 64), r(1384, 30, 1436, 64), r(1553, 30, 1602, 64)];
export const COIN_BACK = r(36, 840, 242, 915);

export const coinAmount = (n: number, lang: LanguageCode): string => n.toLocaleString(lang === "fa" ? "fa-IR" : "en-US");

/** Diamonds art: same six-card grid, slightly different painted positions. [x0, x1, row 1 centre, row 2 centre] */
const GEM_COLS = [[436, 784, 612, 612], [800, 1150, 976, 978], [1168, 1536, 1343, 1353]] as const;
export const DIAMOND_CARDS = ([[268, 524, 281, 457], [540, 815, 553, 749]] as const).flatMap(([y0, y1, ay, py], row) => GEM_COLS.map((c) => {
  const cx = row === 0 ? c[2] : c[3];
  return { card: r(c[0], y0, c[1], y1), amount: r(cx - 125, ay, cx + 125, ay + 40), price: r(cx - 105, py, cx + 105, py + 56) };
}));
