/** Icons, hub tiles, language slots and small helpers of the Settings screen. */
import { pos, r } from "./settings-layout";
import type { Rect } from "./layout";
import type { SettingsView } from "./settings-screen";

export const at = (rect: Rect): string => Object.entries(pos(rect)).map(([k, v]) => `${k}:${v}`).join(";");
export const svg = (markup: string): SVGElement => {
  const d = document.createElement("div");
  d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${markup}</svg>`; // static markup written here, never user text
  return d.firstElementChild as SVGElement;
};
export const ICON = {
  sound: '<path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  language: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></g>',
  login: '<circle cx="12" cy="8" r="4.5"/><path d="M3.5 21c0-5 3.8-8 8.5-8s8.5 3 8.5 8z"/>',
  about: '<circle cx="12" cy="12" r="10"/><path d="M12 10.5v6M12 7v1.8" stroke="#3a1270" stroke-width="2.4" stroke-linecap="round"/>',
  share: '<circle cx="18" cy="5.5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="18.5" r="3"/><path d="M8.5 10.5l7-4M8.5 13.5l7 4" stroke="currentColor" stroke-width="2"/>',
  guide: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></g>',
  back: '<path d="M10 2L1.5 12 10 22v-6h12.5V8H10z" fill="#ffd23a" stroke="#8a4b05" stroke-width="1.4" stroke-linejoin="round"/>',
  home: '<path d="M12 2L1.5 11H5v10h5v-6h4v6h5V11h3.5z" fill="#ffd23a" stroke="#8a4b05" stroke-width="1.4" stroke-linejoin="round"/>',
  reset: '<path d="M12 4a8 8 0 1 0 7.5 5.4M12 4V1M12 4L9 7" fill="none" stroke="#ffd23a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  save: '<path d="M3 13l5.5 5.5L21 6" fill="none" stroke="#ffd23a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  eye: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></g>',
} as const;

export const HUB: { id: Exclude<SettingsView, "hub">; label: string; sub: string; icon: keyof typeof ICON }[] = [
  { id: "sound", label: "setSound", sub: "setSoundSub", icon: "sound" },
  { id: "language", label: "language", sub: "setLanguageSub", icon: "language" },
  { id: "login", label: "setLogin", sub: "setLoginSub", icon: "login" },
  { id: "about", label: "setAbout", sub: "setAboutSub", icon: "about" },
  { id: "share", label: "setShare", sub: "setShareSub", icon: "share" },
  { id: "guide", label: "setGuide", sub: "setGuideSub", icon: "guide" },
];
export const LANG_SLOTS: { code: "en" | "fa" | "tr" | "ar"; name: string; dir: "ltr" | "rtl"; at: Rect }[] = [
  { code: "en", name: "English", dir: "ltr", at: r(305, 380, 750, 532) },
  { code: "fa", name: "فارسی", dir: "rtl", at: r(805, 380, 1230, 532) },
  { code: "tr", name: "Türkçe", dir: "ltr", at: r(305, 574, 750, 724) },
  { code: "ar", name: "العربية", dir: "rtl", at: r(805, 574, 1230, 724) },
];
export const AVAILABLE = new Set<string>(["en", "fa"]);
export const asset = (dir: string, name: string): string => new URL(`${import.meta.env.BASE_URL}assets/${dir}/${name}.webp`, document.baseURI).href;

