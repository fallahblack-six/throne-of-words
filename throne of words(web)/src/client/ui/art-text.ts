import cfg from "../../../data/config/art-text.json";
import type { LanguageCode } from "../../shared/vocabulary";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { makeT } from "./strings";

/**
 * ONE system for every text painted on the approved art.
 * English: the original art, untouched (its painted English is the English text).
 * Persian: the same art with only those letters erased (tools/clean-art.py -> <art>-fa.webp), and the Persian text
 * drawn straight in the same place: no plate, box, background or covering layer.
 */
export type ArtScreen = "menu" | "wheel" | "vs" | "shop" | "coins" | "diamonds" | "play" | "settingsHub" | "settingsPanel";
export interface ArtLabel { readonly key: string; readonly sub?: string; readonly rect: number[]; readonly size: number; readonly color: string }
interface ScreenCfg { readonly art: string; readonly text: ArtLabel[]; readonly disc?: ArtLabel[]; readonly live?: number[][] }
export const ART_TEXT = cfg as unknown as Record<ArtScreen, ScreenCfg>;

const url = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/${name}.webp`, document.baseURI).href;

/** Art file for this screen and language (live values such as the free-spin counter are erased in both). */
export const artFile = (screen: ArtScreen, lang: LanguageCode): string => {
  const c = ART_TEXT[screen];
  return lang === "fa" ? `${c.art}-fa` : c.live ? `${c.art}-en` : c.art;
};
export const artUrl = (screen: ArtScreen, lang: LanguageCode): string => url(artFile(screen, lang));

const rectOf = (r: number[]): Rect => ({ x0: r[0]!, y0: r[1]!, x1: r[2]!, y1: r[3]! });
const label = (lang: LanguageCode, l: ArtLabel, style: string): HTMLElement => {
  const t = makeT(lang);
  return el("div", { class: `art-text ${l.color}`, dir: "rtl", "aria-hidden": "true", style: `${style};font-size:${l.size}cqw` },
    el("span", {}, t(l.key)), ...(l.sub ? [el("small", {}, t(l.sub))] : []));
};
const css = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");

/** Persian text for the painted labels of a screen (none in English: the art already shows them). */
export function artText(lang: LanguageCode, screen: ArtScreen): HTMLElement[] {
  if (lang !== "fa") return [];
  return ART_TEXT[screen].text.map((l) => label(lang, l, css(rectOf(l.rect))));
}

/** Labels of the wheel segments, placed inside the rotating disc (disc box: left, top, size in art px). */
export function discText(lang: LanguageCode, disc: Rect): HTMLElement[] {
  if (lang !== "fa") return [];
  const d = disc.x1 - disc.x0, p = (v: number): string => `${(v / d) * 100}%`;
  return (ART_TEXT.wheel.disc ?? []).map((l) => {
    const r = rectOf(l.rect);
    return label(lang, l, `left:${p(r.x0 - disc.x0)};top:${p(r.y0 - disc.y0)};width:${p(r.x1 - r.x0)};height:${p(r.y1 - r.y0)}`);
  });
}
