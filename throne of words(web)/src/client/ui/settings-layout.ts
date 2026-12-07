import { pos, REF_W, type Rect } from "./layout";

/** Settings screen geometry. Everything is on the approved Sound frame (1672 x 941); only the centre panel changes between sections. */
export const FRAME_CLOSE: Rect = { x0: 1262, y0: 150, x1: 1354, y1: 242 };
export const FRAME_CONTENT: Rect = { x0: 430, y0: 236, x1: 1243, y1: 718 };
export const FRAME_LEFT: Rect = { x0: 490, y0: 735, x1: 800, y1: 832 };
export const FRAME_RIGHT: Rect = { x0: 885, y0: 735, x1: 1185, y1: 832 };

/** Window art references are 1536 x 1024. Each is scaled to fit the frame (never stretched or cut). */
export const W = 1536;
export const H = 1024;
export const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const CROPS = {
  language: { art: "language-bg", crop: r(250, 250, 1286, 770) },
  login: { art: "login-bg", crop: r(345, 238, 1208, 884) },
  about: { art: "about-bg", crop: r(190, 248, 1356, 822) },
  share: { art: "share-bg", crop: r(190, 248, 1358, 832) },
} as const;
export type CropId = keyof typeof CROPS;

/** Where the cropped interior sits inside the frame (frame pixels) and its uniform scale. */
export function fitCrop(crop: Rect, area: Rect = FRAME_CONTENT): { rect: Rect; scale: number } {
  const cw = crop.x1 - crop.x0, ch = crop.y1 - crop.y0, aw = area.x1 - area.x0, ah = area.y1 - area.y0;
  const scale = Math.min(aw / cw, ah / ch);
  const x0 = area.x0 + (aw - cw * scale) / 2, y0 = area.y0 + (ah - ch * scale) / 2;
  return { rect: { x0, y0, x1: x0 + cw * scale, y1: y0 + ch * scale }, scale };
}

/** Position (in % of the reference stage) of a rectangle given in reference pixels. */
export const box = (b: Rect): string => `left:${(b.x0 / W) * 100}%;top:${(b.y0 / H) * 100}%;width:${((b.x1 - b.x0) / W) * 100}%;height:${((b.y1 - b.y0) / H) * 100}%`;
/** Font size given in reference pixels, as a share of the reference stage width (the stage is a size container). */
export const fs = (px: number): string => `font-size:${(px / W) * 100}cqw`;
/** Shrinks a font size when the (translated) text is longer than the English reference text. */
export const fit = (px: number, text: string, ideal: number): number => Math.round(px * Math.min(1, ideal / Math.max(1, [...text].length)));
export const cq = (v: number): string => `${(v / REF_W) * 100}cqw`;
export { pos };
