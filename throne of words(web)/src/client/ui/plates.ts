import type { LanguageCode } from "../../shared/vocabulary";
import { el } from "./dom";
import { pos } from "./layout";

/** Persian text laid over English text painted on the art: [text, second line, x0, y0, x1, y1, font cqw, background]. */
export type Plate = readonly [string, string, number, number, number, number, number, string];

const P = "#3c0a66", D = "#240842", B = "#58108c";

export const VS_PLATES: readonly Plate[] = [
  ["بازگشت", "", 114, 36, 214, 74, 1.5, B], ["خانه", "", 1522, 36, 1622, 74, 1.5, B],
  ["بازیکن اول", "", 292, 443, 506, 488, 1.8, P], ["ربات", "", 1176, 443, 1390, 488, 1.8, P],
  ["سطح:", "", 336, 518, 420, 551, 1.25, D], ["بردها:", "", 336, 570, 420, 606, 1.25, D],
  ["سطح:", "", 1235, 518, 1319, 551, 1.25, D], ["بردها:", "", 1235, 570, 1319, 606, 1.25, D],
  ["حالت بازی: آفلاین", "شما با ربات بازی می‌کنید", 600, 664, 1072, 756, 1.9, D],
  ["شروع بازی", "", 756, 826, 998, 882, 2.1, B],
];
export const PLAY_PLATES: readonly Plate[] = [
  ["بازیکن اول", "", 322, 31, 492, 66, 1.35, B], ["ربات", "", 1180, 31, 1350, 66, 1.35, B],
  ["ارسال", "", 1128, 730, 1266, 782, 2, B],
];
export const SETTINGS_PLATES: readonly Plate[] = [["تنظیمات", "", 696, 233, 976, 301, 2.7, B]];

export const buildPlates = (lang: LanguageCode, list: readonly Plate[]): HTMLElement[] =>
  lang !== "fa" ? [] : list.map(([main, sub, x0, y0, x1, y1, size, bg]) =>
    el("div", { class: "fa-plate", dir: "rtl", "aria-hidden": "true",
      style: `${Object.entries(pos({ x0, y0, x1, y1 })).map(([k, v]) => `${k}:${v}`).join(";")};font-size:${size}cqw;background:${bg}` },
      el("span", {}, main), ...(sub ? [el("small", {}, sub)] : [])));
