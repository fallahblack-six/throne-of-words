/** Geometry of the approved menu art (1672 x 941 px). Hotspots sit exactly over the art's buttons. */
export const REF_W = 1672;
export const REF_H = 941;

export interface Rect { x0: number; y0: number; x1: number; y1: number }

export const pos = (r: Rect): Record<string, string> => ({
  left: `${(r.x0 / REF_W) * 100}%`, top: `${(r.y0 / REF_H) * 100}%`,
  width: `${((r.x1 - r.x0) / REF_W) * 100}%`, height: `${((r.y1 - r.y0) / REF_H) * 100}%`,
});

const ROW_Y: [number, number][] = [[335, 425], [428, 515], [518, 603], [608, 692], [697, 783]];
/** Rooms row by row (left, right), in ROOM_CATALOG order. */
export const ROOM_RECTS: Rect[] = ROW_Y.flatMap(([y0, y1]) => [
  { x0: 470, y0, x1: 830, y1 }, { x0: 842, y0, x1: 1200, y1 },
]);
export const JOIN: Rect = { x0: 18, y0: 800, x1: 497, y1: 893 };
export const HOW: Rect = { x0: 700, y0: 868, x1: 970, y1: 904 };
/** Entry pill to the Wheel of Fortune (the menu art has no wheel button). */
export const WHEEL_PILL: Rect = { x0: 990, y0: 868, x1: 1230, y1: 904 };
export const SLOGAN: Rect = { x0: 560, y0: 908, x1: 1110, y1: 938 };
export const TOP_CENTERS = [1194, 1292, 1390, 1489, 1587];
export const topRect = (cx: number): Rect => ({ x0: cx - 48, y0: 18, x1: cx + 48, y1: 106 });
