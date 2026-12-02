/** Geometry of the approved reference images (1672 x 941 px). Single source of truth for the desktop stage. */
export const REF_W = 1672;
export const REF_H = 941;

export interface Rect { x0: number; y0: number; x1: number; y1: number }

/** CSS percentages of the stage for a rectangle given in reference pixels. */
export function pos(r: Rect) {
  return {
    left: `${(r.x0 / REF_W) * 100}%`,
    top: `${(r.y0 / REF_H) * 100}%`,
    width: `${((r.x1 - r.x0) / REF_W) * 100}%`,
    height: `${((r.y1 - r.y0) / REF_H) * 100}%`,
  };
}

export const PLAY: Rect = { x0: 592, y0: 290, x1: 1078, y1: 386 };

/** Room order and positions follow the reference (Game Room 1..8). */
export const ROOM_RECTS: Rect[] = [
  { x0: 546, y0: 392, x1: 830, y1: 450 }, { x0: 838, y0: 392, x1: 1124, y1: 450 },
  { x0: 546, y0: 456, x1: 830, y1: 514 }, { x0: 838, y0: 456, x1: 1124, y1: 514 },
  { x0: 546, y0: 520, x1: 830, y1: 578 }, { x0: 838, y0: 520, x1: 1124, y1: 578 },
  { x0: 546, y0: 584, x1: 830, y1: 642 }, { x0: 838, y0: 584, x1: 1124, y1: 642 },
];
export const ONLINE: Rect = { x0: 598, y0: 654, x1: 1076, y1: 722 };
export const MORE: Rect = { x0: 598, y0: 726, x1: 1076, y1: 792 };
export const HOW: Rect = { x0: 598, y0: 796, x1: 1076, y1: 868 };
export const JOIN: Rect = { x0: 180, y0: 805, x1: 497, y1: 893 };

export const TOP_CENTERS = [1204, 1301, 1399, 1496, 1593];
export const topRect = (cx: number): Rect => ({ x0: cx - 46, y0: 16, x1: cx + 46, y1: 108 });

export const LOAD_TITLE = { cx: 843, cy: 700 };
export const LOAD_BAR: Rect = { x0: 330, y0: 745, x1: 1342, y1: 832 };
export const LOAD_TIP = { cx: 843, cy: 866 };
export const BOOK_GLOW: Rect = { x0: 660, y0: 440, x1: 1010, y1: 640 };
