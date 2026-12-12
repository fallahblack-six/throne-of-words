/** Geometry of the approved menu art (1672 x 941 px). Hotspots sit exactly over the art's buttons. */
export const REF_W = 1672;
export const REF_H = 941;

export interface Rect { x0: number; y0: number; x1: number; y1: number }

export const pos = (r: Rect): Record<string, string> => ({
  left: `${(r.x0 / REF_W) * 100}%`, top: `${(r.y0 / REF_H) * 100}%`,
  width: `${((r.x1 - r.x0) / REF_W) * 100}%`, height: `${((r.y1 - r.y0) / REF_H) * 100}%`,
});

const ROW_Y: [number, number][] = [[338, 412], [426, 502], [510, 588], [596, 674], [683, 760]];
/** Rooms row by row (left, right), in ROOM_CATALOG order. */
export const ROOM_RECTS: Rect[] = ROW_Y.flatMap(([y0, y1]) => [
  { x0: 482, y0, x1: 828, y1 }, { x0: 855, y0, x1: 1203, y1 },
]);
/** Round side and bottom buttons of the art: [id, rect, Persian label plate rect]. */
export type SideButton = readonly [string, Rect, Rect];
const b = (id: string, x0: number, y0: number, x1: number, y1: number, ly0: number, lx0 = x0 + 8, lx1 = x1 - 8): SideButton =>
  [id, { x0, y0, x1, y1 }, { x0: lx0, y0: ly0, x1: lx1, y1: ly0 + 30 }];
export const SIDE_BUTTONS: readonly SideButton[] = [
  b("language", 25, 168, 145, 292, 258), b("settings", 25, 305, 145, 425, 392), b("achievements", 18, 440, 150, 552, 522, 14, 154), b("exit", 25, 568, 145, 688, 654),
  b("wheel", 1530, 98, 1655, 218, 186), b("freeCoins", 1530, 240, 1655, 358, 326), b("dailyRewards", 1525, 385, 1660, 498, 465),
  b("dailyChallenge", 1525, 508, 1660, 622, 592, 1530, 1654), b("shop", 1530, 635, 1655, 748, 712), b("vip", 1530, 762, 1655, 882, 842),
  b("friends", 600, 772, 740, 908, 869, 612, 728), b("news", 775, 772, 915, 908, 869, 785, 905), b("comments", 948, 772, 1092, 908, 869, 955, 1085),
];
export const MENU_NAME: Rect = { x0: 150, y0: 40, x1: 326, y1: 82 };
const rects = (list: number[][]): readonly Rect[] => list.map(([x0, y0, x1, y1]) => ({ x0: x0!, y0: y0!, x1: x1!, y1: y1! }));
/** Coin, diamond and cup plates of the top bar (menu and wheel art). */
export const MENU_BALANCES = rects([[1182, 30, 1261, 63], [1377, 30, 1443, 63], [1562, 30, 1622, 63]]);
export const WHEEL_BALANCES = rects([[1145, 30, 1240, 66], [1365, 30, 1436, 66], [1557, 30, 1611, 66]]);
