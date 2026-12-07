import type { LanguageCode } from "../../shared/vocabulary";
import { el } from "./dom";
import type { Rect } from "./layout";
import { asset, at } from "./settings-parts";
import { r } from "./settings-layout";
import { isRtl, makeT } from "./strings";

/** The approved Settings hub art (1672 x 941); the real buttons sit exactly on its six tiles, Back and close. */
export const HUB_ART = (): string => asset("desktop", "settings-hub-bg");
export const HUB_CLOSE: Rect = r(1222, 262, 1315, 352);
export const HUB_BACK: Rect = r(668, 762, 1004, 860);
export const HUB_ITEMS = [
  { id: "sound", label: "setSound", sub: "setSoundSub", at: r(435, 355, 818, 458) },
  { id: "language", label: "language", sub: "setLanguageSub", at: r(855, 355, 1238, 458) },
  { id: "login", label: "setLogin", sub: "setLoginSub", at: r(435, 488, 818, 591) },
  { id: "about", label: "setAbout", sub: "setAboutSub", at: r(855, 488, 1238, 591) },
  { id: "share", label: "setShare", sub: "setShareSub", at: r(435, 621, 818, 724) },
  { id: "guide", label: "setGuide", sub: "setGuideSub", at: r(855, 621, 1238, 724) },
] as const;
export type HubItemId = (typeof HUB_ITEMS)[number]["id"];

export interface HubOptions {
  readonly lang: LanguageCode;
  readonly lockLanguage?: boolean;
  readonly onPick: (id: HubItemId) => void;
  readonly onBack: () => void;
}

/** Close (X) and Back sit in the same place on the hub art and on the clean panel plate. */
export const closeButton = (lang: LanguageCode, onclick: () => void): HTMLElement =>
  el("button", { class: "hot hot-top", style: at(HUB_CLOSE), "aria-label": makeT(lang)("close"), onclick });
export const backButton = (lang: LanguageCode, onclick: () => void): HTMLElement =>
  el("button", { class: "hot hot-join", style: at(HUB_BACK), "aria-label": makeT(lang)("stBack"), onclick }, ...(isRtl(lang) ? [el("span", { class: "hub-fa-back" }, makeT(lang)("stBack"))] : []));

/** Hub children. The art carries English texts; for Persian the text zone of each tile is redrawn in the same purple. */
export function buildHubChildren(o: HubOptions): HTMLElement[] {
  const t = makeT(o.lang);
  const fa = isRtl(o.lang);
  const tiles = HUB_ITEMS.map((i) => {
    const locked = i.id === "language" && !!o.lockLanguage;
    return el("button", { class: `hot hub-hot${locked ? " is-locked" : ""}`, style: at(i.at), "data-item": i.id, disabled: locked,
      "aria-label": `${t(i.label)} - ${locked ? t("langLocked") : t(i.sub)}`, title: locked ? t("langLocked") : t(i.sub), onclick: () => o.onPick(i.id) },
      ...(fa ? [el("span", { class: "hub-fa", dir: "rtl" }, el("b", {}, t(i.label)), el("small", {}, locked ? t("langLocked") : t(i.sub)))] : []));
  });
  return [
    el("h1", { class: "sr-only" }, t("settings")),
    closeButton(o.lang, o.onBack),
    ...tiles,
    backButton(o.lang, o.onBack),
  ];
}
