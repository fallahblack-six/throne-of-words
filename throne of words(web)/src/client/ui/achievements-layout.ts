/** Geometry of the approved Achievements art (1672 x 941 px). No DOM, so tests can read it. */
import type { Rect } from "./layout";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const ACH_TITLE = r(598, 34, 884, 103);
export const ACH_BALANCES: readonly Rect[] = [r(1150, 38, 1252, 70), r(1392, 38, 1448, 70), r(1578, 38, 1628, 70)];
export const ACH_BACK = r(14, 830, 232, 920);
export const ACH_BACK_TEXT = r(98, 848, 212, 896);

/** Card frames: 2 rows x 4 columns, in achievement order (left to right, top row first). */
const COLS: readonly [number, number][] = [[262, 598], [620, 947], [970, 1298], [1321, 1648]];
/** Vertical bands inside a card, per row (the second row's cards are a little shorter). */
const BANDS = [
  { name: [303, 340], desc: [356, 388], progress: [394, 426], bar: [430, 448], reward: [452, 488], button: [492, 528] },
  { name: [697, 733], desc: [746, 776], progress: [778, 806], bar: [805, 821], reward: [826, 862], button: [866, 902] },
] as const;

export interface CardLayout { readonly frame: Rect; readonly name: Rect; readonly desc: Rect; readonly progress: Rect; readonly bar: Rect; readonly reward: Rect; readonly button: Rect }

export const ACH_CARDS: readonly CardLayout[] = BANDS.flatMap((b, row) => COLS.map(([x0, x1]): CardLayout => ({
  frame: r(x0, row === 0 ? 148 : 560, x1, row === 0 ? 540 : 914),
  name: r(x0 + 68, b.name[0], x1 - 68, b.name[1]),
  desc: r(x0 + 24, b.desc[0], x1 - 24, b.desc[1]),
  progress: r(x0 + 24, b.progress[0], x1 - 24, b.progress[1]),
  bar: r(x0 + 22, b.bar[0], x1 - 24, b.bar[1]),
  reward: r(x0 + 40, b.reward[0], x1 - 40, b.reward[1]),
  button: r(x0 + 62, b.button[0], x1 - 66, b.button[1]),
})));
